SELECT k.bulan,k.id,
  (k.hari_sah IS NOT NULL OR (k.calon AND (b.hari_sah IS NULL OR NOT k.wajib)) OR k.penerima) AS rekap,
  (k.hari_sah IS NULL AND k.calon AND k.wajib AND b.hari_sah IS NOT NULL
    AND coalesce(k.mulai<=b.hari_sah,true) AND NOT k.absen_lebih_baru) AS tidak_tampil
FROM kelayakan k JOIN /* BATAS */ b USING (bulan)
