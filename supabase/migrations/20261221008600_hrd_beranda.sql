-- Untuk Beranda, pengecualian lembur mengikuti Outlet absen masuk (keputusan 134).
-- Pakai putusan dan temuan lain dari pemeriksaan harian yang sama. Pembaca dua argumen tetap dipakai konsumen lama.
create function hrd.p48_hari(p_karyawan text,p_tanggal date,p_outlet text)
returns table(sebab text[],perlu_dicek boolean,status text,ditolak_pada timestamptz,atribut text[],revisi uuid)
language sql stable set search_path='' as $$
  with periksa as (
    select h.*,array_remove(h.sebab,'di_luar_jadwal') ||
      case when hrd.jadwal_efektif_karyawan(p_karyawan,p_outlet,p_tanggal)='libur'
        and (select count(*)=2 from hrd.absen_kejadian a
          where a.subjek_id=p_karyawan and a.tanggal=p_tanggal and (a.jenis='pulang' or a.outlet_id=p_outlet))
        and not exists (
          select from hrd.pengajuan p where p.pengaju=p_karyawan and p.tanggal=p_tanggal and p.outlet_id=p_outlet
            and p.jenis='izin' and p.rincian='lembur' and p.status='Disetujui'
        ) then array['di_luar_jadwal'] else '{}'::text[] end sebab_outlet
    from hrd.p48_hari(p_karyawan,p_tanggal) h
  )
  select p.sebab_outlet,cardinality(p.sebab_outlet)>0 and p.revisi is null,
    coalesce(nullif(p.status,'perlu_dicek'),case when cardinality(p.sebab_outlet)>0 then 'perlu_dicek' end),
    p.ditolak_pada,p.atribut,p.revisi
  from periksa p
$$;
revoke all on function hrd.p48_hari(text,date,text) from public,anon,authenticated;

create function public.hrd_p86_beranda() returns jsonb
language plpgsql stable security definer set search_path='' set jit=off as $$
declare
  sekarang timestamptz := statement_timestamp();
  hari date := (sekarang at time zone 'Asia/Jakarta')::date;
  periode date := date_trunc('month',hari::timestamp)::date;
begin
  perform hrd.periksa(array['owner','manager','hrd']::public.peran[]);
  return (with tempat as materialized (
    select o.id,o.nama,hrd.jadwal_versi_pada(o.id,hari) versi,
      hrd.jadwal_tanggal_berikutnya(o.id,hari) berikutnya,
      j.jam_masuk,j.jam_pulang,j.toleransi_telat_menit
    from hrd.outlet o
    left join lateral hrd.jam_kerja_efektif(o.id,hari) j on true
    where o.id<>'HO' and o.aktif
  ), anggota as materialized (
    select distinct on (t.id,a.karyawan_id) t.id outlet_id,a.karyawan_id,
      substring(a.pola,extract(isodow from hari)::int,1)='1' masuk
    from tempat t join hrd.jadwal_outlet_anggota a on a.versi_id=t.versi
    join hrd.karyawan k on k.id=a.karyawan_id and hrd.jadwal_karyawan_aktif(k,hari)
    order by t.id,a.karyawan_id,a.posisi
  ), kejadian as materialized (
    select a.subjek_id,a.outlet_id,
      min(a.waktu) filter(where a.jenis='masuk') waktu,
      bool_or(a.lokasi in ('luar_radius','gps_gagal')) lokasi
    from hrd.absen_kejadian a where a.tanggal=hari
    group by a.subjek_id,a.outlet_id
  ), izin as materialized (
    select distinct on (a.pengaju,a.outlet_id,a.rincian) a.pengaju,a.outlet_id,a.rincian,a.masuk
    from hrd.pengajuan a where a.tanggal=hari and a.jenis='izin' and a.status='Disetujui'
      and a.rincian in ('tidak_masuk','masuk_sebagian','lembur')
    order by a.pengaju,a.outlet_id,a.rincian,a.diperiksa desc nulls last,a.dibuat desc,a.id
  ), sah as materialized (
    select a.*,a.waktu is not null and
      (not a.lokasi or h.status='sah') and h.status is distinct from 'perlu_dicek' and
      h.status is distinct from 'foto_ditolak' and h.status is distinct from 'ditolak_hrd' and
      (m.masuk is distinct from false or h.status='sah' or exists (
        select from izin i where i.pengaju=a.subjek_id and i.outlet_id=a.outlet_id and i.rincian='lembur'
      )) as masuk_sah
    from kejadian a
    cross join lateral hrd.p48_hari(a.subjek_id,hari,a.outlet_id) h
    left join anggota m on m.outlet_id=a.outlet_id and m.karyawan_id=a.subjek_id
  ), absen as (
    select a.outlet_id,
      count(*) filter(where a.masuk_sah) masuk,
      count(*) filter(where a.masuk_sah and round(extract(epoch from (
        (a.waktu at time zone 'Asia/Jakarta')::time-coalesce(i.masuk,t.jam_masuk)
      ))/60)>t.toleransi_telat_menit) telat,
      count(*) filter(where a.lokasi) lokasi
    from sah a join tempat t on t.id=a.outlet_id
    left join izin i on i.pengaju=a.subjek_id and i.outlet_id=a.outlet_id and i.rincian='masuk_sebagian'
    group by a.outlet_id
  ), roster as (
    select m.outlet_id,count(*) anggota_jadwal,count(*) filter(where m.masuk) terjadwal,
      count(*) filter(where m.masuk and a.waktu is null and i.pengaju is null) belum
    from anggota m left join sah a on a.subjek_id=m.karyawan_id and a.outlet_id=m.outlet_id
    left join izin i on i.pengaju=m.karyawan_id and i.outlet_id=m.outlet_id and i.rincian='tidak_masuk'
    group by m.outlet_id
  ), ringkasan as (
    select r.id,r.nama,r.versi,r.berikutnya,r.jam_masuk,r.jam_pulang,
      coalesce((sekarang at time zone 'Asia/Jakarta')::time<r.jam_masuk,false) belum_jam_masuk,
      coalesce(m.anggota_jadwal,0) anggota_jadwal,coalesce(m.terjadwal,0) terjadwal,
      coalesce(m.belum,0) belum,coalesce(a.masuk,0) masuk,coalesce(a.telat,0) telat,coalesce(a.lokasi,0) lokasi
    from tempat r left join roster m on m.outlet_id=r.id left join absen a on a.outlet_id=r.id
  ), foto as (
    select count(*) jumlah,min(f.tanggal) sejak,
      count(*) filter(where b->>'lokasi' in ('luar_radius','gps_gagal')) lokasi
    from hrd.p48_foto_data(hari-30,hari,'crew') f cross join lateral jsonb_array_elements(f.bukti) b
    where b->>'status'='belum' and not f.terkunci
  )
  select jsonb_build_object(
    'hari',hari,'dimuat',sekarang,
    'outlet',coalesce((select jsonb_agg(to_jsonb(r) order by r.id) from ringkasan r),'[]'),
    'foto',(select to_jsonb(f) from foto f),
    'pengajuan',(select coalesce(jsonb_object_agg(p.jenis,p.jumlah),'{}') from (
      select a.jenis,count(*) jumlah from hrd.pengajuan a where a.status='Menunggu HRD' group by a.jenis
    ) p),
    'freelance',(select count(*) from hrd.freelance_shift f where f.pulang is not null and f.keputusan is null),
    'aktif',(select count(*) from hrd.karyawan k where hrd.jadwal_karyawan_aktif(k,hari)),
    'pengganti',(select count(*) from hrd.perlu_pengganti(null)),
    'onboarding',(select jsonb_build_object(
      'berjalan',count(*),'menunggu_hrd',count(*) filter (where a->>'yang_ditunggu'='menunggu_hrd')
    ) from jsonb_array_elements(public.hrd_ringkasan_onboarding('{}'::jsonb)->'berjalan') a),
    'gaji',(select jsonb_build_object('bulan',periode,'ditutup',hrd.riwayat_periode_tertutup(periode),
      'temuan',(select count(*) from hrd.p48_temuan_periode(periode,hari) t where t.perlu_dicek),
      'tf1',count(*) filter (where t.tahap=1 and t.status='dibayar'),
      'tf2',count(*) filter (where t.tahap=2 and t.status='dibayar'))
      from hrd.p54_transfer_resmi t where t.bulan=periode),
    'celah','[]'::jsonb));
end $$;

revoke all on function public.hrd_p86_beranda() from public,anon,authenticated;
grant execute on function public.hrd_p86_beranda() to authenticated;
