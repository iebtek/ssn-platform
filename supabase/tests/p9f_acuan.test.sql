begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

insert into public.undangan(alamat,peran)
select 'p9f-'||r||chr(64)||'example.test',r from unnest(enum_range(null::public.peran)) r;
insert into auth.users(id,email,raw_app_meta_data)
select md5('p9f-'||r)::uuid,'p9f-'||r||chr(64)||'example.test','{"provider":"google"}'
from unnest(enum_range(null::public.peran)) r;

insert into ck.bahan(id,sku,nama,harga_modal_awal) values
  (md5('bahan-resep')::uuid,'P9F-G','Tepung Uji Acuan',32),
  (md5('bahan-packing')::uuid,'P9F-P','Botol Uji Acuan',3000),
  (md5('bahan-kosong')::uuid,'P9F-N','Tanpa Modal Uji',null);
insert into ck.bahan_satuan(bahan_id,urutan,satuan,konversi_ke_dasar) values
  (md5('bahan-resep')::uuid,1,'g',1),(md5('bahan-packing')::uuid,1,'pcs',1);
insert into ck.stok_saldo(jenis_item,item_id,harga_modal)
select 'bahan',id,harga_modal_awal from ck.bahan where id in (md5('bahan-resep')::uuid,md5('bahan-packing')::uuid,md5('bahan-kosong')::uuid);
insert into ck.produk(id,kode,nama,jenis_produk,satuan_hasil,hasil_real_awal) values
  (md5('produk-impor')::uuid,'P9F-IMPOR','Produk Impor Uji','Produk','g',null),
  (md5('produk-impor-varian')::uuid,'P9F-IMPV','Produk Varian Impor Uji','Produk','g',null),
  (md5('produk-impor-kurang')::uuid,'P9F-IMPK','Produk Impor Kurang Uji','Produk','g',null),
  (md5('produk-utama')::uuid,'P9F-UTAMA','Minyak Uji','Produk','g',4000);

select ok((select relrowsecurity from pg_class where oid='ck.resep_versi'::regclass),'RLS versi aktif');
select ok(not has_table_privilege('authenticated','ck.resep_versi','select,insert,update,delete'),'klien tidak punya hak tabel');
select ok(not has_function_privilege('anon','public.ck_acuan_produksi(jsonb)','execute'),'anon tidak punya akses RPC');

set local role authenticated;
select set_config('request.jwt.claim.sub',md5('p9f-owner')::uuid::text,true);
create temp table kunci(nama text primary key,id uuid not null);
insert into kunci values ('induk',md5('produk-utama')::uuid);
insert into kunci values ('satuan',ck_atur_satuan_kemasan('{"aksi":"tambah","nama":"botol"}'));
insert into kunci select 'packing',ck_simpan_acuan_packing(jsonb_build_object('nama','Kemasan Uji','satuan_kemasan_id',id,
  'bahan',jsonb_build_array(jsonb_build_object('bahan_id',md5('bahan-packing')::uuid,'jumlah',1))))
  from kunci where nama='satuan';
select is((ck_acuan_packing(jsonb_build_object('id',(select id from kunci where nama='packing')))->0->>'modal')::numeric,3000::numeric,'modal packing terkini');
select throws_ok($$select ck_atur_satuan_kemasan(jsonb_build_object('aksi','hapus','id',id)) from kunci where nama='satuan'$$,
  'P0001','Satuan masih dipakai di Acuan Packing.','satuan yang dipakai tidak bisa dihapus');
select is(jsonb_array_length(ck_daftar_satuan_kemasan()),1,'daftar satuan dapat dibaca');

insert into kunci select 'draf',ck_simpan_draf_resep(jsonb_build_object('produk_id',id,'hasil_standar',4500,'biaya_tambahan_pct',5,
  'baris',jsonb_build_array(jsonb_build_object('jenis_item','bahan','item_id',md5('bahan-resep')::uuid,'takaran',3000)),
  'kemasan',jsonb_build_array(jsonb_build_object('acuan_packing_id',(select id from kunci where nama='packing'),'isi',150))))
  from kunci where nama='induk';
select is(ck_simpan_draf_resep(jsonb_build_object('produk_id',md5('produk-utama')::uuid)),(select id from kunci where nama='draf'),'klik kedua tetap Draf yang sama');

select set_config('request.jwt.claim.sub',md5('p9f-inventory')::uuid::text,true);
select is(ck_simpan_draf_resep(jsonb_build_object('produk_id',md5('produk-utama')::uuid,'catatan','Uji Inventory')),
 (select id from kunci where nama='draf'),'Inventory bisa menyimpan Draf');
select throws_ok($$select ck_aktifkan_resep(jsonb_build_object('versi_id',id,'alasan_perubahan','Uji'))
  from kunci where nama='draf'$$,'42501','AKSES_DITOLAK','Inventory tidak bisa mengaktifkan');
select throws_ok($$select ck_acuan_baru('{}')$$,'42501','AKSES_DITOLAK','Inventory tidak bisa menambah produk');
select throws_ok($$select ck_hapus_produk('{}')$$,'42501','AKSES_DITOLAK','Inventory tidak bisa menghapus produk');
select throws_ok($$select ck_hapus_acuan_packing('{}')$$,'42501','AKSES_DITOLAK','Inventory tidak bisa menghapus packing');
select throws_ok($$select ck_nonaktifkan_produk('{}')$$,'42501','AKSES_DITOLAK','Inventory tidak bisa nonaktifkan produk');
select throws_ok($$select ck_impor_resep_draf('{}')$$,'42501','AKSES_DITOLAK','Inventory tidak bisa mengimpor');

select set_config('request.jwt.claim.sub',md5('p9f-manager')::uuid::text,true);
select throws_ok($$select ck_aktifkan_resep(jsonb_build_object('versi_id',id)) from kunci where nama='draf'$$,
 'P0001','Isi alasan perubahan sebelum mengaktifkan resep.','alasan wajib ada');
select is(ck_aktifkan_resep(jsonb_build_object('versi_id',id,'alasan_perubahan','Uji awal'))->>'peringatan',
  'Hasil standar lebih besar dari hasil real awal.','Manager mengaktifkan dengan peringatan hasil real') from kunci where nama='draf';
select throws_ok($$select ck_simpan_draf_resep(jsonb_build_object('produk_id',md5('produk-utama')::uuid,'versi_id',id))
 from kunci where nama='draf'$$,'P0001','Hanya versi Draf yang bisa diubah.','Aktif tidak dapat diedit');
select throws_ok($$select ck_hapus_acuan_packing(jsonb_build_object('id',id)) from kunci where nama='packing'$$,
  'P0001','Dipakai di 1 resep.','kemasan jual mencegah hapus packing');

insert into kunci select 'draf2',ck_simpan_draf_resep(jsonb_build_object('produk_id',md5('produk-utama')::uuid));
select is((ck_acuan_produksi(jsonb_build_object('produk_id',md5('produk-utama')::uuid))#>>'{0,versi,1,baris,0,takaran}')::numeric,3000::numeric,'Draf baru menyalin Aktif');
reset role;
update ck.stok_saldo set harga_modal=40 where item_id=md5('bahan-resep')::uuid;
update ck.stok_saldo set harga_modal=3500 where item_id=md5('bahan-packing')::uuid;
set local role authenticated;
select is((ck_acuan_produksi(jsonb_build_object('produk_id',md5('produk-utama')::uuid))#>>'{0,versi,0,modal,resep,perSatuan}')::numeric,28::numeric,'Aktif mengikuti harga kini');
select is((ck_aktifkan_resep(jsonb_build_object('versi_id',id,'alasan_perubahan','Uji revisi'))->>'modal_standar_per_satuan')::numeric,
 28::numeric,'aktivasi kedua membekukan harga kini') from kunci where nama='draf2';
select is((ck_acuan_produksi(jsonb_build_object('produk_id',md5('produk-utama')::uuid))#>>'{0,versi,0,kemasan,0,modal_per_kemasan}')::numeric,6360::numeric,
 'Diganti memakai modal bahan dan packing awal');
select is((ck_acuan_produksi(jsonb_build_object('produk_id',md5('produk-utama')::uuid))#>>'{0,versi,1,kemasan,0,modal_per_kemasan}')::numeric,7700::numeric,
 'modal kemasan Aktif memakai harga saat ini');
select throws_ok($$select ck_simpan_draf_resep(jsonb_build_object('produk_id',md5('produk-utama')::uuid,'versi_id',id))
 from kunci where nama='draf'$$,'P0001','Hanya versi Draf yang bisa diubah.','Diganti tidak dapat diedit');
select is((select count(*) from ck_produk where nama='Minyak Uji Kemasan Uji' and jenis_produk='Varian'
  and produk_induk_id=md5('produk-utama')::uuid),1::bigint,'varian otomatis dan tidak digandakan');

select set_config('request.jwt.claim.sub',md5('p9f-owner')::uuid::text,true);
create temp table payload as select jsonb_build_object('draf','[{"nama":"Produk Impor Uji","nomor":1,"status":"Draf",
  "jenis":"Sub Produk","satuanDasar":"g","hasilStandar":"1","hasilRealAwal":"2","biayaTambahanPersen":"0",
  "toleransiWastePersen":"5","baris":[{"jenis":"bahan","nama":"Tepung Uji Acuan","takaran":"1","satuanDasar":"g"}],
  "kemasanJual":[],"perluTinjau":false}]'::jsonb) d;
select is(ck_impor_resep_draf(d),'{"dibuat":1,"dilewati":0,"perlu_tinjau":0}'::jsonb,'impor Draf pertama') from payload;
select is(ck_impor_resep_draf(d),'{"dibuat":0,"dilewati":1,"perlu_tinjau":0}'::jsonb,'impor ulang idempoten') from payload;
select is((ck_acuan_produksi(jsonb_build_object('produk_id',md5('produk-impor')::uuid))#>>'{0,versi,0,baris,0,takaran}')::numeric,1::numeric,'takaran impor terhubung');
select is(ck_acuan_produksi(jsonb_build_object('produk_id',md5('produk-impor')::uuid))#>>'{0,jenis_produk}','Sub Produk','jenis dari kontrak impor');
select ck_buang_draf_resep(jsonb_build_object('versi_id',ck_acuan_produksi(jsonb_build_object('produk_id',md5('produk-impor')::uuid))#>>'{0,versi,0,id}'));
select is(ck_impor_resep_draf(d),'{"dibuat":0,"dilewati":1,"perlu_tinjau":0}'::jsonb,'impor ulang tidak membatalkan buang Draf') from payload;

select is(ck_impor_resep_draf('{
  "draf":[
    {"nama":"Produk Varian Impor Uji","nomor":1,"status":"Draf","jenis":"Produk","satuanDasar":"g","hasilStandar":"20",
     "biayaTambahanPersen":"0","baris":[{"jenis":"bahan","nama":"Tepung Uji Acuan","takaran":"20","satuanDasar":"g"}],
     "kemasanJual":[{"nama":"Varian Uji","isi":"10","acuanPackingId":"packing:1"}]},
    {"nama":"Produk Impor Kurang Uji","nomor":1,"status":"Draf","jenis":"Produk","satuanDasar":"g","hasilStandar":"20",
     "biayaTambahanPersen":"0","baris":[{"jenis":"bahan","nama":"Tepung Uji Acuan","takaran":"20","satuanDasar":"g"}],
     "kemasanJual":[{"nama":"Varian Kurang Uji","isi":null,"acuanPackingId":"packing:2","perluTinjau":true}]}
  ],
  "usulanAcuanPacking":[{"id":"packing:1","nama":"Kemasan Impor Uji","satuanKemasan":"botol",
    "komposisi":[{"nama":"Botol Uji Acuan","takaran":"1","satuanDasar":"pcs"}]},
    {"id":"packing:2","nama":"Kemasan Belum Lengkap Uji","satuanKemasan":null,"perluTinjau":true,
     "komposisi":[{"nama":"Botol Uji Acuan","takaran":null,"satuanDasar":"pcs"}]}]
}'), '{"dibuat":2,"dilewati":0,"perlu_tinjau":1}'::jsonb,'impor menerima packing lengkap dan menyimpan usulan belum lengkap');
select is(ck_acuan_produksi(jsonb_build_object('produk_id',md5('produk-impor-varian')::uuid))#>>'{0,versi,0,kemasan,0,isi}',
  '10','isi varian impor disimpan');
select is(ck_acuan_produksi(jsonb_build_object('produk_id',md5('produk-impor-kurang')::uuid))#>>
  '{0,versi,0,impor_usulan,kemasanJual,0,nama}', 'Varian Kurang Uji','usulan belum lengkap bisa ditinjau');
select is(ck_acuan_produksi(jsonb_build_object('produk_id',md5('produk-impor-kurang')::uuid))#>>
  '{0,versi,0,impor_perlu_tinjau}', 'true','Draf belum lengkap ditandai');
select is(ck_acuan_produksi(jsonb_build_object('produk_id',md5('produk-impor-kurang')::uuid))#>>
  '{0,versi,0,impor_usulan,usulanAcuanPacking,0,nama}', 'Kemasan Belum Lengkap Uji','komposisi yang belum lengkap ikut tersimpan');

insert into kunci select 'baru',(ck_acuan_baru('{"nama":"Produk Baru Uji","satuan_hasil":"g","jenis":"Sub Produk"}')->>'produk_id')::uuid;
select is(ck_acuan_produksi(jsonb_build_object('produk_id',id))#>>'{0,versi,0,toleransi_waste_pct}','5','Acuan baru mendapat toleransi 5')
  from kunci where nama='baru';
select throws_ok($$select ck_acuan_baru('{"nama":"produk baru uji","satuan_hasil":"g"}')$$,
  'P0001','Nama produk sudah ada.','Acuan Baru menolak nama kembar');
select ck_hapus_produk(jsonb_build_object('produk_id',id)) from kunci where nama='baru';
select is_empty($$select * from ck_produk where nama='Produk Baru Uji'$$,'hapus produk tak dipakai menyembunyikan master');

select set_config('request.jwt.claim.sub',md5('p9f-hrd')::uuid::text,true);
select throws_ok($$select ck_acuan_produksi()$$,'42501','AKSES_DITOLAK','HRD tidak bisa baca Acuan');
select throws_ok($$select ck_acuan_packing()$$,'42501','AKSES_DITOLAK','HRD tidak bisa baca packing');
select throws_ok($$select ck_simpan_draf_resep('{}')$$,'42501','AKSES_DITOLAK','HRD tidak bisa tulis Acuan');

reset role;
select ok(exists(select from ck.riwayat_status where jenis_dokumen='RESEP' and status='Diganti'
 and oleh=md5('p9f-manager')::uuid),'jejak mencatat pelaku transisi');
select is((select count(*) from ck.resep_versi where produk_id=md5('produk-utama')::uuid and status='Aktif'),1::bigint,'satu versi aktif');
select is((select count(*) from ck.resep_versi where produk_id=md5('produk-utama')::uuid and status='Draf'),0::bigint,'aktivasi menghabiskan Draf');
select * from finish();
rollback;
