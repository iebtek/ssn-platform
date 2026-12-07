begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(10);

insert into public.undangan(alamat,peran) values ('uji-tes-wallet'||chr(64)||'example.test','owner');
insert into auth.users(id,email,raw_app_meta_data)
values ('16100000-0000-0000-0000-000000000001','uji-tes-wallet'||chr(64)||'example.test','{"provider":"google"}');
insert into ck.supplier(id,nama,telepon) values ('16100000-0000-0000-0000-000000000002','Supplier contoh TES','uji');
update fin.wallet_akun_diizinkan set diizinkan=false where id_akun='contoh-kasir';
select ok(not exists(select from fin.akun_bayar() where id='contoh-kasir'),'Izin akun normal berlaku di luar sesi TES');

insert into fin.wallet_tes_staging default values;
select is((select array_agg(id) from fin.akun_bayar()),array['contoh-kasir'],
  'Sesi TES menampilkan satu Kasir tanpa mengubah izin yang tersimpan');
select ok(not has_table_privilege('authenticated','fin.wallet_jadwal_ditahan','SELECT'),'Jadwal tahan hanya untuk operator');
select ok(not has_table_privilege('service_role','fin.wallet_tes_staging','INSERT'),'Pekerja tidak dapat membuat sesi TES');

insert into fin.pembayaran(nomor,supplier_id,tanggal,total,metode,akun_wallet,kategori_wallet,catatan,bukti,dibuat_oleh,peran_pembayar)
select nomor,'16100000-0000-0000-0000-000000000002',current_date,total,'tunai',akun,'Bahan Pasar dan Bahan',catatan,nomor,
  '16100000-0000-0000-0000-000000000001',peran
from (values
  ('BYR-HARGA-LAIN',2000,'contoh-kasir','TES','owner'),
  ('BYR-AKUN-LAIN',1000,'contoh-b','TES','owner'),
  ('BYR-BUKAN-TES',1000,'contoh-kasir','Pembayaran biasa','owner'),
  ('BYR-PERAN-LAIN',1000,'contoh-kasir','TES','manager'),
  ('BYR-TES-1',1000,'contoh-kasir','Gula 1kg · Supplier TES','owner'),
  ('BYR-TES-2',1000,'contoh-kasir','Gula 2kg · Supplier TES','owner')
) f(nomor,total,akun,catatan,peran);
select is((select array_agg(nomor) from fin.pembayaran where nomor like 'BYR-%' and wallet_coba_pada<=now()
  and dibuat_oleh='16100000-0000-0000-0000-000000000001'),array['BYR-TES-1'],
  'Hanya pembayaran TES Owner pertama yang bisa dikirim');
select is((select count(*) from fin.wallet_jadwal_ditahan),5::bigint,'Jadwal baru ditahan secara tahan lama');
update fin.pembayaran set wallet_coba_pada=now() where nomor='BYR-TES-2';
select is((select wallet_coba_pada from fin.pembayaran where nomor='BYR-TES-2'),'infinity'::timestamptz,
  'Penjadwalan ulang tidak membuka pembayaran TES kedua');
select is((select coba_pada from fin.wallet_jadwal_ditahan j join fin.pembayaran p on p.id=j.pembayaran_id
  where p.nomor='BYR-TES-2'),now(),'Jadwal aslinya tetap tersimpan');
insert into fin.wallet_akun_diizinkan(id_akun,nama,diizinkan) values ('kasir-ganda','Kasir',true);
select is((select count(*) from fin.akun_bayar()),0::bigint,'Nama Kasir ambigu menutup pilihan saat tes');
delete from fin.wallet_tes_staging;
select ok(not exists(select from fin.akun_bayar() where id='contoh-kasir'),'Izin Kasir lama pulih setelah sesi ditutup');
select * from finish();
rollback;
