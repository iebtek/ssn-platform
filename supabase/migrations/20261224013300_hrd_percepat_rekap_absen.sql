-- Jadwal tanpa kejadian mengikuti versi tiap Outlet pada tanggal itu.
-- Pemilihan versi dipakai bersama oleh semua karyawan dalam Rekap.
create or replace function public.hrd_p48_rekap(p_bulan date,p_outlet text default null,p_karyawan text default null)
returns jsonb language plpgsql stable security definer set search_path='' set jit=off as $$
declare
  sekarang timestamptz := statement_timestamp();
  hari date := (sekarang at time zone 'Asia/Jakarta')::date;
  akhir date;
begin
  perform hrd.periksa(array['owner','manager','hrd']::public.peran[]);
  if p_bulan is null or p_bulan<>date_trunc('month',p_bulan::timestamp)::date or p_bulan>hari then
    raise exception 'Pilih bulan kalender sampai bulan ini.';
  end if;
  akhir:=least(hari,(p_bulan+interval '1 month - 1 day')::date);

  return (
    with karyawan as materialized (
      select k.id,k.nama_lengkap,k.outlet_id,o.nama as outlet,
        greatest(p_bulan,k.tanggal_tercatat) as mulai,least(akhir,k.tanggal_keluar) as selesai
      from hrd.karyawan k join hrd.outlet o on o.id=k.outlet_id
      where (p_karyawan is null or k.id=p_karyawan) and k.outlet_id<>'HO'
        and greatest(p_bulan,k.tanggal_tercatat)<=least(akhir,k.tanggal_keluar)
        -- Crew dari Outlet lain tetap masuk bila ada kejadian di Outlet yang dipilih.
        and (p_outlet is null or k.outlet_id=p_outlet or exists (
          select from hrd.absen_kejadian a
          where a.subjek_id=k.id and a.outlet_id=p_outlet and a.tanggal between p_bulan and akhir
        ))
        and (k.tampil_di_web or k.wajib_absen or exists (
          select from hrd.absen_kejadian a where a.subjek_id=k.id and a.tanggal between p_bulan and akhir
        ))
    ), tanggal as materialized (
      select g::date as tanggal
      from (select min(mulai) as mulai,max(selesai) as selesai from karyawan) batas
      cross join lateral generate_series(batas.mulai::timestamp,batas.selesai::timestamp,interval '1 day') g
    ), versi_harian as materialized (
      select d.tanggal,hrd.jadwal_versi_pada(o.id,d.tanggal) as versi_id
      from tanggal d cross join hrd.outlet o
    ), jadwal as (
      -- Tiap versi memakai posisi pertama. Masuk di salah satu Outlet mengungguli Libur.
      select a.tanggal,a.karyawan_id,case bool_or(a.masuk) when true then 'masuk' when false then 'libur' end as jadwal
      from (
        select distinct on (v.tanggal,v.versi_id,a.karyawan_id)
          v.tanggal,a.karyawan_id,substring(a.pola,extract(isodow from v.tanggal)::integer,1)='1' as masuk
        from versi_harian v join hrd.jadwal_outlet_anggota a on a.versi_id=v.versi_id
        join karyawan k on k.id=a.karyawan_id and v.tanggal between k.mulai and k.selesai
        order by v.tanggal,v.versi_id,a.karyawan_id,a.posisi
      ) a
      group by a.tanggal,a.karyawan_id
    ), hari_berisi as (
      select a.subjek_id as karyawan_id,a.tanggal from hrd.absen_kejadian a
      where a.tanggal between p_bulan and akhir
      union
      select p.pengaju,p.tanggal from hrd.pengajuan p
      where p.tanggal between p_bulan and akhir and p.jenis in ('izin','banding')
    ), kalender as materialized (
      select k.id,k.outlet,d.tanggal,
        case when b.karyawan_id is not null then hrd.riwayat_absen_hari(k.id,k.outlet_id,d.tanggal,sekarang)
          else jsonb_build_object('tanggal',d.tanggal,'outlet_id',k.outlet_id,
            'masuk',null,'pulang',null,'jadwal',j.jadwal,'penolakan',null,'banding','[]'::jsonb,
            'jam',null,'izin_hari',null,'izin_sebagian',null,'lembur',false,
            'bagian_kosong',case when j.jadwal='masuk' and d.tanggal<hari then 'keduanya' end)
        end as isi
      from karyawan k join tanggal d on d.tanggal between k.mulai and k.selesai
      left join jadwal j on j.karyawan_id=k.id and j.tanggal=d.tanggal
      left join hari_berisi b on b.karyawan_id=k.id and b.tanggal=d.tanggal
    ), ringkasan as (
      select b.id,
        jsonb_agg(b.isi || jsonb_build_object('sebab',coalesce(h.sebab,'{}'),'perlu_dicek',coalesce(h.perlu_dicek,false),
          'revisi',h.revisi,'outlet',coalesce(ol.nama,b.outlet),
          'belum_absen',coalesce(b.isi->>'jadwal'='masuk',false)
            and b.isi->>'masuk' is null and b.isi->>'izin_hari' is null,
          'jejak',case when p_karyawan is not null then coalesce((
            select jsonb_agg(jsonb_build_object('jenis',a.jenis,'putusan',a.putusan,'alasan',a.alasan,
              'dibuat',a.dibuat,'atribut',a.atribut,'sebab',a.sebab,
              'peran_pelaku',coalesce(a.peran_pelaku,'hrd')) order by a.dibuat desc)
            from hrd.p48_putusan a where a.sumber='crew' and a.subjek=b.id and a.tanggal=b.tanggal
          ),'[]') else '[]'::jsonb end) order by b.tanggal desc) as hari
      from kalender b
      left join lateral (
        select hasil.* from hrd.p48_hari(b.id,b.tanggal) hasil
        where b.isi->>'masuk' is not null and b.isi->>'pulang' is not null
        offset 0
      ) h on true
      left join hrd.outlet ol on ol.id=b.isi->>'outlet_id'
      where p_outlet is null or b.isi->>'outlet_id'=p_outlet
      group by b.id
    )
    select jsonb_build_object('sampai',akhir,
      'tertutup',hrd.riwayat_periode_tertutup(p_bulan) is true,
      'outlet',coalesce((select jsonb_agg(jsonb_build_object('id',o.id,'nama',o.nama) order by o.id)
        from hrd.outlet o where o.id<>'HO'),'[]'),
      'orang',coalesce((select jsonb_agg(jsonb_build_object('id',k.id,'nama',k.nama_lengkap,
        'outlet_id',k.outlet_id,'outlet',k.outlet,'hari',r.hari) order by k.nama_lengkap,k.id)
        from karyawan k join ringkasan r on r.id=k.id),'[]'))
  );
end $$;
