SELECT to_jsonb(e) - ARRAY['keadaan','tertaut','pemicu','rujukan'] || to_jsonb(h)
FROM p87_keamanan e CROSS JOIN p87_hasil h;

-- Jam dinding diperiksa lagi setelah pemeriksaan dampak, tepat sebelum COMMIT.
DO $$
BEGIN
  IF EXISTS (
    SELECT FROM p87_hasil h CROSS JOIN p87_keadaan e
    WHERE h.aman AND (NOT e.terbuka OR (h.status IN ('terisi','sudah_lengkap') AND NOT e.jendela))
  ) THEN
    RAISE EXCEPTION 'P87_ROLLBACK_JENDELA';
  END IF;
END $$;
