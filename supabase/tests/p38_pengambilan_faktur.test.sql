begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

create function pg_temp.uid(n text) returns uuid language sql immutable as $$ select md5('p91-po-'||n)::uuid $$;
create function pg_temp.alamat(n text) returns text language sql immutable as $$ select 'p91-po-'||n||chr(64)||'example.test' $$;
create function pg_temp.sebagai(n text) returns void language sql as $$ select set_config('request.jwt.claim.sub',pg_temp.uid(n)::text,true) $$;
insert into public.undangan(alamat,peran)
select pg_temp.alamat(n),p::public.peran from (values
  ('pembuat','purchasing'),('lain','purchasing'),('inventory','inventory'),('owner','owner'),('manager','manager'),('logistik','logistik')) r(n,p);
insert into auth.users(id,email,raw_app_meta_data)
select pg_temp.uid(n),pg_temp.alamat(n),'{"provider":"google"}' from unnest(array['pembuat','lain','inventory','owner','manager','logistik']) n;
create temp table fixture (supplier uuid, bahan uuid, po uuid, po2 uuid, faktur uuid);
grant select,insert,update on fixture to authenticated;
create function pg_temp.simpan_po(isian jsonb, draf boolean, id uuid default null) returns jsonb language sql as $$
  select ck_simpan_po(jsonb_build_object('id',id,'draf',draf,'tanggal',current_date,'supplier_id',supplier,
    'baris',jsonb_build_array(jsonb_build_object('bahan_id',bahan,'satuan','kg','qty',2,'harga_satuan',3000)))||isian) from fixture
$$;
create function pg_temp.hari() returns date language sql stable as $$
  select (statement_timestamp() at time zone 'Asia/Jakarta')::date
$$;
insert into hrd.rute_pengecualian(tanggal,jenis,outlet,berangkat,tiba)
values (pg_temp.hari(),'Tambah rute',array['01'],'09:00',array['10:00']::time[]),
  (pg_temp.hari()+1,'Tidak jalan','{}',null,'{}')
on conflict(tanggal) do update set jenis=excluded.jenis,outlet=excluded.outlet,berangkat=excluded.berangkat,tiba=excluded.tiba;

set local role authenticated;
select pg_temp.sebagai('owner');
insert into fixture(supplier,bahan) select
  ck_simpan_supplier('{"nama":"Pemasok Uji P91","telepon":"uji"}')::uuid,
  ck_simpan_bahan('{"nama":"Bahan Jemput Uji P91","sku":"P91-UJI","satuan":[{"satuan":"kg","konversi_ke_dasar":1}]}')::uuid;
select pg_temp.sebagai('pembuat');
select throws_ok($$select ck_simpan_faktur('{"pengambilan":null}')$$,
  'P0001','Atur pengambilan di Purchase Order.','Faktur tidak menjadwalkan pengambilan baru');
select throws_ok($$select pg_temp.simpan_po(jsonb_build_object('pengambilan',
  jsonb_build_object('tanggal',pg_temp.hari()+1,'tujuan','00')),true)$$,
  'P0001','Tanggal pengambilan dibatalkan oleh Jadwal Khusus (Tidak jalan).','Hari tanpa jadwal ditolak');
select throws_ok($$select pg_temp.simpan_po(jsonb_build_object('pengambilan',
  jsonb_build_object('tanggal',pg_temp.hari()-1,'tujuan','00')),true)$$,
  'P0001','Tanggal pengambilan sudah lewat. Pilih hari rute mulai hari ini.','Tanggal lampau ditolak saat menyimpan PO');
select throws_ok($$select pg_temp.simpan_po(jsonb_build_object('pengambilan',
  jsonb_build_object('tanggal',pg_temp.hari(),'tujuan','lain','alamat','  ')),true)$$,
  'P0001','Isi alamat tujuan pengambilan.','Alamat lain yang hanya berisi spasi ditolak');
select throws_ok($$select pg_temp.simpan_po(jsonb_build_object('pengambilan',
  jsonb_build_object('tanggal',pg_temp.hari(),'tujuan','outlet-tidak-ada')),true)$$,
  'P0001','Pilih tujuan pengantaran.','Tujuan yang tidak dikenal ditolak');
update fixture set po=(pg_temp.simpan_po(jsonb_build_object('pengambilan',
  jsonb_build_object('tanggal',pg_temp.hari(),'tujuan','lain','alamat','Gudang Uji','catatan','Catatan uji')),true)->>'id')::uuid;
select is(hrd_pengambilan_po(jsonb_build_object('id',po))#>>'{pengambilan,alamat}','Gudang Uji','Rencana tersimpan di Draf') from fixture;
select pg_temp.sebagai('lain');
select throws_ok($$select pg_temp.simpan_po(jsonb_build_object('pengambilan',
  jsonb_build_object('tanggal',pg_temp.hari(),'tujuan','00')),false,po) from fixture$$,
  '42501','AKSES_DITOLAK','Purchasing bukan pembuat tidak bisa menyimpan pengambilan pada Draf orang lain');
select pg_temp.sebagai('inventory');
select throws_ok($$select pg_temp.simpan_po(jsonb_build_object('pengambilan',
  jsonb_build_object('tanggal',pg_temp.hari(),'tujuan','00')),true,po) from fixture$$,
  '42501','Aksi pembelian ini hanya dapat dilakukan Owner, Manager, atau Purchasing.',
  'Inventory tidak bisa menyimpan PO dengan pengambilan');
select pg_temp.sebagai('pembuat');
select is(hrd_pengambilan_po(jsonb_build_object('id',po))#>>'{pengambilan,alamat}','Gudang Uji',
  'Penolakan akses tidak menimpa rencana pembuat') from fixture;
reset role;
select is((select count(*) from hrd.ambil_barang where po_id=(select po from fixture)),0::bigint,'Draf belum membuat tugas');
set local role authenticated;
select lives_ok($$select pg_temp.simpan_po('{}',false,po) from fixture$$,'Final memakai rencana Draf');
select pg_temp.sebagai('logistik');
select is((select count(*) from jsonb_array_elements(hrd_daftar_ambil()->'daftar') t
  where t->>'id'=(select po::text from fixture)),1::bigint,'Satu tugas muncul sebelum Faktur');
select is((select t#>>'{barang,0,jumlah}' from jsonb_array_elements(hrd_daftar_ambil()->'daftar') t
  where t->>'id'=(select po::text from fixture))::numeric,2::numeric,'Jumlah memakai PO');
select throws_ok($$select hrd_lapor_ambil(jsonb_build_object('id',po,'dari_po',true,'hasil','Tidak bisa diambil',
  'alasan','Supplier tutup')) from fixture$$,'P0001','Isi alasan saat GPS tidak terbaca.','GPS gagal perlu alasan');
select is(hrd_lapor_ambil(jsonb_build_object('id',po,'dari_po',true,'hasil','Tidak bisa diambil',
  'alasan','Supplier tutup','alasan_lokasi','GPS ditolak')),'Menunggu konfirmasi','Laporan GPS gagal tetap masuk') from fixture;
select pg_temp.sebagai('lain');
select throws_ok($$select hrd_konfirmasi_ambil(jsonb_build_object('id',po,'dari_po',true,'keputusan','Terima')) from fixture$$,
  '42501','AKSES_DITOLAK','Purchasing lain tidak dapat mengonfirmasi');
select pg_temp.sebagai('pembuat');
select is((select item->>'alamat' from jsonb_array_elements(hrd_pemberitahuan()->'pesan') item
  where item->>'judul'='Tidak bisa diambil' limit 1),'/central-kitchen/purchase-order/?id='||po::text,'Lonceng mengarah ke PO') from fixture;
select is(hrd_pengambilan_po(jsonb_build_object('id',po))#>>'{pengambilan,alasan_lokasi}','GPS ditolak','Alasan lokasi terbaca pada PO') from fixture;
select pg_temp.sebagai('owner');
select is(hrd_konfirmasi_ambil(jsonb_build_object('id',po,'dari_po',true,'keputusan','Terima')),
  'Dikecualikan','Owner dapat mengonfirmasi') from fixture;
select lives_ok($$select ck_void_po(jsonb_build_object('id',po,'alasan_void','Batalkan PO uji')) from fixture$$,'Owner membatalkan PO');
select is(hrd_pengambilan_po(jsonb_build_object('id',po))#>>'{pengambilan,status}','Dibatalkan','Void membatalkan tugas') from fixture;

-- Bentuk data sebelum P91: entri dengan faktur_id dan tanpa po_id.
reset role;
insert into ck.faktur(id,nomor,tanggal,status,sumber,dibuat_oleh,supplier_id)
select pg_temp.uid('faktur'),'P91-FP-LAMA',pg_temp.hari(),'Diterima','Tanpa PO',pg_temp.uid('pembuat'),supplier from fixture;
insert into hrd.ambil_barang(faktur_id,tanggal,outlet_id) values(pg_temp.uid('faktur'),pg_temp.hari(),'00');
set local role authenticated;
select pg_temp.sebagai('logistik');
select is(hrd_lapor_ambil(jsonb_build_object('id',pg_temp.uid('faktur'),'hasil','Tidak bisa diambil',
  'alasan','Barang belum siap','lintang',0,'bujur',0)),'Menunggu konfirmasi','Tugas Faktur lama masih bisa dilaporkan');
select pg_temp.sebagai('pembuat');
select is(hrd_konfirmasi_ambil(jsonb_build_object('id',pg_temp.uid('faktur'),'keputusan','Tolak')),
  'Tidak terambil','Tugas Faktur lama masih bisa diputuskan');
-- Buat Faktur melalui jalur normal untuk membuktikan total, lalu pasang bentuk tugas lama.
reset role;
insert into storage.objects(bucket_id,name) values ('ck-nota',pg_temp.uid('inventory')||'/'||pg_temp.uid('nota')||'.jpg');
insert into hrd.rute_pengecualian(tanggal,jenis,outlet,tiba)
values (date '2099-05-16','Tambah rute',array['05'],array['22:00']::time[]);
set local role authenticated;
select pg_temp.sebagai('inventory');
update fixture set faktur=(ck_simpan_faktur(jsonb_build_object('tanggal',pg_temp.hari(),
  'supplier_id',supplier,'baris',jsonb_build_array(jsonb_build_object(
    'bahan_id',bahan,'satuan','kg','qty',2,'harga_satuan',3000)),
  'foto_nota',array[pg_temp.uid('inventory')||'/'||pg_temp.uid('nota')||'.jpg']))->>'id')::uuid;
select is((select total::numeric from ck_faktur where id=f.faktur),6000::numeric,'Total Faktur tetap 6.000 setelah Simpan Final') from fixture f;
select pg_temp.sebagai('pembuat');
update fixture set po2=(pg_temp.simpan_po(jsonb_build_object('pengambilan',
  jsonb_build_object('tanggal',pg_temp.hari(),'tujuan','00')),false)->>'id')::uuid;
reset role;
-- Faktur lama diciptakan oleh Purchasing walaupun penerimaan dilakukan Inventory.
update ck.faktur set dibuat_oleh=pg_temp.uid('pembuat') where id=(select faktur from fixture);
insert into hrd.ambil_barang(faktur_id,tanggal,outlet_id,status,dilaporkan_pada)
select faktur,pg_temp.hari(),'00','Menunggu konfirmasi',statement_timestamp()-interval '72 hours' from fixture;
update hrd.ambil_barang set status='Menunggu konfirmasi',hasil='Tidak bisa diambil',dilaporkan_pada=statement_timestamp()-interval '72 hours'
where po_id=(select po2 from fixture);
set local role authenticated;
select pg_temp.sebagai('pembuat');
select is(hrd_pengambilan_faktur(jsonb_build_object('id',faktur))#>>'{pengambilan,status}','Dikecualikan',
  'Faktur lama diterima otomatis setelah 72 jam') from fixture;
select is(hrd_pengambilan_po(jsonb_build_object('id',po2))#>>'{pengambilan,status}','Tertunda',
  'PO dijadwalkan ulang otomatis setelah 72 jam') from fixture;
select throws_ok($$select hrd_konfirmasi_ambil(jsonb_build_object('id',faktur,'keputusan','Tolak')) from fixture$$,
  'P0001','Laporan sudah tidak menunggu konfirmasi.','Faktur lama tidak dapat ditolak setelah 72 jam');
select throws_ok($$select hrd_konfirmasi_ambil(jsonb_build_object('id',po2,'dari_po',true,'keputusan','Tolak')) from fixture$$,
  'P0001','Laporan sudah tidak menunggu konfirmasi.','PO tidak dapat ditolak setelah 72 jam');
reset role;
update hrd.ambil_barang set status='Menunggu',perlu_atur_ulang=true where id in ((select faktur from fixture),(select po2 from fixture));
set local role authenticated;
select pg_temp.sebagai('inventory');
select throws_ok($$select hrd_jadwalkan_ulang_ambil(jsonb_build_object('id',faktur,'tanggal','2099-05-16')) from fixture$$,
  '42501','AKSES_DITOLAK','Inventory tidak menjadwal ulang Faktur');
select throws_ok($$select hrd_jadwalkan_ulang_ambil(jsonb_build_object('id',po2,'dari_po',true,'tanggal','2099-05-16')) from fixture$$,
  '42501','AKSES_DITOLAK','Inventory tidak menjadwal ulang PO');
select pg_temp.sebagai('lain');
select throws_ok($$select hrd_jadwalkan_ulang_ambil(jsonb_build_object('id',faktur,'tanggal','2099-05-16')) from fixture$$,
  '42501','AKSES_DITOLAK','Purchasing lain tidak menjadwal ulang Faktur');
select throws_ok($$select hrd_jadwalkan_ulang_ambil(jsonb_build_object('id',po2,'dari_po',true,'tanggal','2099-05-16')) from fixture$$,
  '42501','AKSES_DITOLAK','Purchasing lain tidak menjadwal ulang PO');
select pg_temp.sebagai('logistik');
select throws_ok($$select hrd_lapor_ambil(jsonb_build_object('id',faktur,'hasil','Sudah diambil')) from fixture$$,
  'P0001','Pengambilan sudah berubah. Muat ulang daftar.','Faktur menunggu jadwal baru sebelum dilaporkan');
select throws_ok($$select hrd_lapor_ambil(jsonb_build_object('id',po2,'dari_po',true,'hasil','Sudah diambil',
  'konfirmasi_tanggal',true)) from fixture$$,
  'P0001','Tambahkan foto bukti.','PO boleh dicatat sebelum jadwal baru dan tetap memerlukan bukti');
select pg_temp.sebagai('pembuat');
select is(hrd_pengambilan_faktur(jsonb_build_object('id',faktur))#>>'{pengambilan,status}','Perlu atur ulang',
  'Pembuat Faktur melihat status penjadwalan ulang') from fixture;
select is(hrd_pengambilan_po(jsonb_build_object('id',po2))#>>'{pengambilan,status}','Perlu atur ulang',
  'Pembuat PO melihat status penjadwalan ulang') from fixture;
select lives_ok($$select hrd_jadwalkan_ulang_ambil(jsonb_build_object('id',faktur,'tanggal','2099-05-16')) from fixture$$,
  'Pembuat Faktur dapat menjadwalkan ulang');
select lives_ok($$select hrd_jadwalkan_ulang_ambil(jsonb_build_object('id',po2,'dari_po',true,'tanggal','2099-05-16')) from fixture$$,
  'Pembuat PO dapat menjadwalkan ulang');
select is(hrd_pengambilan_faktur(jsonb_build_object('id',faktur))#>>'{pengambilan,status}','Menunggu',
  'Faktur lama kembali menunggu pengambilan') from fixture;
select is(hrd_pengambilan_po(jsonb_build_object('id',po2))#>>'{pengambilan,status}','Menunggu',
  'PO kembali menunggu pengambilan') from fixture;
select is((select total::numeric from ck_faktur where id=f.faktur),6000::numeric,'Penjadwalan ulang tidak mengubah total Faktur') from fixture f;
select * from finish();
rollback;
