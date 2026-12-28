DO $$
DECLARE
  e record;
BEGIN
  SELECT * INTO STRICT e FROM p179_keadaan;
  IF e.karyawan=0 AND e.jadwal=0 AND e.absen=0 AND e.putusan=0 AND e.penyesuaian=0 THEN
    INSERT INTO p179_hasil SELECT 'sudah_kosong',e.aman,e.karyawan,e.jadwal,e.absen,e.putusan,e.penyesuaian,
      e.rekening,e.tarif_umum,e.denda,e.jam_kerja,e.periode_terbuka,e.rekap_sebelum,e.rekap_sesudah,
      e.karyawan_lama_terdampak,e.tertahan,e.alasan,e.jadwal_bisa_dihapus;
    RETURN;
  END IF;
  IF NOT e.periode_terbuka OR e.tertahan>0 OR NOT e.jadwal_bisa_dihapus THEN
    INSERT INTO p179_hasil SELECT 'tertahan',e.aman,e.karyawan,e.jadwal,e.absen,e.putusan,e.penyesuaian,
      e.rekening,e.tarif_umum,e.denda,e.jam_kerja,e.periode_terbuka,e.rekap_sebelum,e.rekap_sesudah,
      e.karyawan_lama_terdampak,e.tertahan,e.alasan,e.jadwal_bisa_dihapus;
    RETURN;
  END IF;
  IF e.status='benturan' THEN
    INSERT INTO p179_hasil VALUES (e.status,e.aman,e.karyawan,e.jadwal,e.absen,e.putusan,e.penyesuaian,
      e.rekening,e.tarif_umum,e.denda,e.jam_kerja,e.periode_terbuka,e.rekap_sebelum,e.rekap_sesudah,
      e.karyawan_lama_terdampak,e.tertahan,e.alasan,e.jadwal_bisa_dihapus);
    RETURN;
  END IF;

  DELETE FROM hrd.p54_penyesuaian WHERE bulan=DATE '2026-12-01' AND karyawan_id='P179-01';
  DELETE FROM hrd.p48_putusan WHERE subjek='P179-01';
  DELETE FROM hrd.absen_kejadian WHERE subjek_id='P179-01';
  DELETE FROM hrd.jadwal_outlet_anggota a USING hrd.jadwal_outlet_versi v
    WHERE a.versi_id=v.id AND v.outlet_id='01' AND v.berlaku_mulai BETWEEN DATE '2026-12-01' AND DATE '2026-12-08'
      AND v.alasan='[P179] Jadwal contoh';
  DELETE FROM hrd.jadwal_outlet_versi
    WHERE outlet_id='01' AND berlaku_mulai BETWEEN DATE '2026-12-01' AND DATE '2026-12-08' AND alasan='[P179] Jadwal contoh';
  DELETE FROM hrd.karyawan_rahasia WHERE karyawan_id='P179-01';
  DELETE FROM hrd.karyawan WHERE id='P179-01' AND catatan='CONTOH P179';
  IF EXISTS (SELECT FROM hrd.karyawan WHERE id='P179-01') THEN
    RAISE EXCEPTION USING ERRCODE='P1792', MESSAGE='P179 data berubah';
  END IF;
  INSERT INTO p179_hasil VALUES ('terhapus',true,0,0,0,0,0,false,e.tarif_umum,e.denda,e.jam_kerja,
    e.periode_terbuka,e.rekap_sebelum,e.rekap_sebelum,0,0,'',true);
END $$;
