begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public,extensions;
select plan(13);

insert into public.undangan(alamat,peran) values
  ('p7k-inventory'||chr(64)||'example.test','inventory'),
  ('p7k-hrd'||chr(64)||'example.test','hrd');
insert into auth.users(id,email,raw_app_meta_data) values
  (md5('p7k-inventory')::uuid,'p7k-inventory'||chr(64)||'example.test','{"provider":"google"}'),
  (md5('p7k-hrd')::uuid,'p7k-hrd'||chr(64)||'example.test','{"provider":"google"}');

set local role authenticated;
select set_config('request.jwt.claim.sub',md5('p7k-inventory')::uuid::text,true);
select ok(ck_kategori_tambah('  P7k Bahan  ', 'bahan') is not null, 'Inventory dapat menambah kategori');
select ck_kategori_tambah('P7k Kosong', 'bahan');
select ck_kategori_tambah('P7k Produk', 'produk');
select throws_ok($$select ck_kategori_tambah(' p7K bahan ', 'bahan')$$,
  'P0001','Nama kategori sudah dipakai.','tolak nama kembar tanpa membedakan huruf dan spasi tepi');
select throws_ok($$select ck_kategori_tambah(repeat('X',31), 'bahan')$$,
  'P0001','Nama kategori maksimal 30 karakter.','batas panjang nama');
select is((select dipakai from ck_kategori_daftar('bahan') where nama = 'P7k Bahan'),0::bigint,'nama dirapikan dan hitungan awal nol');
select is((select count(*) from ck_kategori_daftar('bahan') where nama = 'P7k Produk'),0::bigint,'daftar tersaring menurut jenis');

select ck_simpan_bahan(jsonb_build_object('nama','P7k Aktif','sku','P7K-AKTIF','kategori_baru','P7k Bahan',
  'satuan','[{"satuan":"g","konversi_ke_dasar":1}]'::jsonb));
select ck_simpan_bahan(jsonb_build_object('nama','P7k Nonaktif','sku','P7K-NONAKTIF','status','nonaktif',
  'kategori_baru','P7k Bahan','satuan','[{"satuan":"g","konversi_ke_dasar":1}]'::jsonb));
select ck_simpan_bahan(jsonb_build_object('nama','P7k Terhapus','sku','P7K-TERHAPUS','kategori_baru','P7k Bahan',
  'satuan','[{"satuan":"g","konversi_ke_dasar":1}]'::jsonb));

reset role;
update ck.bahan set dihapus_pada=now() where sku='P7K-TERHAPUS';
insert into ck.produk(kode, nama, satuan_hasil, kategori_id)
select 'P7K-PRODUK', 'P7k Produk Uji', 'pcs', id from ck.kategori where nama='P7k Produk';
set local role authenticated;

select is((select dipakai from ck_kategori_daftar('bahan') where nama='P7k Bahan'),3::bigint,
  'kategori_baru tetap berjalan dan hitungan mencakup bahan nonaktif serta terhapus');
select is((select dipakai from ck_kategori_daftar('produk') where nama='P7k Produk'),1::bigint,'produk juga dihitung');
select throws_ok($$select ck_kategori_hapus((select id from ck_kategori_daftar('bahan') where nama='P7k Bahan'))$$,
  'P0001','Dipakai 3 bahan. Pindahkan dulu ke kategori lain.','kategori terpakai tidak bisa dihapus');
select throws_ok($$select ck_kategori_ubah((select id from ck_kategori_daftar('bahan') where nama='P7k Bahan'), 'p7k kosong')$$,
  'P0001','Nama kategori sudah dipakai.','ubah nama juga menolak duplikat');
select ck_kategori_ubah((select id from ck_kategori_daftar('bahan') where nama='P7k Bahan'), 'P7k Nama Baru');
select is((select k.nama from ck_bahan b join ck_kategori k on k.id=b.kategori_id where b.sku='P7K-AKTIF'),
  'P7k Nama Baru','nama baru langsung terlihat lewat kategori bahan yang sama');
select lives_ok($$select ck_kategori_hapus((select id from ck_kategori_daftar('bahan') where nama='P7k Kosong'))$$,
  'kategori kosong dapat dihapus');
select is((select count(*) from ck_kategori_daftar('bahan') where nama='P7k Kosong'),0::bigint,'kategori sudah hilang');
select set_config('request.jwt.claim.sub',md5('p7k-hrd')::uuid::text,true);
select throws_ok($$select ck_kategori_daftar('bahan')$$,'42501','AKSES_DITOLAK','RPC memeriksa izin CK');

select * from finish();
rollback;
