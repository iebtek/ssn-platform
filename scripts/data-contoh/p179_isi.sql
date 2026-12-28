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

  -- Versi libur tanggal 6 dan pemulihan roster tanggal 8 mencegah pola contoh berulang.
  WITH rencana AS MATERIALIZED (
    SELECT r.bulan+d.n AS tanggal,hrd.jadwal_versi_pada(r.outlet_id,r.bulan+d.n) AS sumber,d.n
    FROM generate_series(0,7) d(n)
  ), baru AS (
    INSERT INTO hrd.jadwal_outlet_versi(id,outlet_id,berlaku_mulai,alasan,peran_penyimpan)
    OVERRIDING SYSTEM VALUE
    SELECT CASE WHEN current_setting('p179.simulasi')='on'
        THEN (SELECT coalesce(max(id),0) FROM hrd.jadwal_outlet_versi)+n+1
        ELSE nextval('hrd.jadwal_outlet_versi_id_seq') END,
      r.outlet_id,tanggal,r.alasan_jadwal,'owner'
    FROM rencana ORDER BY n RETURNING id,berlaku_mulai
  )
  INSERT INTO hrd.jadwal_outlet_anggota(versi_id,posisi,karyawan_id,nama,jabatan,outlet_asal,jenis_kelamin,tampil,pola)
  SELECT b.id,a.posisi,a.karyawan_id,a.nama,a.jabatan,a.outlet_asal,a.jenis_kelamin,a.tampil,a.pola
  FROM baru b JOIN rencana t ON t.tanggal=b.berlaku_mulai
  JOIN hrd.jadwal_outlet_anggota a ON a.versi_id=t.sumber
  UNION ALL
  SELECT b.id,coalesce((SELECT max(a.posisi) FROM hrd.jadwal_outlet_anggota a WHERE a.versi_id=t.sumber),0)+1,
    r.karyawan_id,r.nama,r.jabatan,r.outlet_id,NULL,true,x.pola
  FROM baru b JOIN rencana t ON t.tanggal=b.berlaku_mulai
  JOIN p179_absen x ON x.tanggal=t.tanggal AND x.jenis='masuk';

  INSERT INTO hrd.absen_kejadian(id,jenis,pelaku_id,subjek_id,outlet_id,tanggal,waktu,diterima_pada,
    offline,lokasi,foto,perlu_dicek)
  SELECT x.id,x.jenis,r.karyawan_id,r.karyawan_id,r.outlet_id,x.tanggal,x.waktu,x.waktu,
    false,'dalam_radius',x.foto,false FROM p179_absen x;
  INSERT INTO hrd.p48_putusan(id,jenis,sumber,subjek,tanggal,putusan,atribut,bukti,sebab,akun,dibuat)
  SELECT md5('P179:putusan:foto:' || x.tanggal)::uuid,'foto','crew',r.karyawan_id,x.tanggal,'ok','{}',
    ARRAY[(SELECT id FROM p179_absen WHERE tanggal=x.tanggal AND jenis='masuk'),
      (SELECT id FROM p179_absen WHERE tanggal=x.tanggal AND jenis='pulang')],'{}',
    md5('P179:pelaku')::uuid,TIMESTAMPTZ '2026-12-28 12:00+07'
  FROM (SELECT DISTINCT tanggal FROM p179_absen) x;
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
