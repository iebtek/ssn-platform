DO $$
DECLARE
  e record;
  r record;
BEGIN
  SELECT * INTO STRICT e FROM p179_keadaan;
  IF e.status<>'cek' THEN
    INSERT INTO p179_hasil SELECT * FROM p179_keadaan;
    RETURN;
  END IF;
  SELECT * INTO STRICT r FROM p179_rencana;
  INSERT INTO hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,wajib_absen,
    tanggal_tercatat,skema_manual,jenis_rekening,bank,nama_pemilik_rekening,catatan)
  VALUES (r.karyawan_id,r.outlet_id,r.nama,r.jabatan,true,true,r.bulan,'normal','bank','BANK CONTOH',r.nama,r.catatan);
  INSERT INTO hrd.karyawan_rahasia(karyawan_id,nomor_rekening)
  VALUES (r.karyawan_id,'000000000179');
  /* P179_SESUDAH_KARYAWAN */

  -- Jadwal khusus P179: satu versi untuk hari berabsen dan satu versi kosong tanggal 8 agar pola tidak berulang.
  WITH rencana AS MATERIALIZED (
    SELECT r.bulan+d.n AS tanggal,d.urut
    FROM (VALUES (0,1),(7,2)) d(n,urut)
  ), pola_contoh AS (
    SELECT string_agg(CASE WHEN EXISTS (
      SELECT FROM p179_absen x WHERE x.jenis='masuk' AND extract(isodow FROM x.tanggal)::int=i
    ) THEN '1' ELSE '0' END,'' ORDER BY i) AS pola
    FROM generate_series(1,7) i
  ), baru AS (
    INSERT INTO hrd.jadwal_outlet_versi(id,outlet_id,berlaku_mulai,alasan,peran_penyimpan)
    OVERRIDING SYSTEM VALUE
    SELECT CASE WHEN current_setting('p179.simulasi')='on'
        THEN (SELECT coalesce(max(id),0) FROM hrd.jadwal_outlet_versi)+urut
        ELSE nextval('hrd.jadwal_outlet_versi_id_seq') END,
      r.outlet_id,tanggal,r.alasan_jadwal,'owner'
    FROM rencana ORDER BY urut RETURNING id,berlaku_mulai
  )
  INSERT INTO hrd.jadwal_outlet_anggota(versi_id,posisi,karyawan_id,nama,jabatan,outlet_asal,jenis_kelamin,tampil,pola)
  SELECT b.id,1,r.karyawan_id,r.nama,r.jabatan,r.outlet_id,NULL,true,p.pola
  FROM baru b CROSS JOIN pola_contoh p
  WHERE b.berlaku_mulai=r.bulan;

  INSERT INTO hrd.absen_kejadian(id,jenis,pelaku_id,subjek_id,outlet_id,tanggal,waktu,diterima_pada,
    offline,lokasi,foto,perlu_dicek)
  SELECT x.id,x.jenis,r.karyawan_id,r.karyawan_id,r.outlet_id,x.tanggal,x.waktu,x.waktu,
    false,'dalam_radius',x.foto,false FROM p179_absen x;
  INSERT INTO hrd.p48_putusan(id,jenis,sumber,subjek,tanggal,putusan,sebab,akun,dibuat)
  SELECT md5('P179:putusan:hari:' || x.tanggal)::uuid,'hari','crew',r.karyawan_id,x.tanggal,'sah','{}',md5('P179:pelaku')::uuid,
    TIMESTAMPTZ '2026-12-28 12:01+07' FROM (SELECT DISTINCT tanggal FROM p179_absen) x;
  INSERT INTO hrd.p54_penyesuaian(bulan,karyawan_id,reward_checkpoint,bonus,selisih_stok,potongan_lain,catatan,revisi)
  VALUES (r.bulan,r.karyawan_id,0,r.bonus,0,0,r.catatan,1);

  SELECT * INTO STRICT e FROM p179_keadaan;
  IF e.status<>'sudah_lengkap' THEN
    RAISE EXCEPTION USING ERRCODE='P1791', MESSAGE='P179 hasil berbeda';
  END IF;
  INSERT INTO p179_hasil SELECT * FROM p179_keadaan;
  UPDATE p179_hasil SET status='terisi';
END $$;
