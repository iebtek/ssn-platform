begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();
insert into public.undangan(alamat,peran)
select 'p12a-'||r||chr(64)||'example.test',r from unnest(enum_range(null::public.peran)) r;
insert into auth.users(id,email,raw_app_meta_data)
select md5('p12a-'||r)::uuid,'p12a-'||r||chr(64)||'example.test','{"provider":"google"}'
from unnest(enum_range(null::public.peran)) r;
create function pg_temp.id(n text) returns uuid language sql immutable as $$select md5('p12a:'||n)::uuid$$;
create function pg_temp.hari() returns date language sql stable as $$select (now() at time zone 'Asia/Jakarta')::date$$;
insert into ck.bahan(id,sku,nama,harga_modal_awal) values
(pg_temp.id('tepung'),'P12A-T','Tepung Uji Log',10),(pg_temp.id('botol'),'P12A-B','Botol Uji Log',2);
insert into ck.bahan_satuan(bahan_id,urutan,satuan,konversi_ke_dasar) values
(pg_temp.id('tepung'),1,'g',1),(pg_temp.id('botol'),1,'pcs',1);
insert into ck.stok_saldo(jenis_item,item_id,harga_modal)
select 'bahan',id,harga_modal_awal from ck.bahan where id in (pg_temp.id('tepung'),pg_temp.id('botol'));
insert into ck.produk(id,kode,nama,jenis_produk,satuan_hasil) values
(pg_temp.id('utama'),'P12A-U','Saus Uji Log','Produk','g'),
(pg_temp.id('sub'),'P12A-S','Adonan Uji Log','Sub Produk','g'),
(pg_temp.id('samping'),'P12A-M','Remah Uji Log','Sub Produk','g'),
(pg_temp.id('pakai-samping'),'P12A-X','Resep Remah Uji','Sub Produk','g');
set local role authenticated;
select set_config('request.jwt.claim.sub',md5('p12a-owner')::uuid::text,true);
create temp table simpan(nama text primary key,data jsonb);
create function pg_temp.simpan_id(n text) returns uuid language sql as $$select (data->>'id')::uuid from simpan where nama=n$$;
insert into simpan values ('packing',jsonb_build_object('id',ck_simpan_acuan_packing(jsonb_build_object(
  'nama','Wadah Uji','satuan_kemasan_id',ck_atur_satuan_kemasan('{"aksi":"tambah","nama":"botol uji"}'),
  'bahan',jsonb_build_array(jsonb_build_object('bahan_id',pg_temp.id('botol'),'jumlah',1))))));
insert into simpan select p,ck_aktifkan_resep(jsonb_build_object('alasan_perubahan','Uji','versi_id',
  ck_simpan_draf_resep(jsonb_build_object('produk_id',pg_temp.id(p),'hasil_standar',100,'biaya_tambahan_pct',10,
    'hasil_sampingan_id',case when p='utama' then pg_temp.id('samping') end,
    'baris',jsonb_build_array(jsonb_build_object('jenis_item',case when p='pakai-samping' then 'produk' else 'bahan' end,
      'item_id',pg_temp.id(case when p='pakai-samping' then 'samping' else 'tepung' end),'takaran',80)),
    'kemasan',case when p='utama' then jsonb_build_array(jsonb_build_object('acuan_packing_id',pg_temp.simpan_id('packing'),'isi',10))
      else '[]'::jsonb end)))) from unnest(array['utama','sub','pakai-samping']) p;
select is((select (data->>'modal_standar_per_satuan')::numeric from simpan where nama='pakai-samping'),0::numeric,
 'hasil sampingan tanpa resep dapat menjadi sumber bermodal nol');
insert into simpan select 'varian',jsonb_build_object('id',id) from ck_produk where produk_induk_id=pg_temp.id('utama');

create function pg_temp.state_rencana(n text) returns text language sql as $$
  select ck_rencana(jsonb_build_object('id',pg_temp.simpan_id(n))) #>> '{0,status}'
$$;
create function pg_temp.siapkan_rencana(n text, tanggal date, produk uuid, batch integer) returns void language plpgsql as $$
begin
  insert into simpan values(n,ck_simpan_rencana(jsonb_build_object('tanggal',tanggal,'baris',
    jsonb_build_array(jsonb_build_object('produk_id',produk,'batch',batch,'pic','Tim uji')))));
  insert into simpan values(n||'-baris',ck_rencana(jsonb_build_object('id',pg_temp.simpan_id(n))) #> '{0,baris,0}');
end $$;
create function pg_temp.masak(rencana text, batch integer, hasil numeric, gagal numeric default 0, catatan text default '', foto jsonb default '[]')
returns jsonb language sql as $$
  select ck_simpan_log_masak(jsonb_build_object('rencana_baris_id',pg_temp.simpan_id(rencana||'-baris'),
    'tanggal',pg_temp.hari(),'batch',batch,'hasil_real',hasil,'tidak_layak_masak',gagal,'catatan',catatan,'foto',foto))
$$;
create function pg_temp.packing(layak int,gagal int,terbuang int default 0) returns jsonb language sql as $$
  select ck_simpan_packing(jsonb_build_object('log_id',pg_temp.simpan_id('log-pertama'),'tanggal',pg_temp.hari(),
    'jumlah_terbuang',terbuang,'catatan_qc','Catatan uji','foto',jsonb_build_array(md5('p12a-inventory')::uuid||'/'||pg_temp.id('foto-pack')||'.jpg'),
    'baris',jsonb_build_array(jsonb_build_object('varian_id',pg_temp.simpan_id('varian'),'layak_jual',layak,'tidak_layak',gagal))))
$$;

reset role;
insert into storage.objects(bucket_id,name) values
  ('foto-qc',md5('p12a-inventory')::uuid||'/'||pg_temp.id('foto-masak')||'.jpg'),
  ('foto-qc',md5('p12a-inventory')::uuid||'/'||pg_temp.id('foto-pack')||'.jpg'),
  ('foto-qc',md5('p12a-inventory')::uuid||'/'||pg_temp.id('foto-campur')||'.jpg'),
  ('foto-qc',md5('p12a-inventory')::uuid||'/'||pg_temp.id('foto-semua')||'.jpg');
set local role authenticated;
select set_config('request.jwt.claim.sub',md5('p12a-inventory')::uuid::text,true);

-- Batch hari ini tetap dihitung walau terkait Rencana besok.
insert into simpan values ('beranda-awal',ck_beranda());
select pg_temp.siapkan_rencana('rp',pg_temp.hari()+1,pg_temp.id('utama'),10);
insert into simpan values ('log-pertama',pg_temp.masak('rp',5,95,0,'Uji hasil pendek'));
select is((ck_beranda() #>> '{produksi,hariIni,batchDimasak}')::int
  -(select (data #>> '{produksi,hariIni,batchDimasak}')::int from simpan where nama='beranda-awal'),5,
  'Beranda menghitung batch Log hari ini dari Rencana besok');
create function pg_temp.tahap(n text,kunci text) returns int language sql as $$
  select (ck_beranda() #>> array['produksi','hariIni',kunci])::int-(data #>> array['produksi','hariIni',kunci])::int
  from simpan where nama=n
$$;
create function pg_temp.bisa_dikemas(n text) returns boolean language sql as $$
  select (r->>'bisaDikemas')::boolean from jsonb_array_elements(ck_beranda() #> '{produksi,rencana}') r
  where (r->>'id')::uuid=pg_temp.simpan_id(n)
$$;
select is(array[pg_temp.tahap('beranda-awal','tahapDipacking'),pg_temp.tahap('beranda-awal','tahapPeriksa')],
  array[1,0],'Hasil masak Produk tersimpan dihitung Dipacking');
select ok(pg_temp.bisa_dikemas('log-pertama'),'baris Beranda menandai Log yang menunggu packing');
select is(ck_beranda() #>> '{produksi,hariIni,batchRencana}',
  (select data #>> '{produksi,hariIni,batchRencana}' from simpan where nama='beranda-awal'),
  'Beranda tidak memasukkan Rencana besok ke target hari ini');
select throws_ok('select pg_temp.packing(8,2)','P0001','Melebihi sisa belum dikemas Log ini.','Layak dan Tidak layak bersama tidak boleh melebihi hasil');
select throws_ok('select pg_temp.packing(7,2,6)','P0001','Melebihi sisa belum dikemas Log ini.',
  'terbuang sebelum dikemas ikut memakai sisa masak');
insert into simpan values ('packing-baru',pg_temp.packing(7,2));
select is(array[pg_temp.tahap('beranda-awal','tahapDipacking'),pg_temp.tahap('beranda-awal','tahapPeriksa')],
  array[0,1],'satu packing memindahkan Log ke Periksa walau masih ada sisa');
select ok(not pg_temp.bisa_dikemas('log-pertama'),'Log yang sudah dipacking tidak lagi ditandai');
select is((select (data->>'sisa_belum_dikemas')::numeric from simpan where nama='packing-baru'),5::numeric,'7 + 2 × 10 menyisakan 5 dari 95');
select is((select saldo::numeric from ck_stok_saldo where item_id=pg_temp.simpan_id('varian')),7::numeric,'hanya 7 kemasan layak masuk saldo');
select is((select packing_keluar from ck_rekap_stok(pg_temp.hari(),pg_temp.hari())
  where item_id=pg_temp.id('utama')),90::numeric,'rekap mencatat 90 g pindahan dari curah');
select is((select array[packing_masuk,terbuang,saldo_akhir] from ck_rekap_stok(pg_temp.hari(),pg_temp.hari())
  where item_id=pg_temp.simpan_id('varian')),array[9,2,7]::numeric[],
  'rekap memisahkan 9 hasil packing, 2 terbuang, dan 7 saldo varian');
select ck_selesaikan_log(jsonb_build_object('id',pg_temp.simpan_id('log-pertama')));
select is(pg_temp.state_rencana('rp'),'Aktif','Log 5 dari 10 batch boleh selesai dan Rencana masih Aktif');
select throws_ok($$select pg_temp.masak('rp',6,600)$$,'P0001','Batch masak melebihi sisa batch Rencana.','Log kedua tidak boleh melebihi sisa batch');
insert into simpan values ('log-kedua',pg_temp.masak('rp',5,500));
select is(pg_temp.state_rencana('rp'),'Aktif','seluruh batch dicatat tetapi Log kedua masih dimasak');
select ck_simpan_packing(jsonb_build_object('log_id',pg_temp.simpan_id('log-kedua'),'tanggal',pg_temp.hari(),'baris',
  jsonb_build_array(jsonb_build_object('varian_id',pg_temp.simpan_id('varian'),'layak_jual',1,'tidak_layak',0))));
select ck_selesaikan_log(jsonb_build_object('id',pg_temp.simpan_id('log-kedua')));
select is(pg_temp.state_rencana('rp'),'Selesai','dua Log selesai memenuhi rencana 10 batch');

select pg_temp.siapkan_rencana('rp-sisa',pg_temp.hari()+2,pg_temp.id('sub'),10);
-- Representasikan Rencana yang disimpan sehari sebelumnya tanpa mengubah aturan Simpan Rencana.
reset role;
update ck.rencana_produksi set tanggal=pg_temp.hari()-1 where id=pg_temp.simpan_id('rp-sisa');
set local role authenticated;
insert into simpan values ('beranda-sebelum-sub',ck_beranda());
select throws_ok($$select pg_temp.masak('rp-sisa',5,950,951)$$,'P0001','Tidak layak tidak boleh melebihi hasil real.','penolakan masak di atas hasil');
select throws_ok($$select pg_temp.masak('rp-sisa',5,950,100)$$,'P0001','Isi Catatan bila ada hasil masak Tidak layak.','catatan wajib');
select throws_ok($$select pg_temp.masak('rp-sisa',5,950,100,'Uji')$$,'P0001','Tambahkan minimal 1 foto bila ada hasil masak Tidak layak.','foto wajib');
insert into simpan values ('log-masak',pg_temp.masak('rp-sisa',5,950,100,'Uji tidak layak',
  jsonb_build_array(md5('p12a-inventory')::uuid||'/'||pg_temp.id('foto-masak')||'.jpg')));
select is((ck_beranda() #>> '{produksi,hariIni,batchDimasak}')::int
  -(select (data #>> '{produksi,hariIni,batchDimasak}')::int from simpan where nama='beranda-sebelum-sub'),5,
  'Beranda juga menghitung batch Log hari ini dari Rencana kemarin');
select is(array[pg_temp.tahap('beranda-sebelum-sub','tahapDipacking'),pg_temp.tahap('beranda-sebelum-sub','tahapPeriksa')],
  array[0,1],'Sub Produk langsung Periksa');
select ok(not pg_temp.bisa_dikemas('log-masak'),'Sub Produk tidak ditandai menunggu packing');
insert into simpan values ('terbuang-masak',jsonb_build_object('id',
  ck_log_produksi(jsonb_build_object('id',pg_temp.simpan_id('log-masak'))) #>> '{0,stok_terbuang_masak_id}'));
select is((select saldo::numeric from ck_stok_saldo where item_id=pg_temp.id('sub')),850::numeric,'stok Sub Produk menerima 850 g layak');
select is((select round((data->>'modal_aktual_per_satuan')::numeric,4) from simpan where nama='log-masak'),
  round(4400::numeric/850,4),'HPP aktual membagi biaya dengan hasil layak');
select results_eq($$select tanggal,status,log_rujukan_id from ck_stok_terbuang where id=pg_temp.simpan_id('terbuang-masak')$$,
  $$select pg_temp.hari(),'Tersimpan'::text,pg_temp.simpan_id('log-masak')$$,'dokumen terbuang memakai tanggal masak dan rujukan');
select results_eq($$select qty_dasar::numeric,alasan from ck_stok_terbuang_baris where terbuang_id=pg_temp.simpan_id('terbuang-masak')$$,
  $$values (100::numeric,'Tidak layak'::text)$$,'dokumen terbuang mencatat 100 g Tidak layak');
select throws_ok($$select ck_void_terbuang(jsonb_build_object('id',pg_temp.simpan_id('terbuang-masak'),'alasan_void','Uji'))$$,
  'P0001','Stok Terbuang Tidak layak hanya dapat di-Void lewat Log Produksi.',
  'dokumen otomatis QC menolak Void langsung lewat RPC');
select ck_simpan_log_masak(jsonb_build_object('id',pg_temp.simpan_id('log-masak'),'tidak_layak_masak',0,'foto','[]'::jsonb));
select is((select saldo::numeric from ck_stok_saldo where item_id=pg_temp.id('sub')),950::numeric,'koreksi mengembalikan 100 g');
select is((select status from ck_stok_terbuang where id=pg_temp.simpan_id('terbuang-masak')),'Void','koreksi nol membatalkan dokumen');
select ck_simpan_log_masak(jsonb_build_object('id',pg_temp.simpan_id('log-masak'),'tidak_layak_masak',100,
  'foto',jsonb_build_array(md5('p12a-inventory')::uuid||'/'||pg_temp.id('foto-masak')||'.jpg')));
select ck_selesaikan_log(jsonb_build_object('id',pg_temp.simpan_id('log-masak')));
select ck_void_rencana(jsonb_build_object('id',pg_temp.simpan_id('rp-sisa'),'alasan_void','Batalkan sisa batch'));
select is(pg_temp.state_rencana('rp-sisa'),'Selesai','lima batch selesai dan lima batch Void menutup Rencana');
select is((ck_rencana(jsonb_build_object('id',pg_temp.simpan_id('rp-sisa'))) #>> '{0,baris,0,batch_void}')::int,5,'hanya sisa lima batch yang dibatalkan');
select ck_void_log(jsonb_build_object('id',pg_temp.simpan_id('log-masak'),'alasan_void','Void Log uji'));
select is((select saldo::numeric from ck_stok_saldo where item_id=pg_temp.id('sub')),0::numeric,'Void Log membalik stok Sub Produk');
select is((select status from ck_stok_terbuang where id=pg_temp.simpan_id('terbuang-masak')),'Void','Void Log membatalkan dokumen terbuang masak');
select is(pg_temp.state_rencana('rp-sisa'),'Aktif','Void Log membuka kembali batch masak tanpa menghapus pembatalan sisa');
select ck_simpan_log_masak(jsonb_build_object('produk_id',pg_temp.id('sub'),'tanggal',pg_temp.hari(),'batch',1,'hasil_real',200));
insert into simpan values ('modal-campur',pg_temp.masak('rp-sisa',5,950,100,'Uji tidak layak dengan stok sebelumnya',
  jsonb_build_array(md5('p12a-inventory')::uuid||'/'||pg_temp.id('foto-campur')||'.jpg')));
select is((select saldo::numeric from ck_stok_saldo where item_id=pg_temp.id('sub')),1050::numeric,'hanya hasil layak menambah saldo yang sudah ada');
select is((select round(harga_modal::numeric,4) from ck_stok_saldo where item_id=pg_temp.id('sub')),
  round((880+4400)::numeric/1050,4),'rata-rata modal mengecualikan hasil tidak layak');
insert into simpan values ('log-tanpa-layak',ck_simpan_log_masak(jsonb_build_object(
  'produk_id',pg_temp.id('utama'),'tanggal',pg_temp.hari(),'batch',1,'hasil_real',100,'tidak_layak_masak',100,
  'catatan','Seluruh hasil masak tidak layak',
  'foto',jsonb_build_array(md5('p12a-inventory')::uuid||'/'||pg_temp.id('foto-semua')||'.jpg'))));
select is(ck_selesaikan_log(jsonb_build_object('id',pg_temp.simpan_id('log-tanpa-layak')))->>'status',
  'Selesai','Log tanpa hasil layak dapat selesai tanpa packing');
select * from finish();
rollback;
