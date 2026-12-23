begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

create function pg_temp.uid_z3(peran text) returns uuid language sql immutable as $$
  select md5('p14z3-'||peran)::uuid
$$;
insert into public.undangan(alamat,peran)
select 'p14z3-'||r||chr(64)||'example.test',r::public.peran
from unnest(array['owner','manager','purchasing','inventory','hrd']) r;
insert into auth.users(id,email,raw_app_meta_data)
select pg_temp.uid_z3(r),'p14z3-'||r||chr(64)||'example.test','{"provider":"google"}'
from unnest(array['owner','manager','purchasing','inventory','hrd']) r;
create function pg_temp.peran(r text) returns void language sql as $$
  select set_config('request.jwt.claim.sub',pg_temp.uid_z3(r)::text,true)
$$;
create function pg_temp.foto_z3() returns text language plpgsql security definer set search_path='' as $$
declare jalur text:=auth.uid()::text||'/'||gen_random_uuid()||'.jpg';
begin
  insert into storage.objects(bucket_id,name) values('ck-nota',jalur);
  return jalur;
end $$;

create temp table uji_z3 (supplier uuid, telur uuid, serai uuid, daun uuid, kol uuid, po uuid, faktur uuid, upaya uuid);
grant select,insert,update on uji_z3 to authenticated;
set local role authenticated;
select pg_temp.peran('owner');
insert into uji_z3 select ck_simpan_supplier('{"nama":"Pemasok Satuan Uji","telepon":"uji"}')::uuid,
  ck_simpan_bahan('{"nama":"Telur Satuan Uji","sku":"Z3-Telur","satuan":[{"satuan":"butir","konversi_ke_dasar":1},{"satuan":"kg","konversi_ke_dasar":16},{"satuan":"peti","konversi_ke_dasar":240}]}')::uuid,
  ck_simpan_bahan('{"nama":"Serai Satuan Uji","sku":"Z3-Serai","satuan":[{"satuan":"kg","konversi_ke_dasar":1}]}')::uuid,
  ck_simpan_bahan('{"nama":"Daun Satuan Uji","sku":"Z3-Daun","satuan":[{"satuan":"g","konversi_ke_dasar":1},{"satuan":"kg","konversi_ke_dasar":1000}]}')::uuid,
  ck_simpan_bahan('{"nama":"Kol Satuan Uji","sku":"Z3-Kol","satuan":[{"satuan":"g","konversi_ke_dasar":1}]}')::uuid;
update uji_z3 set po=(ck_simpan_po(jsonb_build_object('tanggal','2026-11-20','supplier_id',supplier,
 'baris',jsonb_build_array(jsonb_build_object('bahan_id',telur,'satuan','butir','qty',160,'harga_satuan',1000),
 jsonb_build_object('bahan_id',serai,'satuan','kg','qty',2,'harga_satuan',15000),
 jsonb_build_object('bahan_id',daun,'satuan','kg','qty',3,'harga_satuan',8000),
 jsonb_build_object('bahan_id',kol,'satuan','g','qty',100,'harga_satuan',10))))->>'id')::uuid;
select pg_temp.peran('inventory');
select ck_simpan_faktur(jsonb_build_object('tanggal','2026-11-19','supplier_id',supplier,'foto_nota',array[pg_temp.foto_z3()],
 'baris',jsonb_build_array(jsonb_build_object('bahan_id',telur,'qty',100,'harga_satuan',2000)))) from uji_z3;

create function pg_temp.terima_z3(unit text, qty numeric, isi numeric, draf boolean default false) returns jsonb language sql as $$
  select ck_simpan_faktur(jsonb_build_object('tanggal','2026-11-20','po_id',u.po,'draf',draf,'foto_nota',array[pg_temp.foto_z3()],
    'baris',jsonb_build_array(jsonb_build_object('bahan_id',u.telur,'po_baris_id',p.id,'satuan',$1,'qty',$2,
      'isi_sebenarnya',$3,'harga_satuan',2)))) from uji_z3 u join ck_purchase_order_baris p on p.po_id=u.po and p.bahan_id=u.telur
$$;
select throws_ok($$select pg_temp.terima_z3('kg',10,0)$$,'P0001',
  'Isi sebenarnya harus positif, maksimal tiga desimal, dan satuan harus berbeda dari satuan pokok.','Isi nol ditolak');
select throws_ok($$select pg_temp.terima_z3('kg',10,158.0001)$$,'P0001',
  'Isi sebenarnya harus positif, maksimal tiga desimal, dan satuan harus berbeda dari satuan pokok.','Isi lebih dari tiga desimal ditolak');
select throws_ok($$select pg_temp.terima_z3('butir',10,158)$$,'P0001',
  'Isi sebenarnya harus positif, maksimal tiga desimal, dan satuan harus berbeda dari satuan pokok.','Isi manual satuan pokok ditolak');
select throws_ok($$select pg_temp.terima_z3('ikat',10,158)$$,'P0001','SATUAN_TIDAK_VALID','Unit Faktur harus terdaftar');
select throws_ok($$select pg_temp.terima_z3('kg',10,161)$$,'P0001','MELEBIHI_SISA','Server membandingkan sisa dalam pokok');
update uji_z3 set faktur=(pg_temp.terima_z3('kg',10,null,true)->>'id')::uuid;
select results_eq($$select qty_dasar::numeric,konversi::numeric,isi_sebenarnya::numeric from ck_faktur_baris where faktur_id=(select faktur from uji_z3)$$,
 $$select 160::numeric,16::numeric,null::numeric$$,'Isi kosong memakai konversi master');
update uji_z3 set faktur=(ck_simpan_faktur(jsonb_build_object('tanggal','2026-11-20','po_id',u.po,'foto_nota',array[pg_temp.foto_z3()],
  'baris',(select jsonb_agg(jsonb_build_object('bahan_id',b.bahan_id,'po_baris_id',b.id,
    'satuan',case when b.bahan_id=u.telur then 'kg' else b.satuan end,
    'qty',case when b.bahan_id=u.telur then 10 else b.qty end,
    'isi_sebenarnya',case when b.bahan_id=u.telur then 158 when b.bahan_id=u.daun then 2999 end,
    'harga_satuan',2)) from ck_purchase_order_baris b where b.po_id=u.po)))->>'id')::uuid
from uji_z3 u;
select results_eq($$select satuan::text,qty_dasar::numeric,harga_satuan::numeric,harga_per_dasar::numeric,subtotal::numeric
  from ck_faktur_baris where faktur_id=(select faktur from uji_z3) and bahan_id=(select telur from uji_z3)$$,
  $$select 'kg'::text,158::numeric,15800::numeric,1000::numeric,158000::numeric$$,
  'Harga PO terkunci dan dikonversi ke kg aktual');
select is((select saldo::numeric from ck_stok_saldo where item_id=telur),258::numeric,'Stok lama ditambah 158 butir') from uji_z3;
select is((select saldo::numeric from ck_stok_saldo where item_id=daun),2999::numeric,'Rasio 2999/3 tidak membulatkan stok') from uji_z3;
select is((select s.sisa::numeric from ck_sisa_po s where s.bahan_id=telur and s.po_id=uji_z3.po),2::numeric,'Sisa PO dua butir') from uji_z3;
select is((select round(harga_modal::numeric,3) from ck_stok_saldo where item_id=telur),round(358000::numeric/258,3),'Modal awal memakai 258 butir tertimbang') from uji_z3;

reset role;
update uji_z3 set upaya=(nota_mulai(jsonb_build_object('id',faktur,'pelaku',pg_temp.uid_z3('inventory')))->>'upaya')::uuid;
select ok(nota_selesai(jsonb_build_object('upaya',u.upaya,'penyebab','berhasil','alasan','Satuan nota beda',
 'hasil',jsonb_build_object('total',300000),'kecocokan',
 (select jsonb_agg(jsonb_build_object('id',b.id,'satuanNota',case when b.bahan_id=u.telur then 'krat' else 'ikat' end,
   'satuanBeda',true,'jumlahBarisNota',1,'hargaNota',7000,'jumlahNota',4))
  from ck.faktur_baris b where b.faktur_id=u.faktur))), 'Fixture memakai hasil baca tiruan') from uji_z3 u;
create function pg_temp.tambah_z3(k uuid, rasio numeric) returns void language sql as $$
  select ck_tambah_satuan_nota(jsonb_build_object('id',u.faktur,'baris',b.id,'upaya',u.upaya,'rasio',rasio))
  from uji_z3 u join ck_faktur_baris b on b.faktur_id=u.faktur and b.bahan_id=k
$$;

set local role authenticated;
select pg_temp.peran('inventory');
select throws_ok($$select pg_temp.tambah_z3(serai,0.5) from uji_z3$$,'42501',
 'Aksi pembelian ini hanya dapat dilakukan Owner, Manager, atau Purchasing.','Inventory dilarang menambah satuan');
select pg_temp.peran('hrd');
select throws_ok($$select ck_tambah_satuan_nota('{}')$$,'42501','AKSES_DITOLAK','Peran luar CK ditolak sebelum argumen');
select pg_temp.peran('purchasing');
select throws_ok($$select pg_temp.tambah_z3(telur,1) from uji_z3$$,'P0001','Bahan ini sudah memiliki 3 satuan.','Satuan keempat ditolak');
select throws_ok($$select pg_temp.tambah_z3(serai,0) from uji_z3$$,'P0001','Isi konversi positif, maksimal tiga desimal.','Rasio nol ditolak');
select lives_ok($$select pg_temp.tambah_z3(serai,0.5) from uji_z3$$,'Purchasing dapat mendaftarkan ikat');
select is((select konversi_ke_dasar::numeric from ck_bahan_satuan where bahan_id=serai and satuan='ikat'),0.5::numeric,
  'Konversi ikat ke pokok benar') from uji_z3;
select is((select (b#>>'{nota,hargaSatuanFaktur}')::numeric
  from jsonb_array_elements(ck_rincian_cek_nota(jsonb_build_object('id',faktur))->'baris') b where b->>'nama'='Serai Satuan Uji'),
  14000::numeric,'Harga Rp7.000/ikat menjadi Rp14.000/kg') from uji_z3;
select is((select harga_satuan::numeric from ck_faktur_baris where faktur_id=u.faktur and bahan_id=serai),15000::numeric,
  'Menambah satuan belum mengubah harga Faktur tersimpan') from uji_z3 u;
select pg_temp.peran('manager');
select lives_ok($$select pg_temp.tambah_z3(daun,0.3) from uji_z3$$,'Manager dapat mendaftarkan satuan ke pokok');
select is(round((select konversi_ke_dasar::numeric from ck_bahan_satuan where bahan_id=daun and satuan='ikat'),3),299.9::numeric,
  'Rasio ikat dikalikan konversi aktual satuan Faktur') from uji_z3;
select pg_temp.peran('owner');
select lives_ok($$select pg_temp.tambah_z3(kol,25) from uji_z3$$,'Owner dapat mendaftarkan satuan');

select ck_putuskan_harga_nota(jsonb_build_object('id',faktur,'upaya',upaya,'keputusan','ubah','alasan','Harga sesuai nota uji',
  'harga',(select jsonb_object_agg(b.id,case when b.bahan_id=u.telur then 25200 else b.harga_satuan end)
    from ck_faktur_baris b where b.faktur_id=u.faktur)))
from uji_z3 u;
select is((select saldo::numeric from ck_stok_saldo where item_id=telur),258::numeric,'Cek harga tidak mengubah jumlah stok') from uji_z3;
select is((select round(harga_modal::numeric,3) from ck_stok_saldo where item_id=telur),round(452000::numeric/258,3),
  'Harga modal dihitung ulang dengan 158 butir aktual') from uji_z3;
update uji_z3 set upaya=(ck_simpan_opname(jsonb_build_object('tanggal','2026-11-21','baris',
  jsonb_build_array(jsonb_build_object('item_id',telur,'rincian_satuan',jsonb_build_object('butir',258)))))->>'id')::uuid;
select is((select stok_sistem::numeric from ck_stok_opname_baris where opname_id=upaya),258::numeric,
  'Opname memakai jumlah pokok aktual Faktur') from uji_z3;
select ck_void_opname(jsonb_build_object('id',upaya,'alasan_void','Tutup contoh opname')) from uji_z3;
create function pg_temp.terbuang_z3(k uuid, d uuid default null) returns jsonb language sql as $$
  select ck_simpan_terbuang(jsonb_build_object('id',d,'draf',d is null,'tanggal','2026-11-21','baris',
    jsonb_build_array(jsonb_build_object('item_id',k,'qty',1,'satuan','kg','alasan','Rusak'))))
$$;
update uji_z3 set upaya=(pg_temp.terbuang_z3(telur)->>'id')::uuid;
insert into storage.objects(bucket_id,name,metadata)
select 'ck-terbuang-foto',b.terbuang_id||'/'||b.id||'.jpg','{"mimetype":"image/jpeg","size":100}'
from ck_stok_terbuang_baris b join uji_z3 u on u.upaya=b.terbuang_id;
select pg_temp.terbuang_z3(telur,upaya) from uji_z3;
select ck_putuskan_terbuang(jsonb_build_object('id',upaya,'keputusan','setujui',
  'diubah_pada',(select d.diubah_pada from ck_stok_terbuang d where d.id=upaya))) from uji_z3;
select is((select saldo::numeric from ck_stok_saldo where item_id=telur),242::numeric,
  'Terbuang memakai konversi master 16 tanpa mengambil isi aktual Faktur') from uji_z3;
select ck_void_terbuang(jsonb_build_object('id',upaya,'alasan_void','Tutup contoh limbah')) from uji_z3;
select ck_putuskan_harga_nota(jsonb_build_object('id',faktur,'upaya',
  (ck_rincian_cek_nota(jsonb_build_object('id',faktur))->>'upaya')::uuid,'keputusan','setujui','alasan','Pakai harga PO dalam satuan Faktur'))
from uji_z3;
select is((select harga_satuan::numeric from ck_faktur_baris where faktur_id=u.faktur and bahan_id=telur),15800::numeric,
  'Pakai Harga PO mengembalikan Rp15.800 per kg') from uji_z3 u;
select ck_void_faktur(jsonb_build_object('id',faktur,'alasan_void','Uji pembalikan')) from uji_z3;
select is((select saldo::numeric from ck_stok_saldo where item_id=telur),100::numeric,'Void membalik tepat 158 butir') from uji_z3;
select is((select harga_modal::numeric from ck_stok_saldo where item_id=telur),2000::numeric,'Void memulihkan modal awal') from uji_z3;
select is((select s.sisa::numeric from ck_sisa_po s where s.bahan_id=telur and s.po_id=uji_z3.po),160::numeric,'Void memulihkan sisa PO') from uji_z3;

select is((select status from ck_purchase_order where id=po),'Menunggu','Void membuka sisa dan status PO') from uji_z3;
update uji_z3 set faktur=(ck_simpan_faktur(jsonb_build_object('tanggal','2026-11-22','po_id',u.po,
  'foto_nota',array[pg_temp.foto_z3()],'baris',jsonb_build_array(jsonb_build_object('bahan_id',u.serai,'po_baris_id',p.id,
  'satuan','kg','qty',2))))->>'id')::uuid
from uji_z3 u join ck_purchase_order_baris p on p.po_id=u.po and p.bahan_id=u.serai;
reset role;
select is((nota_mulai(jsonb_build_object('id',faktur,'pelaku',pg_temp.uid_z3('inventory')))#>>'{baris,0,satuanTerdaftar,ikat}')::numeric,
  0.5::numeric,'Pembacaan nota berikutnya menerima faktor ikat yang baru') from uji_z3;

select * from finish();
rollback;
