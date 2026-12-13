DO $$
BEGIN
  PERFORM hrd.p54_periode_terbuka(date '2026-11-01');
  PERFORM hrd.p54_periode_terbuka(date '2026-12-01');
  PERFORM pg_advisory_xact_lock(4900,hashtext(o.id))
  FROM hrd.outlet o WHERE o.id IN ('00','01','02','03','04','05') ORDER BY o.id;
END $$;

CREATE TEMP TABLE p83_roster ON COMMIT DROP AS
WITH /* RENCANA */ SELECT * FROM anggota;
CREATE TEMP TABLE p83_jam ON COMMIT DROP AS
WITH /* RENCANA */ SELECT * FROM absen;
CREATE TEMP TABLE p83_foto ON COMMIT DROP AS
WITH /* RENCANA */ SELECT * FROM foto;
CREATE TEMP TABLE p83_pengajuan ON COMMIT DROP AS
WITH /* RENCANA */ SELECT * FROM pengajuan;

DO $$
BEGIN
  IF EXISTS (
    SELECT FROM p83_foto f WHERE NOT EXISTS (
      SELECT FROM storage.objects o WHERE (o.bucket_id,o.name)=('hrd-absensi',f.jalur)
    )
  ) THEN
    RAISE EXCEPTION USING ERRCODE='P0001', MESSAGE='Foto contoh belum tersedia.';
  END IF;
END $$;

/* SEBELUM */

INSERT INTO hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,wajib_absen,tanggal_tercatat)
SELECT orang,outlet_id,'Karyawan contoh '||lpad(nomor::text,2,'0'),jabatan,true,true,date '2026-11-01'
FROM p83_roster ON CONFLICT (id) DO NOTHING;

WITH versi_baru AS (
  INSERT INTO hrd.jadwal_outlet_versi(id,outlet_id,berlaku_mulai,alasan,peran_penyimpan)
  OVERRIDING SYSTEM VALUE
  SELECT DISTINCT versi,id,date '2026-11-01','[P83] Jadwal contoh','owner' FROM p83_roster
  WHERE hrd.jadwal_versi_pada(id,date '2026-11-01') IS NULL
  ON CONFLICT (id) DO NOTHING RETURNING id
)
INSERT INTO hrd.jadwal_outlet_anggota(versi_id,posisi,karyawan_id,nama,jabatan,outlet_asal,tampil,pola)
SELECT v.id,row_number() OVER (PARTITION BY v.id ORDER BY r.nomor),r.orang,k.nama_lengkap,
  k.jabatan,k.outlet_id,hrd.jadwal_karyawan_aktif(k,date '2026-11-01'),'1111110'
FROM versi_baru v JOIN p83_roster r ON v.id=r.versi JOIN hrd.karyawan k ON k.id=r.orang;

INSERT INTO hrd.absen_kejadian(id,jenis,pelaku_id,subjek_id,outlet_id,tanggal,waktu,diterima_pada,
  offline,lokasi,foto,perlu_dicek)
SELECT a.id,a.jenis,a.orang,a.orang,a.outlet_id,a.tanggal,a.waktu,a.waktu,false,
  'dalam_radius',f.jalur,false FROM p83_jam a JOIN p83_foto f USING (id)
ON CONFLICT DO NOTHING;

INSERT INTO hrd.pengajuan(id,nomor,jenis,rincian,pengaju,outlet_id,tanggal,kelompok,sebab,alasan,status,dibuat,diperiksa)
SELECT id,'P83-'||id,jenis,rincian,orang,outlet_id,tanggal,id,sebab,'Data contoh P83',status,
  tanggal+time '22:00',CASE WHEN status='Disetujui' THEN tanggal+time '22:15' END
FROM p83_pengajuan ON CONFLICT DO NOTHING;

/* SESUDAH */
