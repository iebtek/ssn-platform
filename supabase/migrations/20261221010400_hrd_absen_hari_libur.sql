create or replace function public.hrd_absen_hari() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  pelaku hrd.karyawan := hrd.p97_pelaku_absen();
  sekarang timestamptz := statement_timestamp();
  hari date := (sekarang at time zone 'Asia/Jakarta')::date;
begin
  return jsonb_build_object(
    'sekarang',sekarang,'tanggal',hari,'id',pelaku.id,
    'nama',pelaku.nama_lengkap,'outlet_id',pelaku.outlet_id,
    'outlet',(select nama from hrd.outlet where id=pelaku.outlet_id),
    'libur',coalesce(hrd.jadwal_efektif_karyawan(pelaku.id,pelaku.outlet_id,hari)='libur',false),
    'jam_kerja',public.hrd_jam_kerja_efektif(pelaku.outlet_id,hari),
    'titik',(select jsonb_build_object('lintang',t.lintang,'bujur',t.bujur,'radius_meter',t.radius_meter)
      from hrd.titik_logistik t where t.outlet_id=pelaku.outlet_id),
    'pengumuman',hrd.pengumuman_tahan_pulang(pelaku.id),
    'masuk',(select a.waktu from hrd.absen_kejadian a where a.subjek_id=pelaku.id and a.tanggal=hari and a.jenis='masuk'),
    'pulang',(select a.waktu from hrd.absen_kejadian a where a.subjek_id=pelaku.id and a.tanggal=hari and a.jenis='pulang'),
    'teman',coalesce((select jsonb_agg(jsonb_build_object('id',k.id,'nama',k.nama_lengkap,'jabatan',k.jabatan,
      'jenis',case when m.id is null then 'masuk' else 'pulang' end) order by k.nama_lengkap,k.id)
      from hrd.karyawan k
      left join hrd.absen_kejadian m on m.subjek_id=k.id and m.tanggal=hari and m.jenis='masuk'
      where public.peran_saya()='crew' and k.outlet_id=pelaku.outlet_id and k.id<>pelaku.id and k.tampil_di_web
        and (k.tanggal_keluar is null or k.tanggal_keluar>=hari) and not exists
        (select from hrd.absen_kejadian p where p.subjek_id=k.id and p.tanggal=hari and p.jenis='pulang')), '[]'::jsonb));
end $$;
