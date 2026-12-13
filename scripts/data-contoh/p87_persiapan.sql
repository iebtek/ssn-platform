-- Kunci gerbang sebelum snapshot pertama. Jika ada penulis, berhenti dan jangan antre lama.
LOCK TABLE hrd.karyawan, hrd.pengajuan IN SHARE ROW EXCLUSIVE MODE NOWAIT;
LOCK TABLE hrd.outlet, hrd.p54_periode_tutup, hrd.jadwal_outlet_anggota, hrd.p48_putusan,
  hrd.pengajuan_riwayat IN SHARE MODE NOWAIT;
SELECT hrd.p48_kunci_periode(DATE '2026-12-01') \g /dev/null

CREATE TEMP TABLE p87_hasil (status text NOT NULL, aman boolean NOT NULL, tertahan bigint NOT NULL) ON COMMIT DROP;

-- Periksa semua FK yang menuju dua tabel sasaran, termasuk FK yang bisa cascade.
-- Baris sasaran dikunci FOR UPDATE sebelum dipanggil agar FK baru tidak bisa menyelinap.
CREATE FUNCTION pg_temp.p87_referensi_fk() RETURNS boolean
LANGUAGE plpgsql SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  rel record;
  ditemukan boolean;
BEGIN
  FOR rel IN
    SELECT c.conrelid::regclass AS asal, c.confrelid::regclass AS tujuan,
      c.confrelid,
      string_agg(format('a.%I = b.%I', a.attname, b.attname), ' AND ') AS sambung
    FROM pg_constraint c
    CROSS JOIN LATERAL unnest(c.conkey, c.confkey) AS pasangan(asal, tujuan)
    JOIN pg_attribute a ON (a.attrelid, a.attnum) = (c.conrelid, pasangan.asal)
    JOIN pg_attribute b ON (b.attrelid, b.attnum) = (c.confrelid, pasangan.tujuan)
    WHERE c.contype = 'f' AND c.confrelid IN ('hrd.karyawan'::regclass, 'hrd.pengajuan'::regclass)
      AND c.conrelid <> 'hrd.pengajuan_riwayat'::regclass
      AND NOT (c.conrelid = 'hrd.pengajuan'::regclass AND c.confrelid = 'hrd.karyawan'::regclass
        AND cardinality(c.conkey) = 1 AND a.attname = 'pengaju' AND b.attname = 'id')
    GROUP BY c.conrelid, c.confrelid
  LOOP
    EXECUTE format('SELECT EXISTS (SELECT FROM %s a JOIN %s b ON %s
      JOIN p87_rencana r ON r.%I = b.id)', rel.asal, rel.tujuan, rel.sambung,
      CASE WHEN rel.confrelid = 'hrd.karyawan'::regclass THEN 'karyawan_id' ELSE 'pengajuan_id' END)
      INTO ditemukan;
    IF ditemukan THEN RETURN true; END IF;
  END LOOP;
  RETURN false;
END $$;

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
