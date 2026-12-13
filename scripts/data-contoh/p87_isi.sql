DO $$
DECLARE
  e p87_keamanan;
  alasan text;
  jumlah bigint;
  sebelum jsonb;
BEGIN
  SELECT * INTO STRICT e FROM p87_keamanan;
  alasan := pg_temp.p87_alasan(e, true);
  IF alasan IS NULL AND e.keadaan = 'lengkap' THEN
    PERFORM 1 FROM hrd.karyawan k JOIN p87_rencana r ON r.karyawan_id = k.id FOR UPDATE OF k;
    PERFORM 1 FROM hrd.pengajuan a JOIN p87_rencana r ON r.pengajuan_id = a.id FOR UPDATE OF a;
    IF pg_temp.p87_referensi_fk() THEN alasan := 'rujukan_asing'; END IF;
  END IF;
  IF alasan IS NOT NULL THEN
    INSERT INTO p87_hasil VALUES (alasan, false, e.karyawan + e.pengajuan);
    RETURN;
  END IF;
  IF e.keadaan = 'lengkap' THEN
    INSERT INTO p87_hasil VALUES ('sudah_lengkap', true, 0);
    RETURN;
  END IF;

  sebelum := pg_temp.p87_dampak();

  INSERT INTO hrd.karyawan (id, outlet_id, nama_lengkap, jabatan, tampil_di_web, wajib_absen, pilihan_pendaftar)
    SELECT karyawan_id, outlet_id, nama, 'Staff', false, false, pilihan_pendaftar FROM p87_rencana;
  GET DIAGNOSTICS jumlah = ROW_COUNT;
  IF jumlah <> 2 THEN RAISE EXCEPTION 'P87_ROLLBACK'; END IF;

  INSERT INTO hrd.pengajuan (id, nomor, jenis, rincian, pengaju, outlet_id, tanggal, kelompok, sebab, alasan, status)
    SELECT pengajuan_id, nomor, 'izin', 'tidak_masuk', karyawan_id, outlet_id, tanggal, kelompok, 'pribadi', r.alasan, 'Menunggu HRD'
    FROM p87_rencana r;
  GET DIAGNOSTICS jumlah = ROW_COUNT;
  IF jumlah <> 2 THEN RAISE EXCEPTION 'P87_ROLLBACK'; END IF;

  PERFORM pg_temp.p87_jaga_dampak(sebelum, 2);
  SELECT * INTO STRICT e FROM p87_keamanan;
  IF e.keadaan <> 'lengkap' OR e.menunggu <> 2 OR pg_temp.p87_alasan(e, true) IS NOT NULL
    OR pg_temp.p87_referensi_fk() THEN
    RAISE EXCEPTION 'P87_ROLLBACK';
  END IF;
  INSERT INTO p87_hasil VALUES ('terisi', true, 0);
END
$$;
