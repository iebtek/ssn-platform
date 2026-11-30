begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(9);

create function pg_temp.id(n text) returns uuid language sql immutable as $$select md5('p12c:'||n)::uuid$$;
create function pg_temp.hari() returns date language sql stable as $$select (now() at time zone 'Asia/Jakarta')::date$$;
insert into public.undangan(alamat,peran) values('p12c-owner'||chr(64)||'example.test','owner');
insert into auth.users(id,email,raw_app_meta_data)
values(pg_temp.id('owner'),'p12c-owner'||chr(64)||'example.test','{"provider":"google"}');
insert into ck.bahan(id,sku,nama,harga_modal_awal,frekuensi_opname)
values (pg_temp.id('bahan'),'P12C-B','Tepung Uji P12c',1,'{"setiap":1,"periode":"hari","hari":[]}');
insert into ck.bahan_satuan(bahan_id,urutan,satuan,konversi_ke_dasar) values
  (pg_temp.id('bahan'),1,'g',1),(pg_temp.id('bahan'),2,'pack',1000),(pg_temp.id('bahan'),3,'sak',25000);
insert into ck.stok_saldo(jenis_item,item_id,harga_modal) values ('bahan',pg_temp.id('bahan'),1);
insert into ck.produk(id,kode,nama,jenis_produk,satuan_hasil) values (pg_temp.id('induk'),'P12C-I','Saus Uji P12c','Produk','g');
insert into ck.pembeli(id,nama,telepon,status) values (pg_temp.id('pembeli'),'Pembeli Uji P12c','uji','aktif');

set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.id('owner')::text,true);
create temp table hasil(nama text primary key,data jsonb);
create function pg_temp.hasil(n text) returns uuid language sql as $$select (data->>'id')::uuid from hasil where nama=n$$;
insert into hasil values ('acuan',jsonb_build_object('id',ck_simpan_acuan_packing(jsonb_build_object(
  'nama','P12c Botol','satuan_kemasan_id',ck_atur_satuan_kemasan('{"aksi":"tambah","nama":"P12c botol"}'),
  'bahan',jsonb_build_array(jsonb_build_object('bahan_id',pg_temp.id('bahan'),'jumlah',1))))));
select ck_aktifkan_resep(jsonb_build_object('alasan_perubahan','Uji opname','versi_id',
  ck_simpan_draf_resep(jsonb_build_object('produk_id',pg_temp.id('induk'),'hasil_standar',100,
    'baris',jsonb_build_array(jsonb_build_object('jenis_item','bahan','item_id',pg_temp.id('bahan'),'takaran',1)),
    'kemasan',jsonb_build_array(jsonb_build_object('acuan_packing_id',pg_temp.hasil('acuan'),'isi',10))))));
insert into hasil select 'varian',jsonb_build_object('id',id) from ck_produk where produk_induk_id=pg_temp.id('induk');
select is((select isi_per_varian from ck_daftar_stok where item_id=pg_temp.hasil('varian')),10::numeric,
  'isi per varian dari resep Aktif');
insert into hasil values ('log',ck_simpan_log_masak(jsonb_build_object('produk_id',pg_temp.id('induk'),
  'tanggal',pg_temp.hari()-1,'batch',1,'hasil_real',100)));
select ck_simpan_packing(jsonb_build_object('log_id',pg_temp.hasil('log'),'tanggal',pg_temp.hari()-1,
  'baris',jsonb_build_array(jsonb_build_object('varian_id',pg_temp.hasil('varian'),'jumlah',2,'tidak_lolos',0))));
select is((select packing_keluar from ck_rekap_stok(pg_temp.hari()-1,pg_temp.hari()-1)
  where item_id=pg_temp.id('induk')),20::numeric,'rekap menandai pindahan curah internal');
select is((select packing_masuk from ck_rekap_stok(pg_temp.hari()-1,pg_temp.hari()-1)
  where item_id=pg_temp.hasil('varian')),2::numeric,'rekap menandai pindahan varian internal');
insert into hasil values ('opname',ck_simpan_opname(jsonb_build_object('tanggal',pg_temp.hari(),'baris',jsonb_build_array(
  jsonb_build_object('item_id',pg_temp.id('bahan'),'rincian_satuan','{"g":500,"pack":10,"sak":2}'::jsonb),
  jsonb_build_object('jenis_item','produk','item_id',pg_temp.id('induk'),'rincian_satuan','{"g":null}'::jsonb,'catatan','Belum dihitung'),
  jsonb_build_object('jenis_item','produk','item_id',pg_temp.hasil('varian'),'rincian_satuan','{"P12c botol":8}'::jsonb,'catatan','Uji per varian')
))));
select is((select stok_fisik::numeric from ck_stok_opname_baris where opname_id=pg_temp.hasil('opname') and item_id=pg_temp.id('bahan')),
  60500::numeric,'campur tiga satuan menjadi satu stok fisik bahan');
select is((select rincian_satuan from ck_stok_opname_baris where opname_id=pg_temp.hasil('opname') and item_id=pg_temp.id('bahan')),
  '{"g":500,"pack":10,"sak":2}'::jsonb,'input per satuan tersimpan');
select is((select saldo::numeric from ck_daftar_stok where item_id=pg_temp.id('induk')),80::numeric,'anak kosong tidak mengubah saldo curah');
select is((select saldo::numeric from ck_daftar_stok where item_id=pg_temp.hasil('varian')),8::numeric,'anak varian punya saldo sendiri');
select is((select barang from ck_stok_opname where id=pg_temp.hasil('opname')),array['Tepung Uji P12c','Saus Uji P12c'],
  'daftar opname menghitung produk satu kali');

select ck_ubah_harga_jual(jsonb_build_object('jenis_item','produk','item_id',pg_temp.hasil('varian'),'harga',25));
select ck_final_penjualan(jsonb_build_object('tanggal',pg_temp.hari()+1,'pembeli_id',pg_temp.id('pembeli'),
  'baris',jsonb_build_array(jsonb_build_object('jenis_item','produk','item_id',pg_temp.hasil('varian'),'qty',5,'harga',25))));
select throws_ok($$select ck_void_opname(jsonb_build_object('id',pg_temp.hasil('opname'),'alasan_void','Uji saldo minus'))$$,
  'P0001','STOK_MINUS','Void ditolak saat stok varian kemudian minus');

select * from finish();
rollback;
