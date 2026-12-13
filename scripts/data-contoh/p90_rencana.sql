SELECT n, 'P90-01'::text AS karyawan, md5('P90:karyawan')::uuid AS pendaftar,
  md5('P90:pelaku')::uuid AS pelaku,
  md5('P90:maintenance:' || n)::uuid AS laporan,
  md5('P90:checkpoint:' || n)::uuid AS checkpoint,
  'KR-1201-0' || n || '-P90' AS nomor,
  'CONTOH P90 ' || lpad(n::text, 2, '0') AS aset,
  'Data contoh'::text AS catatan,
  '/head-office/maintenance/?laporan=' || md5('P90:maintenance:' || n)::uuid AS tautan,
  '/head-office/tugas-maintenance/?laporan=' || md5('P90:maintenance:' || n)::uuid AS tautan_tugas,
  TIMESTAMPTZ '2026-12-01 09:00+07' AS dibuat,
  TIMESTAMPTZ '2026-12-20 16:00+07' AS jatuh_tempo
FROM generate_series(1, 4) AS n
