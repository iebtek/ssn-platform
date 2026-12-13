WITH rencana AS (SELECT * FROM p87_rencana),
karyawan AS (
  SELECT k.id,
    coalesce(jsonb_strip_nulls(to_jsonb(k) - 'dibuat_pada') = jsonb_build_object(
      'id', r.karyawan_id, 'nama_lengkap', r.nama, 'outlet_id', r.outlet_id,
      'pilihan_pendaftar', r.pilihan_pendaftar, 'jabatan', 'Staff',
      'tampil_di_web', false, 'wajib_absen', false
    ), false) AS cocok,
    k.akun_id IS NOT NULL AS tertaut
  FROM hrd.karyawan k LEFT JOIN rencana r ON r.karyawan_id = k.id
  WHERE upper(k.id) LIKE 'P87-%' OR upper(btrim(k.nama_lengkap)) LIKE 'CONTOH P87%'
     OR k.pilihan_pendaftar IN (SELECT pilihan_pendaftar FROM rencana)
),
pengajuan AS (
  SELECT a.id, a.status,
    coalesce(jsonb_strip_nulls(to_jsonb(a) - ARRAY['dibuat','status','pemeriksa','diperiksa','catatan'])
      = jsonb_build_object('id', r.pengajuan_id, 'nomor', r.nomor, 'jenis', 'izin', 'rincian', 'tidak_masuk',
      'pengaju', r.karyawan_id, 'outlet_id', r.outlet_id, 'tanggal', r.tanggal,
      'kelompok', r.kelompok, 'sebab', 'pribadi', 'alasan', r.alasan, 'banding_tf2', false)
      AND CASE a.status
        WHEN 'Menunggu HRD' THEN a.pemeriksa IS NULL AND a.diperiksa IS NULL AND a.catatan IS NULL
          AND NOT EXISTS (SELECT FROM hrd.pengajuan_riwayat h WHERE h.pengajuan_id = a.id)
        WHEN 'Disetujui' THEN h.jumlah = 1 AND h.putusan = 1
        WHEN 'Ditolak' THEN h.jumlah = 1 AND h.putusan = 1 AND nullif(btrim(a.catatan), '') IS NOT NULL
        ELSE false
      END, false) AS cocok
  FROM hrd.pengajuan a LEFT JOIN rencana r ON r.pengajuan_id = a.id
  CROSS JOIN LATERAL (
    SELECT count(*) AS jumlah,
      count(*) FILTER (WHERE aksi = a.status AND pelaku = a.pemeriksa AND waktu = a.diperiksa) AS putusan
    FROM hrd.pengajuan_riwayat WHERE pengajuan_id = a.id
  ) h
  WHERE r.pengajuan_id IS NOT NULL OR upper(btrim(a.nomor)) LIKE 'CONTOH P87%'
     OR a.kelompok IN (SELECT kelompok FROM rencana)
     OR a.pengaju IN (SELECT id FROM karyawan)
),
ringkasan AS (
  SELECT
    (SELECT count(*) FROM karyawan) AS karyawan,
    (SELECT count(*) FROM pengajuan) AS pengajuan,
    (SELECT count(*) FROM pengajuan WHERE status = 'Menunggu HRD') AS menunggu,
    (SELECT count(*) FROM karyawan WHERE cocok) + (SELECT count(*) FROM pengajuan WHERE cocok) AS cocok,
    (SELECT count(*) FROM karyawan WHERE tertaut) AS tertaut,
    EXISTS (SELECT FROM hrd.outlet WHERE id = (SELECT min(outlet_id) FROM rencana) AND aktif) AS lokasi,
    hrd.riwayat_periode_tertutup(DATE '2026-12-01') IS FALSE AS terbuka,
    (SELECT tanggal > (SELECT max(tanggal) FROM rencana) AND tanggal < DATE '2027-01-01'
      FROM (SELECT (clock_timestamp() AT TIME ZONE 'Asia/Jakarta')::date AS tanggal) jam) AS jendela
)
SELECT *,
  CASE
    WHEN karyawan + pengajuan = 0 THEN 'kosong'
    WHEN karyawan = 2 AND pengajuan = 2 AND cocok = 4 THEN 'lengkap'
    ELSE 'benturan'
  END AS keadaan
FROM ringkasan
