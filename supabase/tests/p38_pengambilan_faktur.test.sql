begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

insert into public.undangan(alamat,peran)
select 'qa-p38-ambil-'||r||chr(64)||'example.test',case when r='purchasing-lain' then 'purchasing' else r end::public.peran
from unnest(array['purchasing','purchasing-lain','owner','inventory','logistik']) r;
insert into auth.users(id,email,raw_app_meta_data)
select md5(split_part(alamat,chr(64),1))::uuid,alamat,'{"provider":"google"}'
from public.undangan where alamat like 'qa-p38-ambil-%';

create temp table data_ambil (supplier uuid, barang uuid, faktur uuid, ditunda uuid);
grant select,insert,update on data_ambil to authenticated;
create function pg_temp.pilih_peran(r text) returns void language sql as $$
  select set_config('request.jwt.claim.sub',md5('qa-p38-ambil-'||r)::uuid::text,true)
$$;

insert into hrd.rute_pengecualian(tanggal,jenis) values('2030-12-06','Diganti');
insert into hrd.rute_pengecualian(tanggal,jenis,outlet,berangkat,tiba)
values ('2000-01-01','Tambah rute',array['01'],'09:00',array['09:30']::time[]);
set local role authenticated;
select pg_temp.pilih_peran('owner');
insert into data_ambil(supplier,barang)
select ck_simpan_supplier('{"nama":"Pemasok Uji P38","telepon":"uji"}')::uuid,
  ck_simpan_bahan('{"nama":"Bahan Jemput Uji","sku":"P38-UJI","satuan":[{"satuan":"kg","konversi_ke_dasar":1}]}')::uuid;
create function pg_temp.simpan_ambil(j jsonb, draf boolean default true, id uuid default null) returns jsonb
language sql as $$
  select ck_simpan_faktur(jsonb_build_object('id',id,'draf',draf,'tanggal','2030-12-03','supplier_id',supplier,
    'baris',jsonb_build_array(jsonb_build_object('bahan_id',barang,'satuan','kg','qty',2,'harga_satuan',3000)))||j)
  from data_ambil
$$;
select pg_temp.pilih_peran('inventory');
select lives_ok($$select pg_temp.simpan_ambil('{}')$$,'Simpan Faktur biasa tetap tersedia untuk Inventory');
select throws_ok($$select pg_temp.simpan_ambil('{"pengambilan":{"tanggal":"2030-12-03","tujuan":"00"}}')$$,
  '42501','AKSES_DITOLAK','Inventory tidak dapat meminta pengambilan');
select pg_temp.pilih_peran('purchasing');
select throws_ok($$select pg_temp.simpan_ambil('{"pengambilan":{"tanggal":"2000-01-01","tujuan":"00"}}')$$,
  'P0001','Tanggal pengambilan sudah lewat. Pilih hari rute mulai hari ini.','Hari rute lampau ditolak');
select throws_ok($$select pg_temp.simpan_ambil('{"pengambilan":{"tanggal":"2030-12-06","tujuan":"00"}}')$$,
  'P0001','Pilih tanggal hari rute Logistik.','Hari Diganti ditolak');
select throws_ok($$select pg_temp.simpan_ambil('{"pengambilan":{"tanggal":"2030-12-04","tujuan":"00"}}')$$,
  'P0001','Pilih tanggal hari rute Logistik.','Hari kosong ditolak');
select throws_ok($$select pg_temp.simpan_ambil('{"pengambilan":{"tanggal":"2030-12-03","tujuan":"lain","alamat":" "}}')$$,
  'P0001','Isi alamat tujuan pengambilan.','Alamat lain harus diisi');
select is((select count(*) from ck_faktur where supplier_id=(select supplier from data_ambil)),1::bigint,
  'Pengambilan tidak valid tidak meninggalkan Faktur');
update data_ambil set faktur=(pg_temp.simpan_ambil('{"pengambilan":{"tanggal":"2030-12-03","tujuan":"lain","alamat":"Gudang Uji","catatan":"Bawa nota"}}')->>'id')::uuid;
select is(hrd_pengambilan_faktur(jsonb_build_object('id',faktur))#>>'{pengambilan,alamat}','Gudang Uji',
  'Alamat lain tersimpan bersama draf') from data_ambil;
select lives_ok($$select pg_temp.simpan_ambil('{}',true,faktur) from data_ambil$$,'Simpan lama tetap bisa membuka dan menyimpan draf');
select is(hrd_pengambilan_faktur(jsonb_build_object('id',faktur))#>>'{pengambilan,catatan}','Bawa nota',
  'Payload lama mempertahankan pengambilan') from data_ambil;
select pg_temp.pilih_peran('purchasing-lain');
select is(hrd_pengambilan_faktur(jsonb_build_object('id',faktur))#>>'{pengambilan,alamat}',null::text,
  'Purchasing lain tidak dapat membuka data pengambilan Faktur itu') from data_ambil;
select is((hrd_pengambilan_faktur(jsonb_build_object('id',faktur))->>'boleh_atur')::boolean,false,
  'Purchasing lain tidak boleh mengatur pengambilan') from data_ambil;
select throws_ok($$select hrd_konfirmasi_ambil(jsonb_build_object('id',faktur,'keputusan','Terima')) from data_ambil$$,
  '42501','AKSES_DITOLAK','Purchasing lain tidak dapat mengonfirmasi');
reset role;

insert into storage.objects(bucket_id,name)
values ('ck-nota',md5('qa-p38-ambil-purchasing')::uuid::text||'/'||gen_random_uuid()::text||'.jpg');
set local role authenticated;
select pg_temp.pilih_peran('purchasing');
select lives_ok($$select pg_temp.simpan_ambil(jsonb_build_object('foto_nota',array[(
  select name from storage.objects where bucket_id='ck-nota' and name like auth.uid()::text||'/%' limit 1
)]),false,faktur) from data_ambil$$,'Faktur dan pengambilan dapat diterbitkan');
reset role;
update hrd.ambil_barang a set status='Menunggu konfirmasi',dilaporkan_pada=statement_timestamp()
where a.faktur_id=(select faktur from data_ambil);
set local role authenticated;
select pg_temp.pilih_peran('purchasing');
select is(hrd_konfirmasi_ambil(jsonb_build_object('id',faktur,'keputusan','Tolak')),'Tidak terambil',
  'Pembuat Faktur bisa menolak laporan') from data_ambil;
reset role;

update hrd.ambil_barang a set status='Menunggu konfirmasi',dilaporkan_pada=statement_timestamp()-interval '72 hours'
where a.faktur_id=(select faktur from data_ambil);
set local role authenticated;
select is(hrd_pengambilan_faktur(jsonb_build_object('id',faktur))#>>'{pengambilan,status}','Dikecualikan',
  'Laporan diterima otomatis setelah 72 jam') from data_ambil;
select throws_ok($$select hrd_konfirmasi_ambil(jsonb_build_object('id',faktur,'keputusan','Tolak')) from data_ambil$$,
  'P0001','Laporan sudah tidak menunggu konfirmasi.','Laporan yang diterima otomatis tidak dapat ditolak');
update data_ambil set ditunda=(pg_temp.simpan_ambil('{"pengambilan":{"tanggal":"2030-12-10","tujuan":"01"}}')->>'id')::uuid;
reset role;
insert into hrd.rute_pengecualian(tanggal,jenis) values ('2030-12-10','Tidak jalan');
insert into storage.objects(bucket_id,name)
values ('ck-nota',md5('qa-p38-ambil-inventory')::uuid::text||'/'||gen_random_uuid()::text||'.jpg');

set local role authenticated;
select pg_temp.pilih_peran('inventory');
select is(pg_temp.simpan_ambil(jsonb_build_object('foto_nota',array[(
  select name from storage.objects where bucket_id='ck-nota' and name like auth.uid()::text||'/%' limit 1
)]),false,ditunda)->>'status','Diterima','Inventory tetap bisa Final ketika rute dibatalkan') from data_ambil;
select is((select total::numeric from ck_faktur where id=ditunda),6000::numeric,'Total final mengikuti hitungan Faktur') from data_ambil;
select throws_ok($$select hrd_jadwalkan_ulang_ambil(jsonb_build_object('id',ditunda,'tanggal','2030-12-13')) from data_ambil$$,
  '42501','AKSES_DITOLAK','Inventory tidak menjadwalkan ulang');
select pg_temp.pilih_peran('logistik');
select throws_ok($$select hrd_lapor_ambil(jsonb_build_object('id',ditunda,'hasil','Sudah diambil','konfirmasi_tanggal',true)) from data_ambil$$,
  'P0001','Pengambilan sudah berubah. Muat ulang daftar.','Logistik tidak dapat mencatat hasil sebelum penjadwalan ulang');
select pg_temp.pilih_peran('purchasing-lain');
select throws_ok($$select hrd_jadwalkan_ulang_ambil(jsonb_build_object('id',ditunda,'tanggal','2030-12-13')) from data_ambil$$,
  '42501','AKSES_DITOLAK','Purchasing lain tidak menjadwalkan ulang');
select pg_temp.pilih_peran('purchasing');
select is(hrd_pengambilan_faktur(jsonb_build_object('id',ditunda))#>>'{pengambilan,status}','Perlu atur ulang',
  'Pembuat Faktur melihat jadwal perlu diatur ulang') from data_ambil;
select lives_ok($$select hrd_jadwalkan_ulang_ambil(jsonb_build_object('id',ditunda,'tanggal','2030-12-13')) from data_ambil$$,
  'Purchasing pembuat bisa menjadwalkan ulang Faktur final');
select is(hrd_pengambilan_faktur(jsonb_build_object('id',ditunda))#>>'{pengambilan,status}','Menunggu',
  'Jadwal hari rute aktif tersedia untuk Logistik') from data_ambil;
select is((select total::numeric from ck_faktur where id=ditunda),6000::numeric,'Penjadwalan ulang mempertahankan total Faktur') from data_ambil;
reset role;
select * from finish();
rollback;
