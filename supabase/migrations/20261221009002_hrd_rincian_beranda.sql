-- Satu temuan per orang dan hari yang terlihat pada tab Perlu dicek.
-- Pembaca peringatan ini tidak menyaring sumber penghitungan gaji.
create function hrd.p89_temuan_rekap(p_bulan date,p_sampai date)
returns table(karyawan text,tanggal date,outlet_id text)
language sql stable set search_path='' as $$
  -- Rekap mengambil Outlet dari kejadian masuk dan hanya menilai pasangan lengkap.
  with pasangan as (
    select a.subjek_id,a.tanggal,max(a.outlet_id) filter (where a.jenis='masuk') outlet_id
    from hrd.absen_kejadian a join hrd.karyawan k on k.id=a.subjek_id
    where a.tanggal between greatest(p_bulan,k.tanggal_tercatat)
      and least(p_sampai,(p_bulan+interval '1 month - 1 day')::date,k.tanggal_keluar)
      and k.outlet_id<>'HO'
    group by a.subjek_id,a.tanggal
    having bool_or(a.jenis='masuk') and bool_or(a.jenis='pulang')
  )
  select t.subjek_id,t.tanggal,t.outlet_id
  from pasangan t cross join lateral hrd.p48_hari(t.subjek_id,t.tanggal) h
  where h.perlu_dicek
$$;
revoke all on function hrd.p89_temuan_rekap(date,date) from public,anon,authenticated;

create or replace function public.hrd_p54_sumber(p_bulan date,p_aktor uuid) returns jsonb
language plpgsql stable security definer set search_path='' set jit=off as $$
declare
  arsip hrd.p54_periode_tutup;
  sumber jsonb;
  tanda text;
  perlu_dicek bigint;
begin
  perform hrd.p54_periksa_aktor(p_aktor,array['owner','manager','hrd','finance']::public.peran[]);
  perform hrd.p54_periksa_bulan(p_bulan);
  select * into arsip from hrd.p54_periode_tutup where bulan=p_bulan;
  if arsip.bulan is null then
    sumber:=hrd.p54_masukan(p_bulan);
    -- Pagar tutup dan revisi slip tetap memakai tanda dari sumber hitung asli.
    tanda:=hrd.p54_tanda(p_bulan,sumber);
    -- Sumber sudah memuat hasil pemeriksaan hari dan pasangan masuk-pulang.
    select count(*) into perlu_dicek
    from jsonb_to_recordset(sumber->'orang') o(outlet_id text,tanggal_tercatat date,tanggal_keluar date,hari jsonb)
    cross join lateral jsonb_to_recordset(o.hari) d(tanggal date,masuk text,pulang text,perlu_dicek boolean)
    where o.outlet_id<>'HO' and d.tanggal>=greatest(p_bulan,o.tanggal_tercatat)
      and (o.tanggal_keluar is null or d.tanggal<=o.tanggal_keluar)
      and d.perlu_dicek and d.masuk is not null and d.pulang is not null;
    sumber:=jsonb_set(sumber,'{temuan,perluDicek}',to_jsonb(perlu_dicek));
  else
    -- Sumber hitung tidak dimuat ulang untuk arsip. Hanya peringatan dibaca dari Rekap.
    select count(*) into perlu_dicek from hrd.p89_temuan_rekap(p_bulan,
      (statement_timestamp() at time zone 'Asia/Jakarta')::date);
    arsip.snapshot:=jsonb_set(arsip.snapshot,'{temuan,perluDicek}',to_jsonb(perlu_dicek));
  end if;
  return jsonb_build_object('ditutup',arsip.ditutup_pada,'snapshot',arsip.snapshot,'sumber',sumber,
    'tanda',tanda,'overlay',hrd.p54_overlay(p_bulan));
end $$;

create or replace function public.hrd_p86_beranda() returns jsonb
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
  ), foto_belum as materialized (
    select f.outlet_id,f.tanggal,b->>'lokasi' in ('luar_radius','gps_gagal') kendala
    from hrd.p48_foto_data(hari-30,hari,'crew') f cross join lateral jsonb_array_elements(f.bukti) b
    where b->>'status'='belum' and not f.terkunci
  ), foto_rinci as (
    select f.outlet_id,o.nama,count(*) jumlah
    from foto_belum f join hrd.outlet o on o.id=f.outlet_id
    where f.kendala group by f.outlet_id,o.nama
  ), pengganti as materialized (
    select p.outlet_id,p.outlet_nama nama,count(*) jumlah
    from hrd.perlu_pengganti(null) p group by p.outlet_id,p.outlet_nama
  ), temuan as materialized (
    select o.id outlet_id,o.nama,count(*) jumlah
    from hrd.p89_temuan_rekap(periode,hari) t join hrd.outlet o on o.id=t.outlet_id
    group by o.id,o.nama
  ), onboarding_aktif as materialized (
    select a->>'id' id,a->>'yang_ditunggu' yang_ditunggu
    from jsonb_array_elements(public.hrd_ringkasan_onboarding('{}'::jsonb)->'berjalan') a
  ), onboarding_rinci as (
    select k.outlet_id,o.nama,(l->>'langkah')::integer langkah,count(*) jumlah
    from onboarding_aktif a join hrd.karyawan k on k.id=a.id
    join hrd.outlet o on o.id=k.outlet_id
    cross join lateral jsonb_array_elements(hrd.ringkasan_onboarding(k.id)->'langkah') l
    where not (l->>'tuntas')::boolean
    group by k.outlet_id,o.nama,(l->>'langkah')::integer
  )
  select jsonb_build_object(
    'hari',hari,'dimuat',sekarang,
    'outlet',coalesce((select jsonb_agg(to_jsonb(r) order by r.id) from ringkasan r),'[]'),
    'foto',(select jsonb_build_object('jumlah',count(*),'sejak',min(tanggal),
      'lokasi',count(*) filter(where kendala)) from foto_belum),
    'pengajuan',(select coalesce(jsonb_object_agg(p.jenis,p.jumlah),'{}') from (
      select a.jenis,count(*) jumlah from hrd.pengajuan a where a.status='Menunggu HRD' group by a.jenis
    ) p),
    'freelance',(select count(*) from hrd.freelance_shift f where f.pulang is not null and f.keputusan is null),
    'aktif',(select count(*) from hrd.karyawan k where hrd.jadwal_karyawan_aktif(k,hari)),
    'pengganti',coalesce((select sum(p.jumlah) from pengganti p),0),
    'onboarding',(select jsonb_build_object('berjalan',count(*),
      'menunggu_hrd',count(*) filter(where a.yang_ditunggu='menunggu_hrd')) from onboarding_aktif a),
    'gaji',(select jsonb_build_object('bulan',periode,'ditutup',hrd.riwayat_periode_tertutup(periode),
      'temuan',coalesce((select sum(t.jumlah) from temuan t),0),
      'tf1',count(*) filter (where t.tahap=1 and t.status='dibayar'),
      'tf2',count(*) filter (where t.tahap=2 and t.status='dibayar'))
      from hrd.p54_transfer_resmi t where t.bulan=periode),
    'celah',hrd.p86_celah_jadwal(hari),
    'rincian',jsonb_build_object(
      'foto',coalesce((select jsonb_agg(to_jsonb(f) order by f.outlet_id) from foto_rinci f),'[]'::jsonb),
      'batas_banding',hrd.batas_banding(hari)-interval '1 minute',
      'pengganti',coalesce((select jsonb_agg(to_jsonb(p) order by p.outlet_id) from pengganti p),'[]'::jsonb),
      'gaji',coalesce((select jsonb_agg(to_jsonb(t) order by t.outlet_id) from temuan t),'[]'::jsonb),
      'onboarding',coalesce((select jsonb_agg(to_jsonb(a) order by a.outlet_id,a.langkah) from onboarding_rinci a),'[]'::jsonb)
    )));
end $$;

-- Penerima saat ini tetap bisa dipertahankan meski sudah keluar dari daftar calon aktif.
-- Hak baca dan syarat calon pengganti mengikuti RPC asal.
create or replace function public.hrd_m2_penerima(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform hrd.periksa(array['owner','hrd']::public.peran[]);
  return coalesce((select jsonb_agg(jsonb_build_object(
      'id',r.id,'nama',r.nama_lengkap,'tetap',r.id=c.penerima
    ) order by (r.id=c.penerima) desc,r.nama_lengkap,r.id)
    from hrd.pengajuan a join hrd.pengajuan_kompensasi c on c.id=a.id
    join hrd.karyawan r on r.id=c.penerima or r.outlet_id=a.outlet_id
    where a.id=(data->>'id')::uuid and a.status='Menunggu HRD'
      and (r.id=c.penerima or (r.id<>c.absen and r.tampil_di_web
        and (r.tanggal_keluar is null or r.tanggal_keluar>=(statement_timestamp() at time zone 'Asia/Jakarta')::date)))
  ),'[]'::jsonb);
end $$;
