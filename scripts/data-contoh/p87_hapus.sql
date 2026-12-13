DO $$
DECLARE
  e p87_keamanan;
  alasan text;
  jumlah bigint;
  sebelum jsonb;
BEGIN
  SELECT * INTO STRICT e FROM p87_keamanan;
  alasan := pg_temp.p87_alasan(e, false);
  IF alasan IS NULL AND e.keadaan = 'lengkap' THEN
    IF e.menunggu <> 2 THEN
      alasan := 'ada_putusan';
    ELSE
      PERFORM 1 FROM hrd.karyawan k JOIN p87_rencana r ON r.karyawan_id = k.id FOR UPDATE OF k;
      PERFORM 1 FROM hrd.pengajuan a JOIN p87_rencana r ON r.pengajuan_id = a.id FOR UPDATE OF a;
      IF pg_temp.p87_referensi_fk() THEN alasan := 'rujukan_asing'; END IF;
    END IF;
  END IF;
  IF alasan IS NOT NULL THEN
    INSERT INTO p87_hasil VALUES (alasan, false, e.karyawan + e.pengajuan);
    RETURN;
  END IF;
  IF e.keadaan = 'kosong' THEN
    INSERT INTO p87_hasil VALUES ('sudah_kosong', true, 0);
    RETURN;
  END IF;

  sebelum := pg_temp.p87_dampak();
  DELETE FROM hrd.pengajuan a USING p87_rencana r WHERE a.id = r.pengajuan_id;
  GET DIAGNOSTICS jumlah = ROW_COUNT;
  IF jumlah <> 2 THEN RAISE EXCEPTION 'P87_ROLLBACK'; END IF;

  DELETE FROM hrd.karyawan k USING p87_rencana r WHERE k.id = r.karyawan_id;
  GET DIAGNOSTICS jumlah = ROW_COUNT;
  IF jumlah <> 2 THEN RAISE EXCEPTION 'P87_ROLLBACK'; END IF;

  PERFORM pg_temp.p87_jaga_dampak(sebelum, -2);
  SELECT * INTO STRICT e FROM p87_keamanan;
  IF e.keadaan <> 'kosong' OR pg_temp.p87_alasan(e, false) IS NOT NULL THEN
    RAISE EXCEPTION 'P87_ROLLBACK';
  END IF;
  INSERT INTO p87_hasil VALUES ('terhapus', true, 0);
END
$$;
