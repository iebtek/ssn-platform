begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public,extensions;
select no_plan();

-- Tes berjalan dalam transaksi yang dibatalkan, termasuk ketika jalur berisi data contoh.
truncate ck.bahan,ck.produk cascade;

insert into public.undangan(alamat,peran)
values ('p3-nama'||chr(64)||'example.test','owner');
insert into auth.users(id,email,raw_app_meta_data)
values (md5('p3-nama')::uuid,'p3-nama'||chr(64)||'example.test','{"provider":"google"}');
set local role authenticated;
select set_config('request.jwt.claim.sub',md5('p3-nama')::uuid::text,true);

create function pg_temp.bahan(n text, sku text) returns jsonb language sql as $$
  select jsonb_build_object('nama',n,'sku',sku,'satuan','[{"satuan":"g","konversi_ke_dasar":1}]'::jsonb)
$$;
create function pg_temp.produk(n text) returns jsonb language sql as $$
  select jsonb_build_object('nama',n,'jenis_produk','Produksi','satuan_hasil','g','disimpan_sebagai_stok',true)
$$;
create function pg_temp.paket(b jsonb, p jsonb) returns jsonb language sql as $$
  select jsonb_build_object('bahan',b,'produk',p,'supplier','[]'::jsonb)
$$;

select throws_ok(
  $$select ck_simpan_bahan(pg_temp.bahan(repeat('A',31),'P3-NAMA-TOLAK'))$$,
  'P0001','Nama lebih dari 30 karakter','form tambah tetap dibatasi pada tabel kosong');
create temp table paket_awal as
select pg_temp.paket(
  jsonb_build_array(pg_temp.bahan(repeat('B',36),'P3-NAMA-B1'),pg_temp.bahan(repeat('C',31),'P3-NAMA-B2')),
  '[]') as d;
select is(ck_periksa_nama_impor(d),'{"bahan":[],"produk":[]}'::jsonb,
  'pratinjau menerima nama lama pada impor pertama') from paket_awal;
select is_empty($$select * from ck_bahan$$,'pratinjau tidak menulis');
select is(ck_impor_awal(d),'{"dibuat":2,"diperbarui":0,"dilewati":0}'::jsonb,
  'semua baris bahan pertama diterima meski baris sebelumnya sudah ditulis') from paket_awal;
select is(ck_impor_awal(d),'{"dibuat":0,"diperbarui":0,"dilewati":2}'::jsonb,
  'impor ulang nama lama yang persis sama dilewati') from paket_awal;
select is(ck_impor_awal(pg_temp.paket('[]',jsonb_build_array(pg_temp.produk(repeat('P',32))))),
  '{"dibuat":1,"diperbarui":0,"dilewati":0}'::jsonb,'tabel produk kosong tetap menerima impor awal saat bahan sudah ada');

create temp table paket_lanjutan as
select pg_temp.paket(
  jsonb_build_array(pg_temp.bahan(repeat('N',31),'P3-NAMA-B3'),pg_temp.bahan(repeat('b',36),'P3-NAMA-B1')),
  jsonb_build_array(pg_temp.produk(repeat('Z',31)),pg_temp.produk(repeat('p',32)))) as d;
select is(ck_periksa_nama_impor(d),
  jsonb_build_object('bahan',array[repeat('N',31),repeat('b',36)],'produk',array[repeat('Z',31),repeat('p',32)]),
  'pratinjau menandai nama baru dan perubahan kapitalisasi yang terlalu panjang') from paket_lanjutan;
select throws_ok($$select ck_impor_awal(d) from paket_lanjutan$$,
  'P0001','Nama lebih dari 30 karakter','server menolak impor lanjutan dari pemanggil langsung');
select lives_ok($$select ck_simpan_bahan(pg_temp.bahan(nama,sku)||jsonb_build_object('id',id,'monitor',true))
  from ck_bahan where sku='P3-NAMA-B1'$$,'form boleh menyimpan perubahan lain pada nama lama 36 karakter');
select throws_ok($$select ck_simpan_bahan(pg_temp.bahan(repeat('X',31),sku)||jsonb_build_object('id',id))
  from ck_bahan where sku='P3-NAMA-B1'$$,'P0001','Nama lebih dari 30 karakter','form menolak perubahan ke nama 31 karakter');
select lives_ok($$select ck_simpan_bahan(pg_temp.bahan(repeat('X',30),sku)||jsonb_build_object('id',id))
  from ck_bahan where sku='P3-NAMA-B1'$$,'form menerima perubahan ke nama 30 karakter');

select * from finish();
rollback;
