create or replace function hrd.hasil_absen(a hrd.absen_kejadian) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object('id',a.id,'jenis',a.jenis,'subjek_id',a.subjek_id,'tanggal',a.tanggal,
    'waktu',a.waktu,'diterima_pada',a.diterima_pada,'offline',a.offline,'lokasi',a.lokasi,
    'nama_subjek',case when a.pelaku_id<>a.subjek_id then (select k.nama_lengkap from hrd.karyawan k where k.id=a.subjek_id) end,
    'masuk',case when a.jenis='pulang' then (select m.waktu from hrd.absen_kejadian m
      where m.subjek_id=a.subjek_id and m.tanggal=a.tanggal and m.jenis='masuk') end)
$$;
