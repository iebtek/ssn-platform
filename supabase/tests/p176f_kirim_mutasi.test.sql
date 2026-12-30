begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();

-- Kontrak tabel, kolom, dan hak dasar
select has_table('outlet','kirim_mutasi','Tabel dokumen Kirim Mutasi tersedia');
select has_table('outlet','kirim_mutasi_baris','Tabel baris Kirim Mutasi tersedia');
select has_table('outlet','kirim_mutasi_riwayat','Riwayat Kirim Mutasi tersedia');
select has_table('outlet','aksi_kirim_mutasi','Idempotensi Kirim Mutasi tersedia');
select has_column('outlet','kirim_mutasi','asal_id','Kirim Mutasi menyimpan outlet asal');
select has_column('outlet','kirim_mutasi','tujuan_id','Kirim Mutasi menyimpan outlet tujuan');
select has_column('outlet','kirim_mutasi_baris','sku','Baris menyimpan snapshot SKU');
select has_column('outlet','kirim_mutasi_baris','harga_modal','Baris menyimpan snapshot harga modal yang boleh kosong');
select has_column('hrd','ambil_barang','kirim_mutasi_id','Tugas Logistik merujuk Kirim Mutasi');
select ok(not has_table_privilege('authenticated','outlet.kirim_mutasi','SELECT'),'Tabel Kirim Mutasi privat');
select ok(not has_function_privilege('anon','public.outlet_simpan_kirim_mutasi(jsonb)','EXECUTE'),'Anon tidak dapat menyimpan');
select ok(has_function_privilege('authenticated','public.outlet_simpan_kirim_mutasi(jsonb)','EXECUTE'),'Authenticated dapat memakai RPC simpan');
select ok(has_function_privilege('authenticated','public.outlet_aksi_kirim_mutasi(jsonb)','EXECUTE'),'Authenticated dapat memakai RPC aksi');
select ok(has_function_privilege('authenticated','public.outlet_detail_kirim_mutasi(jsonb)','EXECUTE'),'Authenticated dapat membaca detail melalui RPC');

create function pg_temp.uid(n text) returns uuid language sql immutable as $$
  select md5('p176f-runtime-'||n)::uuid
$$;
create function pg_temp.login(n text) returns void language sql as $$
  select set_config('request.jwt.claim.sub',pg_temp.uid(n)::text,true)
$$;
create function pg_temp.wib(geser int default 0) returns date language sql stable as $$
  select (statement_timestamp() at time zone 'Asia/Jakarta')::date + geser
$$;
create function pg_temp.muatan(
  n text,
  final boolean default false,
  asal text default 'F176A',
  tujuan text default 'F176B',
  tgl date default null,
  baris jsonb default null
) returns jsonb language sql stable as $$
  select jsonb_build_object(
    'permintaan',pg_temp.uid(n),
    'asal_id',asal,
    'tujuan_id',tujuan,
    'tanggal',coalesce(tgl,pg_temp.wib(0)),
    'catatan','Uji P176-F',
    'final',final,
    'baris',coalesce(baris,jsonb_build_array(jsonb_build_object(
      'bahan_id',pg_temp.uid('bahan'),'satuan_id',pg_temp.uid('unit'),
      'satuan','pak','konversi',2,'qty',1)))
  )
$$;

-- Fixture akun, outlet (Buka / Belum lengkap / Tutup), bahan, stok, dan titik logistik
insert into public.undangan(alamat,peran)
select 'p176f-runtime-'||n||chr(64)||'example.test',p::public.peran
from (values
  ('owner','owner'),('manager','manager'),('purchasing','purchasing'),
  ('finance','finance'),('crew','crew'),('logistik','logistik')
) u(n,p);
insert into auth.users(id,email,raw_app_meta_data,raw_user_meta_data)
select pg_temp.uid(n),'p176f-runtime-'||n||chr(64)||'example.test','{"provider":"google"}',
  jsonb_build_object('full_name','Akun '||n)
from unnest(array['owner','manager','purchasing','finance','crew','logistik']) n;

insert into hrd.outlet(id,nama,aktif,ditutup) values
  ('F176A','Outlet Mutasi A',true,false),
  ('F176B','Outlet Mutasi B',true,false),
  ('F176T','Outlet Mutasi Tutup',false,true);
insert into hrd.titik_logistik(outlet_id,lintang,bujur,radius_meter) values
  ('F176B',-6.2,106.8,100);

insert into outlet.bahan(id,sku,nama,status) values
  (pg_temp.uid('bahan'),'F176-BHN','Bahan Mutasi Kosong','aktif'),
  (pg_temp.uid('bahan2'),'F176-BHN2','Bahan Mutasi Harga','aktif');
insert into outlet.bahan_satuan(id,bahan_id,urutan,satuan,konversi_ke_dasar) values
  (pg_temp.uid('base'),pg_temp.uid('bahan'),1,'kg',1),
  (pg_temp.uid('unit'),pg_temp.uid('bahan'),2,'pak',2),
  (pg_temp.uid('base2'),pg_temp.uid('bahan2'),1,'pcs',1);
insert into outlet.bahan_outlet(bahan_id,outlet_id,berlaku) values
  (pg_temp.uid('bahan'),'F176A',true),(pg_temp.uid('bahan'),'F176B',true),
  (pg_temp.uid('bahan2'),'F176A',true),(pg_temp.uid('bahan2'),'F176B',true);
insert into outlet.stok_saldo(bahan_id,outlet_id,saldo,harga_modal) values
  (pg_temp.uid('bahan'),'F176A',10,null),(pg_temp.uid('bahan'),'F176B',0,null),
  (pg_temp.uid('bahan2'),'F176A',10,12500),(pg_temp.uid('bahan2'),'F176B',0,null);
insert into outlet.kartu_stok(outlet_id,bahan_id,tanggal,jenis_mutasi,kolom_daftar,perubahan,stok_setelah,
  jenis_dokumen,dokumen_id,dibuat_oleh) values
  ('F176A',pg_temp.uid('bahan'),pg_temp.wib(-5),'Awal','Awal',5,5,'Awal',pg_temp.uid('awal1'),pg_temp.uid('owner')),
  ('F176A',pg_temp.uid('bahan'),pg_temp.wib(-1),'Faktur','Faktur',5,10,'Faktur',pg_temp.uid('masuk1'),pg_temp.uid('owner')),
  ('F176A',pg_temp.uid('bahan2'),pg_temp.wib(-5),'Awal','Awal',10,10,'Awal',pg_temp.uid('awal2'),pg_temp.uid('owner'));

-- Opsi saat asal null tidak kosong, asal dan tujuan terpisah, dan outlet Tutup dikecualikan
set local role authenticated;
select pg_temp.login('owner');
select is((outlet_opsi_kirim_mutasi('{}')->'asal') @> '[{"id":"F176A"}]'::jsonb,
  true,'Opsi asal terisi saat asal_id kosong');
select is((outlet_opsi_kirim_mutasi('{}')->'tujuan') @> '[{"id":"F176B"}]'::jsonb,
  true,'Opsi tujuan tidak kosong saat asal_id kosong');
select ok(not ((outlet_opsi_kirim_mutasi('{}')->'asal') @> '[{"id":"F176T"}]'::jsonb),
  'Outlet Tutup tidak masuk opsi asal');
select is((outlet_opsi_kirim_mutasi('{"asal_id":"F176A"}')->'tujuan') @> '[{"id":"F176B"}]'::jsonb,
  true,'Opsi tujuan tetap terisi saat asal dipilih');
select ok(not ((outlet_opsi_kirim_mutasi('{"asal_id":"F176A"}')->'tujuan') @> '[{"id":"F176A"}]'::jsonb),
  'Opsi tujuan tidak memuat asal');

-- Outlet Tutup ditolak; outlet Belum lengkap diizinkan (sesuai P176-B/D)
select throws_ok(format('select outlet_simpan_kirim_mutasi(%L::jsonb)',
  pg_temp.muatan('tutup-asal',false,'F176T','F176B')),
  'P0001','Outlet asal tidak tersedia atau sudah Tutup.','Outlet asal Tutup ditolak');
select throws_ok(format('select outlet_simpan_kirim_mutasi(%L::jsonb)',
  pg_temp.muatan('tutup-tujuan',false,'F176A','F176T')),
  'P0001','Outlet tujuan tidak tersedia atau sudah Tutup.','Outlet tujuan Tutup ditolak');
select throws_ok(format('select outlet_simpan_kirim_mutasi(%L::jsonb)',
  pg_temp.muatan('sama',false,'F176A','F176A')),
  'P0001','Pilih outlet tujuan yang berbeda.','Asal dan tujuan sama ditolak');

-- Draf: saldo tetap, tanpa tugas, ubah tambah/hapus baris, asal terkunci, hapus & ulang hapus
select (outlet_simpan_kirim_mutasi(pg_temp.muatan('draf')))->>'id' as draf \gset
reset role;
select is((select saldo from outlet.stok_saldo where outlet_id='F176A' and bahan_id=pg_temp.uid('bahan')),
  10::numeric,'Draf tidak mengubah saldo');
select is((select count(*) from hrd.ambil_barang where kirim_mutasi_id=:'draf'::uuid),0::bigint,
  'Draf tidak membuat tugas');
select is((select status from hrd.dokumen_ambil where id=:'draf'::uuid),'Draf',
  'Draf dipetakan sebagai Draf di dokumen ambil');

set local role authenticated;
select throws_ok(format('select outlet_simpan_kirim_mutasi(%L::jsonb)',
  pg_temp.muatan('draf-ganti-asal',false,'F176B','F176A')||jsonb_build_object('id',:'draf'::uuid,'revisi',1)),
  'P0001','Outlet asal dokumen bernomor tidak bisa diubah.','Asal Draf bernomor terkunci');
select lives_ok(format('select outlet_simpan_kirim_mutasi(%L::jsonb)',
  pg_temp.muatan('draf-ubah',false,'F176A','F176B',pg_temp.wib(0),jsonb_build_array(
    jsonb_build_object('bahan_id',pg_temp.uid('bahan'),'satuan_id',pg_temp.uid('unit'),'satuan','pak','konversi',2,'qty',1),
    jsonb_build_object('bahan_id',pg_temp.uid('bahan2'),'satuan_id',pg_temp.uid('base2'),'satuan','pcs','konversi',1,'qty',2)
  ))||jsonb_build_object('id',:'draf'::uuid,'revisi',1)),
  'Draf dapat diubah dan ditambah barang');
reset role;
select is((select count(*) from outlet.kirim_mutasi_baris where kirim_id=:'draf'::uuid),2::bigint,
  'Dua baris Draf tersimpan');

set local role authenticated;
select throws_ok(format('select outlet_cetak_kirim_mutasi(jsonb_build_object(''id'',%L))',:'draf'::uuid),
  'P0001','CETAK_TIDAK_TERSEDIA','Cetak Draf ditolak');
select (outlet_aksi_kirim_mutasi(jsonb_build_object('id',:'draf'::uuid,'revisi',2,'aksi','hapus',
  'permintaan',pg_temp.uid('hapus'))))->>'status' as hapus_status \gset
select is(:'hapus_status'::text,'Draf','Draf dapat dihapus');
select is(
  (outlet_aksi_kirim_mutasi(jsonb_build_object('id',:'draf'::uuid,'revisi',2,'aksi','hapus',
    'permintaan',pg_temp.uid('hapus'))))->>'status',
  'Draf','Ulang hapus mengembalikan hasil yang sama');
select throws_ok(format('select outlet_aksi_kirim_mutasi(jsonb_build_object(''id'',%L,''revisi'',3,''aksi'',''hapus'',''permintaan'',%L))',
  :'draf'::uuid,pg_temp.uid('hapus')),
  'P0001','Permintaan sudah dipakai untuk aksi lain.',
  'Permintaan hapus dengan muatan berbeda ditolak');

-- Minus historis bertanggal mundur (pada D-3 saldo hanya 5, minta 6 meski saldo hari ini 10)
select throws_ok(format('select outlet_simpan_kirim_mutasi(%L::jsonb)',
  pg_temp.muatan('minus-historis',true,'F176A','F176B',pg_temp.wib(-3),jsonb_build_array(
    jsonb_build_object('bahan_id',pg_temp.uid('bahan'),'satuan_id',pg_temp.uid('unit'),'satuan','pak','konversi',2,'qty',3)
  ))),
  'P0001','Periksa barang yang ditandai.',
  'Final bertanggal mundur yang membuat minus historis ditolak');

-- Final dengan dua barang: satu harga_modal kosong (NULL bukan 0), satu harga_modal terisi (12500)
select (outlet_simpan_kirim_mutasi(pg_temp.muatan('final',true,'F176A','F176B',pg_temp.wib(-2),jsonb_build_array(
  jsonb_build_object('bahan_id',pg_temp.uid('bahan'),'satuan_id',pg_temp.uid('unit'),'satuan','pak','konversi',2,'qty',1),
  jsonb_build_object('bahan_id',pg_temp.uid('bahan2'),'satuan_id',pg_temp.uid('base2'),'satuan','pcs','konversi',1,'qty',2)
))))->>'id' as final \gset
reset role;
select is((select status from outlet.kirim_mutasi where id=:'final'::uuid),'Final','Final tersimpan');
select is((select saldo from outlet.stok_saldo where outlet_id='F176A' and bahan_id=pg_temp.uid('bahan')),
  8::numeric,'Final mengurangi saldo sesuai konversi (1 pak = 2 kg)');
select is((select saldo from outlet.stok_saldo where outlet_id='F176A' and bahan_id=pg_temp.uid('bahan2')),
  8::numeric,'Final mengurangi saldo barang kedua');
select is((select harga_modal from outlet.kirim_mutasi_baris where kirim_id=:'final'::uuid and bahan_id=pg_temp.uid('bahan')),
  null::numeric,'Snapshot harga kosong tetap NULL bukan 0');
select is((select harga_modal from outlet.kirim_mutasi_baris where kirim_id=:'final'::uuid and bahan_id=pg_temp.uid('bahan2')),
  12500::numeric,'Snapshot harga modal terisi terekam saat Final');
select is((select count(*) from hrd.ambil_barang where kirim_mutasi_id=:'final'::uuid),1::bigint,
  'Final membuat tepat satu tugas');
select is((select status from hrd.dokumen_ambil where id=:'final'::uuid),'Diterima',
  'Final dipetakan sebagai Diterima di dokumen ambil');

-- Idempotensi Final ulang
set local role authenticated;
select is((outlet_simpan_kirim_mutasi(pg_temp.muatan('final',true,'F176A','F176B',pg_temp.wib(-2),jsonb_build_array(
  jsonb_build_object('bahan_id',pg_temp.uid('bahan'),'satuan_id',pg_temp.uid('unit'),'satuan','pak','konversi',2,'qty',1),
  jsonb_build_object('bahan_id',pg_temp.uid('bahan2'),'satuan_id',pg_temp.uid('base2'),'satuan','pcs','konversi',1,'qty',2)
)))->>'id'),:'final','Permintaan Final ulang tidak menggandakan hasil');
reset role;
select is((select count(*) from outlet.kartu_stok where dokumen_id=:'final'::uuid),2::bigint,
  'Final ulang tidak menggandakan kartu stok');
select is((select count(*) from hrd.ambil_barang where kirim_mutasi_id=:'final'::uuid),1::bigint,
  'Final ulang tidak menggandakan tugas pengantaran');

-- Hak akses peran: Finance baca/cetak saja; Crew dan Logistik ditolak total; Manager & Purchasing boleh tulis
set local role authenticated;
select pg_temp.login('finance');
select lives_ok('select outlet_opsi_kirim_mutasi(''{}'')','Finance dapat membaca opsi');
select lives_ok('select outlet_daftar_kirim_mutasi(''{}'')','Finance dapat membaca daftar');
select lives_ok(format('select outlet_detail_kirim_mutasi(jsonb_build_object(''id'',%L))',:'final'::uuid),'Finance dapat membaca detail');
select lives_ok(format('select outlet_cetak_kirim_mutasi(jsonb_build_object(''id'',%L))',:'final'::uuid),'Finance dapat mencetak Final');
select throws_ok(format('select outlet_simpan_kirim_mutasi(%L::jsonb)',pg_temp.muatan('fin-simpan')),
  '42501','AKSES_DITOLAK','Finance ditolak menyimpan');
select throws_ok(format('select outlet_aksi_kirim_mutasi(jsonb_build_object(''id'',%L,''revisi'',1,''aksi'',''void'',''alasan'',''Uji'',''permintaan'',%L))',
  :'final'::uuid,pg_temp.uid('fin-void')),'42501','AKSES_DITOLAK','Finance ditolak Void');

select pg_temp.login('crew');
select throws_ok('select outlet_opsi_kirim_mutasi(''{}'')','42501','AKSES_DITOLAK','Crew ditolak dari opsi');
select throws_ok('select outlet_daftar_kirim_mutasi(''{}'')','42501','AKSES_DITOLAK','Crew ditolak dari daftar');
select throws_ok(format('select outlet_detail_kirim_mutasi(jsonb_build_object(''id'',%L))',:'final'::uuid),'42501','AKSES_DITOLAK','Crew ditolak dari detail');
select throws_ok(format('select outlet_cetak_kirim_mutasi(jsonb_build_object(''id'',%L))',:'final'::uuid),'42501','AKSES_DITOLAK','Crew ditolak dari cetak');
select throws_ok(format('select outlet_simpan_kirim_mutasi(%L::jsonb)',pg_temp.muatan('crew-simpan')),'42501','AKSES_DITOLAK','Crew ditolak menyimpan');
select throws_ok(format('select outlet_aksi_kirim_mutasi(jsonb_build_object(''id'',%L,''revisi'',1,''aksi'',''void'',''alasan'',''Uji'',''permintaan'',%L))',
  :'final'::uuid,pg_temp.uid('crew-void')),'42501','AKSES_DITOLAK','Crew ditolak Void');

select pg_temp.login('logistik');
select throws_ok('select outlet_opsi_kirim_mutasi(''{}'')','42501','AKSES_DITOLAK','Logistik ditolak dari opsi');
select throws_ok('select outlet_daftar_kirim_mutasi(''{}'')','42501','AKSES_DITOLAK','Logistik ditolak dari daftar');
select throws_ok(format('select outlet_detail_kirim_mutasi(jsonb_build_object(''id'',%L))',:'final'::uuid),'42501','AKSES_DITOLAK','Logistik ditolak dari detail');
select throws_ok(format('select outlet_cetak_kirim_mutasi(jsonb_build_object(''id'',%L))',:'final'::uuid),'42501','AKSES_DITOLAK','Logistik ditolak dari cetak');
select throws_ok(format('select outlet_simpan_kirim_mutasi(%L::jsonb)',pg_temp.muatan('log-simpan')),'42501','AKSES_DITOLAK','Logistik ditolak menyimpan');

select pg_temp.login('purchasing');
select (outlet_simpan_kirim_mutasi(pg_temp.muatan('purch-draf')))->>'id' as purch_draf \gset
select lives_ok(format('select outlet_aksi_kirim_mutasi(jsonb_build_object(''id'',%L,''revisi'',1,''aksi'',''hapus'',''permintaan'',%L))',
  :'purch_draf'::uuid,pg_temp.uid('purch-hapus')),'Purchasing dapat membuat dan menghapus Draf');
select pg_temp.login('manager');
select (outlet_simpan_kirim_mutasi(pg_temp.muatan('mgr-draf')))->>'id' as mgr_draf \gset
select lives_ok(format('select outlet_aksi_kirim_mutasi(jsonb_build_object(''id'',%L,''revisi'',1,''aksi'',''hapus'',''permintaan'',%L))',
  :'mgr_draf'::uuid,pg_temp.uid('mgr-hapus')),'Manager dapat membuat dan menghapus Draf');

-- Void dengan Telat Input (ada Opname Tersimpan sesudah tanggal Kirim Mutasi) + batal tugas belum diambil
reset role;
insert into outlet.stok_opname(id,outlet_id,nomor,tanggal,status,dibuat_oleh,final_oleh,final_pada)
values (pg_temp.uid('opname'),'F176A','SO-F176A-UJI',pg_temp.wib(0),'Tersimpan',pg_temp.uid('owner'),pg_temp.uid('owner'),clock_timestamp());
insert into outlet.kartu_stok(outlet_id,bahan_id,tanggal,jenis_mutasi,kolom_daftar,perubahan,stok_setelah,
  jenis_dokumen,dokumen_id,posisi_id,posisi_kolom,posisi_nomor,dibuat_oleh)
values ('F176A',pg_temp.uid('bahan'),pg_temp.wib(0),'Opname','Selisih Hitung',0,8,'Opname',
  pg_temp.uid('opname'),pg_temp.uid('opname'),'Selisih Hitung','SO-F176A-UJI',pg_temp.uid('owner'));

set local role authenticated;
select pg_temp.login('owner');
select lives_ok(format('select outlet_aksi_kirim_mutasi(jsonb_build_object(''id'',%L,''revisi'',1,''aksi'',''void'',''alasan'',''Uji pembatalan'',''permintaan'',%L))',
  :'final'::uuid,pg_temp.uid('void')),'Void mengembalikan saldo dengan tanggal asal');
reset role;
select is((select status from outlet.kirim_mutasi where id=:'final'::uuid),'Void','Void tersimpan');
select is((select tanggal from outlet.kartu_stok where dokumen_id=:'final'::uuid and jenis_mutasi='Void Kirim Mutasi' and bahan_id=pg_temp.uid('bahan')),
  pg_temp.wib(-2),'Pembalikan Void memakai tanggal asal dokumen');
select is((select perubahan from outlet.kartu_stok where dokumen_id=:'final'::uuid and kolom_daftar='Telat Input' and posisi_id=pg_temp.uid('opname')),
  -2::numeric,'Void sebelum Opname Tersimpan mencatat penyeimbang Telat Input di posisi Opname');
select is((select saldo from outlet.stok_saldo where outlet_id='F176A' and bahan_id=pg_temp.uid('bahan2')),
  10::numeric,'Void tanpa opname lanjutan membalikkan saldo tepat sekali');
select is((select status from hrd.ambil_barang where kirim_mutasi_id=:'final'::uuid),'Dibatalkan',
  'Void membatalkan tugas yang belum diambil');
set local role authenticated;
select is(
  (outlet_aksi_kirim_mutasi(jsonb_build_object('id',:'final'::uuid,'revisi',1,'aksi','void',
    'alasan','Uji pembatalan','permintaan',pg_temp.uid('void'))))->>'status',
  'Void','Ulang Void mengembalikan hasil yang sama');

-- Alur Pengantaran penuh untuk Kirim Mutasi:
-- 1) Tanpa rute -> tepat satu tugas Perlu atur ulang, lalu atur ulang (hrd_jadwalkan_ulang_ambil)
reset role;
delete from hrd.rute_pengecualian;
delete from hrd.rute_param;
set local role authenticated;
select pg_temp.login('owner');
select (outlet_simpan_kirim_mutasi(pg_temp.muatan('tanpa-rute',true,'F176A','F176B',pg_temp.wib(0),jsonb_build_array(
  jsonb_build_object('bahan_id',pg_temp.uid('bahan2'),'satuan_id',pg_temp.uid('base2'),'satuan','pcs','konversi',1,'qty',1)
))))->>'id' as tanpa_rute \gset
reset role;
select is((select count(*) from hrd.ambil_barang where kirim_mutasi_id=:'tanpa_rute'::uuid and perlu_atur_ulang),1::bigint,
  'Final tanpa rute membuat tepat satu tugas Perlu atur ulang');
select is((select hrd.status_ambil(a,'Diterima',statement_timestamp()) from hrd.ambil_barang a where a.kirim_mutasi_id=:'tanpa_rute'::uuid),
  'Perlu atur ulang','Status tugas tanpa rute adalah Perlu atur ulang');

-- Pulihkan rute agar atur ulang & Pengantaran bisa diuji penuh
insert into hrd.rute_param(hari,outlet,berangkat,tiba)
select h,array['F176B'],'09:00'::time,array['17:00'::time] from generate_series(1,7) h;

set local role authenticated;
select pg_temp.login('owner');
select lives_ok(format('select hrd_jadwalkan_ulang_ambil(jsonb_build_object(''id'',%L,''dari_po'',true,''mode'',''manual'',''tanggal'',%L))',
  :'tanpa_rute'::uuid,pg_temp.wib(0)),'Atur ulang tugas Kirim Mutasi Perlu atur ulang berhasil');

-- 2) Lapor gagal -> Konfirmasi -> Lapor ambil sukses -> Checkpoint (hrd_checkpoint_hari, hrd_catat_checkpoint, hrd_detail_checkpoint)
reset role;
insert into storage.objects(bucket_id,name) values
  ('hrd-logistik',pg_temp.uid('logistik')::text||'/'||pg_temp.uid('foto-ambil-1')::text||'.jpg'),
  ('hrd-logistik',pg_temp.uid('logistik')::text||'/'||pg_temp.uid('foto-cp-1')::text||'.jpg'),
  ('hrd-logistik',pg_temp.uid('logistik')::text||'/'||pg_temp.uid('foto-ambil-2')::text||'.jpg'),
  ('hrd-logistik',pg_temp.uid('logistik')::text||'/'||pg_temp.uid('foto-serah-2')::text||'.jpg');

set local role authenticated;
select pg_temp.login('logistik');
select ok(exists(
  select from jsonb_array_elements(hrd_daftar_ambil('{}')->'daftar') item
  where item->>'kirim_mutasi_id'=:'tanpa_rute' and item->>'jenis'='Mutasi'
),'Tugas Kirim Mutasi tampil di daftar Pengantaran');
select is(hrd_lapor_ambil(jsonb_build_object('id',:'tanpa_rute'::uuid,'dari_po',true,
  'hasil','Tidak bisa diambil','alasan','Barang belum siap','keterangan','Belum siap',
  'lintang',-6.2,'bujur',106.8)),'Menunggu konfirmasi','Lapor gagal pada Kirim Mutasi berhasil');

select pg_temp.login('purchasing');
select is(hrd_konfirmasi_ambil(jsonb_build_object('id',:'tanpa_rute'::uuid,'dari_po',true,'keputusan','Tolak')),
  'Tidak terambil','Konfirmasi laporan gagal Kirim Mutasi manual berhasil');

select pg_temp.login('logistik');
select is(hrd_lapor_ambil(jsonb_build_object('id',:'tanpa_rute'::uuid,'dari_po',true,
  'hasil','Sudah diambil','foto_id',pg_temp.uid('foto-ambil-1'),'lintang',-6.2,'bujur',106.8,
  'konfirmasi_tanggal',true)),'Dalam perjalanan','Lapor ambil sukses pada Kirim Mutasi berhasil');

-- Void ditolak saat Dalam perjalanan
select pg_temp.login('owner');
select throws_ok(format('select outlet_aksi_kirim_mutasi(jsonb_build_object(''id'',%L,''revisi'',1,''aksi'',''void'',''alasan'',''Terlambat'',''permintaan'',%L))',
  :'tanpa_rute'::uuid,pg_temp.uid('tolak-void-jalan')),'P0001',
  'Pengantaran sudah diambil atau diserahkan. Minta koreksi Pengantaran oleh Owner atau Manager terlebih dahulu.',
  'Void ditolak saat tugas Dalam perjalanan');

-- Checkpoint melihat dokumen_jalan Kirim Mutasi dan menyerahkannya
select pg_temp.login('logistik');
select ok(exists(
  select from jsonb_array_elements(hrd_checkpoint_hari('{}')->'dokumen_jalan') d
  where d->>'kirim_mutasi_id'=:'tanpa_rute'
),'Checkpoint hari ini menampilkan dokumen Kirim Mutasi Dalam perjalanan');
select is((hrd_catat_checkpoint(jsonb_build_object(
  'id',pg_temp.uid('foto-cp-1'),'jenis','Tiba','outlet_id','F176B',
  'lintang',-6.2,'bujur',106.8,'akurasi',5,'penyebab_telat','Macet',
  'dokumen',jsonb_build_array(jsonb_build_object('id',:'tanpa_rute'::uuid,'diserahkan',true))
))->>'dokumen_ditolak')::jsonb,'[]'::jsonb,'Catat Checkpoint menyerahkan dokumen Kirim Mutasi');
select ok(exists(
  select from jsonb_array_elements(hrd_detail_checkpoint(jsonb_build_object('id',pg_temp.uid('foto-cp-1')))->'dokumen') d
  where d->>'kirim_mutasi_id'=:'tanpa_rute' and d->>'status'='Diserahkan'
),'Detail Checkpoint menampilkan Kirim Mutasi Diserahkan');

-- Void ditolak saat Diserahkan
select pg_temp.login('owner');
select throws_ok(format('select outlet_aksi_kirim_mutasi(jsonb_build_object(''id'',%L,''revisi'',1,''aksi'',''void'',''alasan'',''Sudah sampai'',''permintaan'',%L))',
  :'tanpa_rute'::uuid,pg_temp.uid('tolak-void-serah')),'P0001',
  'Pengantaran sudah diambil atau diserahkan. Minta koreksi Pengantaran oleh Owner atau Manager terlebih dahulu.',
  'Void ditolak saat tugas Diserahkan');

-- 3) Tugas kedua: lapor ambil -> serah langsung (hrd_serah_ambil) -> koreksi (hrd_koreksi_ambil) -> Void diizinkan lagi
select (outlet_simpan_kirim_mutasi(pg_temp.muatan('serah-koreksi',true,'F176A','F176B',pg_temp.wib(0),jsonb_build_array(
  jsonb_build_object('bahan_id',pg_temp.uid('bahan2'),'satuan_id',pg_temp.uid('base2'),'satuan','pcs','konversi',1,'qty',1)
))))->>'id' as serah_id \gset
select pg_temp.login('logistik');
select is(hrd_lapor_ambil(jsonb_build_object('id',:'serah_id'::uuid,'dari_po',true,
  'hasil','Sudah diambil','foto_id',pg_temp.uid('foto-ambil-2'),'lintang',-6.2,'bujur',106.8,
  'konfirmasi_tanggal',true)),'Dalam perjalanan','Lapor ambil tugas kedua berhasil');
select is(hrd_serah_ambil(jsonb_build_object('id',:'serah_id'::uuid,'dari_po',true,
  'foto_id',pg_temp.uid('foto-serah-2'),'lintang',-6.2,'bujur',106.8)),'Diserahkan',
  'Serah langsung tugas Kirim Mutasi berhasil');
select pg_temp.login('manager');
select is(hrd_koreksi_ambil(jsonb_build_object('id',:'serah_id'::uuid,'dari_po',true,
  'koreksi','Dibatalkan','alasan','Salah serah uji')),'Dibatalkan',
  'Koreksi Pengantaran oleh Manager pada Kirim Mutasi berhasil');
select lives_ok(format('select outlet_aksi_kirim_mutasi(jsonb_build_object(''id'',%L,''revisi'',1,''aksi'',''void'',''alasan'',''Sesudah koreksi'',''permintaan'',%L))',
  :'serah_id'::uuid,pg_temp.uid('void-setelah-koreksi')),
  'Void diizinkan setelah tugas dikoreksi ke Dibatalkan');

-- Verifikasi hrd.barang_ambil_po simetris: tidak mencampur CK PO, PO Outlet, dan Kirim Mutasi
reset role;
select is(jsonb_array_length(hrd.barang_ambil_po(:'tanpa_rute'::uuid)),1,
  'barang_ambil_po mengembalikan baris Kirim Mutasi');
select is(hrd.barang_ambil_po(:'tanpa_rute'::uuid)->0->>'sku','F176-BHN2',
  'barang_ambil_po Kirim Mutasi memuat SKU');
select ok(
  pg_get_functiondef('public.hrd_checkpoint_hari(jsonb)'::regprocedure) not like '%''po_outlet_id'',a.po_outlet_id%''po_outlet_id'',a.po_outlet_id%'
  and pg_get_functiondef('public.hrd_detail_checkpoint(jsonb)'::regprocedure) not like '%''po_outlet_id'',a.po_outlet_id%''po_outlet_id'',a.po_outlet_id%',
  'Definisi Checkpoint tidak menggandakan kunci po_outlet_id'
);

-- P176-F-3: bahan_id non-UUID ditangani sebagai galat per baris (P0001), bukan 22P02 di pra-penguncian
create function pg_temp.tangkap_simpan(muatan jsonb) returns jsonb language plpgsql as $$
declare v_state text; v_msg text; v_detail text;
begin
  perform public.outlet_simpan_kirim_mutasi(muatan);
  return jsonb_build_object('ok',true);
exception when others then
  get stacked diagnostics v_state = returned_sqlstate, v_msg = message_text, v_detail = pg_exception_detail;
  return jsonb_build_object('ok',false,'state',v_state,'msg',v_msg,'detail',v_detail);
end $$;

set local role authenticated;
select pg_temp.login('owner');
select pg_temp.tangkap_simpan(pg_temp.muatan('non-uuid',false,'F176A','F176B',pg_temp.wib(0),jsonb_build_array(
  jsonb_build_object('bahan_id','bukan-uuid','satuan_id',pg_temp.uid('unit'),'satuan','pak','konversi',2,'qty',1)
))) as hasil_non_uuid \gset
select is((:'hasil_non_uuid'::jsonb)->>'state','P0001','bahan_id non-UUID masuk penangkap galat P0001');
select is((:'hasil_non_uuid'::jsonb)->>'msg','Periksa barang yang ditandai.','bahan_id non-UUID mengembalikan pesan galat baris');
select is((((:'hasil_non_uuid'::jsonb)->>'detail')::jsonb)->0->>'bahan_id','bukan-uuid','Detail galat baris menyebut bahan_id non-UUID');

-- P176-F-3: outlet_hapus_bahan menolak bahan yang dipakai Draf Kirim Mutasi, lalu mengizinkan setelah Draf dihapus
reset role;
insert into hrd.outlet(id,nama,aktif,ditutup) values
  ('F176D1','Outlet Bersih 1',true,false),
  ('F176D2','Outlet Bersih 2',true,false);
insert into outlet.bahan(id,sku,nama,status) values
  (pg_temp.uid('bahan-hapus'),'F176-HPS','Bahan Uji Hapus','aktif');
insert into outlet.bahan_satuan(id,bahan_id,urutan,satuan,konversi_ke_dasar) values
  (pg_temp.uid('unit-hapus'),pg_temp.uid('bahan-hapus'),1,'pcs',1);
insert into outlet.bahan_outlet(bahan_id,outlet_id,berlaku) values
  (pg_temp.uid('bahan-hapus'),'F176D1',true),(pg_temp.uid('bahan-hapus'),'F176D2',true);
insert into outlet.stok_saldo(bahan_id,outlet_id,saldo,harga_modal) values
  (pg_temp.uid('bahan-hapus'),'F176D1',0,null),(pg_temp.uid('bahan-hapus'),'F176D2',0,null);

select is(hrd.outlet_dipakai('F176D1'),false,'Outlet asal bersih belum ditandai dipakai sebelum ada Kirim Mutasi');
select is(hrd.outlet_dipakai('F176D2'),false,'Outlet tujuan bersih belum ditandai dipakai sebelum ada Kirim Mutasi');

set local role authenticated;
select pg_temp.login('owner');
select (outlet_simpan_kirim_mutasi(pg_temp.muatan('draf-hapus-cek',false,'F176D1','F176D2',pg_temp.wib(0),jsonb_build_array(
  jsonb_build_object('bahan_id',pg_temp.uid('bahan-hapus'),'satuan_id',pg_temp.uid('unit-hapus'),'satuan','pcs','konversi',1,'qty',1)
))))->>'id' as draf_cek \gset

reset role;
select is(hrd.outlet_dipakai('F176D1'),true,'hrd.outlet_dipakai menandai outlet asal Kirim Mutasi dipakai');
select is(hrd.outlet_dipakai('F176D2'),true,'hrd.outlet_dipakai menandai outlet tujuan Kirim Mutasi dipakai');

set local role authenticated;
select pg_temp.login('owner');
select throws_ok(format('select public.outlet_hapus_bahan(jsonb_build_object(''id'',%L))',pg_temp.uid('bahan-hapus')),
  'P0001','MASIH_DIPAKAI','outlet_hapus_bahan menolak bahan yang dipakai Draf Kirim Mutasi');

select lives_ok(format('select outlet_aksi_kirim_mutasi(jsonb_build_object(''id'',%L,''revisi'',1,''aksi'',''hapus'',''permintaan'',%L))',
  :'draf_cek'::uuid,pg_temp.uid('hapus-draf-cek')),'Hapus Draf Kirim Mutasi berhasil');
select lives_ok(format('select public.outlet_hapus_bahan(jsonb_build_object(''id'',%L))',pg_temp.uid('bahan-hapus')),
  'outlet_hapus_bahan mengizinkan hapus setelah Draf Kirim Mutasi dihapus');

reset role;
select is(hrd.outlet_dipakai('F176D1'),false,'Outlet asal kembali tidak dipakai setelah Draf dihapus');
select is(hrd.outlet_dipakai('F176D2'),false,'Outlet tujuan kembali tidak dipakai setelah Draf dihapus');

select * from finish();
rollback;
