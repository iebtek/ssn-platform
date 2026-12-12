begin;
create extension if not exists pgtap with schema extensions;
set local search_path=extensions,public,pg_catalog;
select plan(34);

create or replace function hrd.berkah_hari() returns date
language sql stable set search_path='' as $$ select current_setting('p56.hari')::date $$;
create or replace function public.peran_saya() returns public.peran
language sql stable security definer set search_path='' as $$ select current_setting('p56.peran')::public.peran $$;

set local p56.hari='2027-01-04';
set local p56.peran='hrd';

insert into hrd.outlet(id,nama) values ('P56','[C#3] Outlet Uji Voucher');
insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tanggal_tercatat,tampil_di_web,wajib_absen)
values ('P56-A','P56','Karyawan Uji A','Staff','2026-12-25',true,true),
  ('P56-B','P56','Karyawan Uji B','Staff','2026-12-26',true,false),
  ('P56-C','P56','Karyawan Uji C','Staff','2026-12-01',true,true),
  ('P56-D','P56','Karyawan Uji D','Staff','2026-12-01',true,true);
insert into hrd.karyawan_rahasia(karyawan_id,gopay) values('P56-A','TUJUAN-UJI-P56');
with v as (
  insert into hrd.jadwal_outlet_versi(outlet_id,berlaku_mulai,alasan,peran_penyimpan)
  values ('P56','2026-12-27','Jadwal fiktif','hrd') returning id
)
insert into hrd.jadwal_outlet_anggota(versi_id,posisi,karyawan_id,nama,jabatan,outlet_asal,tampil,pola)
select v.id,n.posisi,n.id,n.nama,'Staff','P56',true,n.pola from v
cross join (values (1,'P56-A','Karyawan Uji A','1000000'),
  (2,'P56-C','Karyawan Uji C','1000000'),(3,'P56-D','Karyawan Uji D','1000000')) n(posisi,id,nama,pola);
insert into hrd.pengajuan(nomor,jenis,rincian,pengaju,outlet_id,tanggal,kelompok,alasan,status)
values ('P56-IZIN','izin','tidak_masuk','P56-C','P56','2027-01-04',gen_random_uuid(),'Izin fiktif','Disetujui'),
('P56-BANDING','banding','lupa_absen','P56-D','P56','2027-01-04',gen_random_uuid(),'Banding fiktif','Disetujui');

set local role authenticated;
select lives_ok($$select public.hrd_berkah_siapkan('2027-01-01')$$,'HRD menyiapkan bulan berjalan');
select lives_ok($$select public.hrd_berkah_simpan('2027-01-01',0,20000,2,
  '[{"id":"P56","dapat":true,"bonus":true,"aplikasi":"GoFood"}]',4)$$,'HRD mengubah pengaturan');
select lives_ok($$select public.hrd_berkah_siapkan('2027-02-01')$$,'HRD menyiapkan salinan bulan depan');
select is(public.hrd_berkah_baca('2027-02-01')#>>'{pengaturan,salin_dari}','2027-01-01','Asal salinan terlihat');
select lives_ok($$select public.hrd_berkah_simpan('2027-02-01',0,25000,2,'[]',4)$$,'Salinan bisa disunting');
select lives_ok($$select public.hrd_berkah_siapkan('2027-02-01')$$,'Penyiapan ulang aman');
select is(public.hrd_berkah_baca('2027-02-01')#>>'{pengaturan,nominal}','25000','Penyiapan ulang mempertahankan edit');
select throws_ok($$select public.hrd_berkah_simpan('2027-02-01',1,25000,2,
  '[{"id":"P56","dapat":false,"bonus":true}]',4)$$,
  'P0001','Periksa pilihan Outlet, aplikasi dan Bonus checkpoint.','Bonus mensyaratkan Outlet Dapat');
reset role;

select is(hrd.berkah_bonus_checkpoint('P56','2027-01-01'),true,'Bonus checkpoint terbaca per Outlet dan bulan');
select is((select status from hrd.berkah_nilai('2027-01-01',1) where karyawan_id='P56-A'),'alpa','Jendela awal membaca roster efektif');
select is((select status from hrd.berkah_nilai('2027-01-01',1) where karyawan_id='P56-B'),'masa_kerja','Masa kerja 13 hari ditolak');
set local p56.hari='2027-01-09';
select is((select count(*)::int from hrd.berkah_alpa_hari('P56','2027-01-04')),1,'Izin dan banding sah mengecualikan dua karyawan');
do $$begin perform hrd.berkah_kunci(); end$$;
select is((select status from hrd.berkah_hasil where bulan='2027-01-01' and karyawan_id='P56-A' and voucher=1),
  'alpa','Hasil voucher pertama dikunci');
select is((select status from hrd.berkah_nilai('2027-01-01',2) where karyawan_id='P56-A'),'alpa','Dua alpa di jendela awal juga menghanguskan voucher kedua');

set local role authenticated;
set local p56.peran='finance';
select ok(public.hrd_berkah_baca('2027-01-01')::text not like '%TUJUAN-UJI-P56%','Finance tidak menerima tujuan pembayaran penuh');
select throws_ok($$select public.hrd_berkah_putus_alpa('2027-01-01','P56-A','2026-12-28','batalkan','Koreksi fiktif')$$,
  '42501','AKSES_DITOLAK','Finance dilarang membatalkan alpa');
select throws_ok($$select public.hrd_berkah_simpan('2027-02-01',1,25000,2,'[]',4)$$,
  '42501','AKSES_DITOLAK','Finance dilarang mengubah pengaturan');
select ok(not has_table_privilege('authenticated',(select c.oid from pg_class c
  join pg_namespace n on n.oid=c.relnamespace where n.nspname='hrd' and c.relname='berkah_siap_bayar'),'select'),'Kandidat dengan tujuan penuh hanya bisa dibaca server');
set local p56.peran='crew';
select throws_ok($$select public.hrd_berkah_baca('2027-01-01')$$,'42501','AKSES_DITOLAK','Crew dilarang membaca');
set local p56.peran='hrd';
select lives_ok($$select public.hrd_berkah_putus_alpa('2027-01-01','P56-A','2026-12-28','batalkan','Koreksi fiktif')$$,
  'HRD membatalkan dengan alasan');
select lives_ok($$select public.hrd_berkah_simpan('2027-01-01',1,24000,2,'[]',4)$$,
  'Nominal boleh diubah untuk voucher berikutnya');
reset role;

select is((select status from hrd.berkah_nilai('2027-01-01',2) where karyawan_id='P56-A'),'layak','Voucher kedua kembali Layak setelah koreksi');
select is((select nominal from hrd.berkah_voucher where bulan='2027-01-01' and voucher=1),20000,'Nominal voucher terdahulu tetap');
set local role authenticated;
select throws_ok($$select public.hrd_berkah_putus_alpa('2027-01-01','P56-A','2027-01-04','batalkan',' ')$$,
  'P0001','Isi alasan paling banyak 500 karakter.','Alasan kosong ditolak oleh server');
select lives_ok($$select public.hrd_berkah_putus_alpa('2027-01-01','P56-A','2027-01-04','batalkan','Koreksi fiktif kedua')$$,
  'HRD membatalkan alpa terakhir');
reset role;
select is((select status from hrd.berkah_hasil where bulan='2027-01-01' and karyawan_id='P56-A' and voucher=1),
  'layak','Voucher yang jatuh tempo kembali Layak setelah alpa terakhir dibatalkan');
select is((select count(*)::int from hrd.berkah_siap_bayar where karyawan_id='P56-A'),1,
  'Satu kandidat Layak dengan dompet yang diatur muncul di kontrak P57');
update hrd.berkah_hasil set dibayar_pada=statement_timestamp() where karyawan_id='P56-A' and bulan='2027-01-01';
set local role authenticated;
select lives_ok(format('select public.hrd_berkah_catat_review(%s,%L)',
  (select (h->>'id')::bigint from jsonb_array_elements(public.hrd_berkah_baca('2027-01-01')->'hasil') h
    where h->>'karyawan_id'='P56-A' and h->>'voucher'='1'),'Belum'),
  'HRD bisa mencatat review voucher dibayar');
reset role;
select is((select status from hrd.berkah_nilai('2027-01-01',2) where karyawan_id='P56-A'),'review',
  'Review Belum memblokir voucher berikutnya sekalipun alpa dibatalkan');

with f as (
  insert into hrd.freelance(nama,outlet_daftar_id,pelaku_daftar_id,nomor_whatsapp,bank,nomor_rekening,atas_nama)
  values ('Freelance Uji P56','P56','P56-A',concat(0,8,repeat('0',7),56),'Pembayaran Uji',repeat('0',5)||56,'Freelance Uji P56')
  returning id
)
insert into hrd.freelance_shift(id,freelance_id,outlet_id,masuk,pulang,keputusan,diputus_pada,nominal_disetujui)
select gen_random_uuid(),f.id,'P56','2027-01-04T01:00:00Z','2027-01-04T08:00:00Z','disetujui',statement_timestamp(),30000 from f;
select is((select count(*)::int from hrd.berkah_alpa_hari('P56','2027-01-04')),0,
  'Satu freelance disetujui menutup satu kekosongan');
delete from hrd.pengajuan where nomor='P56-IZIN';
select is((select count(*)::int from hrd.berkah_alpa_hari('P56','2027-01-04') where status='perlu_dicek'),2,
  'Satu pengganti untuk dua kekosongan menahan kedua keputusan');
update hrd.freelance_shift set keputusan=null,nominal_disetujui=null,diputus_pada=null where outlet_id='P56';
select is((select count(*)::int from hrd.berkah_alpa_hari('P56','2027-01-04') where status='alpa'),2,
  'Freelance yang belum disetujui belum menutup kekosongan');
set local p56.hari='2027-02-01';
set local role authenticated;
select throws_ok($$select public.hrd_berkah_putus_alpa('2027-01-01','P56-A','2027-01-04','batalkan','Koreksi fiktif')$$,
  'P0001','Riwayat hanya bisa dibaca.','Koreksi bulan lewat ditolak');
select throws_ok($$select public.hrd_berkah_siapkan('2027-01-01')$$,
  'P0001','Pengaturan hanya bisa diubah untuk bulan ini dan bulan depan.','Penyiapan ulang bulan lewat ditolak');
reset role;
select * from finish();
rollback;
