DO $$
BEGIN
  PERFORM pg_advisory_xact_lock(152612150056); -- Kunci yang dipakai hrd.berkah_kunci().
  PERFORM hrd.p48_kunci_periode(date '2026-11-01');
  PERFORM hrd.p48_kunci_periode(date '2026-12-01');
  PERFORM pg_advisory_xact_lock(4900,hashtext(o.id))
  FROM hrd.outlet o WHERE o.id IN ('00','01','02','03','04','05') ORDER BY o.id;
END $$;

CREATE TEMP TABLE p83_orang ON COMMIT DROP AS
WITH /* RENCANA */ SELECT k.id FROM hrd.karyawan k JOIN roster r ON r.orang=k.id WHERE k.akun_id IS NULL;
CREATE TEMP TABLE p83_terkunci ON COMMIT DROP AS
SELECT p.id,b.bulan
FROM p83_orang p CROSS JOIN (VALUES (date '2026-11-01'),(date '2026-12-01')) b(bulan)
WHERE hrd.riwayat_periode_tertutup(b.bulan)
  OR EXISTS (SELECT FROM hrd.p54_slip_resmi s WHERE (s.bulan,s.karyawan_id)=(b.bulan,p.id))
  OR EXISTS (SELECT FROM hrd.p54_transfer_resmi s WHERE (s.bulan,s.karyawan_id)=(b.bulan,p.id))
  OR EXISTS (SELECT FROM hrd.p54_tf1_beku s WHERE (s.bulan,s.karyawan_id)=(b.bulan,p.id))
  OR EXISTS (SELECT FROM hrd.p57_transfer s WHERE (s.bulan,s.karyawan_id)=(b.bulan,p.id));

CREATE TEMP TABLE p83_hapus ON COMMIT DROP AS
SELECT 'absen'::text AS jenis,a.id::text
FROM hrd.absen_kejadian a JOIN p83_orang p ON p.id=a.subjek_id
WHERE a.tanggal BETWEEN '2026-11-01' AND '2026-12-12'
  AND a.id=md5('P83:absen:'||a.subjek_id||':'||a.tanggal||':'||a.jenis)::uuid
UNION ALL
SELECT 'pengajuan',a.id::text FROM hrd.pengajuan a JOIN p83_orang p ON p.id=a.pengaju
WHERE a.tanggal BETWEEN '2026-11-01' AND '2026-12-12'
  AND a.id=md5('P83:pengajuan:'||a.pengaju||':'||a.tanggal||':'||a.rincian)::uuid
UNION ALL
SELECT 'p48_putusan',r.id::text FROM hrd.p48_putusan r JOIN p83_orang p ON p.id=r.subjek
WHERE r.sumber='crew' AND r.tanggal BETWEEN '2026-11-01' AND '2026-12-12'
UNION ALL
SELECT 'jadwal',v.id::text FROM hrd.jadwal_outlet_versi v
WHERE v.id BETWEEN -830005 AND -830000 AND v.alasan='[P83] Jadwal contoh' AND v.berlaku_mulai=date '2026-11-01'
UNION ALL
SELECT 'karyawan',id FROM p83_orang
UNION ALL
SELECT 'berkah_hasil',h.id::text FROM hrd.berkah_hasil h JOIN p83_orang p ON p.id=h.karyawan_id
UNION ALL
SELECT 'berkah_review',r.id::text FROM hrd.berkah_review r
JOIN hrd.berkah_hasil h ON h.id=r.hasil_id JOIN p83_orang p ON p.id=h.karyawan_id;

CREATE TEMP TABLE p83_berkah_hapus ON COMMIT DROP AS
SELECT h.id FROM hrd.berkah_hasil h JOIN p83_orang p ON p.id=h.karyawan_id
WHERE h.dibayar_pada IS NULL
  AND NOT EXISTS (SELECT FROM hrd.p57_transfer t WHERE t.voucher_id=h.id)
  AND NOT EXISTS (SELECT FROM hrd.p57_salin_rekening t WHERE t.voucher_id=h.id)
FOR UPDATE OF h;

DELETE FROM hrd.berkah_review r USING p83_berkah_hapus h WHERE r.hasil_id=h.id;
DELETE FROM hrd.berkah_hasil r USING p83_berkah_hapus h WHERE r.id=h.id;

INSERT INTO p83_hapus(jenis,id)
SELECT 'pengajuan_riwayat',r.id::text
FROM hrd.pengajuan_riwayat r JOIN p83_hapus h ON h.jenis='pengajuan' AND h.id=r.pengajuan_id::text;

CREATE TEMP TABLE p83_pengajuan_hapus ON COMMIT DROP AS
SELECT a.id FROM hrd.pengajuan a JOIN p83_hapus h ON h.jenis='pengajuan' AND h.id=a.id::text
WHERE NOT EXISTS (SELECT FROM p83_terkunci t WHERE (t.id,t.bulan)=(a.pengaju,hrd.p54_bulan(a.tanggal)))
  AND NOT EXISTS (SELECT FROM hrd.pengajuan_bukti r WHERE r.pengajuan_id=a.id)
  AND NOT EXISTS (SELECT FROM hrd.pengajuan_kompensasi r WHERE r.id=a.id)
FOR UPDATE OF a;

DELETE FROM hrd.pengajuan_riwayat r USING p83_pengajuan_hapus h WHERE r.pengajuan_id=h.id;
DELETE FROM hrd.pengajuan a USING p83_pengajuan_hapus h WHERE a.id=h.id;

DELETE FROM hrd.p48_putusan r USING p83_hapus h
WHERE h.jenis='p48_putusan' AND h.id=r.id::text
  AND NOT EXISTS (SELECT FROM p83_terkunci t WHERE (t.id,t.bulan)=(r.subjek,hrd.p54_bulan(r.tanggal)));

DELETE FROM hrd.absen_kejadian a USING p83_hapus h
WHERE h.jenis='absen' AND h.id=a.id::text
  AND NOT EXISTS (SELECT FROM p83_terkunci t WHERE (t.id,t.bulan)=(a.subjek_id,hrd.p54_bulan(a.tanggal)))
  AND NOT EXISTS (SELECT FROM hrd.p48_putusan p WHERE a.id=ANY(p.bukti)
    OR (p.sumber='crew' AND (p.subjek,p.tanggal)=(a.subjek_id,a.tanggal)));

WITH boleh AS MATERIALIZED (
  SELECT h.id::bigint AS id FROM p83_hapus h WHERE h.jenis='jadwal'
    AND NOT EXISTS (SELECT FROM hrd.p54_periode_tutup t
      WHERE t.bulan IN ('2026-11-01','2026-12-01')
        AND hrd.jadwal_versi_pada((SELECT v.outlet_id FROM hrd.jadwal_outlet_versi v WHERE v.id=h.id::bigint),
          greatest(t.bulan,date '2026-11-01'))=h.id::bigint)
    AND NOT EXISTS (
      SELECT FROM hrd.jadwal_outlet_anggota a WHERE a.versi_id=h.id::bigint
        AND (NOT EXISTS (SELECT FROM p83_orang p WHERE p.id=a.karyawan_id)
          OR EXISTS (SELECT FROM p83_terkunci t WHERE t.id=a.karyawan_id))
    )
), anggota AS (
  DELETE FROM hrd.jadwal_outlet_anggota a USING boleh b WHERE a.versi_id=b.id RETURNING a.versi_id
)
DELETE FROM hrd.jadwal_outlet_versi v USING boleh b WHERE v.id=b.id;

DO $$
DECLARE
  p record;
BEGIN
  FOR p IN SELECT id FROM p83_orang WHERE NOT EXISTS (SELECT FROM p83_terkunci t WHERE t.id=p83_orang.id)
  LOOP
    IF NOT EXISTS (SELECT FROM hrd.jadwal_outlet_anggota a WHERE a.karyawan_id=p.id)
      AND NOT EXISTS (SELECT FROM hrd.karyawan_rahasia r WHERE r.karyawan_id=p.id)
      AND NOT EXISTS (SELECT FROM hrd.p48_putusan r WHERE r.sumber='crew' AND r.subjek=p.id)
      AND NOT EXISTS (SELECT FROM hrd.karyawan k WHERE k.menggantikan_id=p.id)
      AND NOT EXISTS (SELECT FROM hrd.pengajuan_data a WHERE a.karyawan_id=p.id)
      AND NOT EXISTS (SELECT FROM hrd.impor_foto_lama r WHERE r.karyawan_id=p.id)
    THEN
      BEGIN
        DELETE FROM hrd.karyawan k WHERE k.id=p.id AND k.akun_id IS NULL;
      EXCEPTION WHEN foreign_key_violation THEN
        NULL;
      END;
    END IF;
  END LOOP;
END $$;

WITH sisa AS (
  SELECT h.jenis,CASE h.jenis
    WHEN 'absen' THEN EXISTS (SELECT FROM hrd.absen_kejadian a WHERE a.id=h.id::uuid)
    WHEN 'pengajuan' THEN EXISTS (SELECT FROM hrd.pengajuan a WHERE a.id=h.id::uuid)
    WHEN 'pengajuan_riwayat' THEN EXISTS (SELECT FROM hrd.pengajuan_riwayat a WHERE a.id=h.id::bigint)
    WHEN 'p48_putusan' THEN EXISTS (SELECT FROM hrd.p48_putusan a WHERE a.id=h.id::uuid)
    WHEN 'jadwal' THEN EXISTS (SELECT FROM hrd.jadwal_outlet_versi a WHERE a.id=h.id::bigint)
    WHEN 'berkah_hasil' THEN EXISTS (SELECT FROM hrd.berkah_hasil a WHERE a.id=h.id::bigint)
    WHEN 'berkah_review' THEN EXISTS (SELECT FROM hrd.berkah_review a WHERE a.id=h.id::bigint)
    ELSE EXISTS (SELECT FROM hrd.karyawan a WHERE a.id=h.id) END AS terkunci
  FROM p83_hapus h
), jumlah AS (
  SELECT j.jenis,count(*) FILTER (WHERE s.terkunci) AS dipertahankan,
    count(*) FILTER (WHERE NOT s.terkunci) AS dihapus
  FROM (VALUES ('absen'),('pengajuan'),('pengajuan_riwayat'),('p48_putusan'),
    ('jadwal'),('karyawan'),('berkah_hasil'),('berkah_review')) j(jenis) LEFT JOIN sisa s USING (jenis)
  GROUP BY j.jenis
)
SELECT json_build_object('hapus',json_object_agg(jenis,json_build_object(
  'dihapus',dihapus,'dipertahankan',dipertahankan))) FROM jumlah;
