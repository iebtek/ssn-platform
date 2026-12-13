DO $$
DECLARE e record;
BEGIN
  SELECT * INTO e FROM p90_keadaan;
  IF NOT e.pemicu OR e.rujukan OR NOT (e.kosong OR e.lengkap) THEN
    INSERT INTO p90_hasil VALUES ('tertahan', false, e.karyawan + e.maintenance + e.checkpoint + e.lonceng);
  ELSIF NOT e.terbuka THEN
    INSERT INTO p90_hasil VALUES ('bulan_terkunci', false, e.karyawan + e.maintenance + e.checkpoint + e.lonceng);
  ELSIF e.lengkap THEN
    INSERT INTO p90_hasil VALUES ('sudah_lengkap', true, 0);
  ELSIF NOT (e.lokasi AND e.slot AND e.lewat) THEN
    INSERT INTO p90_hasil VALUES ('prasyarat_gagal', false, 0);
  ELSE
    -- Bekukan empat slot pilihan sebelum INSERT pertama mengubah himpunan yang tersedia.
    CREATE TEMP TABLE p90_slot_isi ON COMMIT DROP AS SELECT * FROM p90_slot;
    INSERT INTO hrd.karyawan (id, pilihan_pendaftar, outlet_id, nama_lengkap, jabatan, catatan)
      SELECT karyawan, pendaftar, 'HO', 'CONTOH P90', 'Staff', catatan FROM p90_rencana WHERE n = 1;
    INSERT INTO hrd.kerusakan (id, nomor, outlet_id, pelapor, lokasi, aset, deskripsi, dibuat,
      validasi, tingkat, pelaksana, jatuh_tempo, nominal, nominal_manual, catatan_validasi, divalidasi,
      mulai, selesai, catatan_pengerjaan, revisi)
    SELECT laporan, nomor, 'HO', karyawan, 'Lainnya', aset, catatan, dibuat,
      CASE WHEN n >= 3 THEN 'Valid' END, CASE WHEN n >= 3 THEN 'Ringan' END,
      CASE WHEN n >= 3 THEN 'Sendiri' END, CASE WHEN n >= 3 THEN jatuh_tempo END,
      CASE WHEN n >= 3 THEN 0 END, n >= 3, CASE WHEN n >= 3 THEN catatan END,
      CASE WHEN n >= 3 THEN dibuat + INTERVAL '1 hour' END,
      CASE WHEN n >= 3 THEN dibuat + INTERVAL '2 hours' END,
      CASE WHEN n >= 3 THEN dibuat + INTERVAL '3 hours' END,
      CASE WHEN n >= 3 THEN catatan END, CASE WHEN n >= 3 THEN 3 ELSE 0 END
    FROM p90_rencana;
    INSERT INTO hrd.kerusakan_riwayat (laporan, waktu, aksi, catatan)
    SELECT r.laporan, r.dibuat + (a.jam * INTERVAL '1 hour'), a.aksi, r.catatan
    FROM p90_rencana r CROSS JOIN (VALUES (0, 'Lapor'), (1, 'Valid'), (2, 'Simpan draf'), (3, 'Selesai')) a(jam, aksi)
    WHERE a.jam = 0 OR r.n >= 3 ORDER BY r.n, a.jam;
    INSERT INTO hrd.log_checkpoint (id, pelaku, tanggal, jenis, outlet_id, jam_server, waktu, urutan, batas,
      status_waktu, jadwal_dikecualikan, jarak_meter, radius_meter, alasan_lokasi, penyebab_telat, keterangan)
    SELECT r.checkpoint, r.pelaku, s.tanggal, 'Tiba', s.outlet_id,
      (s.tanggal + CASE WHEN r.n = 4 THEN TIME '12:00' ELSE TIME '10:00' END) AT TIME ZONE 'Asia/Jakarta',
      (s.tanggal + CASE WHEN r.n = 4 THEN TIME '12:00' ELSE TIME '10:00' END) AT TIME ZONE 'Asia/Jakarta',
      1, TIME '11:00', CASE WHEN r.n = 4 THEN 'Telat' ELSE 'Tepat' END,
      false, CASE WHEN r.n >= 3 THEN 0 END, s.radius_meter,
      CASE WHEN r.n <= 2 THEN r.catatan ELSE '' END, CASE WHEN r.n = 4 THEN r.catatan ELSE '' END, r.aset
    FROM p90_rencana r JOIN p90_slot_isi s USING (n);
    /* SESUDAH_TULIS */
    IF NOT (SELECT lengkap AND terbuka AND pemicu AND NOT rujukan FROM p90_keadaan)
      OR (SELECT array_agg(hrd.status_maintenance(m) ORDER BY r.n)
        FROM p90_rencana r JOIN hrd.kerusakan m ON m.id = r.laporan)
          IS DISTINCT FROM ARRAY['Perlu validasi', 'Perlu validasi', 'Perlu verifikasi', 'Perlu verifikasi']
      OR (SELECT array_agg(hrd.status_checkpoint(c) ORDER BY r.n)
        FROM p90_rencana r JOIN hrd.log_checkpoint c ON c.id = r.checkpoint)
          IS DISTINCT FROM ARRAY['Perlu dicek', 'Perlu dicek', 'Tepat', 'Telat']
      OR (SELECT count(*) FROM hrd.kerusakan_riwayat h JOIN p90_rencana r ON r.laporan = h.laporan) <> 10
      OR EXISTS (TABLE p90_lonceng_aktual EXCEPT ALL TABLE p90_lonceng_diharapkan)
      OR EXISTS (TABLE p90_lonceng_diharapkan EXCEPT ALL TABLE p90_lonceng_aktual)
      OR (TABLE p90_sebelum) IS DISTINCT FROM (TABLE p90_lonceng_luar)
    THEN
      RAISE EXCEPTION USING ERRCODE = 'P9001', MESSAGE = 'P90 hasil berbeda';
    END IF;
    INSERT INTO p90_hasil VALUES ('terisi', true, 0);
  END IF;
END $$;
