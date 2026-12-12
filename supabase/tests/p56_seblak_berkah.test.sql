begin;
create extension if not exists pgtap with schema extensions;
set local search_path=extensions,public,pg_catalog;
select plan(79);

create or replace function hrd.berkah_hari() returns date
language sql stable set search_path='' as $$ select current_setting('p56.hari')::date $$;
create or replace function public.peran_saya() returns public.peran
language sql stable security definer set search_path='' as $$ select current_setting('p56.peran')::public.peran $$;

set local p56.hari='2027-01-04';
set local p56.peran='hrd';

-- Akun fiktif tanpa profil untuk membuktikan jejak pelaku di transaksi tes.
set local session_replication_role=replica;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000056');
set local session_replication_role=origin;
set local "request.jwt.claim.sub"='00000000-0000-4000-8000-000000000056';

insert into hrd.outlet(id,nama) values ('P56','[C#3] Outlet Uji Voucher');
insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tanggal_tercatat,tampil_di_web,wajib_absen)
values ('P56-A','P56','Karyawan Uji A','Staff','2026-12-25',true,true),
  ('P56-B','P56','Karyawan Uji B','Staff','2026-12-26',true,false),
  ('P56-C','P56','Karyawan Uji C','Staff','2026-12-01',true,true),
  ('P56-D','P56','Karyawan Uji D','Staff','2026-12-01',true,true);
insert into hrd.karyawan_rahasia(karyawan_id,gopay) values('P56-A','TUJUAN-UJI-P56'),('P56-C','TUJUAN-UJI-P56-C');
with v as (
  insert into hrd.jadwal_outlet_versi(outlet_id,berlaku_mulai,alasan,peran_penyimpan)
  values ('P56','2026-12-27','Jadwal fiktif','hrd') returning id
)
insert into hrd.jadwal_outlet_anggota(versi_id,posisi,karyawan_id,nama,jabatan,outlet_asal,tampil,pola)
select v.id,n.posisi,n.id,n.nama,'Staff','P56',true,n.pola from v
cross join (values (1,'P56-A','Karyawan Uji A','1000000'),
  (2,'P56-C','Karyawan Uji C','1000000'),(3,'P56-D','Karyawan Uji D','1000000')) n(posisi,id,nama,pola);
insert into hrd.pengajuan(nomor,jenis,rincian,pengaju,outlet_id,tanggal,kelompok,alasan,status)
values ('P56-IZIN-LAMA','izin','tidak_masuk','P56-C','P56','2026-12-28',gen_random_uuid(),'Izin fiktif','Disetujui'),
('P56-IZIN','izin','tidak_masuk','P56-C','P56','2027-01-04',gen_random_uuid(),'Izin fiktif','Disetujui'),
('P56-BANDING','banding','lupa_absen','P56-D','P56','2027-01-04',gen_random_uuid(),'Banding fiktif','Disetujui');

set local role authenticated;
select lives_ok($$select public.hrd_berkah_siapkan('2027-01-01')$$,'HRD menyiapkan bulan berjalan');
select lives_ok($$select public.hrd_berkah_simpan_kuota('2027-01-01',0,20000,2,
  '[{"id":"P56","dapat":true,"bonus":true,"aplikasi":"GoFood"}]')$$,'HRD mengubah pengaturan');
select is((select array_agg(j.tanggal order by j.voucher) from jsonb_to_recordset(public.hrd_berkah_baca('2027-01-01')->'voucher') j(voucher int,tanggal date)),
  array[date '2027-01-08',date '2027-01-22'],'Bulan dengan lima Jumat tetap memakai Jumat ke-2 dan ke-4');
select throws_ok($$select public.hrd_berkah_simpan('2027-01-01',1,20000,1,'[]',4)$$,
  'P0001','Jadwal voucher tetap Jumat ke-2 dan ke-4.','RPC versi lama menolak Jumat pertama');
select throws_ok($$select public.hrd_berkah_simpan('2027-01-01',1,20000,2,'[]',3)$$,
  'P0001','Jadwal voucher tetap Jumat ke-2 dan ke-4.','RPC versi lama menolak Jumat ketiga');
select throws_ok($$select public.hrd_berkah_simpan('2027-01-01',1,20000,2,'[]',5)$$,
  'P0001','Jadwal voucher tetap Jumat ke-2 dan ke-4.','RPC versi lama menolak Jumat kelima');
select throws_ok($$select public.hrd_berkah_simpan_kuota('2027-01-01',1,20000,3,'[]')$$,
  'P0001','Pilih 1 atau 2 voucher per bulan.','Server menolak kuota ketiga');
select lives_ok($$select public.hrd_berkah_siapkan('2027-02-01')$$,'HRD menyiapkan salinan bulan depan');
select is(public.hrd_berkah_baca('2027-02-01')#>>'{pengaturan,salin_dari}','2027-01-01','Asal salinan terlihat');
select lives_ok($$select public.hrd_berkah_simpan_kuota('2027-02-01',0,25000,2,'[]')$$,'Salinan bisa disunting');
select lives_ok($$select public.hrd_berkah_siapkan('2027-02-01')$$,'Penyiapan ulang aman');
select is(public.hrd_berkah_baca('2027-02-01')#>>'{pengaturan,nominal}','25000','Penyiapan ulang mempertahankan edit');
select throws_ok($$select public.hrd_berkah_simpan_kuota('2027-02-01',1,25000,2,
  '[{"id":"P56","dapat":false,"bonus":true}]')$$,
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
select lives_ok($$select public.hrd_berkah_siapkan('2027-02-01')$$,'Finance boleh membuka salinan');
select lives_ok($$select public.hrd_berkah_simpan_kuota('2027-02-01',1,26000,2,'[]')$$,'Finance boleh mengubah pengaturan');
set local p56.peran='owner';
select lives_ok($$select public.hrd_berkah_siapkan('2027-02-01')$$,'Owner boleh membuka salinan');
select lives_ok($$select public.hrd_berkah_simpan_kuota('2027-02-01',2,27000,2,'[]')$$,'Owner boleh mengubah pengaturan');
select throws_ok($$select public.hrd_berkah_putus_alpa('2027-01-01','P56-A','2026-12-28','batalkan','Koreksi fiktif')$$,
  '42501','AKSES_DITOLAK','Owner dilarang membatalkan alpa');
set local p56.peran='manager';
select lives_ok($$select public.hrd_berkah_siapkan('2027-02-01')$$,'Manager boleh membuka salinan');
select lives_ok($$select public.hrd_berkah_simpan_kuota('2027-02-01',3,28000,2,'[]')$$,'Manager boleh mengubah pengaturan');
select throws_ok($$select public.hrd_berkah_putus_alpa('2027-01-01','P56-A','2026-12-28','konfirmasi','Koreksi fiktif')$$,
  '42501','AKSES_DITOLAK','Manager dilarang mengonfirmasi alpa');
select ok((select count(*)=3 and bool_and(c.relrowsecurity and not has_table_privilege('authenticated',c.oid,'INSERT,UPDATE,DELETE'))
  from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='hrd' and c.relname in ('berkah_bulan','berkah_outlet','berkah_review')),
  'Pengaturan dan review menggunakan RLS privat serta RPC berizin');
select ok(not has_table_privilege('authenticated',(select c.oid from pg_class c
  join pg_namespace n on n.oid=c.relnamespace where n.nspname='hrd' and c.relname='berkah_siap_bayar'),'select'),'Kandidat dengan tujuan penuh hanya bisa dibaca server');
set local p56.peran='crew';
select throws_ok($$select public.hrd_berkah_baca('2027-01-01')$$,'42501','AKSES_DITOLAK','Crew dilarang membaca');
select throws_ok($$select public.hrd_berkah_siapkan('2027-02-01')$$,'42501','AKSES_DITOLAK','Crew dilarang menyiapkan pengaturan');
select throws_ok($$select public.hrd_berkah_simpan_kuota('2027-02-01',4,29000,2,'[]')$$,
  '42501','AKSES_DITOLAK','Crew dilarang menyimpan pengaturan');
select throws_ok($$select public.hrd_berkah_catat_review(0,'Sudah')$$,'42501','AKSES_DITOLAK','Crew dilarang mencatat review');
set local p56.peran='hrd';
select lives_ok($$select public.hrd_berkah_putus_alpa('2027-01-01','P56-A','2026-12-28','batalkan','Koreksi fiktif')$$,
  'HRD membatalkan dengan alasan');
select lives_ok($$select public.hrd_berkah_simpan_kuota('2027-01-01',1,24000,2,'[]')$$,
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
do $$begin
  perform set_config('p56.hasil',(select id::text from hrd.berkah_hasil where karyawan_id='P56-A' and bulan='2027-01-01' and voucher=1),true);
end$$;
set local role authenticated;
select lives_ok($$select public.hrd_berkah_catat_review(current_setting('p56.hasil')::bigint,'Belum')$$,
  'HRD bisa mencatat review voucher dibayar');
reset role;
select is((select status from hrd.berkah_nilai('2027-01-01',2) where karyawan_id='P56-A'),'review',
  'Review Belum memblokir voucher berikutnya sekalipun alpa dibatalkan');
set local role authenticated;
set local p56.peran='owner';
select lives_ok($$select public.hrd_berkah_catat_review(current_setting('p56.hasil')::bigint,'Sudah')$$,
  'Owner boleh mencatat Sudah');
set local p56.peran='manager';
select lives_ok($$select public.hrd_berkah_catat_review(current_setting('p56.hasil')::bigint,'Belum')$$,
  'Manager boleh mencatat Belum');
set local p56.peran='finance';
select lives_ok($$select public.hrd_berkah_catat_review(current_setting('p56.hasil')::bigint,'Sudah')$$,
  'Finance boleh mencatat Sudah');
reset role;
select is((select array_agg(r.status order by r.id) from hrd.berkah_review r
  where r.hasil_id=current_setting('p56.hasil')::bigint and r.pelaku=auth.uid() and r.waktu is not null),
  array['Belum','Sudah','Belum','Sudah'],'Jejak review menyimpan urutan, pelaku, dan waktu');
set local p56.peran='hrd';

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
-- Simulasikan voucher yang dikunci saat cakupan pengganti masih ambigu.
update hrd.berkah_hasil h set status=n.status,kejadian=n.kejadian
from hrd.berkah_nilai('2027-01-01',1) n
where h.bulan='2027-01-01' and h.voucher=1 and h.karyawan_id='P56-C' and n.karyawan_id=h.karyawan_id;
select is((select status from hrd.berkah_hasil where bulan='2027-01-01' and voucher=1 and karyawan_id='P56-C'),
  'perlu_dicek','Hasil ambigu tersimpan sebagai Perlu dicek');
select is((select count(*)::int from hrd.berkah_siap_bayar where karyawan_id='P56-C'),0,
  'Voucher Perlu dicek tertahan walau tujuan pembayaran tersedia');
set local role authenticated;
select lives_ok($$select public.hrd_berkah_putus_alpa('2027-01-01','P56-C','2027-01-04','batalkan','Pengganti sudah diperiksa')$$,
  'HRD bisa memutuskan kejadian Perlu dicek');
reset role;
select is((select count(*)::int from hrd.berkah_siap_bayar where karyawan_id='P56-C'),1,
  'Kandidat muncul setelah keputusan HRD memulihkan kelayakan');
update hrd.freelance_shift set keputusan=null,nominal_disetujui=null,diputus_pada=null where outlet_id='P56';
select is((select count(*)::int from hrd.berkah_alpa_hari('P56','2027-01-04') where status='alpa'),2,
  'Freelance yang belum disetujui belum menutup kekosongan');
set local p56.hari='2027-01-23';
do $$begin perform hrd.berkah_kunci(); end$$;
set local role authenticated;
select throws_ok($$select public.hrd_berkah_simpan_kuota('2027-01-01',2,24000,1,'[]')$$,
  'P0001','Voucher yang sudah jatuh tempo terkunci.','Kuota 1 tidak menghapus voucher kedua yang sudah dikunci');
reset role;
set local p56.hari='2027-02-01';
set local role authenticated;
select throws_ok($$select public.hrd_berkah_putus_alpa('2027-01-01','P56-A','2027-01-04','batalkan','Koreksi fiktif')$$,
  'P0001','Riwayat hanya bisa dibaca.','Koreksi bulan lewat ditolak');
select throws_ok($$select public.hrd_berkah_siapkan('2027-01-01')$$,
  'P0001','Pengaturan hanya bisa diubah untuk bulan ini dan bulan depan.','Penyiapan ulang bulan lewat ditolak');
select lives_ok($$select public.hrd_berkah_simpan_kuota('2027-02-01',4,28000,1,'[]')$$,
  'HRD dapat menyimpan kuota satu voucher');
select is((select array_agg(j.tanggal order by j.voucher) from jsonb_to_recordset(public.hrd_berkah_baca('2027-02-01')->'voucher') j(voucher int,tanggal date)),
  array[date '2027-02-12'],'Satu voucher jatuh pada Jumat ke-2');
set local p56.hari='2027-02-27';
select throws_ok($$select public.hrd_berkah_simpan_kuota('2027-02-01',5,28000,2,'[]')$$,
  'P0001','Jumat ke-4 sudah jatuh tempo.','Voucher kedua tidak dapat ditambahkan setelah tanggalnya lewat');
select public.hrd_berkah_siapkan('2027-03-01');
reset role;
select is((select mulai from hrd.berkah_jendela('2027-03-01') where voucher=1),date '2027-02-12',
  'Batas awal alpa berikutnya memakai voucher tunggal bulan lalu');
reset role;

-- Bulan pertama dapat disiapkan saat kedua voucher sudah lewat.
set local p56.hari='2094-01-31';
set local role authenticated;
select lives_ok($$select public.hrd_berkah_siapkan('2094-01-01')$$,'Bulan pertama dapat dibuka sesudah kedua tanggal voucher');
select is(public.hrd_berkah_baca('2094-01-01')#>>'{outlet_diatur}','false','Bulan kosong ditandai belum diatur');
select is(public.hrd_berkah_baca('2094-01-01')->'hasil','[]'::jsonb,'Bulan kosong tidak menampilkan kelayakan');
set local p56.hari='2094-01-07';
select is(public.hrd_berkah_baca('2094-01-01')->'hasil','[]'::jsonb,
  'Bulan belum diatur juga tidak memberi pratinjau Tidak layak sebelum tanggal voucher');
set local p56.hari='2094-01-31';
select throws_ok($$select public.hrd_berkah_simpan_kuota('2094-01-01',0,20000,2,'[]')$$,
  'P0001','Isi pengaturan Outlet terlebih dahulu.','Penyimpanan pertama membutuhkan isian Outlet');
reset role;

do $$begin perform hrd.berkah_jalankan_bulanan(); end$$;
select is((select count(*) from hrd.berkah_voucher where bulan='2094-01-01'),0::bigint,
  'Job otomatis juga menunggu Outlet pada bulan pertama');

set local role authenticated;
select lives_ok($$select public.hrd_berkah_simpan_kuota('2094-01-01',0,22000,2,
  '[{"id":"P56","dapat":true,"bonus":false,"aplikasi":"GoFood"}]')$$,'Pengaturan pertama dapat disimpan setelah kedua tanggal');
select is(public.hrd_berkah_baca('2094-01-01')#>>'{outlet_diatur}','true','Bulan pertama ditandai sudah diatur setelah penyimpanan');
reset role;
select is((select count(*) from hrd.berkah_voucher where bulan='2094-01-01' and nominal=22000),2::bigint,
  'Voucher yang lewat baru dikunci setelah simpan dengan nominal yang dipilih');
select is((select status from hrd.berkah_hasil where bulan='2094-01-01' and voucher=1 and karyawan_id='P56-B'),
  'layak','Outlet yang diaktifkan tidak terkunci Tidak layak saat penyimpanan pertama');

set local p56.hari='2094-02-28';
do $$begin perform hrd.berkah_jalankan_bulanan(); end$$;
select is((select salin_dari from hrd.berkah_bulan where bulan='2094-02-01'),date '2094-01-01',
  'Job menyiapkan bulan berjalan yang belum pernah dibuka');
select is((select count(*) from hrd.berkah_voucher where bulan='2094-02-01' and nominal=22000),2::bigint,
  'Job mengunci voucher bulan yang belum dibuka dengan pengaturan salinan');
do $$begin perform hrd.berkah_jalankan_bulanan(); end$$;
select is((select count(*) from hrd.berkah_voucher where bulan='2094-02-01'),2::bigint,
  'Pengulangan job tidak menambah voucher duplikat');

set local p56.hari='2095-02-28';
insert into hrd.berkah_bulan(bulan) values('2095-01-01');
do $$begin perform hrd.berkah_jalankan_bulanan(); end$$;
select ok(exists(select from hrd.berkah_bulan where bulan='2095-02-01' and salin_dari is null)
  and not exists(select from hrd.berkah_voucher where bulan='2095-02-01'),
  'Bulan sebelumnya yang kosong tidak dianggap salinan pengaturan');
set local role authenticated;
select lives_ok($$select public.hrd_berkah_simpan_kuota('2095-02-01',0,20000,1,
  '[{"id":"P56","dapat":false,"bonus":false}]')$$,'Pengaturan Outlet boleh disimpan dengan semua saklar mati');
select is(public.hrd_berkah_baca('2095-02-01')#>>'{outlet_diatur}','true','Outlet yang sengaja dimatikan tetap tercatat sebagai sudah diatur');
reset role;
select * from finish();
rollback;
