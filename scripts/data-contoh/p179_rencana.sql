WITH konfigurasi AS (
  SELECT 'P179-01'::text AS karyawan_id,
    'CONTOH P179 01'::text AS nama,
    '01'::text AS outlet_id,
    'Staff'::text AS jabatan,
    '[P179] Jadwal contoh'::text AS alasan_jadwal,
    25000::bigint AS bonus,
    'CONTOH P179'::text AS catatan
), terpasang AS (
  SELECT k.tanggal_tercatat AS bulan FROM hrd.karyawan k JOIN konfigurasi r ON r.karyawan_id=k.id
), bulan_calon AS (
  SELECT hrd.p54_bulan(a.tanggal) AS bulan
  FROM hrd.absen_kejadian a CROSS JOIN konfigurasi r WHERE a.subjek_id<>r.karyawan_id
  UNION
  SELECT hrd.p54_bulan(p.tanggal)
  FROM hrd.pengajuan p CROSS JOIN konfigurasi r
  WHERE p.pengaju<>r.karyawan_id AND p.jenis='banding' AND p.rincian='lupa_absen' AND p.status='Disetujui'
), pilihan AS (
  SELECT c.bulan
  FROM bulan_calon c
  WHERE c.bulan+6<=current_date AND NOT hrd.riwayat_periode_tertutup(c.bulan)
    AND (NOT EXISTS (SELECT FROM terpasang) OR c.bulan=(SELECT bulan FROM terpasang))
    AND EXISTS (
      SELECT FROM jsonb_array_elements(hrd.p54_masukan(c.bulan)->'orang') o
      CROSS JOIN LATERAL jsonb_array_elements(o->'hari') h
      WHERE o->>'id' !~ '^P(83|87|90|179)-' AND (h->>'tanggal')::date>=c.bulan+6
        AND hrd.p55_ada_hari_sah(jsonb_build_array(h))
    )
  ORDER BY c.bulan DESC LIMIT 1
)
SELECT r.*, CASE WHEN EXISTS (SELECT FROM terpasang) THEN (SELECT bulan FROM terpasang)
  ELSE p.bulan END AS bulan, p.bulan IS NOT NULL AS absen_lama_memadai
FROM konfigurasi r LEFT JOIN pilihan p ON true
