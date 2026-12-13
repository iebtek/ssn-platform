SELECT
  'P87-' || n AS karyawan_id,
  'CONTOH P87 ' || n AS nama,
  ('87000000-0000-4000-8000-0000000000' || n)::uuid AS pengajuan_id,
  ('87000000-0000-4000-8000-0000000001' || n)::uuid AS kelompok,
  ('87000000-0000-4000-8000-0000000002' || n)::uuid AS pilihan_pendaftar,
  'CONTOH P87 ' || n AS nomor,
  'CONTOH P87 ' || n || ' · izin pribadi untuk uji verifikasi' AS alasan,
  tanggal,
  '01'::text AS outlet_id
FROM (VALUES ('01', DATE '2026-12-05'), ('02', DATE '2026-12-06')) contoh(n, tanggal)
