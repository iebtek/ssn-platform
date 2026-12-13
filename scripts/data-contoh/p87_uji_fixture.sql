CREATE FUNCTION pg_temp.p87_uid(peran text) RETURNS uuid LANGUAGE sql IMMUTABLE AS $$
  SELECT md5('p87-fixture-' || peran)::uuid
$$;

WITH akun AS (
  INSERT INTO public.undangan(alamat,peran)
  SELECT alamat,r::public.peran FROM (VALUES /* IDENTITAS_QA */) peran(r,alamat)
  RETURNING alamat, peran
)
INSERT INTO auth.users(id,email,raw_app_meta_data)
SELECT pg_temp.p87_uid(peran::text),alamat,'{"provider":"google"}' FROM akun;

INSERT INTO hrd.karyawan (id, akun_id, outlet_id, nama_lengkap, jabatan, tampil_di_web, wajib_absen, tanggal_tercatat)
VALUES ('UJI-A-P87', pg_temp.p87_uid('crew'), '01', 'Pembanding A', 'Staff', true, true, DATE '2026-11-01'),
  ('UJI-B-P87', null, '01', 'Pembanding B', 'Staff', true, true, DATE '2026-11-01'),
  ('UJI-C-P87', null, '01', 'Pembanding C', 'Staff', false, false, DATE '2026-11-01');

INSERT INTO hrd.absen_kejadian (id,jenis,pelaku_id,subjek_id,outlet_id,tanggal,waktu,
  diterima_pada,offline,lokasi,perlu_dicek,foto)
SELECT md5('p87-uji-absen-' || jenis || tanggal)::uuid, jenis, 'UJI-A-P87', 'UJI-A-P87', '01', tanggal,
  (tanggal + pukul) AT TIME ZONE 'Asia/Jakarta', statement_timestamp(), false, 'dalam_radius', false,
  'p87-sintetis/' || jenis || tanggal || '.jpg'
FROM (VALUES ('masuk', TIME '10:00'), ('pulang', TIME '18:00')) jenis(jenis,pukul)
CROSS JOIN (VALUES (DATE '2026-12-02'), (DATE '2026-11-02')) hari(tanggal);

INSERT INTO hrd.pengajuan (id,nomor,jenis,rincian,pengaju,outlet_id,tanggal,kelompok,sebab,alasan)
VALUES (md5('p87-uji-izin')::uuid,'PEMBANDING-IZIN','izin','tidak_masuk','UJI-A-P87','01',DATE '2026-12-03',
  md5('p87-uji-kelompok')::uuid,'pribadi','Izin pembanding');

INSERT INTO hrd.p54_tf1_beku (bulan,karyawan_id,nominal)
VALUES (DATE '2026-12-01','UJI-C-P87',12000);
INSERT INTO hrd.p54_transfer_resmi (bulan,karyawan_id,tahap,status)
VALUES (DATE '2026-12-01','UJI-A-P87',2,'menunggu');
INSERT INTO hrd.pemberitahuan (id,penerima,judul,teks,alamat)
VALUES (md5('p87-uji-lonceng')::uuid,pg_temp.p87_uid('crew'),'Uji','Pemberitahuan pembanding','/outlet/beranda/');

CREATE TEMP TABLE p87_jejak_uji AS SELECT pg_temp.p87_dampak() AS data;
CREATE TEMP TABLE p87_audit_uji AS SELECT coalesce(jsonb_agg(to_jsonb(h) ORDER BY h.id),'[]') AS data
FROM hrd.pengajuan_riwayat h;
