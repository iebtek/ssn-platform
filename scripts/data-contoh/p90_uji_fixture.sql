WITH akun AS (
  INSERT INTO public.undangan (alamat, peran)
  SELECT alamat, peran::public.peran FROM (VALUES /* IDENTITAS_QA */) fixture (peran, alamat)
  RETURNING alamat, peran
)
INSERT INTO auth.users (id, email, raw_app_meta_data)
SELECT md5('p90-uji-' || peran)::uuid, alamat, '{"provider":"google"}' FROM akun;
INSERT INTO hrd.karyawan (id, akun_id, outlet_id, nama_lengkap, jabatan, tampil_di_web, wajib_absen, tanggal_tercatat)
VALUES ('UJI-A-P90', md5('p90-uji-crew')::uuid, '01', 'Pembanding P90', 'Staff', true, true, DATE '2026-11-01');
INSERT INTO hrd.absen_kejadian (id, jenis, pelaku_id, subjek_id, outlet_id, tanggal, waktu,
  diterima_pada, offline, lokasi, perlu_dicek, foto)
SELECT md5('p90-uji-' || jenis)::uuid, jenis, 'UJI-A-P90', 'UJI-A-P90', '01', DATE '2026-12-02',
  (DATE '2026-12-02' + pukul) AT TIME ZONE 'Asia/Jakarta', statement_timestamp(), false, 'dalam_radius', false,
  'p90-sintetis/' || jenis || '.jpg'
FROM (VALUES ('masuk', TIME '10:00'), ('pulang', TIME '18:00')) absen (jenis, pukul);
INSERT INTO hrd.pemberitahuan (penerima, judul, teks, alamat)
VALUES (md5('p90-uji-crew')::uuid, 'Pembanding', 'Lonceng pembanding', '/outlet/beranda/'),
  (md5('p90-uji-crew')::uuid, 'Tautan pembanding', 'Alamat mirip tautan P90',
   '/head-office/maintenance/?laporan=' || md5('P90:maintenance:1')::uuid || 'a');
INSERT INTO hrd.kerusakan (id, nomor, outlet_id, pelapor, lokasi, aset, deskripsi, dibuat)
VALUES (md5('p90-uji-maintenance')::uuid, 'KR-1201-01', '01', 'UJI-A-P90', 'Outlet', 'Aset pembanding',
  'Laporan pembanding', TIMESTAMPTZ '2026-12-01 08:00+07');
INSERT INTO hrd.log_checkpoint (id, pelaku, tanggal, jenis, outlet_id, jam_server, waktu, status_waktu,
  jadwal_dikecualikan, jarak_meter, radius_meter, keterangan)
VALUES (md5('p90-uji-checkpoint')::uuid, md5('p90-uji-logistik')::uuid, DATE '2026-12-01', 'Tiba', '01',
  TIMESTAMPTZ '2026-12-01 08:00+07', TIMESTAMPTZ '2026-12-01 08:00+07', 'Tepat', false, 0, 100, 'Pembanding');
