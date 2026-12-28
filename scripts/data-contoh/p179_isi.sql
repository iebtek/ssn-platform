DO $$
DECLARE
  e record;
  r record;
  versi_lama bigint;
  versi_baru bigint;
BEGIN
  SELECT * INTO STRICT e FROM p179_keadaan;
  IF e.status='sudah_lengkap' THEN
    INSERT INTO p179_hasil VALUES (e.status,e.aman,e.karyawan,e.jadwal,e.absen,e.putusan,e.penyesuaian,
      e.rekening,e.tarif_umum,e.denda,e.jam_kerja,e.periode_terbuka,e.rekap_sebelum,e.rekap_sesudah,
      e.karyawan_lama_terdampak,e.tertahan,e.jadwal_bisa_dihapus);
    RETURN;
  END IF;
  IF NOT e.aman THEN
    INSERT INTO p179_hasil VALUES (e.status,e.aman,e.karyawan,e.jadwal,e.absen,e.putusan,e.penyesuaian,
      e.rekening,e.tarif_umum,e.denda,e.jam_kerja,e.periode_terbuka,e.rekap_sebelum,e.rekap_sesudah,
      e.karyawan_lama_terdampak,e.tertahan,e.jadwal_bisa_dihapus);
    RETURN;
  END IF;

  SELECT * INTO STRICT r FROM p179_rencana;
  SELECT hrd.jadwal_versi_pada(r.outlet_id,r.bulan) INTO versi_lama;
  INSERT INTO hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,wajib_absen,
    tanggal_tercatat,jenis_rekening,bank,nama_pemilik_rekening,catatan)
  VALUES (r.karyawan_id,r.outlet_id,r.nama,r.jabatan,true,true,r.bulan,'bank','BANK CONTOH',r.nama,r.catatan);
  INSERT INTO hrd.karyawan_rahasia(karyawan_id,nomor_rekening)
  VALUES (r.karyawan_id,'000000000179');
  /* P179_SESUDAH_KARYAWAN */

  INSERT INTO hrd.jadwal_outlet_versi(outlet_id,berlaku_mulai,alasan,peran_penyimpan)
  VALUES (r.outlet_id,r.bulan,r.alasan_jadwal,'owner') RETURNING id INTO versi_baru;
  INSERT INTO hrd.jadwal_outlet_anggota(versi_id,posisi,karyawan_id,nama,jabatan,outlet_asal,jenis_kelamin,tampil,pola)
  SELECT versi_baru,a.posisi,a.karyawan_id,a.nama,a.jabatan,a.outlet_asal,a.jenis_kelamin,a.tampil,a.pola
  FROM hrd.jadwal_outlet_anggota a WHERE a.versi_id=versi_lama;
  INSERT INTO hrd.jadwal_outlet_anggota(versi_id,posisi,karyawan_id,nama,jabatan,outlet_asal,tampil,pola)
  VALUES (versi_baru,coalesce((SELECT max(posisi)+1 FROM hrd.jadwal_outlet_anggota WHERE versi_id=versi_baru),1),
    r.karyawan_id,r.nama,r.jabatan,r.outlet_id,true,'1111111');

  INSERT INTO hrd.absen_kejadian(id,jenis,pelaku_id,subjek_id,outlet_id,tanggal,waktu,diterima_pada,
    offline,lokasi,foto,perlu_dicek)
  SELECT x.id,x.jenis,r.karyawan_id,r.karyawan_id,r.outlet_id,x.tanggal,x.waktu,x.waktu,
    false,'dalam_radius',x.foto,false FROM p179_absen x;
  INSERT INTO hrd.p48_putusan(jenis,sumber,subjek,tanggal,putusan,atribut,bukti,sebab,akun,dibuat)
  SELECT 'foto','crew',r.karyawan_id,x.tanggal,'ok','{}',
    ARRAY[(SELECT id FROM p179_absen WHERE tanggal=x.tanggal AND jenis='masuk'),
      (SELECT id FROM p179_absen WHERE tanggal=x.tanggal AND jenis='pulang')],'{}',
    md5('P179:pelaku')::uuid,TIMESTAMPTZ '2026-12-28 12:00+07'
  FROM (SELECT DISTINCT tanggal FROM p179_absen) x;
  INSERT INTO hrd.p48_putusan(jenis,sumber,subjek,tanggal,putusan,sebab,akun,dibuat)
  SELECT 'hari','crew',r.karyawan_id,x.tanggal,'sah','{}',md5('P179:pelaku')::uuid,
    TIMESTAMPTZ '2026-12-28 12:01+07' FROM (SELECT DISTINCT tanggal FROM p179_absen) x;
  INSERT INTO hrd.p54_penyesuaian(bulan,karyawan_id,reward_checkpoint,bonus,selisih_stok,potongan_lain,catatan,revisi)
  VALUES (r.bulan,r.karyawan_id,0,r.bonus,0,0,r.catatan,1);

  SELECT * INTO STRICT e FROM p179_keadaan;
  IF e.status<>'sudah_lengkap' OR e.rekap_sesudah<>e.rekap_sebelum+1 THEN
    RAISE EXCEPTION USING ERRCODE='P1791', MESSAGE='P179 hasil berbeda';
  END IF;
  INSERT INTO p179_hasil SELECT 'terisi',e.aman,e.karyawan,e.jadwal,e.absen,e.putusan,e.penyesuaian,
    e.rekening,e.tarif_umum,e.denda,e.jam_kerja,e.periode_terbuka,e.rekap_sebelum,e.rekap_sesudah,
    e.karyawan_lama_terdampak,e.tertahan,e.jadwal_bisa_dihapus;
END $$;
