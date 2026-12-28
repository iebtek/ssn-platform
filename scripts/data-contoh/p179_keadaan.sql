WITH r AS (SELECT * FROM p179_rencana),
jumlah AS (
  SELECT
    (SELECT count(*) FROM hrd.karyawan WHERE id=r.karyawan_id)::int AS karyawan,
    (SELECT count(*) FROM hrd.jadwal_outlet_versi WHERE outlet_id=r.outlet_id AND berlaku_mulai=r.bulan
      AND alasan=r.alasan_jadwal)::int AS jadwal,
    (SELECT count(*) FROM hrd.absen_kejadian a JOIN p179_absen x ON x.id=a.id
      WHERE a.subjek_id=r.karyawan_id AND a.outlet_id=r.outlet_id AND a.tanggal=x.tanggal
        AND a.jenis=x.jenis AND a.waktu=x.waktu AND a.foto=x.foto AND NOT a.perlu_dicek)::int AS absen,
    (SELECT count(DISTINCT p.id) FROM hrd.p48_putusan p JOIN p179_absen x ON x.id=ANY(p.bukti)
      WHERE p.subjek=r.karyawan_id AND p.sumber='crew' AND p.jenis='foto' AND p.putusan='ok')::int
      + (SELECT count(*) FROM hrd.p48_putusan p
      WHERE p.subjek=r.karyawan_id AND p.sumber='crew' AND p.jenis='hari' AND p.putusan='sah')::int AS putusan,
    (SELECT count(*) FROM hrd.p54_penyesuaian n
      WHERE n.bulan=r.bulan AND n.karyawan_id=r.karyawan_id AND n.bonus=r.bonus
        AND n.reward_checkpoint=0 AND n.selisih_stok=0 AND n.potongan_lain=0
        AND n.catatan=r.catatan)::int AS penyesuaian,
    (SELECT count(*) FROM hrd.karyawan k JOIN hrd.karyawan_rahasia s ON s.karyawan_id=k.id
      WHERE k.id=r.karyawan_id AND k.jenis_rekening='bank' AND k.bank='BANK CONTOH'
        AND k.nama_pemilik_rekening=r.nama AND s.nomor_rekening='000000000179')::int AS rekening,
    jsonb_typeof(hrd.baca_tarif_gaji(r.bulan)->'umum')='object' AS tarif_umum,
    EXISTS (SELECT FROM hrd.denda_jadwal_efektif(DATE '2026-12-31')) AS denda,
    EXISTS (SELECT FROM hrd.jam_kerja_efektif(r.outlet_id,r.bulan)) AS jam_kerja,
    EXISTS (SELECT FROM hrd.outlet o WHERE o.id=r.outlet_id AND o.aktif) AS outlet_aktif,
    NOT hrd.riwayat_periode_tertutup(r.bulan) AS periode_terbuka,
    (SELECT count(*) FROM hrd.p54_transfer_resmi WHERE bulan=r.bulan AND karyawan_id=r.karyawan_id)
      + (SELECT count(*) FROM hrd.p54_tf1_beku WHERE bulan=r.bulan AND karyawan_id=r.karyawan_id)
      + (SELECT count(*) FROM hrd.p54_slip_resmi WHERE bulan=r.bulan AND karyawan_id=r.karyawan_id)
      + (SELECT count(*) FROM hrd.p57_transfer WHERE bulan=r.bulan AND karyawan_id=r.karyawan_id)
      + (SELECT count(*) FROM hrd.p55_riwayat_penyesuaian WHERE bulan=r.bulan AND karyawan_id=r.karyawan_id) AS terkunci,
    jsonb_array_length(hrd.p54_masukan(r.bulan)->'orang')
      - CASE WHEN EXISTS (SELECT FROM hrd.karyawan WHERE id=r.karyawan_id)
        THEN 1 ELSE 0 END AS rekap_sebelum,
    jsonb_array_length(hrd.p54_masukan(r.bulan)->'orang') AS rekap_sesudah,
    (SELECT count(*) FROM hrd.karyawan WHERE btrim(nama_lengkap)=r.nama AND id<>r.karyawan_id)::int AS benturan_nama,
    (SELECT count(*) FROM hrd.absen_kejadian a JOIN p179_absen x ON x.id=a.id
      WHERE a.subjek_id<>r.karyawan_id)::int AS benturan_absen,
    (SELECT count(*) FROM hrd.p48_putusan p
      WHERE p.subjek<>r.karyawan_id AND p.id IN (SELECT id FROM p179_absen))::int AS benturan_putusan
  FROM r
), cocok AS (
  SELECT jumlah.*,
    karyawan=1 AND EXISTS (SELECT FROM hrd.karyawan k JOIN p179_rencana r ON r.karyawan_id=k.id
      WHERE k.outlet_id=r.outlet_id AND k.nama_lengkap=r.nama AND k.jabatan=r.jabatan
        AND k.tampil_di_web AND k.wajib_absen AND k.skema_manual IS NULL
        AND k.tanggal_tercatat=r.bulan AND k.akun_id IS NULL AND k.email IS NULL
        AND k.telepon IS NULL AND k.catatan=r.catatan) AS karyawan_cocok,
    jadwal=1 AND EXISTS (SELECT FROM hrd.jadwal_outlet_anggota a
      JOIN hrd.jadwal_outlet_versi v ON v.id=a.versi_id JOIN p179_rencana r ON r.karyawan_id=a.karyawan_id
      WHERE v.outlet_id=r.outlet_id AND v.berlaku_mulai=r.bulan AND v.alasan=r.alasan_jadwal
        AND a.karyawan_id=r.karyawan_id AND a.pola='1111111') AS jadwal_cocok,
    absen=12 AS absen_cocok,
    putusan=12 AS putusan_cocok,
    penyesuaian=1 AS penyesuaian_cocok,
    rekening=1 AS rekening_cocok,
    (karyawan>0 OR jadwal>0 OR absen>0 OR putusan>0 OR penyesuaian>0) AS ada_data
  FROM jumlah
), status AS (
  SELECT c.*,
    EXISTS (SELECT FROM hrd.karyawan k WHERE k.id='P179-01' AND k.catatan='CONTOH P179')
      AND NOT c.karyawan_cocok AS karyawan_tanda,
    CASE WHEN c.benturan_nama>0 OR c.benturan_absen>0 OR c.benturan_putusan>0
      OR (c.ada_data AND NOT (c.karyawan_cocok AND c.jadwal_cocok AND c.absen_cocok
        AND c.putusan_cocok AND c.penyesuaian_cocok AND c.rekening_cocok)) THEN true ELSE false END AS benturan
  FROM cocok c
)
SELECT CASE
    WHEN benturan THEN 'benturan'
    WHEN NOT outlet_aktif THEN 'outlet_tidak_tersedia'
    WHEN NOT periode_terbuka THEN 'periode_ditutup'
    WHEN NOT tarif_umum THEN 'tarif_kosong'
    WHEN NOT denda THEN 'denda_kosong'
    WHEN NOT jam_kerja THEN 'jam_kerja_kosong'
    WHEN karyawan_cocok AND jadwal_cocok AND absen_cocok AND putusan_cocok
      AND penyesuaian_cocok AND rekening_cocok THEN 'sudah_lengkap'
    ELSE 'cek'
  END AS status,
  (NOT benturan AND outlet_aktif AND periode_terbuka AND tarif_umum AND denda AND jam_kerja) AS aman,
  karyawan,jadwal,absen,putusan,penyesuaian,rekening=1 AS rekening,
  tarif_umum,denda,jam_kerja,periode_terbuka,rekap_sebelum,rekap_sesudah,
  0::int AS karyawan_lama_terdampak,
  terkunci::int AS tertahan,
  NOT EXISTS (SELECT FROM hrd.jadwal_outlet_versi v JOIN p179_rencana r
    ON v.outlet_id=r.outlet_id AND v.berlaku_mulai=r.bulan AND v.alasan=r.alasan_jadwal
    JOIN hrd.jadwal_outlet_anggota a ON a.versi_id=v.id AND a.karyawan_id<>r.karyawan_id
    WHERE NOT EXISTS (SELECT FROM hrd.jadwal_outlet_versi sebelumnya
      WHERE sebelumnya.outlet_id=v.outlet_id
        AND (sebelumnya.berlaku_mulai,sebelumnya.id)<(v.berlaku_mulai,v.id)
        AND NOT EXISTS (SELECT FROM hrd.jadwal_outlet_anggota lama
          WHERE lama.versi_id=sebelumnya.id AND lama.posisi=a.posisi
            AND lama.karyawan_id=a.karyawan_id AND lama.pola=a.pola))) AS jadwal_bisa_dihapus
FROM status
