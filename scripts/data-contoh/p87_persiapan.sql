-- Kunci baris sasaran sebelum membaca keadaan dan memeriksa rujukannya.
SELECT 1 FROM hrd.karyawan k JOIN p87_rencana r ON r.karyawan_id = k.id FOR UPDATE OF k \g /dev/null
SELECT 1 FROM hrd.pengajuan a JOIN p87_rencana r ON r.pengajuan_id = a.id FOR UPDATE OF a \g /dev/null

CREATE TEMP TABLE p87_hasil (status text NOT NULL, aman boolean NOT NULL, tertahan bigint NOT NULL) ON COMMIT DROP;

CREATE FUNCTION pg_temp.p87_alasan(e p87_keamanan, perlu_jendela boolean) RETURNS text
LANGUAGE sql IMMUTABLE SET search_path = pg_catalog, pg_temp AS $$
  SELECT CASE
    WHEN e.tertaut > 0 THEN 'akun_tertaut'
    WHEN e.keadaan = 'benturan' THEN 'benturan'
    WHEN NOT e.pemicu THEN 'pemicu_berubah'
    WHEN e.rujukan THEN 'rujukan_asing'
    WHEN NOT e.terbuka THEN 'periode_tutup'
    WHEN perlu_jendela AND NOT e.lokasi THEN 'lokasi_tidak_tersedia'
    WHEN perlu_jendela AND NOT e.jendela THEN 'di_luar_jendela'
  END
$$;
