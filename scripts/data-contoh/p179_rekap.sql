CREATE TEMP VIEW p179_potret AS
SELECT jsonb_build_object(
  'bulan',r.bulan,'sumber',hrd.p54_masukan(r.bulan),
  'overlay',hrd.p54_overlay(r.bulan),
  'berkah',coalesce((
    SELECT jsonb_agg(to_jsonb(b) ORDER BY b.bulan,b.voucher,b.karyawan_id,b.jenis)
    FROM (
      SELECT h.bulan,h.voucher,h.karyawan_id,h.status,h.kejadian,'tersimpan' AS jenis
      FROM hrd.berkah_hasil h
      WHERE h.bulan BETWEEN r.bulan AND (r.bulan+interval '1 month')::date
      UNION ALL
      SELECT m.bulan,j.voucher,n.karyawan_id,n.status,n.kejadian,'proyeksi'
      FROM hrd.berkah_bulan m CROSS JOIN LATERAL hrd.berkah_jendela(m.bulan) j
      CROSS JOIN LATERAL hrd.berkah_nilai(m.bulan,j.voucher) n
      WHERE m.bulan BETWEEN r.bulan AND (r.bulan+interval '1 month')::date
    ) b
  ),'[]'::jsonb),
  'alpa',coalesce((
    SELECT jsonb_agg(to_jsonb(h) ORDER BY h.tanggal,h.karyawan_id,h.status)
    FROM (
      SELECT r.bulan+d.n AS tanggal,a.*
      FROM generate_series(0,(r.bulan+interval '1 month - 1 day')::date-r.bulan) d(n)
      CROSS JOIN LATERAL hrd.berkah_alpa_hari(r.outlet_id,r.bulan+d.n) a
    ) h
  ),'[]'::jsonb),
  'jadwal',coalesce((
    SELECT jsonb_agg(jsonb_build_object(
      'karyawan_id',a.karyawan_id,'tanggal',r.bulan+d.n,'jadwal',j.jadwal
    ) ORDER BY r.bulan+d.n,a.karyawan_id)
    FROM generate_series(0,(r.bulan+interval '1 month - 1 day')::date-r.bulan) d(n)
    CROSS JOIN LATERAL (
      SELECT DISTINCT m.karyawan_id FROM hrd.jadwal_outlet_anggota m
      WHERE m.versi_id=hrd.jadwal_versi_pada(r.outlet_id,r.bulan+d.n)
    ) a
    CROSS JOIN LATERAL hrd.jadwal_efektif_karyawan(a.karyawan_id,r.outlet_id,r.bulan+d.n) j(jadwal)
    WHERE j.jadwal IS NOT NULL
  ),'[]'::jsonb)
) AS data FROM p179_rencana r;

CREATE TEMP TABLE p179_sebelum AS
SELECT CASE WHEN e.status='cek' THEN (SELECT data FROM p179_potret)
  WHEN e.status IN ('tarif_kosong','sudah_lengkap') THEN jsonb_build_object(
    'bulan',r.bulan,'sumber',hrd.p54_masukan(r.bulan),'overlay',hrd.p54_overlay(r.bulan),'berkah','[]'::jsonb,'alpa','[]'::jsonb,'jadwal','[]'::jsonb
  ) END AS data
FROM p179_keadaan e CROSS JOIN p179_rencana r;
