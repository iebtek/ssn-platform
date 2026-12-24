begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

create function pg_temp.uid(n text) returns uuid language sql immutable as $$ select md5('p91-bukti-'||n)::uuid $$;
create function pg_temp.alamat(n text) returns text language sql immutable as $$ select 'p91-bukti-'||n||chr(64)||'example.test' $$;
create function pg_temp.sebagai(n text) returns void language sql as $$
  select set_config('request.jwt.claim.sub',pg_temp.uid(n)::text,true)
$$;
create function pg_temp.foto(n text) returns text language sql as $$
  select pg_temp.uid('logistik')::text||'/'||pg_temp.uid(n)::text||'.jpg'
$$;
insert into public.undangan(alamat,peran)
select pg_temp.alamat(n),p::public.peran from (values
  ('pembuat-po','purchasing'),('pembuat-faktur','purchasing'),('lain','purchasing'),
  ('inventory','inventory'),('owner','owner'),('manager','manager'),('logistik','logistik')) r(n,p);
insert into auth.users(id,email,raw_app_meta_data)
select pg_temp.uid(n),pg_temp.alamat(n),'{"provider":"google"}'
from unnest(array['pembuat-po','pembuat-faktur','lain','inventory','owner','manager','logistik']) n;

insert into ck.purchase_order(id,nomor,tanggal,status,dibuat_oleh)
values(pg_temp.uid('po'),'P91-PO-BUKTI',current_date,'Menunggu',pg_temp.uid('pembuat-po'));
insert into ck.faktur(id,nomor,tanggal,status,sumber,po_id,dibuat_oleh)
values(pg_temp.uid('faktur'),'P91-FP-TERKAIT',current_date,'Diterima','PO',pg_temp.uid('po'),pg_temp.uid('pembuat-faktur')),
  (pg_temp.uid('lama'),'P91-FP-BUKTI',current_date,'Diterima','Tanpa PO',null,pg_temp.uid('pembuat-faktur')),
  (pg_temp.uid('draf'),'P91-FP-DRAF',current_date,'Draf','Tanpa PO',null,pg_temp.uid('pembuat-faktur'));

insert into storage.objects(bucket_id,name)
values('hrd-logistik',pg_temp.foto('po')),('hrd-logistik',pg_temp.foto('lama'));
insert into hrd.ambil_barang(po_id,faktur_id,tanggal,outlet_id,status,foto,lintang,bujur,keterangan,alasan_koreksi,alasan_lokasi)
values
  (pg_temp.uid('po'),null,current_date,'00','Menunggu konfirmasi',pg_temp.foto('po'),1,2,'Bukti uji PO','Koreksi uji PO',null),
  (null,pg_temp.uid('lama'),current_date,'00','Menunggu konfirmasi',pg_temp.foto('lama'),null,null,'Bukti uji Faktur','Koreksi uji Faktur','Alasan uji'),
  (null,pg_temp.uid('draf'),current_date,'00','Menunggu',null,null,null,null,null,null);

create function pg_temp.po() returns jsonb language sql as $$
  select hrd_pengambilan_po(jsonb_build_object('id',pg_temp.uid('po')))
$$;
create function pg_temp.faktur(n text) returns jsonb language sql as $$
  select hrd_pengambilan_faktur(jsonb_build_object('id',pg_temp.uid(n)))
$$;
create function pg_temp.tanpa_bukti(info jsonb) returns boolean language sql as $$
  select not ((info->'pengambilan') ?| array['foto','lintang','bujur','alasan_lokasi','keterangan','alasan','alasan_koreksi'])
$$;

set local role authenticated;
select pg_temp.sebagai('inventory');
select ok(pg_temp.tanpa_bukti(pg_temp.po()),'Inventory tidak mendapat bukti dari rincian PO');
select ok(pg_temp.tanpa_bukti(pg_temp.faktur('faktur')),'Inventory tidak mendapat bukti PO dari rincian Faktur');
select is(pg_temp.faktur('faktur')#>>'{pengambilan,po_id}',pg_temp.uid('po')::text,'Ringkasan Faktur tetap menunjuk PO yang berhak dibaca');
select is(pg_temp.po()#>>'{pengambilan,status}','Menunggu konfirmasi','Ringkasan PO memuat status');
select ok(not hrd_boleh_baca_foto_logistik(pg_temp.foto('po')),'Foto PO tetap privat untuk Inventory');
select is((select count(*) from storage.objects where bucket_id='hrd-logistik' and name=pg_temp.foto('po')),0::bigint,'RLS tidak memberi foto kepada Inventory');
select pg_temp.sebagai('lain');
select ok(pg_temp.tanpa_bukti(pg_temp.po()),'Purchasing lain hanya melihat ringkasan PO');
select ok(pg_temp.tanpa_bukti(pg_temp.faktur('faktur')),'Purchasing lain hanya melihat ringkasan Faktur dari PO');
select ok(hrd_boleh_baca_foto_logistik(pg_temp.foto('lama')),'Purchasing lain dapat melihat foto bukti di Pengantaran barang');

select is(pg_temp.faktur('draf')#>'{pengambilan}','null'::jsonb,'Purchasing lain tidak membuka tugas Draf Faktur lama');
select pg_temp.sebagai('pembuat-faktur');
select is(pg_temp.faktur('draf')#>>'{pengambilan,faktur_id}',pg_temp.uid('draf')::text,'Pembuat Faktur masih dapat membaca tugas Draf lama');
select is(pg_temp.faktur('draf')->>'boleh_putus','false','Tugas Faktur lama belum bisa diputuskan selagi Draf');
select ok(pg_temp.tanpa_bukti(pg_temp.faktur('faktur')),'Pembuat Faktur tidak mewarisi hak bukti pembuat PO');
select is(pg_temp.faktur('faktur')->>'boleh_putus','false','Faktur dari PO hanya untuk dibaca');
select ok(hrd_boleh_baca_foto_logistik(pg_temp.foto('po')),'Purchasing pembuat Faktur dapat melihat foto bukti di Pengantaran barang');
select is(pg_temp.faktur('lama')#>>'{pengambilan,foto}',pg_temp.foto('lama'),'Pembuat Faktur lama menerima bukti tugasnya');
select is((select count(*) from storage.objects where bucket_id='hrd-logistik' and name=pg_temp.foto('lama')),1::bigint,'RLS mengizinkan pembuat Faktur atas bukti sendiri');

select pg_temp.sebagai('pembuat-po');
select is(pg_temp.po()#>>'{pengambilan,foto}',pg_temp.foto('po'),'Pembuat PO menerima foto dari rincian PO');
select is(pg_temp.faktur('faktur')#>>'{pengambilan,lintang}','1','Hak bukti mengikuti pembuat sumber tugas saat membaca Faktur');
select ok(hrd_boleh_baca_foto_logistik(pg_temp.foto('po')),'Pembuat PO berhak membuka bukti');
select ok(hrd_boleh_baca_foto_logistik(pg_temp.foto('lama')),'Purchasing pembuat PO dapat melihat foto bukti di Pengantaran barang');

select pg_temp.sebagai('owner');
select is(pg_temp.po()#>>'{pengambilan,alasan_koreksi}','Koreksi uji PO','Owner menerima bukti dan alasan koreksi PO');
select pg_temp.sebagai('manager');
select is(pg_temp.faktur('lama')#>>'{pengambilan,keterangan}','Bukti uji Faktur','Manager menerima bukti Faktur sesuai izin foto');
select is(pg_temp.faktur('lama')->>'boleh_putus','false','Manager tidak mendapat izin memutuskan');
select pg_temp.sebagai('logistik');
select throws_ok($$select pg_temp.po()$$,'42501','AKSES_DITOLAK','Logistik tetap tidak bisa membuka rincian PO');
select throws_ok($$select pg_temp.faktur('faktur')$$,'42501','AKSES_DITOLAK','Logistik tetap tidak bisa membuka rincian Faktur');
select ok(hrd_boleh_baca_foto_logistik(pg_temp.foto('po')),'Logistik masih berhak melihat foto dari alur Checkpoint');
select * from finish();
rollback;
