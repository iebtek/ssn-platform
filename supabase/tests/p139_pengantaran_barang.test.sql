begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

create function pg_temp.uid(n text) returns uuid language sql immutable as $$
  select md5('p139-'||n)::uuid
$$;
create function pg_temp.sebagai(n text) returns void language sql as $$
  select set_config('request.jwt.claim.sub',pg_temp.uid(n)::text,true)
$$;
create function pg_temp.hari() returns date language sql stable as $$
  select (statement_timestamp() at time zone 'Asia/Jakarta')::date
$$;
create function pg_temp.foto_path(pelaku text, fid text) returns text language sql immutable as $$
  select pg_temp.uid(pelaku)::text||'/'||pg_temp.uid(fid)::text||'.jpg'
$$;

update hrd.titik_logistik set lintang=0,bujur=0,radius_meter=200 where outlet_id='01';
-- Checkpoint luring memakai jadwal tanggal jam HP, bukan tanggal kirim.
insert into hrd.rute_pengecualian(tanggal,jenis,outlet,tiba)
values (pg_temp.hari(),'Tambah rute',array['01'],array['23:59']::time[]),
       (pg_temp.hari()-2,'Tambah rute',array['01'],array['23:59']::time[])
on conflict (tanggal) do update set jenis=excluded.jenis,outlet=excluded.outlet,tiba=excluded.tiba;

insert into public.undangan(alamat,peran)
select 'p139-'||n||chr(64)||'example.test',p::public.peran from (values
  ('owner','owner'),('manager','manager'),('purchasing-a','purchasing'),
  ('purchasing-b','purchasing'),('logistik','logistik'),('inventory','inventory')) u(n,p);
insert into auth.users(id,email,raw_app_meta_data,raw_user_meta_data)
select pg_temp.uid(n),'p139-'||n||chr(64)||'example.test','{"provider":"google"}',
  jsonb_build_object('full_name','Akun '||n)
from unnest(array['owner','manager','purchasing-a','purchasing-b','logistik','inventory']) n;

-- Dokumen uji: lama (versi 1 Terambil), dua PO rute 01, satu PO gagal/konfirmasi, satu PO koreksi, satu PO batal, satu Faktur lama.
insert into ck.purchase_order(id,nomor,tanggal,status,dibuat_oleh)
values
  (pg_temp.uid('po-lama'),'P139-PO-LAMA',pg_temp.hari(),'Menunggu',pg_temp.uid('purchasing-a')),
  (pg_temp.uid('po-1'),'P139-PO-1',pg_temp.hari(),'Menunggu',pg_temp.uid('purchasing-a')),
  (pg_temp.uid('po-2'),'P139-PO-2',pg_temp.hari(),'Menunggu',pg_temp.uid('purchasing-a')),
  (pg_temp.uid('po-manual'),'P139-PO-MANUAL',pg_temp.hari(),'Menunggu',pg_temp.uid('purchasing-a')),
  (pg_temp.uid('po-gagal'),'P139-PO-GAGAL',pg_temp.hari(),'Menunggu',pg_temp.uid('purchasing-a')),
  (pg_temp.uid('po-koreksi'),'P139-PO-KOREKSI',pg_temp.hari(),'Menunggu',pg_temp.uid('purchasing-a')),
  (pg_temp.uid('po-batal'),'P139-PO-BATAL',pg_temp.hari(),'Menunggu',pg_temp.uid('purchasing-a')),
  (pg_temp.uid('po-offline'),'P139-PO-OFFLINE',pg_temp.hari(),'Menunggu',pg_temp.uid('purchasing-a'));
insert into ck.faktur(id,nomor,tanggal,status,sumber,dibuat_oleh)
values (pg_temp.uid('fp-lama'),'P139-FP-LAMA',pg_temp.hari(),'Diterima','Tanpa PO',pg_temp.uid('purchasing-a'));

insert into hrd.ambil_barang(po_id,tanggal,outlet_id,status,versi_alur)
values (pg_temp.uid('po-lama'),pg_temp.hari(),'01','Terambil',1);
insert into hrd.ambil_barang(po_id,tanggal,outlet_id)
values
  (pg_temp.uid('po-1'),pg_temp.hari(),'01'),
  (pg_temp.uid('po-2'),pg_temp.hari(),'01'),
  (pg_temp.uid('po-manual'),pg_temp.hari(),'00'),
  (pg_temp.uid('po-gagal'),pg_temp.hari(),'01'),
  (pg_temp.uid('po-koreksi'),pg_temp.hari(),'01'),
  (pg_temp.uid('po-batal'),pg_temp.hari(),'01'),
  (pg_temp.uid('po-offline'),pg_temp.hari()-2,'01');
insert into hrd.ambil_barang(faktur_id,tanggal,outlet_id)
values (pg_temp.uid('fp-lama'),pg_temp.hari(),'01');

insert into storage.objects(bucket_id,name)
values
  ('hrd-logistik',pg_temp.foto_path('purchasing-b','foto-ambil-1')),
  ('hrd-logistik',pg_temp.foto_path('logistik','foto-ambil-2')),
  ('hrd-logistik',pg_temp.foto_path('logistik','foto-ambil-manual')),
  ('hrd-logistik',pg_temp.foto_path('purchasing-a','foto-serah-manual')),
  ('hrd-logistik',pg_temp.foto_path('logistik','cp-tiba-1')),
  ('hrd-logistik',pg_temp.foto_path('logistik','cp-offline')),
  ('hrd-logistik',pg_temp.foto_path('logistik','cp-privat')),
  ('hrd-logistik',pg_temp.foto_path('logistik','foto-ambil-offline')),
  ('hrd-logistik',pg_temp.foto_path('logistik','foto-faktur-4a'));
insert into storage.objects(bucket_id,name,created_at)
values
  ('hrd-logistik',pg_temp.foto_path('logistik','foto-lama-72'),statement_timestamp()-interval '73 hours');

select is((select versi_alur from hrd.ambil_barang where po_id=pg_temp.uid('po-1')),2::smallint,
  'Tugas baru memakai versi_alur 2');
select is((select hrd.status_ambil(a,'Diterima',statement_timestamp()) from hrd.ambil_barang a where a.po_id=pg_temp.uid('po-lama')),
  'Terambil','Tugas lama Terambil tetap selesai tanpa bukti kedua');

-- Inventory tetap ditolak di Pengantaran barang.
set local role authenticated;
select pg_temp.sebagai('inventory');
select throws_ok($$select hrd_daftar_ambil('{}')$$,'42501','AKSES_DITOLAK','Inventory tidak membaca Pengantaran barang');
select throws_ok($$select hrd_serah_ambil(jsonb_build_object('id',pg_temp.uid('po-manual'),'dari_po',true,'foto_id',pg_temp.uid('foto-serah-manual'),'lintang',0,'bujur',0))$$,
  '42501','AKSES_DITOLAK','Inventory tidak mencatat serah');

-- 1A: Purchasing bukan pembuat dapat mencatat lintas pembuat; 4A: Faktur lama boleh memakai alasan_lokasi.
select pg_temp.sebagai('purchasing-b');
select is(hrd_lapor_ambil(jsonb_build_object('id',pg_temp.uid('po-1'),'dari_po',true,'hasil','Sudah diambil',
  'foto_id',pg_temp.uid('foto-ambil-1'),'lintang',0,'bujur',0)),
  'Dalam perjalanan','Purchasing lain dapat mencatat pengambilan PO lintas pembuat');
select pg_temp.sebagai('logistik');
select is(hrd_lapor_ambil(jsonb_build_object('id',pg_temp.uid('po-2'),'dari_po',true,'hasil','Sudah diambil',
  'foto_id',pg_temp.uid('foto-ambil-2'),'lintang',0,'bujur',0)),
  'Dalam perjalanan','Logistik mencatat bukti pertama PO 2');
select is(hrd_lapor_ambil(jsonb_build_object('id',pg_temp.uid('po-manual'),'dari_po',true,'hasil','Sudah diambil',
  'foto_id',pg_temp.uid('foto-ambil-manual'),'lintang',0,'bujur',0)),
  'Dalam perjalanan','Logistik mencatat bukti pertama PO manual');
select is(hrd_lapor_ambil(jsonb_build_object('id',pg_temp.uid('fp-lama'),'hasil','Sudah diambil',
  'foto_id',pg_temp.uid('foto-faktur-4a'),'alasan_lokasi','GPS dalam gedung')),
  'Dalam perjalanan','4A: Faktur lama boleh memakai alasan_lokasi saat GPS tidak terbaca');
select is(hrd_lapor_ambil(jsonb_build_object('id',pg_temp.uid('po-offline'),'dari_po',true,'hasil','Sudah diambil',
  'foto_id',pg_temp.uid('foto-ambil-offline'),'lintang',0,'bujur',0,'konfirmasi_tanggal',true)),
  'Dalam perjalanan','Logistik mencatat bukti pertama PO offline');

-- Trigger 72 jam menolak foto serah manual yang terlalu lama.
select throws_ok($$select hrd_serah_ambil(jsonb_build_object('id',pg_temp.uid('po-manual'),'dari_po',true,
  'foto_id',pg_temp.uid('foto-lama-72'),'lintang',0,'bujur',0))$$,
  'P0001','Unggah kembali foto bukti serah.','Foto serah manual >72 jam ditolak trigger');

-- Bukti kedua manual oleh Purchasing lintas pembuat.
select pg_temp.sebagai('purchasing-a');
select is(hrd_serah_ambil(jsonb_build_object('id',pg_temp.uid('po-manual'),'dari_po',true,
  'foto_id',pg_temp.uid('foto-serah-manual'),'alasan_lokasi','Serah di CK')),
  'Diserahkan','Purchasing dapat mencatat bukti kedua manual dengan alasan lokasi');

-- 2B: hanya pelapor sendiri yang dilarang mengonfirmasi; Purchasing lain boleh.
select is(hrd_lapor_ambil(jsonb_build_object('id',pg_temp.uid('po-gagal'),'dari_po',true,'hasil','Tidak bisa diambil',
  'alasan','Supplier tutup','alasan_lokasi','GPS uji')),
  'Menunggu konfirmasi','Purchasing dapat melapor Tidak bisa diambil');
select throws_ok($$select hrd_konfirmasi_ambil(jsonb_build_object('id',pg_temp.uid('po-gagal'),'dari_po',true,'keputusan','Terima'))$$,
  'P0001','Akun pelapor tidak dapat mengonfirmasi laporannya sendiri.','2B: pelapor sendiri ditolak');
select pg_temp.sebagai('purchasing-b');
select is(hrd_konfirmasi_ambil(jsonb_build_object('id',pg_temp.uid('po-gagal'),'dari_po',true,'keputusan','Terima')),
  'Dikecualikan','2B: akun Purchasing lain boleh mengonfirmasi');

-- 3A: Koreksi ke Terambil ditolak untuk tugas versi 2; Koreksi ke Diserahkan tanpa foto_serah -> tanpa_bukti_serah=true + riwayat Koreksi.
select pg_temp.sebagai('manager');
select throws_ok($$select hrd_koreksi_ambil(jsonb_build_object('id',pg_temp.uid('po-koreksi'),'dari_po',true,'koreksi','Terambil','alasan','Salah pilih'))$$,
  'P0001','Gunakan status Dalam perjalanan atau Diserahkan.','Tugas versi 2 tidak menerima koreksi Terambil');
select is(hrd_koreksi_ambil(jsonb_build_object('id',pg_temp.uid('po-koreksi'),'dari_po',true,'koreksi','Diserahkan','alasan','Verifikasi langsung')),
  'Diserahkan','Manager dapat mengoreksi ke Diserahkan tanpa bukti serah');
select is(hrd_koreksi_ambil(jsonb_build_object('id',pg_temp.uid('po-2'),'dari_po',true,'koreksi','Dalam perjalanan','alasan','Cek ulang serah')),
  'Dalam perjalanan','Manager mengoreksi PO 2 ke Dalam perjalanan sebelum serah Checkpoint');

reset role;
select is((select tanpa_bukti_serah from hrd.ambil_barang where po_id=pg_temp.uid('po-koreksi')),true,
  '3A: tanpa_bukti_serah bernilai true pada koreksi ke Diserahkan tanpa foto_serah');
select is((select count(*) from hrd.ambil_barang_riwayat where ambil_id=pg_temp.uid('po-koreksi') and aksi='Koreksi'),1::bigint,
  'Koreksi mencatat riwayat aksi Koreksi');
select is((select jsonb_array_length(hrd.percobaan_ambil(a,'Diterima')) from hrd.ambil_barang a where a.po_id=pg_temp.uid('po-koreksi')),0,
  'Riwayat aksi Koreksi tidak terbaca sebagai percobaan pengambilan palsu');
select is((select alasan_lokasi from hrd.ambil_barang where faktur_id=pg_temp.uid('fp-lama')),'GPS dalam gedung',
  '4A: alasan_lokasi tersimpan pada Faktur lama');

-- Checkpoint tiba memakai satu foto untuk dua dokumen + penolakan parsial dokumen batal.
update ck.purchase_order set status='Void' where id=pg_temp.uid('po-batal');
insert into hrd.log_checkpoint(id,pelaku,tanggal,jenis,outlet_id,jam_server,waktu,batas,status_waktu,
  jadwal_dikecualikan,foto,radius_meter,batas_per_outlet,jarak_meter)
values (pg_temp.uid('cp-privat'),pg_temp.uid('logistik'),pg_temp.hari()-1,'Tiba','01',
  ((pg_temp.hari()-1)+time '10:00') at time zone 'Asia/Jakarta',
  ((pg_temp.hari()-1)+time '10:00') at time zone 'Asia/Jakarta','23:59','Tepat',false,
  pg_temp.foto_path('logistik','cp-privat'),200,true,0);

set local role authenticated;
select pg_temp.sebagai('logistik');
select is((select jsonb_array_length(hrd_checkpoint_hari()->'dokumen_jalan')),4,
  'hrd_checkpoint_hari menyertakan dokumen Dalam perjalanan termasuk Faktur lama');
select is(
  (select jsonb_agg(e order by e->>'id') from jsonb_array_elements(
    hrd_catat_checkpoint(jsonb_build_object(
    'id',pg_temp.uid('cp-tiba-1'),'jenis','Tiba','outlet_id','01','offline',false,
    'jam_hp',statement_timestamp(),'lintang',0,'bujur',0,
    'dokumen',jsonb_build_array(
      jsonb_build_object('id',pg_temp.uid('po-1'),'diserahkan',true),
      jsonb_build_object('id',pg_temp.uid('po-2'),'diserahkan',true),
      jsonb_build_object('id',pg_temp.uid('po-batal'),'diserahkan',true),
      jsonb_build_object('id',pg_temp.uid('fp-lama'),'diserahkan',false)
    )
  ))->'dokumen_ditolak') e),
  (select jsonb_agg(e order by e->>'id') from jsonb_array_elements(jsonb_build_array(
    jsonb_build_object('id',pg_temp.uid('fp-lama'),'nomor','P139-FP-LAMA','alasan','Isi alasan dokumen belum diserahkan.'),
    jsonb_build_object('id',pg_temp.uid('po-batal'),'nomor','P139-PO-BATAL','alasan','Dokumen sudah berubah atau dibatalkan.')
  )) e),
  'Dokumen batal dan belum diserahkan tanpa alasan ditolak parsial; Checkpoint tetap tersimpan');
select is(hrd_detail_checkpoint(jsonb_build_object('id',pg_temp.uid('cp-tiba-1')))->>'pencatat','Akun logistik',
  'hrd_detail_checkpoint menyertakan nama pencatat');
select is((select jsonb_array_length(hrd_detail_checkpoint(jsonb_build_object('id',pg_temp.uid('cp-tiba-1')))->'dokumen')),2,
  'hrd_detail_checkpoint menampilkan dua dokumen yang diserahkan');
select is(
  hrd_catat_checkpoint(jsonb_build_object(
    'id',pg_temp.uid('cp-offline'),'jenis','Tiba','outlet_id','01','offline',true,
    'jam_hp',((pg_temp.hari()-2)+time '23:00') at time zone 'Asia/Jakarta','lintang',0,'bujur',0,
    'dokumen',jsonb_build_array(jsonb_build_object('id',pg_temp.uid('po-offline'),'diserahkan',true))
  ))->'dokumen_ditolak',
  '[]'::jsonb,
  'Catat tiba offline menyerahkan dokumen tanpa penolakan');

-- Purchasing boleh membaca foto Checkpoint yang tertaut ke foto_serah, tetapi tidak foto Checkpoint privat.
select pg_temp.sebagai('purchasing-a');
select ok(hrd_boleh_baca_foto_logistik(pg_temp.foto_path('logistik','cp-tiba-1')),
  'Foto Checkpoint yang tertaut ke foto_serah terbaca oleh Purchasing');
select ok(not hrd_boleh_baca_foto_logistik(pg_temp.foto_path('logistik','cp-privat')),
  'Foto Checkpoint yang tidak tertaut tetap privat dari Purchasing');
select is(jsonb_array_length(hrd_percobaan_ambil(jsonb_build_object('id',pg_temp.uid('po-gagal')))),1,
  'Purchasing pembuat PO dapat membaca riwayat percobaan');
select pg_temp.sebagai('purchasing-b');
select is(hrd_percobaan_ambil(jsonb_build_object('id',pg_temp.uid('po-gagal'))),'[]'::jsonb,
  'Purchasing lain tidak membaca riwayat percobaan PO bukan buatannya');

-- Retensi 60 hari melindungi foto_serah yang diserahkan < 60 hari lalu.
reset role;
select ok((select koreksi is null and dikoreksi_oleh is null and dikoreksi_pada is null and alasan_koreksi is null
  from hrd.ambil_barang where po_id=pg_temp.uid('po-2')),
  'Serah lewat Checkpoint mengosongkan kolom koreksi');
select is((select diserahkan_pada from hrd.ambil_barang where po_id=pg_temp.uid('po-offline')),
  (select waktu from hrd.log_checkpoint where id=pg_temp.uid('cp-offline')),
  'Serah offline memakai waktu catat tiba');
select is((select batas from hrd.log_checkpoint where id=pg_temp.uid('cp-offline')),time '23:59',
  'Tiba offline memakai batas khusus pada tanggal jam HP');
update storage.objects set created_at=statement_timestamp()-interval '61 days'
where bucket_id='hrd-logistik' and name=pg_temp.foto_path('purchasing-a','foto-serah-manual');
update hrd.ambil_barang set diserahkan_pada=statement_timestamp()-interval '10 days'
where po_id=pg_temp.uid('po-manual');
select ok(not exists(select from public.hrd_foto_logistik_kedaluwarsa() x where x=pg_temp.foto_path('purchasing-a','foto-serah-manual')),
  'Retensi 60 hari melindungi foto_serah yang masih aktif');
select is((select foto_serah from hrd.ambil_barang where po_id=pg_temp.uid('po-1')),
  (select foto_serah from hrd.ambil_barang where po_id=pg_temp.uid('po-2')),
  'Satu foto Checkpoint dapat dipakai oleh beberapa dokumen');

-- Butir 2: Koreksi baris lama (versi_alur=1, Menunggu tanpa laporan) menyimpan versi_alur=2.
insert into ck.purchase_order(id,nomor,tanggal,status,dibuat_oleh)
values (pg_temp.uid('po-lama-menunggu'),'P139-PO-LAMA-M',pg_temp.hari(),'Menunggu',pg_temp.uid('purchasing-a'));
insert into hrd.ambil_barang(po_id,tanggal,outlet_id,status,versi_alur)
values (pg_temp.uid('po-lama-menunggu'),pg_temp.hari(),'01','Menunggu',1);
set local role authenticated;
select pg_temp.sebagai('manager');
select is(hrd_koreksi_ambil(jsonb_build_object('id',pg_temp.uid('po-lama-menunggu'),'dari_po',true,
  'koreksi','Dalam perjalanan','alasan','Migrasi ke dua bukti')),
  'Dalam perjalanan','Koreksi baris lama Menunggu ke Dalam perjalanan berhasil');
select throws_ok($$select hrd_koreksi_ambil(jsonb_build_object('id',pg_temp.uid('po-lama-menunggu'),'dari_po',true,
  'koreksi','Terambil','alasan','Coba status lama'))$$,
  'P0001','Gunakan status Dalam perjalanan atau Diserahkan.',
  'Setelah dikoreksi, baris lama versi 2 menolak status Terambil');
reset role;
select is((select versi_alur from hrd.ambil_barang where po_id=pg_temp.uid('po-lama-menunggu')),2::smallint,
  'Koreksi menyimpan versi_alur=2 pada baris lama Menunggu');

-- Butir 3: Kirim ulang hrd_catat_checkpoint menghitung ulang dokumen_ditolak.
set local role authenticated;
select pg_temp.sebagai('logistik');
select is(
  (select jsonb_agg(e order by e->>'id') from jsonb_array_elements(
    hrd_catat_checkpoint(jsonb_build_object(
      'id',pg_temp.uid('cp-tiba-1'),'jenis','Tiba','outlet_id','01','offline',false,
      'jam_hp',statement_timestamp(),'lintang',0,'bujur',0,
      'dokumen',jsonb_build_array(
        jsonb_build_object('id',pg_temp.uid('po-1'),'diserahkan',true),
        jsonb_build_object('id',pg_temp.uid('po-batal'),'diserahkan',true),
        jsonb_build_object('id',pg_temp.uid('dok-tidak-ada'),'diserahkan',true)
      )
    ))->'dokumen_ditolak') e),
  (select jsonb_agg(e order by e->>'id') from jsonb_array_elements(jsonb_build_array(
    jsonb_build_object('id',pg_temp.uid('po-batal'),'nomor','P139-PO-BATAL','alasan','Dokumen sudah berubah atau dibatalkan.'),
    jsonb_build_object('id',pg_temp.uid('dok-tidak-ada'),'nomor',null,'alasan','Dokumen tidak ditemukan.')
  )) e),
  'Kirim ulang Checkpoint menghitung ulang dokumen_ditolak untuk dokumen yang tidak tertaut');
reset role;

-- Butir 4: status Dalam perjalanan dan Diserahkan kebal terhadap rute Tidak jalan/Diganti dan perlu_atur_ulang di ck_simpan_faktur.
select is(
  (select hrd.status_ambil_dengan_rute(a,'Diterima',statement_timestamp(),null,false,'Tidak jalan')
   from hrd.ambil_barang a where a.faktur_id=pg_temp.uid('fp-lama')),
  'Dalam perjalanan','Faktur lama Dalam perjalanan tidak berubah ke Dikecualikan saat rute Tidak jalan');
select is(
  (select hrd.status_ambil_dengan_rute(a,'Diterima',statement_timestamp(),null,false,'Diganti')
   from hrd.ambil_barang a where a.faktur_id=pg_temp.uid('fp-lama')),
  'Dalam perjalanan','Faktur lama Dalam perjalanan tidak berubah ke Dikecualikan saat rute Diganti');
insert into hrd.rute_pengecualian(tanggal,jenis,outlet,berangkat,tiba,keterangan)
values (pg_temp.hari()-3,'Tidak jalan','{}',null,'{}','Uji libur rute')
on conflict (tanggal) do update set jenis='Tidak jalan',outlet='{}',berangkat=null,tiba='{}';
insert into ck.faktur(id,nomor,tanggal,status,sumber,dibuat_oleh)
values
  (pg_temp.uid('fp-jalan'),'P139-FP-JALAN',pg_temp.hari()-3,'Diterima','Tanpa PO',pg_temp.uid('purchasing-a')),
  (pg_temp.uid('fp-serah'),'P139-FP-SERAH',pg_temp.hari()-3,'Diterima','Tanpa PO',pg_temp.uid('purchasing-a'));
insert into hrd.ambil_barang(faktur_id,tanggal,outlet_id,status)
values
  (pg_temp.uid('fp-jalan'),pg_temp.hari()-3,'01','Dalam perjalanan'),
  (pg_temp.uid('fp-serah'),pg_temp.hari()-3,'01','Diserahkan');
select is((select hrd.status_ambil(a,'Diterima',statement_timestamp()) from hrd.ambil_barang a where a.faktur_id=pg_temp.uid('fp-jalan')),
  'Dalam perjalanan','hrd.status_ambil menjaga Dalam perjalanan meski rute Tidak jalan');
select is((select hrd.status_ambil(a,'Diterima',statement_timestamp()) from hrd.ambil_barang a where a.faktur_id=pg_temp.uid('fp-serah')),
  'Diserahkan','hrd.status_ambil menjaga Diserahkan meski rute Tidak jalan');

-- ck_simpan_faktur tidak menyetel perlu_atur_ulang untuk status Dalam perjalanan / Diserahkan.
insert into ck.supplier(id,nama) values (pg_temp.uid('sup-1'),'Supplier P139');
insert into ck.bahan(id,sku,nama) values (pg_temp.uid('bhn-1'),'P139-BHN','Bahan P139');
insert into ck.bahan_satuan(bahan_id,urutan,satuan,konversi_ke_dasar) values (pg_temp.uid('bhn-1'),1,'g',1);
insert into storage.objects(bucket_id,name)
values
  ('ck-nota',pg_temp.foto_path('purchasing-a','nota-fp-1')),
  ('ck-nota',pg_temp.foto_path('purchasing-a','nota-fp-2'));
insert into ck.faktur(id,nomor,tanggal,supplier_id,status,sumber,dibuat_oleh)
values
  (pg_temp.uid('fp-simpan-jalan'),'P139-FP-SJ',pg_temp.hari()-3,pg_temp.uid('sup-1'),'Draf','Tanpa PO',pg_temp.uid('purchasing-a')),
  (pg_temp.uid('fp-simpan-tunggu'),'P139-FP-ST',pg_temp.hari()-3,pg_temp.uid('sup-1'),'Draf','Tanpa PO',pg_temp.uid('purchasing-a'));
insert into hrd.ambil_barang(faktur_id,tanggal,outlet_id,status)
values
  (pg_temp.uid('fp-simpan-jalan'),pg_temp.hari()-3,'01','Dalam perjalanan'),
  (pg_temp.uid('fp-simpan-tunggu'),pg_temp.hari()-3,'01','Menunggu');
set local role authenticated;
select pg_temp.sebagai('purchasing-a');
select public.ck_simpan_faktur(jsonb_build_object(
  'id',pg_temp.uid('fp-simpan-jalan'),'tanggal',pg_temp.hari()-3,'supplier_id',pg_temp.uid('sup-1'),
  'foto_nota',jsonb_build_array(pg_temp.foto_path('purchasing-a','nota-fp-1')),
  'baris',jsonb_build_array(jsonb_build_object('bahan_id',pg_temp.uid('bhn-1'),'satuan','g','qty',10,'harga_satuan',100))));
select public.ck_simpan_faktur(jsonb_build_object(
  'id',pg_temp.uid('fp-simpan-tunggu'),'tanggal',pg_temp.hari()-3,'supplier_id',pg_temp.uid('sup-1'),
  'foto_nota',jsonb_build_array(pg_temp.foto_path('purchasing-a','nota-fp-2')),
  'baris',jsonb_build_array(jsonb_build_object('bahan_id',pg_temp.uid('bhn-1'),'satuan','g','qty',10,'harga_satuan',100))));
reset role;
select is((select perlu_atur_ulang from hrd.ambil_barang where faktur_id=pg_temp.uid('fp-simpan-jalan')),false,
  'ck_simpan_faktur tidak menyetel perlu_atur_ulang untuk Faktur Dalam perjalanan');
select is((select perlu_atur_ulang from hrd.ambil_barang where faktur_id=pg_temp.uid('fp-simpan-tunggu')),true,
  'ck_simpan_faktur tetap menyetel perlu_atur_ulang untuk Faktur Menunggu yang lewat jadwal');

-- Butir 5: Dua akun menyimpan tugas yang sama (status sudah berubah).
insert into ck.purchase_order(id,nomor,tanggal,status,dibuat_oleh)
values (pg_temp.uid('po-balap'),'P139-PO-BALAP',pg_temp.hari(),'Menunggu',pg_temp.uid('purchasing-a'));
insert into hrd.ambil_barang(po_id,tanggal,outlet_id)
values (pg_temp.uid('po-balap'),pg_temp.hari(),'01');
insert into storage.objects(bucket_id,name)
values
  ('hrd-logistik',pg_temp.foto_path('logistik','foto-balap-1')),
  ('hrd-logistik',pg_temp.foto_path('purchasing-b','foto-balap-2'));
set local role authenticated;
select pg_temp.sebagai('logistik');
select is(hrd_lapor_ambil(jsonb_build_object('id',pg_temp.uid('po-balap'),'dari_po',true,'hasil','Sudah diambil',
  'foto_id',pg_temp.uid('foto-balap-1'),'lintang',0,'bujur',0)),
  'Dalam perjalanan','Akun pertama berhasil mencatat pengambilan tugas');
select pg_temp.sebagai('purchasing-b');
select throws_ok($$select hrd_lapor_ambil(jsonb_build_object('id',pg_temp.uid('po-balap'),'dari_po',true,'hasil','Sudah diambil',
  'foto_id',pg_temp.uid('foto-balap-2'),'lintang',0,'bujur',0))$$,
  'P0001','Pengambilan sudah berubah. Muat ulang daftar.',
  'Akun kedua yang menyimpan tugas yang sama mendapat pesan jelas');
select pg_temp.sebagai('manager');
select throws_ok($$select hrd_koreksi_ambil(jsonb_build_object('id',pg_temp.uid('po-balap'),'dari_po',true,
  'koreksi','Diserahkan','alasan','Stale','status_sebelum','Menunggu'))$$,
  'P0001','Pengambilan sudah berubah. Muat ulang daftar.',
  'Koreksi dengan status_sebelum basi ditolak dengan pesan jelas');
reset role;

select * from finish();
rollback;
