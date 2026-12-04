begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

create function pg_temp.id(n text) returns uuid language sql immutable as $$select md5('p11b:'||n)::uuid$$;
insert into public.undangan(alamat,peran)
select 'p11b-'||r||chr(64)||'example.test',r from unnest(enum_range(null::public.peran)) r;
insert into auth.users(id,email,raw_app_meta_data)
select pg_temp.id(r::text),'p11b-'||r||chr(64)||'example.test','{"provider":"google"}'
from unnest(enum_range(null::public.peran)) r;
insert into ck.pembeli(id,nama,telepon,status) values
(pg_temp.id('pembeli'),'Pembeli Uji','uji-lama','aktif'),
(pg_temp.id('nonaktif'),'Pembeli Nonaktif','uji','nonaktif'),
(pg_temp.id('bebas'),'Pembeli Bebas','uji','aktif');
insert into ck.bahan(id,sku,nama,bisa_dijual,harga_modal_awal) values
(pg_temp.id('dagang'),'P11B-D','Barang Dagang Uji',true,4),
(pg_temp.id('kosong'),'P11B-K','Barang Tanpa Harga Uji',true,null),
(pg_temp.id('biasa'),'P11B-B','Bahan Biasa Uji',false,null);
insert into ck.bahan_satuan(bahan_id,urutan,satuan,konversi_ke_dasar,sku)
select id,1,'pcs',1,sku from ck.bahan where sku like 'P11B-%';
insert into ck.stok_saldo(jenis_item,item_id,harga_modal)
select 'bahan',id,harga_modal_awal from ck.bahan where sku like 'P11B-%';
insert into ck.produk(id,kode,nama,jenis_produk,satuan_hasil,produk_induk_id) values
(pg_temp.id('produk'),'P11B-P','Produk Uji','Produk','g',null),
(pg_temp.id('sub'),'P11B-S','Sub Produk Uji','Sub Produk','g',null),
(pg_temp.id('varian'),'P11B-V','Produk Uji Botol','Varian','botol',pg_temp.id('produk')),
(pg_temp.id('varian2'),'P11B-V2','Produk Uji Kotak','Varian','kotak',pg_temp.id('produk'));
create temp table hasil(nama text primary key, isi jsonb);
grant select,insert on hasil to authenticated;
create function pg_temp.nota(n text) returns uuid language sql as $$
  select (isi->>'id')::uuid from hasil where nama=n
$$;
create function pg_temp.ref(n text) returns jsonb language sql as $$select jsonb_build_object('id',pg_temp.nota(n))$$;
create function pg_temp.harga(n text,h numeric,j text default 'bahan') returns jsonb language sql as $$
  select ck_ubah_harga_jual(jsonb_build_object('jenis_item',j,'item_id',pg_temp.id(n),'harga',h))
$$;
create function pg_temp.baris(n text,q numeric,h numeric,manual boolean default false,j text default 'bahan') returns jsonb
language sql as $$
  select jsonb_build_object('jenis_item',j,'item_id',pg_temp.id(n),'qty',q,'harga',h,'harga_diubah',manual)
$$;
create function pg_temp.baru(t date,b jsonb,p text default 'pembeli') returns jsonb language sql as $$
  select jsonb_build_object('tanggal',t,'pembeli_id',pg_temp.id(p),'baris',jsonb_build_array(b))
$$;
create function pg_temp.opname(t date,q numeric) returns void language plpgsql as $$
begin
  perform ck_simpan_opname(jsonb_build_object('tanggal',t,'baris',jsonb_build_array(
    jsonb_build_object('item_id',pg_temp.id('dagang'),'rincian_satuan',jsonb_build_object('pcs',q)))));
end $$;
create function pg_temp.saldo(n text,j text default 'bahan') returns numeric language sql as $$
  select saldo::numeric from ck_stok_saldo where jenis_item::text=j and item_id=pg_temp.id(n)
$$;

set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.id('owner')::text,true);
select is(pg_temp.harga('dagang',10)#>>'{baris,0,harga}','10','Owner mengatur master');
select is(pg_temp.harga('varian',22,'produk')#>>'{baris,0,harga}','22','Owner mengatur harga Varian');
select is((select jumlah_kelompok from ck_harga_produk where item_id=pg_temp.id('varian')),2::bigint,'Varian dikelompokkan per induk');
select is((select harga_modal::numeric from ck_harga_produk where item_id=pg_temp.id('dagang')),4::numeric,'Owner membaca modal');
select is((select margin_persen from ck_harga_produk where item_id=pg_temp.id('dagang')),60::numeric,'Margin memakai harga jual');
select is((select count(*) from ck_harga_produk where item_id in (pg_temp.id('sub'),pg_temp.id('produk'),pg_temp.id('biasa'))),
  0::bigint,'Katalog mengecualikan Sub Produk, produk belum dikemas, dan bahan tanpa tanda jual');
select throws_ok($$select pg_temp.harga('sub',2,'produk')$$,'P0001','Pilih barang yang bisa dijual.','Sub Produk tidak bisa diberi harga');
select throws_ok($$select ck_simpan_penjualan(pg_temp.baru('2026-12-03',pg_temp.baris('sub',1,2,false,'produk')))$$,
  'P0001','Pilih barang yang bisa dijual.','Sub Produk tidak bisa masuk Nota');
select throws_ok($$select ck_simpan_penjualan(pg_temp.baru('2026-12-03',pg_temp.baris('produk',1,2,false,'produk')))$$,
  'P0001','Pilih barang yang bisa dijual.','Produk belum dikemas tidak bisa masuk Nota');
select throws_ok($$select ck_simpan_penjualan(pg_temp.baru('2026-12-03',pg_temp.baris('dagang',1,10),'nonaktif'))$$,
  'P0001','Pilih Pembeli yang masih aktif.','Nota baru menolak Pembeli nonaktif');
select pg_temp.opname('2026-12-01',10);
select pg_temp.opname('2026-12-02',10);

set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.id('manager')::text,true);
select throws_ok($$select pg_temp.harga('dagang',11)$$,'42501','AKSES_DITOLAK','Manager tidak dapat mengubah master');
insert into hasil values('manual',ck_simpan_penjualan(pg_temp.baru('2026-12-03',pg_temp.baris('kosong',0.5,7,true))));
insert into hasil values('varian',ck_simpan_penjualan(pg_temp.baru('2026-12-03',pg_temp.baris('varian',1,22,false,'produk'))));
select throws_ok($$select ck_hapus_produk(jsonb_build_object('produk_id',pg_temp.id('produk')))$$,
  'P0001','Produk sudah pernah dipakai. Nonaktifkan produk.','Referensi Varian di Draf melindungi induk dari Hapus');

select set_config('request.jwt.claim.sub',pg_temp.id('inventory')::text,true);
select throws_ok($$select pg_temp.harga('dagang',11)$$,'42501','AKSES_DITOLAK','Inventory tidak dapat mengubah master');
select is((select harga_jual::numeric from ck_harga_produk where item_id=pg_temp.id('dagang')),10::numeric,'Inventory dapat membaca master');
select throws_ok($$select ck_simpan_penjualan(pg_temp.baru('2026-12-03',pg_temp.baris('dagang',2,9,true)))$$,
  'P0001','Harga baris hanya bisa diubah Management atau Manager.','Inventory tidak bisa membuat override');
select throws_ok($$select ck_final_penjualan(pg_temp.baru('2026-12-03',pg_temp.baris('kosong',1,null)))$$,
  'P0001','Ada barang yang belum punya Harga Jual. Minta Management mengisi Harga Produk, lalu tambahkan ulang barang itu.',
  'Final Inventory menolak master kosong');
select throws_ok($$select ck_final_penjualan(pg_temp.ref('manual')||
  jsonb_build_object('baris',jsonb_build_array(pg_temp.baris('kosong',0.5,9,true))))$$,
  'P0001','Harga baris hanya bisa diubah Management atau Manager.','Inventory tidak bisa mengubah override Manager');
insert into hasil values('manual-final',ck_final_penjualan(pg_temp.ref('manual')));
select is((select harga_diubah_oleh from ck_penjualan_baris where penjualan_id=pg_temp.nota('manual')),
  pg_temp.id('manager'),'Final Inventory mempertahankan harga dan pelaku manual tersimpan');
select is((select harga::numeric from ck_penjualan_baris where penjualan_id=pg_temp.nota('manual')),7::numeric,'Harga manual tanpa master tetap sah');
select is((select total::numeric from ck_penjualan where id=pg_temp.nota('manual')),4::numeric,'Subtotal Rp3,5 dibulatkan ke Rp4');
insert into hasil values('draf',ck_simpan_penjualan(pg_temp.baru('2026-12-03',pg_temp.baris('dagang',12,8))));
select is((select isi#>>'{harga_diperbarui,0,baru}' from hasil where nama='draf'),'10','Harga otomatis usang disegarkan saat Simpan');
select is(pg_temp.saldo('dagang'),10::numeric,'Simpan Draf tidak memotong stok');
select throws_ok($$select ck_void_penjualan(pg_temp.ref('draf')||'{"alasan_void":"Uji"}')$$,
  'P0001','VOID_HANYA_FINAL','Void Draf ditolak');
select is(ck_hapus_penjualan_draf(pg_temp.ref('varian'))->>'id',pg_temp.nota('varian')::text,'Inventory dapat Hapus Draf seperti PO');
select is((select count(*) from ck_penjualan_baris where penjualan_id=pg_temp.nota('varian')),0::bigint,'Hapus Draf menghapus baris');
insert into hasil values('varian-final',ck_final_penjualan(pg_temp.baru('2026-12-03',pg_temp.baris('varian',1,22,false,'produk'))));
select is(pg_temp.saldo('varian','produk'),-1::numeric,'Penjualan Varian memotong satu unit kemasan');
select is(ck_void_penjualan(pg_temp.ref('varian-final')||'{"alasan_void":"Uji Varian"}')->>'status','Void',
  'Inventory dapat Void Nota Final');
select is(pg_temp.saldo('varian','produk'),0::numeric,'Void mengembalikan satu unit kemasan');

select set_config('request.jwt.claim.sub',pg_temp.id('owner')::text,true);
select pg_temp.harga('dagang',13);
select pg_temp.harga('dagang',13);
select set_config('request.jwt.claim.sub',pg_temp.id('inventory')::text,true);
insert into hasil values('final',ck_final_penjualan(pg_temp.ref('draf')));
select matches((select isi->>'nomor' from hasil where nama='final'),'^PJ-20261203-[0-9]{3}$','Nomor Nota mengikuti pola PJ');
select is((select isi#>>'{harga_diperbarui,0,lama}' from hasil where nama='final'),'10','Final melaporkan harga sebelumnya');
select is((select isi#>>'{harga_diperbarui,0,baru}' from hasil where nama='final'),'13','Final menyegarkan harga otomatis');
select is((select isi#>>'{peringatan,0,kurang}' from hasil where nama='final'),'2','Final tetap berhasil dengan peringatan stok kurang');
select is(pg_temp.saldo('dagang'),-2::numeric,'Final mengurangi stok');
select is((select perubahan::numeric from ck_kartu_stok where dokumen_id=pg_temp.nota('final')
  and kolom_daftar='Terjual' and jenis_dokumen='PJ'),-12::numeric,'Final menulis kartu Terjual dengan jenis dokumen PJ');
select is((select barang from ck_penjualan where id=pg_temp.nota('final')),array['Barang Dagang Uji'],'Daftar menyediakan array nama barang');
select is((select total_barang from ck_penjualan where id=pg_temp.nota('final')),1,'Daftar menyediakan jumlah jenis barang');
select throws_ok($$select ck_hapus_penjualan_draf(pg_temp.ref('final'))$$,
  'P0001','DOKUMEN_TERKUNCI','Nota Final tidak bisa dihapus');
select throws_ok($$select ck_final_penjualan(pg_temp.ref('final'))$$,
  'P0001','DOKUMEN_TERKUNCI','Final ulang tidak menggandakan mutasi');

select set_config('request.jwt.claim.sub',pg_temp.id('owner')::text,true);
select pg_temp.harga('dagang',15);
select ck_simpan_pembeli(jsonb_build_object('id',pg_temp.id('pembeli'),'nama','Pembeli Uji Baru','telepon','uji-baru'));
select is((select pembeli_nama::text from ck_penjualan where id=pg_temp.nota('final')),'Pembeli Uji','Nama Pembeli dibekukan saat Final');
select is((select pembeli_telepon from ck_penjualan where id=pg_temp.nota('final')),'uji-lama','Telepon Pembeli dibekukan saat Final');
select is((select harga_jual_master::numeric from ck_penjualan_baris where penjualan_id=pg_temp.nota('final')),13::numeric,
  'Perubahan master setelah Final tidak mengubah snapshot');
select throws_ok($$select ck_hapus_pembeli(jsonb_build_object('id',pg_temp.id('pembeli')))$$,
  'P0001','Pembeli sudah dipakai di Penjualan. Nonaktifkan pembeli.','Pembeli terpakai tidak bisa dihapus');
select lives_ok($$select ck_hapus_pembeli(jsonb_build_object('id',pg_temp.id('bebas')))$$,'Pembeli belum dipakai masih bisa dihapus');
select is(ck_void_penjualan(pg_temp.ref('final')||'{"alasan_void":"Uji balik"}')->>'status','Void','Nota Final dapat dibalik');
select is(pg_temp.saldo('dagang'),10::numeric,'Void mengembalikan stok');
select is((select sum(perubahan)::numeric from ck_kartu_stok where dokumen_id=pg_temp.nota('final')
  and kolom_daftar='Terjual' and tanggal='2026-12-03'),0::numeric,'Void mengimbangi kartu pada tanggal Nota asli');

insert into hasil values('telat',ck_final_penjualan(pg_temp.baru('2026-12-02',pg_temp.baris('dagang',3,15))));
select is((select perubahan::numeric from ck_kartu_stok where dokumen_id=pg_temp.nota('telat')
  and kolom_daftar='Telat Input' and tanggal='2026-12-02'),3::numeric,'Tanggal sama dengan opname mencatat Telat Input');
select is(pg_temp.saldo('dagang'),10::numeric,'Telat Input melindungi patokan fisik');
select ck_void_penjualan(pg_temp.ref('telat')||'{"alasan_void":"Uji telat"}');
select is((select sum(perubahan)::numeric from ck_kartu_stok where dokumen_id=pg_temp.nota('telat')
  and kolom_daftar='Telat Input' and tanggal='2026-12-02'),0::numeric,'Void menghitung ulang Telat Input pada tanggal asli');
insert into hasil values('mundur',ck_final_penjualan(pg_temp.baru('2026-12-01',pg_temp.baris('dagang',2,15))));
select is((select perubahan::numeric from ck_kartu_stok where dokumen_id=pg_temp.nota('mundur')
  and kolom_daftar='Telat Input' and tanggal='2026-12-02'),2::numeric,'Nota mundur menyesuaikan tanggal opname berikutnya');

reset role;
select ok(not has_table_privilege('anon','public.ck_penjualan','SELECT'),'Anon tidak diberi akses view Nota');
select is((select array_agg(harga_baru::numeric order by id) from ck.riwayat_harga_jual where item_id=pg_temp.id('dagang')),
  array[10,13,15]::numeric[],'Trigger menyimpan hanya perubahan harga yang nyata');
select throws_ok($$update ck.riwayat_harga_jual set harga_baru=1$$,
  'P0001','RIWAYAT_HARGA_JUAL_HANYA_TAMBAH','Riwayat harga hanya tambah');
select throws_ok($$delete from ck.pembeli where id=pg_temp.id('pembeli')$$,'23503',null,'FK melindungi Pembeli dari hapus fisik');
update ck.aturan_stok_produksi set mulai='2026-12-01';
set local role authenticated;
insert into hasil values('sebelum-cutoff',ck_final_penjualan(pg_temp.baru('2026-11-30',pg_temp.baris('dagang',1,15))));
select is((select count(*) from ck_kartu_stok where dokumen_id=pg_temp.nota('sebelum-cutoff')),0::bigint,'Nota sebelum mulai stok tanpa mutasi');
select lives_ok($$select ck_void_penjualan(pg_temp.ref('sebelum-cutoff')||'{"alasan_void":"Uji cut-off"}')$$,
  'Nota sebelum cut-off tetap dapat di-Void');
select set_config('request.jwt.claim.sub',pg_temp.id('hrd')::text,true);
select is((select count(*) from ck_harga_produk),0::bigint,'Peran luar CK tidak dapat membaca katalog');
select is((select count(*) from ck_penjualan),0::bigint,'Peran luar CK tidak dapat membaca Nota');
select throws_ok($$select ck_simpan_penjualan(pg_temp.baru('2026-12-03',pg_temp.baris('dagang',1,15)))$$,
  '42501','AKSES_DITOLAK','Peran luar CK tidak dapat menulis Nota');
select * from finish();
rollback;
