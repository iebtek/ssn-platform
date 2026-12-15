begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(31);

create function pg_temp.uid(alias text) returns uuid language sql immutable as $$select md5('p98-jadwal-'||alias)::uuid$$;
create function pg_temp.hari() returns date language sql stable as $$
  select (statement_timestamp() at time zone 'Asia/Jakarta')::date
$$;

insert into public.undangan(alamat,peran)
select 'p98-jadwal-'||alias||chr(64)||'example.test', peran::public.peran
from (values ('buat','purchasing'),('lain','purchasing'),('owner','owner'),('logistik','logistik')) u(alias,peran);
insert into auth.users(id,email,raw_app_meta_data)
select pg_temp.uid(alias),'p98-jadwal-'||alias||chr(64)||'example.test','{"provider":"google"}'
from unnest(array['buat','lain','owner','logistik']) u(alias);

delete from hrd.rute_pengecualian;
delete from hrd.rute_param;
insert into hrd.rute_param(hari,outlet,tiba)
values (extract(isodow from pg_temp.hari()),array['01'],array['09:30']::time[]);
create temp table fixture (supplier uuid, bahan uuid, manual uuid, otomatis uuid);
grant select,update on fixture to authenticated;

select set_config('request.jwt.claim.sub',pg_temp.uid('owner')::text,true);
insert into fixture(supplier,bahan) select
  ck_simpan_supplier('{"nama":"Supplier Uji P98","telepon":"uji"}')::uuid,
  ck_simpan_bahan('{"nama":"Bahan Uji P98","sku":"UJI-P98","satuan":[{"satuan":"kg","konversi_ke_dasar":1}]}')::uuid;

create function pg_temp.simpan(isian jsonb, draf boolean, dok uuid default null) returns uuid language sql as $$
  select (ck_simpan_po(jsonb_build_object('id',dok,'draf',draf,'tanggal',pg_temp.hari(),'supplier_id',supplier,
    'baris',jsonb_build_array(jsonb_build_object('bahan_id',bahan,'satuan','kg','qty',3,'harga_satuan',5000)))||isian)->>'id')::uuid
  from fixture
$$;

create function pg_temp.tugas(dok uuid) returns jsonb language sql as $$
  select item from jsonb_array_elements(hrd_daftar_ambil()->'daftar') item where item->>'id'=dok::text
$$;

set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('buat')::text,true);
update fixture set manual=pg_temp.simpan(jsonb_build_object('pengambilan',
  jsonb_build_object('tanggal',pg_temp.hari(),'tujuan','00')),false);
select lives_ok($$update fixture set otomatis=pg_temp.simpan('{"pengambilan":{"mode":"otomatis","tujuan":"00"}}',true)$$,
  'PO otomatis disimpan tanpa tanggal dari pengguna');

reset role;
select is((select pengambilan->>'mode' from ck.purchase_order,fixture where id=manual),null::text,'JSON PO lama tetap utuh');
select is((select pengambilan->>'tanggal' from ck.purchase_order,fixture where id=otomatis),pg_temp.hari()::text,
  'Draf otomatis menyimpan tanggal hasil server');
select is((select count(*) from hrd.ambil_barang,fixture where po_id=otomatis),0::bigint,'Draf otomatis belum menjadi tugas');

set local role authenticated;
select lives_ok($$select pg_temp.simpan('{}',false,otomatis) from fixture where otomatis is not null$$,'Finalisasi memakai rencana otomatis');
reset role;
select is((select count(*) from hrd.ambil_barang,fixture where po_id=otomatis),1::bigint,'Final otomatis hanya membuat satu tugas');
select is((select to_jsonb(a)->>'mode_jadwal' from hrd.ambil_barang a,fixture where a.po_id=otomatis),'otomatis','Tugas mencatat mode otomatis');
select is((select hrd.status_ambil(a,'Diterima',statement_timestamp()) from hrd.ambil_barang a,fixture where a.po_id=otomatis),
  'Menunggu','Rute hari ini masih Menunggu');

-- Mundurkan tanggal tugas untuk mensimulasikan hari rute yang lewat.
update hrd.ambil_barang a set tanggal=pg_temp.hari()-7 from fixture where a.po_id in (otomatis,manual);
insert into hrd.rute_pengecualian(tanggal,jenis) values (pg_temp.hari(),'Diganti');
select set_config('request.jwt.claim.sub',pg_temp.uid('logistik')::text,true);
select is((select pg_temp.tugas(otomatis)->>'status' from fixture),'Tertunda','Otomatis tanpa laporan tetap ada');
select is((select pg_temp.tugas(otomatis)->>'tertunda_dari' from fixture),(pg_temp.hari()-7)::text,'Label memakai tanggal asal');
select is((select pg_temp.tugas(otomatis)->>'tanggal' from fixture),(pg_temp.hari()+7)::text,'Rute efektif melewati pembatalan');
select is((select pg_temp.tugas(manual)->>'status' from fixture),'Terlewat','PO lama diperlakukan sebagai Manual');
select is((select pg_temp.tugas(manual)->>'boleh_jadwal_ulang' from fixture),'false','Logistik tidak memiliki aksi penjadwalan ulang');
update hrd.ambil_barang a set perlu_atur_ulang=true from fixture where a.po_id=manual;
select set_config('request.jwt.claim.sub',pg_temp.uid('owner')::text,true);
select is((select pg_temp.tugas(manual)->>'boleh_koreksi' from fixture),'false','Terlewat dari draf lama masih perlu penjadwalan sebelum koreksi');
select throws_ok($$select hrd_koreksi_ambil(jsonb_build_object('id',manual,'dari_po',true,'koreksi','Terambil','alasan','Uji P98')) from fixture$$,
  'P0001','Pengambilan belum tersedia.','RPC juga menjaga syarat penjadwalan sebelum koreksi');

set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('lain')::text,true);
select throws_ok($$select hrd_jadwalkan_ulang_ambil(jsonb_build_object('id',manual,'dari_po',true,'mode','otomatis')) from fixture$$,
  '42501','AKSES_DITOLAK','Purchasing lain tidak boleh menjadwalkan ulang PO');
select set_config('request.jwt.claim.sub',pg_temp.uid('buat')::text,true);
select lives_ok($$select hrd_jadwalkan_ulang_ambil(jsonb_build_object('id',manual,'dari_po',true,'mode','otomatis')) from fixture$$,
  'Pembuat dapat mengubah Manual Terlewat menjadi Otomatis');
reset role;
select is((select tanggal from hrd.ambil_barang,fixture where po_id=manual),pg_temp.hari()+7,'Jadwal ulang memakai tanggal efektif');
select is((select count(*) from hrd.ambil_barang_riwayat r,fixture where r.ambil_id=manual and aksi='Atur ulang'),
  1::bigint,'Jadwal ulang masuk riwayat');

delete from hrd.rute_param;
select set_config('request.jwt.claim.sub',pg_temp.uid('logistik')::text,true);
select is((select pg_temp.tugas(otomatis)->>'status' from fixture),'Tertunda','Tugas tetap ada ketika rute habis');
select is((select pg_temp.tugas(otomatis)->'tanggal' from fixture),'null'::jsonb,'Tertunda dapat belum punya tanggal efektif');
insert into hrd.rute_param(hari,outlet,tiba)
values (extract(isodow from pg_temp.hari()),array['01'],array['09:30']::time[]);

-- Pada rute berikutnya yang efektif, kaji laporan P91 dengan data sintetis.
delete from hrd.rute_pengecualian where tanggal=pg_temp.hari();
insert into storage.objects(bucket_id,name) values ('hrd-logistik',pg_temp.uid('logistik')||'/'||pg_temp.uid('foto')||'.jpg');
set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('logistik')::text,true);
select is((select hrd_lapor_ambil(jsonb_build_object('id',otomatis,'dari_po',true,'hasil','Tidak bisa diambil',
  'alasan','Supplier tutup','alasan_lokasi','GPS uji','foto_id',pg_temp.uid('foto'))) from fixture where otomatis is not null),
  'Menunggu konfirmasi','Laporan pada hari rute efektif tidak meminta konfirmasi di luar jadwal');
select set_config('request.jwt.claim.sub',pg_temp.uid('buat')::text,true);
select is((select hrd_konfirmasi_ambil(jsonb_build_object('id',otomatis,'dari_po',true,'keputusan','Tolak')) from fixture where otomatis is not null),
  'Tidak terambil','Tolak mengikuti hasil P91');
reset role;
select is((select hrd.status_ambil(a,'Diterima',statement_timestamp()+interval '8 days')
  from hrd.ambil_barang a, fixture where po_id=otomatis),'Tidak terambil','Tugas yang sudah dilaporkan tidak bergeser otomatis');

set local role authenticated;
select throws_ok($$select hrd_jadwalkan_ulang_ambil(jsonb_build_object('id',otomatis,'dari_po',true,
  'mode','otomatis')) from fixture$$,'P0001','Pilih tanggal baru untuk pengambilan ini.','Percobaan ditolak hanya bisa diatur ulang manual');
select lives_ok($$select hrd_jadwalkan_ulang_ambil(jsonb_build_object('id',otomatis,'dari_po',true,
  'mode','manual','tanggal',pg_temp.hari()+7)) from fixture where otomatis is not null$$,'Hasil Tidak terambil dapat diatur ulang secara manual');
reset role;
select is((select hasil from hrd.ambil_barang,fixture where po_id=otomatis),null::text,'Tugas yang dijadwalkan ulang siap dicatat lagi');
select is((select to_jsonb(r)#>>'{laporan_lama,alasan}' from hrd.ambil_barang_riwayat r,fixture where
  r.ambil_id=otomatis and r.aksi='Atur ulang'),'Supplier tutup','Bukti percobaan lama tersimpan di riwayat');
set local role authenticated;
select ok(hrd_boleh_baca_foto_logistik(pg_temp.uid('logistik')||'/'||pg_temp.uid('foto')||'.jpg'),
  'Pembuat PO tetap dapat membuka bukti lama');
select set_config('request.jwt.claim.sub',pg_temp.uid('lain')::text,true);
select ok(not hrd_boleh_baca_foto_logistik(pg_temp.uid('logistik')||'/'||pg_temp.uid('foto')||'.jpg'),
  'Purchasing lain tidak membaca bukti lama');
reset role;
update ck.purchase_order set status='Void' where id=(select manual from fixture);
select is((select hrd.status_ambil(a,'Void',statement_timestamp()+interval '8 days')
  from hrd.ambil_barang a,fixture where po_id=manual),'Dibatalkan','PO Void tidak ikut bergeser');
select * from finish();
rollback;
