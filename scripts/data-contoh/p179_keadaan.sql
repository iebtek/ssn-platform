WITH r AS (SELECT * FROM p179_rencana),
pola_rencana AS (
  SELECT string_agg(CASE WHEN EXISTS (
    SELECT FROM p179_absen x WHERE x.jenis='masuk' AND extract(isodow FROM x.tanggal)::int=i
  ) THEN '1' ELSE '0' END,'' ORDER BY i) AS pola
  FROM generate_series(1,7) i
),
tumpang AS (
  SELECT v.id
  FROM p179_rencana r
  JOIN hrd.jadwal_versi_sah v ON v.outlet_id=r.outlet_id
  JOIN hrd.jadwal_outlet_versi raw ON raw.id=v.id
  WHERE raw.alasan<>r.alasan_jadwal
    AND (v.berlaku_mulai BETWEEN r.bulan AND r.bulan+7
      OR (v.id=hrd.jadwal_versi_pada(r.outlet_id,r.bulan)
        AND EXISTS (SELECT FROM hrd.jadwal_outlet_anggota a WHERE a.versi_id=v.id)))
),
jumlah AS (
  SELECT r.bulan,r.absen_lama_memadai,
    (SELECT count(*) FROM hrd.karyawan WHERE id=r.karyawan_id)::int AS karyawan,
    (SELECT count(*) FROM hrd.jadwal_outlet_versi WHERE outlet_id=r.outlet_id AND berlaku_mulai IN (r.bulan,r.bulan+7)
      AND alasan=r.alasan_jadwal)::int AS jadwal,
    (SELECT count(*) FROM hrd.jadwal_outlet_versi v
      WHERE v.alasan=r.alasan_jadwal AND (
        v.outlet_id<>r.outlet_id
        OR r.bulan IS NULL OR v.berlaku_mulai NOT IN (r.bulan,r.bulan+7)
        OR v.dibatalkan_pada IS NOT NULL
        OR v.disimpan_oleh IS NOT NULL
        OR v.peran_penyimpan<>'owner'
        OR (SELECT count(*) FROM hrd.jadwal_outlet_versi v2
          WHERE v2.outlet_id=v.outlet_id AND v2.alasan=r.alasan_jadwal AND v2.berlaku_mulai=v.berlaku_mulai)>1
        OR (v.berlaku_mulai=r.bulan AND (
          (SELECT count(*) FROM hrd.jadwal_outlet_anggota a WHERE a.versi_id=v.id)<>1
          OR NOT EXISTS (SELECT FROM hrd.jadwal_outlet_anggota a
            WHERE a.versi_id=v.id AND a.posisi=1 AND a.karyawan_id=r.karyawan_id
              AND a.nama=r.nama AND a.jabatan=r.jabatan AND a.outlet_asal=r.outlet_id
              AND a.jenis_kelamin IS NULL AND a.tampil AND a.pola=p.pola)
        ))
        OR (v.berlaku_mulai=r.bulan+7 AND EXISTS (
          SELECT FROM hrd.jadwal_outlet_anggota a WHERE a.versi_id=v.id
        ))
      ))::int AS jadwal_p179_berubah,
    (SELECT count(*) FROM hrd.jadwal_outlet_anggota a JOIN hrd.jadwal_outlet_versi v ON v.id=a.versi_id
      WHERE a.karyawan_id=r.karyawan_id
        AND NOT (v.outlet_id=r.outlet_id AND v.alasan=r.alasan_jadwal AND v.berlaku_mulai IN (r.bulan,r.bulan+7)))::int AS jadwal_luar_p179,
    (SELECT count(*) FROM tumpang)::int AS jadwal_tumpang_tindih,
    (SELECT count(DISTINCT a.karyawan_id) FROM tumpang t
      JOIN hrd.jadwal_outlet_anggota a ON a.versi_id=t.id
      WHERE a.karyawan_id<>r.karyawan_id)::int AS terdampak_tumpang_tindih,
    (SELECT count(*) FROM hrd.absen_kejadian a JOIN p179_absen x ON x.id=a.id
      WHERE a.subjek_id=r.karyawan_id AND a.outlet_id=r.outlet_id AND a.tanggal=x.tanggal
        AND a.jenis=x.jenis AND a.waktu=x.waktu AND a.foto=x.foto AND NOT a.perlu_dicek)::int AS absen,
    (SELECT count(*) FROM hrd.p48_putusan p
      WHERE p.id=md5('P179:putusan:hari:' || p.tanggal)::uuid
        AND p.subjek=r.karyawan_id AND p.sumber='crew' AND p.jenis='hari' AND p.putusan='sah'
        AND p.akun=md5('P179:pelaku')::uuid
        AND EXISTS (SELECT FROM p179_absen x WHERE x.tanggal=p.tanggal))::int AS putusan,
    (SELECT count(*) FROM hrd.p54_penyesuaian n
      WHERE n.bulan=r.bulan AND n.karyawan_id=r.karyawan_id AND n.bonus=r.bonus
        AND n.reward_checkpoint=0 AND n.selisih_stok=0 AND n.potongan_lain=0
        AND n.catatan=r.catatan)::int AS penyesuaian,
    (SELECT count(*) FROM hrd.karyawan k JOIN hrd.karyawan_rahasia s ON s.karyawan_id=k.id
      WHERE k.id=r.karyawan_id AND k.jenis_rekening='bank' AND k.bank='BANK CONTOH'
        AND k.nama_pemilik_rekening=r.nama
        AND jsonb_strip_nulls(to_jsonb(s)-'karyawan_id')=jsonb_build_object('nomor_rekening','000000000179'))::int AS rekening,
    jsonb_typeof(hrd.baca_tarif_gaji(r.bulan)->'umum') IS NOT DISTINCT FROM 'object' AS tarif_umum,
    EXISTS (SELECT FROM hrd.denda_jadwal_efektif((r.bulan+interval '1 month - 1 day')::date)) AS denda,
    (SELECT count(*)=12 FROM p179_absen) AS jam_kerja,
    EXISTS (SELECT FROM hrd.outlet o WHERE o.id=r.outlet_id AND o.aktif) AS outlet_aktif,
    r.bulan IS NOT NULL AND NOT hrd.riwayat_periode_tertutup(r.bulan) AS periode_terbuka,
    (SELECT count(*) FROM hrd.p54_transfer_resmi WHERE karyawan_id=r.karyawan_id)
      + (SELECT count(*) FROM hrd.p54_tf1_beku WHERE karyawan_id=r.karyawan_id)
      + (SELECT count(*) FROM hrd.p54_slip_resmi WHERE karyawan_id=r.karyawan_id)
      + (SELECT count(*) FROM hrd.p57_transfer WHERE karyawan_id=r.karyawan_id) AS pembayaran,
    (SELECT count(*) FROM hrd.p55_riwayat_penyesuaian WHERE karyawan_id=r.karyawan_id) AS riwayat_penyesuaian,
    (SELECT count(*) FROM hrd.berkah_hasil WHERE karyawan_id=r.karyawan_id)
      + (SELECT count(*) FROM hrd.berkah_keputusan_alpa WHERE karyawan_id=r.karyawan_id) AS riwayat_berkah,
    (SELECT count(*) FROM hrd.karyawan_riwayat WHERE karyawan_id=r.karyawan_id) AS riwayat_karyawan,
    (SELECT count(*) FROM hrd.p57_salin_rekening WHERE karyawan_id=r.karyawan_id) AS salin_rekening,
    (SELECT count(*) FROM hrd.impor_foto_lama WHERE karyawan_id=r.karyawan_id)
      + (SELECT count(*) FROM hrd.p48_putusan p WHERE
        (p.sumber='crew' AND p.subjek=r.karyawan_id OR EXISTS (SELECT FROM p179_absen x WHERE x.id=ANY(p.bukti)))
        AND NOT EXISTS (SELECT FROM p179_absen x WHERE x.tanggal=p.tanggal
          AND p.id=md5('P179:putusan:hari:' || x.tanggal)::uuid AND p.jenis='hari'))
      + (SELECT count(*) FROM hrd.absen_kejadian a WHERE r.karyawan_id IN (a.subjek_id,a.pelaku_id)
        AND NOT EXISTS (SELECT FROM p179_absen x WHERE x.id=a.id))
      + (SELECT count(*) FROM hrd.karyawan k WHERE k.menggantikan_id=r.karyawan_id) AS rujukan_asing,
    (SELECT count(*) FROM hrd.karyawan WHERE btrim(nama_lengkap)=r.nama AND id<>r.karyawan_id)::int AS benturan_nama,
    (SELECT count(*) FROM hrd.absen_kejadian a JOIN p179_absen x ON x.id=a.id
      WHERE a.subjek_id<>r.karyawan_id)::int AS benturan_absen,
    (SELECT count(*) FROM hrd.p48_putusan p
      WHERE p.subjek<>r.karyawan_id AND p.id IN (SELECT id FROM p179_absen))::int AS benturan_putusan
  FROM r CROSS JOIN pola_rencana p
), cocok AS (
  SELECT jumlah.*,
    karyawan=1 AND EXISTS (SELECT FROM hrd.karyawan k JOIN p179_rencana r ON r.karyawan_id=k.id
      WHERE k.outlet_id=r.outlet_id AND k.nama_lengkap=r.nama AND k.jabatan=r.jabatan
        AND k.tampil_di_web AND k.wajib_absen AND k.skema_manual='normal'
        AND k.tanggal_tercatat=r.bulan AND k.akun_id IS NULL AND k.email IS NULL
        AND k.telepon IS NULL AND k.catatan=r.catatan) AS karyawan_cocok,
    jadwal=2 AND jadwal_p179_berubah=0 AND jadwal_luar_p179=0 AND NOT EXISTS (
      SELECT FROM p179_rencana r CROSS JOIN generate_series(0,(r.bulan+interval '1 month - 1 day')::date-r.bulan) d(n)
      WHERE (hrd.jadwal_efektif_karyawan(r.karyawan_id,r.outlet_id,r.bulan+d.n)
        IS NOT DISTINCT FROM 'masuk') IS DISTINCT FROM
        (EXISTS (SELECT FROM p179_absen x WHERE x.tanggal=r.bulan+d.n))
    ) AS jadwal_cocok,
    absen=12 AS absen_cocok,
    putusan=6 AS putusan_cocok,
    penyesuaian=1 AS penyesuaian_cocok,
    rekening=1 AS rekening_cocok,
    (karyawan>0 OR jadwal>0 OR jadwal_p179_berubah>0 OR absen>0 OR putusan>0 OR penyesuaian>0) AS ada_data
  FROM jumlah
), status AS (
  SELECT c.*,
    CASE WHEN c.benturan_nama>0 OR c.benturan_absen>0 OR c.benturan_putusan>0
      OR (c.ada_data AND NOT (c.karyawan_cocok AND c.jadwal_cocok AND c.absen_cocok
        AND c.putusan_cocok AND c.penyesuaian_cocok AND c.rekening_cocok)) THEN true ELSE false END AS benturan
  FROM cocok c
)
SELECT CASE
    WHEN benturan THEN 'benturan'
    WHEN NOT outlet_aktif THEN 'outlet_tidak_tersedia'
    WHEN bulan IS NOT NULL AND NOT periode_terbuka THEN 'periode_ditutup'
    WHEN NOT absen_lama_memadai THEN 'dibatalkan'
    WHEN terdampak_tumpang_tindih>0 THEN 'dibatalkan'
    WHEN jadwal_tumpang_tindih>0 THEN 'benturan'
    WHEN NOT tarif_umum THEN 'tarif_kosong'
    WHEN NOT denda THEN 'denda_kosong'
    WHEN NOT jam_kerja THEN 'jam_kerja_kosong'
    WHEN karyawan_cocok AND jadwal_cocok AND absen_cocok AND putusan_cocok
      AND penyesuaian_cocok AND rekening_cocok THEN 'sudah_lengkap'
    ELSE 'cek'
  END AS status,
  (NOT benturan AND outlet_aktif AND periode_terbuka AND absen_lama_memadai AND jadwal_tumpang_tindih=0 AND tarif_umum AND denda AND jam_kerja) AS aman,
  bulan,karyawan,jadwal,absen,putusan,penyesuaian,rekening=1 AS rekening,
  tarif_umum,denda,jam_kerja,periode_terbuka,0::int AS rekap_sebelum,0::int AS rekap_sesudah,
  terdampak_tumpang_tindih AS karyawan_lama_terdampak,
  0::int AS karyawan_pindah_tidak_tampil,
  0::int AS cakupan_tarif,
  (pembayaran+riwayat_penyesuaian+riwayat_berkah+riwayat_karyawan+salin_rekening+rujukan_asing+jadwal_luar_p179)::int AS tertahan,
  CASE WHEN pembayaran>0 THEN 'pembayaran'
    WHEN riwayat_berkah>0 THEN 'berkah_hasil_cron'
    WHEN riwayat_karyawan>0 THEN 'karyawan_riwayat'
    WHEN salin_rekening>0 THEN 'p57_salin_rekening'
    WHEN riwayat_penyesuaian>0 THEN 'riwayat_penyesuaian'
    WHEN (rujukan_asing+jadwal_luar_p179)>0 THEN 'rujukan_asing'
    WHEN jadwal_p179_berubah>0 THEN 'jadwal_berubah'
    WHEN terdampak_tumpang_tindih>0 THEN 'karyawan_lama_terdampak'
    WHEN jadwal_tumpang_tindih>0 THEN 'benturan'
    WHEN NOT absen_lama_memadai AND (bulan IS NULL OR periode_terbuka) THEN 'periode_tanpa_absen_sah_memadai'
    ELSE '' END AS alasan,
  (jadwal_p179_berubah+jadwal_luar_p179)=0 AS jadwal_bisa_dihapus,
  (jadwal_p179_berubah+jadwal_luar_p179)::int AS jadwal_tertahan
FROM status
