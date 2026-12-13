DO $$
DECLARE e record;
BEGIN
  SELECT * INTO e FROM p90_keadaan;
  IF NOT e.pemicu OR e.rujukan OR NOT (e.kosong OR e.lengkap) THEN
    INSERT INTO p90_hasil VALUES ('tertahan', false, e.karyawan + e.maintenance + e.checkpoint + e.lonceng);
  ELSIF e.kosong THEN
    INSERT INTO p90_hasil VALUES ('sudah_kosong', true, 0);
  ELSIF NOT e.terbuka THEN
    INSERT INTO p90_hasil VALUES ('bulan_terkunci', false, e.karyawan + e.maintenance + e.checkpoint + e.lonceng);
  ELSE
    DELETE FROM hrd.pemberitahuan p USING p90_rencana r WHERE p.alamat IN (r.tautan, r.tautan_tugas);
    DELETE FROM hrd.kerusakan_riwayat h USING p90_rencana r WHERE h.laporan = r.laporan;
    DELETE FROM hrd.kerusakan m USING p90_rencana r WHERE m.id = r.laporan;
    DELETE FROM hrd.log_checkpoint c USING p90_rencana r WHERE c.id = r.checkpoint;
    DELETE FROM hrd.karyawan k USING p90_rencana r WHERE r.n = 1 AND k.id = r.karyawan;
    IF NOT (SELECT kosong FROM p90_keadaan) OR (TABLE p90_sebelum) IS DISTINCT FROM (TABLE p90_lonceng_luar)
    THEN RAISE EXCEPTION USING ERRCODE = 'P9001', MESSAGE = 'P90 hasil berbeda';
    END IF;
    INSERT INTO p90_hasil VALUES ('terhapus', true, 0);
  END IF;
END $$;
