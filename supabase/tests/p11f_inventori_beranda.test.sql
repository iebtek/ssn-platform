begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

create function pg_temp.id(n text) returns uuid language sql immutable as $$select md5('p11f:'||n)::uuid$$;
create function pg_temp.hari() returns date language sql stable as $$select (now() at time zone 'Asia/Jakarta')::date$$;
insert into public.undangan(alamat,peran)
select 'p11f-'||r||chr(64)||'example.test',r from unnest(enum_range(null::public.peran)) r;
insert into auth.users(id,email,raw_app_meta_data)
select pg_temp.id(r::text),'p11f-'||r||chr(64)||'example.test','{"provider":"google"}'
from unnest(enum_range(null::public.peran)) r;
insert into ck.bahan(id,sku,nama,harga_modal_awal) values
(pg_temp.id('bahan'),'P11F-B','Bahan Uji Inventori',10);
insert into ck.bahan_satuan(bahan_id,urutan,satuan,konversi_ke_dasar) values (pg_temp.id('bahan'),1,'g',1);
insert into ck.stok_saldo(jenis_item,item_id,harga_modal) values ('bahan',pg_temp.id('bahan'),10);
insert into ck.produk(id,kode,nama,jenis_produk,satuan_hasil) values (pg_temp.id('induk'),'P11F-I','Saus Uji Inventori','Produk','g');
insert into ck.pembeli(id,nama,telepon,status) values (pg_temp.id('pembeli'),'Pembeli Uji Inventori','uji','aktif');

set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.id('owner')::text,true);
create temp table hasil(nama text primary key,data jsonb);
create function pg_temp.hasil(n text) returns uuid language sql as $$select (data->>'id')::uuid from hasil where nama=n$$;
insert into hasil values ('acuan',jsonb_build_object('id',ck_simpan_acuan_packing(jsonb_build_object(
  'nama','P11f Botol','satuan_kemasan_id',ck_atur_satuan_kemasan('{"aksi":"tambah","nama":"P11f botol"}'),
  'bahan',jsonb_build_array(jsonb_build_object('bahan_id',pg_temp.id('bahan'),'jumlah',1))))));
select ck_aktifkan_resep(jsonb_build_object('alasan_perubahan','Uji inventori','versi_id',
  ck_simpan_draf_resep(jsonb_build_object('produk_id',pg_temp.id('induk'),'hasil_standar',100,
    'baris',jsonb_build_array(jsonb_build_object('jenis_item','bahan','item_id',pg_temp.id('bahan'),'takaran',80)),
    'kemasan',jsonb_build_array(jsonb_build_object('acuan_packing_id',pg_temp.hasil('acuan'),'isi',10))))));
insert into hasil select 'varian',jsonb_build_object('id',id) from ck_produk where produk_induk_id=pg_temp.id('induk');
select is((select saldo::numeric from ck_daftar_stok where item_id=pg_temp.hasil('varian')),0::numeric,'varian baru tampil tanpa mutasi');
select is((select produk_induk_id from ck_daftar_stok where item_id=pg_temp.hasil('varian')),pg_temp.id('induk'),'view menyimpan induk varian');
insert into hasil values ('log',ck_simpan_log_masak(jsonb_build_object('produk_id',pg_temp.id('induk'),
  'tanggal',pg_temp.hari(),'batch',1,'hasil_real',90,'catatan','Uji selisih')));
select ck_simpan_packing(jsonb_build_object('log_id',pg_temp.hasil('log'),'tanggal',pg_temp.hari(),'catatan_qc','Uji selisih',
  'baris',jsonb_build_array(jsonb_build_object('varian_id',pg_temp.hasil('varian'),'jumlah',4,'tidak_lolos',0))));
select ck_simpan_rencana(jsonb_build_object('tanggal',pg_temp.hari()+1,'baris',
  jsonb_build_array(jsonb_build_object('produk_id',pg_temp.id('induk'),'batch',1,'pic','Tim CK'))));
select ck_ubah_harga_jual(jsonb_build_object('jenis_item','produk','item_id',pg_temp.hasil('varian'),'harga',25));
insert into hasil values ('penjualan-awal',ck_beranda()->'penjualan');
create function pg_temp.total_hari(seri jsonb) returns numeric language sql stable as $$
  select coalesce(sum((t->>'nilai')::numeric),0) from jsonb_array_elements(seri) t where t->>'tanggal'=pg_temp.hari()::text
$$;
insert into hasil values ('nota',ck_final_penjualan(jsonb_build_object('tanggal',pg_temp.hari(),'pembeli_id',pg_temp.id('pembeli'),
  'baris',jsonb_build_array(jsonb_build_object('jenis_item','produk','item_id',pg_temp.hasil('varian'),'qty',2,'harga',25,'harga_diubah',false)))));

select results_eq($$select saldo::numeric,harga_modal::numeric from ck_daftar_stok where item_id=pg_temp.id('induk')$$,
  $$values (50::numeric,8.888888888889::numeric)$$,'saldo induk dan modal aktual curah');
select is((select saldo::numeric from ck_daftar_stok where item_id=pg_temp.hasil('varian')),2::numeric,'stok varian berkurang saat Nota Final');
select results_eq($$select hasil_produksi,pakai_produksi,terjual,saldo_akhir
  from ck_rekap_stok(pg_temp.hari(),pg_temp.hari()) where item_id=pg_temp.id('induk')$$,
  $$values (90::numeric,40::numeric,0::numeric,50::numeric)$$,'rekap induk memisahkan hasil dan pakai');
select results_eq($$select hasil_produksi,pakai_produksi,terjual,saldo_akhir
  from ck_rekap_stok(pg_temp.hari(),pg_temp.hari()) where item_id=pg_temp.hasil('varian')$$,
  $$values (4::numeric,0::numeric,2::numeric,2::numeric)$$,'rekap varian memisahkan hasil dan terjual');
select results_eq($$select nota_id,nota_nomor,nota_tanggal from ck_kartu_stok
  where item_id=pg_temp.hasil('varian') and kolom_daftar='Terjual'$$,
  $$select id,nomor::text,tanggal from ck_penjualan where id=pg_temp.hasil('nota')$$,'pergerakan menunjuk Nota yang tepat');
select is(pg_temp.total_hari(ck_beranda()->'penjualan') -
  (select pg_temp.total_hari(data) from hasil where nama='penjualan-awal'),50::numeric,'Beranda menjumlah Nota Final pada hari fixture');
select is((select (r->>'batch')::numeric from jsonb_array_elements(ck_beranda()#>'{produksi,rencana}') r
  where r->>'id'=pg_temp.hasil('log')::text),1::numeric,'Beranda membaca Log hari ini');
select is((select (w->>'persen')::numeric from jsonb_array_elements(ck_beranda()#>'{produksi,waste}') w
  where w->>'id'=pg_temp.id('induk')::text),10::numeric,'Beranda menghitung waste terhadap hasil standar');
select is((select (k->>'kurang')::numeric from jsonb_array_elements(ck_beranda()#>'{produksi,kurang}') k
  where k->>'id'=pg_temp.id('bahan')::text),164::numeric,'Beranda menghitung bahan kurang dari rencana dan saldo');

insert into hasil values ('log-lalu',ck_simpan_log_masak(jsonb_build_object('produk_id',pg_temp.id('induk'),
  'tanggal',pg_temp.hari()-1,'batch',1,'hasil_real',100)));
select is((select (b->>'sisa')::numeric from jsonb_array_elements(ck_beranda()#>'{produksi,belumDikemas}') b
  where b->>'id'=pg_temp.hasil('log-lalu')::text),100::numeric,'Beranda membaca sisa belum dikemas dari hari sebelumnya');

select ck_void_penjualan(jsonb_build_object('id',pg_temp.hasil('nota'),'alasan_void','Uji inventori'));
select is((select saldo::numeric from ck_daftar_stok where item_id=pg_temp.hasil('varian')),4::numeric,'Void mengembalikan saldo varian');
select is((select terjual from ck_rekap_stok(pg_temp.hari(),pg_temp.hari()) where item_id=pg_temp.hasil('varian')),0::numeric,'Void menetralkan rekap Terjual');
select is(ck_beranda()->'penjualan',(select data from hasil where nama='penjualan-awal'),'Beranda mengecualikan Nota Void');

select set_config('request.jwt.claim.sub',pg_temp.id('inventory')::text,true);
select ok((select harga_modal > 0 from ck_daftar_stok where item_id=pg_temp.id('induk')),'Inventory dapat membaca modal produk');
select ok((ck_beranda()->>'nilaiStok')::numeric > 0,'Inventory dapat membaca nilai stok');
select is((select count(*) from ck_daftar_stok where item_id=pg_temp.id('induk')),1::bigint,'Inventory dapat membaca kuantitas');
select set_config('request.jwt.claim.sub',pg_temp.id('hrd')::text,true);
select is_empty('select * from ck_daftar_stok','akun luar CK tidak bisa membaca saldo');
select is_empty('select * from ck_kartu_stok','akun luar CK tidak bisa membaca pergerakan');
select throws_ok('select ck_beranda()','42501','AKSES_DITOLAK','akun luar CK ditolak Beranda');
select throws_ok('select ck_rekap_stok(current_date,current_date)','42501','AKSES_DITOLAK','akun luar CK ditolak rekap');

select * from finish();
rollback;
