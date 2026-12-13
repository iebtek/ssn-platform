-- Sidik dan ID penerima tetap berada di transaksi database.
CREATE TEMP VIEW p90_lonceng_luar AS
SELECT md5(coalesce(string_agg(md5(to_jsonb(p)::text), '' ORDER BY id), '')) AS sidik
FROM hrd.pemberitahuan p WHERE NOT EXISTS (SELECT FROM p90_rencana r WHERE p.alamat IN (r.tautan, r.tautan_tugas));
CREATE TEMP TABLE p90_sebelum ON COMMIT DROP AS SELECT sidik FROM p90_lonceng_luar;

CREATE TEMP VIEW p90_lonceng_diharapkan AS
SELECT p.id AS penerima, 'Laporan kerusakan baru'::text AS judul,
  r.nomor || ' perlu divalidasi.' AS teks, r.tautan AS alamat
FROM public.profil p
JOIN public.undangan u ON u.id = p.undangan_id
JOIN auth.users a ON a.id = p.id AND lower(a.email) = u.alamat
CROSS JOIN p90_rencana r
WHERE u.aktif AND u.peran IN ('owner', 'manager') AND hrd.akun_belum_keluar(p.id);

CREATE TEMP VIEW p90_lonceng_aktual AS
SELECT p.penerima, p.judul, p.teks, p.alamat
FROM hrd.pemberitahuan p JOIN p90_rencana r ON p.alamat IN (r.tautan, r.tautan_tugas);
