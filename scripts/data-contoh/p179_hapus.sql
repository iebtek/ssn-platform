DO $$
DECLARE
  e p179_keadaan;
  r p179_rencana;
BEGIN
  SELECT * INTO STRICT e FROM p179_keadaan;
  SELECT * INTO STRICT r FROM p179_rencana;
  INSERT INTO p179_hasil SELECT * FROM p179_keadaan;

  IF e.karyawan=0 AND e.jadwal=0 AND e.absen=0 AND e.putusan=0 AND e.penyesuaian=0
     AND e.tertahan=0 AND e.jadwal_tertahan=0 AND e.status<>'benturan' THEN
    UPDATE p179_hasil SET status='sudah_kosong',aman=true,alasan='';
  ELSIF NOT e.periode_terbuka OR e.tertahan>0 OR NOT e.jadwal_bisa_dihapus THEN
    UPDATE p179_hasil SET status='tertahan',aman=false,alasan=CASE
      WHEN NOT e.periode_terbuka THEN 'periode_ditutup'
      WHEN e.tertahan>0 THEN e.alasan ELSE 'jadwal_berubah' END;
  ELSIF e.status='benturan' THEN
    UPDATE p179_hasil SET alasan='benturan';
  ELSE
    BEGIN
      DELETE FROM hrd.p54_penyesuaian n WHERE (n.bulan,n.karyawan_id,n.catatan)=(r.bulan,r.karyawan_id,r.catatan);
      DELETE FROM hrd.p48_putusan p WHERE p.id IN (
        SELECT md5('P179:putusan:hari:' || tanggal)::uuid FROM p179_absen
      ) AND p.subjek=r.karyawan_id AND p.jenis='hari' AND p.akun=md5('P179:pelaku')::uuid;
      DELETE FROM hrd.absen_kejadian a USING p179_absen x
        WHERE a.id=x.id AND a.subjek_id=r.karyawan_id AND a.foto=x.foto;
      DELETE FROM hrd.jadwal_outlet_anggota a USING hrd.jadwal_outlet_versi v
        WHERE a.versi_id=v.id AND v.outlet_id=r.outlet_id AND v.berlaku_mulai IN (r.bulan,r.bulan+7)
          AND v.alasan=r.alasan_jadwal;
      DELETE FROM hrd.jadwal_outlet_versi v WHERE v.outlet_id=r.outlet_id
        AND v.berlaku_mulai IN (r.bulan,r.bulan+7) AND v.alasan=r.alasan_jadwal;
      DELETE FROM hrd.karyawan_rahasia s WHERE s.karyawan_id=r.karyawan_id;
      DELETE FROM hrd.karyawan k WHERE k.id=r.karyawan_id AND k.catatan=r.catatan;
      IF EXISTS (SELECT FROM hrd.karyawan k WHERE k.id=r.karyawan_id) THEN
        RAISE EXCEPTION USING ERRCODE='P1792', MESSAGE='P179 data berubah';
      END IF;
      UPDATE p179_hasil SET status='terhapus',aman=true,alasan='',karyawan=0,jadwal=0,
        absen=0,putusan=0,penyesuaian=0,rekening=false,jadwal_bisa_dihapus=true,jadwal_tertahan=0;
    EXCEPTION WHEN foreign_key_violation THEN
      UPDATE p179_hasil SET status='tertahan',aman=false,alasan='rujukan_asing',tertahan=1;
    END;
  END IF;
END $$;
