SELECT hitung.*,
  (karyawan = 0 AND maintenance = 0 AND checkpoint = 0 AND lonceng = 0 AND NOT benturan) AS kosong,
  (karyawan = 1 AND maintenance = 4 AND checkpoint = 4 AND cocok = 9 AND NOT benturan) AS lengkap,
  EXISTS (SELECT FROM hrd.outlet WHERE id = 'HO' AND aktif) AS lokasi,
  (SELECT count(*) = 4 FROM p90_slot) AS slot,
  NOT EXISTS (SELECT FROM hrd.maintenance_bulan WHERE bulan = DATE '2026-12-01')
    AND NOT EXISTS (SELECT FROM hrd.kerusakan m JOIN p90_rencana r ON r.laporan = m.id
      JOIN hrd.maintenance_bulan b ON b.bulan = date_trunc('month', m.jatuh_tempo AT TIME ZONE 'Asia/Jakarta')::date)
    AS terbuka,
  (statement_timestamp() AT TIME ZONE 'Asia/Jakarta')::date > DATE '2026-12-01' AS lewat,
  (SELECT aman FROM p90_pemicu) AS pemicu,
  /* RUJUKAN */ AS rujukan
FROM (
  SELECT
    (SELECT count(*) FROM hrd.karyawan WHERE id = 'P90-01') AS karyawan,
    (SELECT count(*) FROM hrd.kerusakan m JOIN p90_rencana r ON r.laporan = m.id) AS maintenance,
    (SELECT count(*) FROM hrd.log_checkpoint c JOIN p90_rencana r ON r.checkpoint = c.id) AS checkpoint,
    (SELECT count(*) FROM hrd.pemberitahuan p JOIN p90_rencana r ON p.alamat IN (r.tautan, r.tautan_tugas)) AS lonceng,
    (SELECT count(*) FROM hrd.karyawan k WHERE k.id = 'P90-01'
      AND jsonb_strip_nulls(to_jsonb(k) - 'dibuat_pada') = jsonb_build_object(
        'id', k.id, 'pilihan_pendaftar', md5('P90:karyawan')::uuid, 'outlet_id', 'HO',
        'nama_lengkap', 'CONTOH P90', 'jabatan', 'Staff', 'catatan', 'Data contoh',
        'tampil_di_web', false, 'wajib_absen', false))
    + (SELECT count(*) FROM hrd.kerusakan m JOIN p90_rencana r ON r.laporan = m.id
      WHERE (m.nomor, m.pelapor, m.outlet_id, m.lokasi, m.aset, m.deskripsi, m.dibuat)
        = (r.nomor, r.karyawan, 'HO', 'Lainnya', r.aset, r.catatan, r.dibuat)
        AND EXISTS (SELECT FROM hrd.kerusakan_riwayat h WHERE h.laporan = m.id
          AND h.aksi = 'Lapor' AND h.pelaku IS NULL AND h.waktu = r.dibuat AND h.catatan = r.catatan)
        AND (r.n < 3 OR (m.validasi = 'Valid' AND m.nominal_manual AND m.nominal = 0
          AND m.pelaksana = 'Sendiri' AND m.jatuh_tempo = r.jatuh_tempo AND m.mulai = r.dibuat + INTERVAL '2 hours'
          AND m.selesai = r.dibuat + INTERVAL '3 hours' AND m.catatan_pengerjaan = r.catatan)))
    + (SELECT count(*) FROM hrd.log_checkpoint c JOIN p90_rencana r ON r.checkpoint = c.id
      WHERE c.pelaku = r.pelaku AND c.jenis = 'Tiba' AND c.keterangan = r.aset AND c.foto IS NULL
        AND c.tanggal BETWEEN DATE '2026-12-01' AND DATE '2026-12-31'
        AND c.tanggal < (statement_timestamp() AT TIME ZONE 'Asia/Jakarta')::date) AS cocok,
    EXISTS (SELECT FROM hrd.karyawan k CROSS JOIN p90_rencana r WHERE r.n = 1 AND k.id <> r.karyawan
      AND (k.pilihan_pendaftar = r.pendaftar OR k.nama_lengkap = 'CONTOH P90'))
    OR EXISTS (SELECT FROM hrd.kerusakan m CROSS JOIN p90_rencana r
      WHERE m.id <> r.laporan AND ((m.nomor = r.nomor AND extract(year FROM m.dibuat AT TIME ZONE 'Asia/Jakarta') = 2026)
        OR m.aset = r.aset OR (m.pelapor = r.karyawan AND NOT EXISTS (
          SELECT FROM p90_rencana own WHERE own.laporan = m.id))))
    OR EXISTS (SELECT FROM hrd.log_checkpoint c CROSS JOIN p90_rencana r
      WHERE c.id <> r.checkpoint AND (c.keterangan = r.aset OR (c.pelaku = r.pelaku
        AND NOT EXISTS (SELECT FROM p90_rencana own WHERE own.checkpoint = c.id))))
    OR EXISTS (SELECT FROM auth.users a WHERE a.id = md5('P90:pelaku')::uuid)
    AS benturan
) hitung
