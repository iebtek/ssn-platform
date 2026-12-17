begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();
select is((select mulai from ck.aturan_stok_produksi),null::date,'cut-off produksi bawaan kosong');
insert into public.undangan(alamat,peran)
select 'p9l-'||r||chr(64)||'example.test',r from unnest(enum_range(null::public.peran)) r;
insert into auth.users(id,email,raw_app_meta_data)
select md5('p9l-'||r)::uuid,'p9l-'||r||chr(64)||'example.test','{"provider":"google"}'
from unnest(enum_range(null::public.peran)) r;
create function pg_temp.id(n text) returns uuid language sql immutable as $$select md5('p9l:'||n)::uuid$$;
create function pg_temp.hari() returns date language sql stable as $$select (now() at time zone 'Asia/Jakarta')::date$$;
insert into ck.bahan(id,sku,nama,harga_modal_awal) values
(pg_temp.id('tepung'),'P9L-T','Tepung Uji Log',10),(pg_temp.id('botol'),'P9L-B','Botol Uji Log',2);
insert into ck.bahan_satuan(bahan_id,urutan,satuan,konversi_ke_dasar) values
(pg_temp.id('tepung'),1,'g',1),(pg_temp.id('botol'),1,'pcs',1);
insert into ck.stok_saldo(jenis_item,item_id,harga_modal)
select 'bahan',id,harga_modal_awal from ck.bahan where id in (pg_temp.id('tepung'),pg_temp.id('botol'));
insert into ck.produk(id,kode,nama,jenis_produk,satuan_hasil) values
(pg_temp.id('utama'),'P9L-U','Saus Uji Log','Produk','g'),
(pg_temp.id('sub'),'P9L-S','Adonan Uji Log','Sub Produk','g'),
(pg_temp.id('samping'),'P9L-M','Remah Uji Log','Sub Produk','g'),
(pg_temp.id('pakai-samping'),'P9L-X','Resep Remah Uji','Sub Produk','g');
set local role authenticated;
select set_config('request.jwt.claim.sub',md5('p9l-owner')::uuid::text,true);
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

create function pg_temp.rencana(t date,b numeric) returns jsonb language sql as $$
select ck_simpan_rencana(jsonb_build_object('tanggal',t,'baris',jsonb_build_array(
  jsonb_build_object('produk_id',pg_temp.id('utama'),'batch',b,'pic','Tim CK','packing',
    jsonb_build_array(jsonb_build_object('varian_id',pg_temp.simpan_id('varian'),'jumlah',5))),
  jsonb_build_object('produk_id',pg_temp.id('sub'),'batch',1,'pic','Tim CK'))))
$$;
create function pg_temp.masak() returns jsonb language sql as $$
select ck_simpan_log_masak(jsonb_build_object('rencana_baris_id',pg_temp.simpan_id('baris-utama'),
  'tanggal',pg_temp.hari(),'hasil_real',100,'hasil_sampingan_qty',5))
$$;
create function pg_temp.packing(n integer,gagal integer,foto jsonb default '[]',dibuang integer default 0) returns jsonb language sql as $$
select ck_simpan_packing(jsonb_build_object('log_id',pg_temp.simpan_id('log'),'tanggal',pg_temp.hari()+1,
  'catatan_qc','Pemeriksaan QC','jumlah_terbuang',dibuang,'foto',foto,
  'baris',jsonb_build_array(jsonb_build_object('varian_id',pg_temp.simpan_id('varian'),'jumlah',n,'tidak_lolos',gagal))))
$$;

select set_config('request.jwt.claim.sub',md5('p9l-inventory')::uuid::text,true);
select throws_ok('select pg_temp.rencana(pg_temp.hari()-1,1)','P0001',
  'Tanggal produksi sebelum hari ini tidak boleh disimpan.','tanggal lampau ditolak');
select throws_ok('select pg_temp.rencana(pg_temp.hari(),0)','P0001',
  'Batch minimal 1 dan harus bilangan bulat untuk Saus Uji Log.','batch nol ditolak');
insert into simpan values ('rp',pg_temp.rencana(pg_temp.hari(),1));
select is((select jsonb_array_length(ck_rencana(jsonb_build_object('id',pg_temp.simpan_id('rp')))->0->'baris')),2,'satu kepala untuk dua produk');
select throws_ok('select pg_temp.rencana(pg_temp.hari(),1)','P0001','Rencana pada tanggal ini sudah ada.','tanggal unik');
insert into simpan select 'baris-utama',b from jsonb_array_elements(ck_rencana(jsonb_build_object('id',pg_temp.simpan_id('rp')))->0->'baris') b
  where b->>'produk_id'=pg_temp.id('utama')::text;
insert into simpan values ('log',pg_temp.masak());
select is((select (data->>'modal_aktual_per_satuan')::numeric from simpan where nama='log'),8.8::numeric,'modal aktual dari stok bahan');
select is((select (data#>>'{peringatan,0,saldo_sesudah}')::numeric from simpan where nama='log'),-80::numeric,'bahan minus diterima dengan peringatan');
select throws_ok('select pg_temp.masak()','P0001','Batch masak melebihi sisa batch Rencana.','tidak boleh memasak melebihi batch Rencana');
select throws_ok($$select ck_simpan_rencana(jsonb_build_object('id',pg_temp.simpan_id('rp'),'tanggal',pg_temp.hari(),
  'baris',jsonb_build_array(jsonb_build_object('produk_id',pg_temp.id('utama'),'batch',2))))$$,
  'P0001','Rencana terkunci oleh Log tersimpan.','baris sudah dimasak terkunci');
select is((ck_void_rencana(jsonb_build_object('id',pg_temp.simpan_id('rp'),'alasan_void','Uji Void sebagian'))->>'jumlah_void')::int,
  1,'Void sebagian hanya baris belum dimasak');
select results_eq($$select b->>'alasan_void', (b->>'void_oleh')::uuid, (b->>'void_pada')::timestamptz
  from jsonb_array_elements(ck_rencana(jsonb_build_object('id',pg_temp.simpan_id('rp')))->0->'baris') b
  where b->>'produk_id'=pg_temp.id('sub')::text$$,
  $$values ('Uji Void sebagian'::text, md5('p9l-inventory')::uuid, now())$$,'rincian Void menyimpan alasan, pelaku, dan waktu');
select is_empty($$select 1
  from jsonb_array_elements(ck_rencana(jsonb_build_object('id',pg_temp.simpan_id('rp')))->0->'baris') b
  where b->>'produk_id'=pg_temp.id('utama')::text
    and coalesce(b->>'alasan_void',b->>'void_oleh',b->>'void_pada') is not null$$,'baris yang tetap aktif tidak punya jejak Void');
select throws_ok('select pg_temp.packing(11,0)','P0001','Melebihi sisa belum dikemas Log ini.','packing tidak boleh melebihi sisa');
select throws_ok('select pg_temp.packing(5,1)','P0001',
 'Tambahkan minimal 1 Foto QC bila ada yang terbuang karena gagal QC atau kemasan tidak lolos QC.','foto QC wajib');
select throws_ok('select pg_temp.packing(5,1,''["uji.jpg"]'')','P0001','Foto QC tidak tersedia untuk kejadian ini.','foto harus punya objek');
reset role;
insert into storage.objects(bucket_id,name) values
  ('foto-qc',md5('p9l-inventory')::uuid||'/'||pg_temp.id('foto')||'.jpg'),
  ('foto-qc',md5('p9l-inventory')::uuid||'/'||pg_temp.id('foto-baru')||'.jpg');
set local role authenticated;
insert into simpan values ('kejadian',pg_temp.packing(5,1,jsonb_build_array(md5('p9l-inventory')::uuid||'/'||pg_temp.id('foto')||'.jpg'),2));
select is((select data->>'status_qc' from simpan where nama='kejadian'),'Lolos sebagian','QC sebagian');
select is((select (data->>'sisa_belum_dikemas')::numeric from simpan where nama='kejadian'),48::numeric,'sisa berkurang packing dan gagal curah');
select is((select (data#>>'{waste,total}')::numeric from simpan where nama='kejadian'),12::numeric,'waste termasuk kedua jenis gagal QC');
insert into simpan select 'qc',jsonb_build_object('id',data->>'stok_terbuang_id') from simpan where nama='kejadian';
select is((select count(*) from ck_stok_terbuang_baris where terbuang_id=pg_temp.simpan_id('qc')),2::bigint,'dokumen QC berisi varian dan curah');
select is((select log_rujukan_id from ck_stok_terbuang where id=pg_temp.simpan_id('qc')),
  pg_temp.simpan_id('log'),'daftar Stok Terbuang menunjuk ID Log');
select is((select log_rujukan_nomor from ck_stok_terbuang where id=pg_temp.simpan_id('qc')),
  ck_log_produksi(jsonb_build_object('id',pg_temp.simpan_id('log')))->0->>'nomor','daftar Stok Terbuang menunjuk nomor LP');
select set_eq($$select unnest(barang) from ck_stok_terbuang where id=pg_temp.simpan_id('qc')$$,
  $$select nama::text from ck_produk where id in (pg_temp.id('utama'),pg_temp.simpan_id('varian'))$$,
  'kolom barang memuat nama produk curah dan varian');
select throws_ok($$select ck_void_terbuang(jsonb_build_object('id',pg_temp.simpan_id('qc'),'alasan_void','Uji'))$$,
 'P0001','Stok Terbuang Tidak layak hanya dapat di-Void lewat Log Produksi.','QC hanya dapat di-Void dari Log');
select is((select harga_modal::numeric from ck_stok_saldo where item_id=pg_temp.simpan_id('varian')),
 90::numeric,'modal kemasan memakai harga curah dan komposisi saat packing');
select ck_simpan_packing(jsonb_build_object('id',pg_temp.simpan_id('kejadian'),'log_id',pg_temp.simpan_id('log'),
  'baris',jsonb_build_array(jsonb_build_object('varian_id',pg_temp.simpan_id('varian'),'jumlah',4,'tidak_lolos',1))));
select is((select saldo::numeric from ck_stok_saldo where item_id=pg_temp.simpan_id('varian')),
 3::numeric,'koreksi packing mengurangi satu varian dan mempertahankan satu gagal QC');
select is((select saldo::numeric from ck_stok_saldo where item_id=pg_temp.id('botol')),
 -4::numeric,'koreksi packing memakai komposisi tersimpan');

select ck_simpan_log_masak(jsonb_build_object('id',pg_temp.simpan_id('log'),'hasil_real',110,'bahan',
  jsonb_build_array(jsonb_build_object('urutan',1,'berat_sebelum',90))));
select is((select saldo::numeric from ck_stok_saldo where item_id=pg_temp.id('tepung')),-90::numeric,'koreksi masak mengubah saldo lewat selisih');
select is((select perubahan::numeric from ck_kartu_stok where item_id=pg_temp.id('tepung') and jenis_mutasi='production-adjust'),
 -10::numeric,'baris koreksi menulis selisih, bukan nilai total');
select is((ck_log_produksi(jsonb_build_object('id',pg_temp.simpan_id('log')))->0->>'lebih_dari_standar')::numeric,
  10::numeric,'hasil lebih tinggi muncul terpisah di rincian Log');
select is((ck_selesaikan_log(jsonb_build_object('id',pg_temp.simpan_id('log')))->>'status'),'Selesai','selesaikan Log');
select is((ck_rencana(jsonb_build_object('id',pg_temp.simpan_id('rp')))->0->>'status'),'Selesai','semua baris non-Void selesai');
select ck_void_log(jsonb_build_object('id',pg_temp.simpan_id('log'),'alasan_void','Uji balik'));
select is((select status from ck_stok_terbuang where id=pg_temp.simpan_id('qc')),'Void','Void Log membalik dokumen QC');
select is((select saldo::numeric from ck_stok_saldo where item_id=pg_temp.id('utama')),0::numeric,'saldo curah kembali');
select is((select saldo::numeric from ck_stok_saldo where item_id=pg_temp.id('samping')),0::numeric,'saldo sampingan kembali');
select is((select saldo::numeric from ck_stok_saldo where item_id=pg_temp.simpan_id('varian')),0::numeric,'saldo varian kembali');
select is((select saldo::numeric from ck_stok_saldo where item_id=pg_temp.id('tepung')),0::numeric,'saldo bahan masak kembali');
select is((select saldo::numeric from ck_stok_saldo where item_id=pg_temp.id('botol')),0::numeric,'saldo bahan packing kembali');

select ck_simpan_opname(jsonb_build_object('tanggal',pg_temp.hari()-1,'baris',
  jsonb_build_array(jsonb_build_object('item_id',pg_temp.id('tepung'),'rincian_satuan',jsonb_build_object('g',100)))));
select ck_simpan_opname(jsonb_build_object('tanggal',pg_temp.hari(),'baris',
  jsonb_build_array(jsonb_build_object('item_id',pg_temp.id('tepung'),'rincian_satuan',jsonb_build_object('g',100)))));
insert into simpan values ('telat',ck_simpan_log_masak(jsonb_build_object('produk_id',pg_temp.id('sub'),
  'tanggal',pg_temp.hari(),'batch',1,'hasil_real',100)));
select is((select perubahan::numeric from ck_kartu_stok where dokumen_id=pg_temp.simpan_id('telat') and kolom_daftar='Telat Input'),
  80::numeric,'tanggal yang sama dengan opname menjadi Telat Input per barang');
select is((select saldo::numeric from ck_stok_saldo where item_id=pg_temp.id('tepung')),100::numeric,'opname tetap patokan');
select ck_void_log(jsonb_build_object('id',pg_temp.simpan_id('telat'),'alasan_void','Balik telat'));
select is((select sum(perubahan)::numeric from ck_kartu_stok where dokumen_id=pg_temp.simpan_id('telat') and kolom_daftar='Telat Input'),
  0::numeric,'Void menghitung ulang Telat Input pada tanggal asli');
insert into simpan values ('dua-batch',ck_simpan_log_masak(jsonb_build_object(
  'produk_id',pg_temp.id('sub'),'tanggal',pg_temp.hari()+1,'batch',2,'hasil_real',200)));
select results_eq($$select (l#>>'{bahan,0,takaran_resep}')::numeric, (l#>>'{bahan,0,berat_sebelum}')::numeric
  from jsonb_array_elements(ck_log_produksi(jsonb_build_object('id',pg_temp.simpan_id('dua-batch')))) l$$,
  $$values (160::numeric,160::numeric)$$,'berat sebelum bawaan mengikuti takaran resep dikali batch');
select ck_simpan_log_masak(jsonb_build_object('id',pg_temp.simpan_id('dua-batch'),'hasil_real',200,
  'bahan',jsonb_build_array(jsonb_build_object('urutan',1,'berat_sebelum',150))));
select is((select perubahan::numeric from ck_kartu_stok where dokumen_id=pg_temp.simpan_id('dua-batch')
  and item_id=pg_temp.id('tepung') and jenis_mutasi='production-adjust'),10::numeric,
  'koreksi berat sebelum yang lebih kecil hanya mengembalikan selisih');
reset role;
update ck.aturan_stok_produksi set mulai=pg_temp.hari();
set local role authenticated;
insert into simpan values ('sebelum',ck_simpan_log_masak(jsonb_build_object('produk_id',pg_temp.id('sub'),
  'tanggal',pg_temp.hari()-1,'batch',1,'hasil_real',100)));
select is_empty($$select 1 from ck_kartu_stok where dokumen_id=pg_temp.simpan_id('sebelum')$$,'sebelum mulai stok tidak membuat mutasi');
select ck_void_log(jsonb_build_object('id',pg_temp.simpan_id('sebelum'),'alasan_void','Void sebelum mulai'));
select is_empty($$select 1 from ck_kartu_stok where dokumen_id=pg_temp.simpan_id('sebelum')$$,'Void sebelum mulai stok tidak membuat mutasi');
select is_empty($$select 1 from ck_stok_saldo s left join ck_kartu_stok k using(jenis_item,item_id)
  group by s.jenis_item,s.item_id,s.saldo having s.saldo<>coalesce(sum(k.perubahan),0)$$,'saldo sama dengan jumlah kartu');

-- P115: satu Log Produksi dengan patokan opname final berbeda untuk bahan dan hasil.
reset role;
create temp table p115_keadaan as select mulai from ck.aturan_stok_produksi;
update ck.aturan_stok_produksi set mulai=null;
insert into ck.bahan(id,sku,nama,harga_modal_awal) values
  (pg_temp.id('p115-bahan'),'P115-B','Bahan Uji P115',5);
insert into ck.bahan_satuan(bahan_id,urutan,satuan,konversi_ke_dasar,sku) values
  (pg_temp.id('p115-bahan'),1,'g',1,'P115-B-G');
insert into ck.produk(id,kode,nama,jenis_produk,satuan_hasil) values
  (pg_temp.id('p115-produk'),'P115-P','Produk Hasil Uji P115','Sub Produk','g');
set local role authenticated;
insert into simpan values ('p115-awal',ck_simpan_opname(jsonb_build_object('tanggal',pg_temp.hari()-3,'baris',jsonb_build_array(
  jsonb_build_object('item_id',pg_temp.id('p115-bahan'),'rincian_satuan',jsonb_build_object('g',200)),
  jsonb_build_object('jenis_item','produk','item_id',pg_temp.id('p115-produk'),
    'rincian_satuan',jsonb_build_object('g',80))))));
select results_eq($$select jenis_item::text,item_id,perubahan::numeric from ck_kartu_stok
  where dokumen_id=pg_temp.simpan_id('p115-awal') and kolom_daftar='Awal' order by jenis_item$$,
  $$values ('bahan'::text,pg_temp.id('p115-bahan'),200::numeric),
    ('produk'::text,pg_temp.id('p115-produk'),80::numeric)$$,'P115 opname awal membentuk stok kedua item');
select set_config('request.jwt.claim.sub',md5('p9l-owner')::uuid::text,true);
select ck_aktifkan_resep(jsonb_build_object('alasan_perubahan','P115 regresi dua patokan','versi_id',
  ck_simpan_draf_resep(jsonb_build_object('produk_id',pg_temp.id('p115-produk'),'hasil_standar',12,
    'biaya_tambahan_pct',0,'baris',jsonb_build_array(jsonb_build_object(
      'jenis_item','bahan','item_id',pg_temp.id('p115-bahan'),'takaran',30))))));
select set_config('request.jwt.claim.sub',md5('p9l-inventory')::uuid::text,true);
insert into simpan values ('p115-opname-bahan',ck_simpan_opname(jsonb_build_object(
  'tanggal',pg_temp.hari()-2,'baris',jsonb_build_array(
  jsonb_build_object('item_id',pg_temp.id('p115-bahan'),'rincian_satuan',jsonb_build_object('g',240))))));
insert into simpan values ('p115-opname-hasil',ck_simpan_opname(jsonb_build_object(
  'tanggal',pg_temp.hari()-1,'baris',jsonb_build_array(
  jsonb_build_object('jenis_item','produk','item_id',pg_temp.id('p115-produk'),
    'rincian_satuan',jsonb_build_object('g',90))))));
select results_eq($$select tanggal,status from ck_stok_opname
  where id in (pg_temp.simpan_id('p115-opname-bahan'),pg_temp.simpan_id('p115-opname-hasil')) order by tanggal$$,
  $$values (pg_temp.hari()-2,'Tersimpan'::text),(pg_temp.hari()-1,'Tersimpan'::text)$$,
  'P115 kedua opname patokan final pada tanggal berbeda sebelum Log');
insert into simpan values ('p115-log',ck_simpan_log_masak(jsonb_build_object(
  'produk_id',pg_temp.id('p115-produk'),'tanggal',pg_temp.hari()-2,'batch',1,'hasil_real',12)));
select results_eq($$select posisi_id,tanggal,jenis_mutasi,perubahan::numeric from ck_kartu_stok
  where dokumen_id=pg_temp.simpan_id('p115-log') and jenis_item='bahan'
    and item_id=pg_temp.id('p115-bahan') and kolom_daftar='Telat Input'$$,
  $$values (pg_temp.simpan_id('p115-opname-bahan'),pg_temp.hari()-2,'production-out'::text,30::numeric)$$,
  'P115 satu kartu Telat Input bahan +30 pada patokan D1 untuk Log');
select results_eq($$select posisi_id,tanggal,jenis_mutasi,perubahan::numeric from ck_kartu_stok
  where dokumen_id=pg_temp.simpan_id('p115-log') and jenis_item='produk'
    and item_id=pg_temp.id('p115-produk') and kolom_daftar='Telat Input'$$,
  $$values (pg_temp.simpan_id('p115-opname-hasil'),pg_temp.hari()-1,'production-in'::text,-12::numeric)$$,
  'P115 satu kartu Telat Input hasil -12 pada patokan D2 untuk Log');
select is((select saldo::numeric from ck_stok_saldo where jenis_item='bahan' and item_id=pg_temp.id('p115-bahan')),
  240::numeric,'saldo fisik bahan tetap menjadi patokan setelah Log');
select is((select saldo::numeric from ck_stok_saldo where jenis_item='produk' and item_id=pg_temp.id('p115-produk')),
  90::numeric,'saldo fisik hasil tetap menjadi patokan setelah Log');
select ck_void_log(jsonb_build_object('id',pg_temp.simpan_id('p115-log'),'alasan_void','P115 uji balik Log'));
select results_eq($$select posisi_id,tanggal,jenis_mutasi,perubahan::numeric from ck_kartu_stok
  where dokumen_id=pg_temp.simpan_id('p115-log') and jenis_item='bahan'
    and item_id=pg_temp.id('p115-bahan') and kolom_daftar='Telat Input' order by jenis_mutasi$$,
  $$values (pg_temp.simpan_id('p115-opname-bahan'),pg_temp.hari()-2,'production-out'::text,30::numeric),
    (pg_temp.simpan_id('p115-opname-bahan'),pg_temp.hari()-2,'void'::text,-30::numeric)$$,
  'P115 Void menyisakan kartu bahan +30 dan pembalik -30 pada patokan D1');
select results_eq($$select posisi_id,tanggal,jenis_mutasi,perubahan::numeric from ck_kartu_stok
  where dokumen_id=pg_temp.simpan_id('p115-log') and jenis_item='produk'
    and item_id=pg_temp.id('p115-produk') and kolom_daftar='Telat Input' order by jenis_mutasi$$,
  $$values (pg_temp.simpan_id('p115-opname-hasil'),pg_temp.hari()-1,'production-in'::text,-12::numeric),
    (pg_temp.simpan_id('p115-opname-hasil'),pg_temp.hari()-1,'void'::text,12::numeric)$$,
  'P115 Void menyisakan kartu hasil -12 dan pembalik +12 pada patokan D2');
select is((select sum(perubahan)::numeric from ck_kartu_stok where dokumen_id=pg_temp.simpan_id('p115-log')
  and jenis_item='bahan' and item_id=pg_temp.id('p115-bahan') and kolom_daftar='Telat Input'),0::numeric,
  'Void Log mengembalikan Telat Input bahan menjadi nol');
select is((select sum(perubahan)::numeric from ck_kartu_stok where dokumen_id=pg_temp.simpan_id('p115-log')
  and jenis_item='produk' and item_id=pg_temp.id('p115-produk') and kolom_daftar='Telat Input'),0::numeric,
  'Void Log mengembalikan Telat Input hasil menjadi nol');
select is((select saldo::numeric from ck_stok_saldo where jenis_item='bahan' and item_id=pg_temp.id('p115-bahan')),
  240::numeric,'saldo fisik bahan tetap setelah Void Log');
select is((select saldo::numeric from ck_stok_saldo where jenis_item='produk' and item_id=pg_temp.id('p115-produk')),
  90::numeric,'saldo fisik hasil tetap setelah Void Log');
select is((ck_log_produksi(jsonb_build_object('id',pg_temp.simpan_id('p115-log')))->0->>'status'),'Void',
  'status Log menjadi Void sesuai kontrak');
reset role;
update ck.aturan_stok_produksi set mulai=(select mulai from p115_keadaan);
select is((select mulai from ck.aturan_stok_produksi),pg_temp.hari(),
  'P115 memulihkan batas mulai stok untuk skenario berikutnya');
set local role authenticated;

-- P11d: PIC boleh kosong hanya selama Draf.
insert into simpan values ('draf-pic',ck_simpan_rencana(jsonb_build_object(
  'tanggal',pg_temp.hari()+4,'draf',true,'baris',
  jsonb_build_array(jsonb_build_object('produk_id',pg_temp.id('sub'),'batch',1,'pic',' ')))));
select is(ck_rencana(jsonb_build_object('id',pg_temp.simpan_id('draf-pic')))#>>'{0,baris,0,pic}',
  null::text,'Draf menyimpan PIC kosong');
select throws_ok($$select ck_simpan_rencana(jsonb_build_object('id',pg_temp.simpan_id('draf-pic'),'tanggal',pg_temp.hari()+4,
  'baris',jsonb_build_array(jsonb_build_object('produk_id',pg_temp.id('sub'),'batch',1,'pic',''))))$$,
  'P0001','Isi PIC untuk setiap produk yang akan dimasak.','Simpan tetap menolak PIC kosong');
select is(ck_simpan_rencana(jsonb_build_object('id',pg_temp.simpan_id('draf-pic'),'tanggal',pg_temp.hari()+4,
  'baris',jsonb_build_array(jsonb_build_object('produk_id',pg_temp.id('sub'),'batch',1,'pic','Tim CK'))))->>'status',
  'Aktif','Draf dengan PIC dapat diaktifkan');

-- P11d: Koreksi pindah tanggal melewati patokan opname packing dan menjaga foto serta riwayat QC.
insert into simpan values ('log-geser',ck_simpan_log_masak(jsonb_build_object(
  'produk_id',pg_temp.id('utama'),'tanggal',pg_temp.hari(),'batch',1,'hasil_real',100)));
insert into simpan values ('packing-geser',ck_simpan_packing(jsonb_build_object(
  'log_id',pg_temp.simpan_id('log-geser'),'tanggal',pg_temp.hari()+1,'catatan_qc','Uji gagal',
  'foto',jsonb_build_array(md5('p9l-inventory')::uuid||'/'||pg_temp.id('foto-baru')||'.jpg'),
  'baris',jsonb_build_array(jsonb_build_object('varian_id',pg_temp.simpan_id('varian'),'jumlah',3,'tidak_lolos',1)))));
insert into simpan select 'qc-lama',jsonb_build_object('id',data->>'stok_terbuang_id') from simpan where nama='packing-geser';
select ck_simpan_opname(jsonb_build_object('tanggal',pg_temp.hari()+1,'baris',
  jsonb_build_array(jsonb_build_object('item_id',pg_temp.id('botol'),'rincian_satuan',jsonb_build_object('pcs',10)))));
insert into simpan values ('packing-koreksi',ck_simpan_packing(jsonb_build_object(
  'id',pg_temp.simpan_id('packing-geser'),'log_id',pg_temp.simpan_id('log-geser'),'tanggal',pg_temp.hari()+2,
  'baris',jsonb_build_array(jsonb_build_object('varian_id',pg_temp.simpan_id('varian'),'jumlah',3,'tidak_lolos',1)))));
insert into simpan select 'qc-baru',jsonb_build_object('id',data->>'stok_terbuang_id') from simpan where nama='packing-koreksi';
select results_eq($$select tanggal,perubahan::numeric from ck_kartu_stok where item_id=pg_temp.id('botol')
  and jenis_mutasi='production-adjust' and kolom_daftar='Pakai Produksi'
  and dokumen_id=pg_temp.simpan_id('packing-geser') order by tanggal$$,
  $$values (pg_temp.hari()+1,3::numeric),(pg_temp.hari()+2,-3::numeric)$$,
  'balik tanggal lama lalu catat penuh pada tanggal baru sebagai Koreksi');
select is((select count(*) from ck_kartu_stok
  where dokumen_id=pg_temp.simpan_id('packing-geser') and item_id=pg_temp.id('botol')
  and kolom_daftar='Pakai Produksi'
  and catatan=('Koreksi '||(ck_log_produksi(jsonb_build_object('id',pg_temp.simpan_id('log-geser')))#>>'{0,nomor}'))),
  2::bigint,'dua catatan Koreksi menyimpan nomor Log');
select is((select saldo::numeric from ck_stok_saldo where item_id=pg_temp.id('botol')),7::numeric,'opname tetap patokan setelah pindah tanggal');
select is((select status from ck_stok_terbuang where id=pg_temp.simpan_id('qc-lama')),'Void','dokumen QC lama tetap tercatat sebagai Void');
select is((select tanggal from ck_stok_terbuang where id=pg_temp.simpan_id('qc-baru')),pg_temp.hari()+2,'dokumen QC baru memakai tanggal koreksi');
select is((ck_log_produksi(jsonb_build_object('id',pg_temp.simpan_id('log-geser')))#>>'{0,packing,0,foto,0}'),
  md5('p9l-inventory')::uuid||'/'||pg_temp.id('foto-baru')||'.jpg','Foto QC ikut kejadian yang dikoreksi');
select ck_void_log(jsonb_build_object('id',pg_temp.simpan_id('log-geser'),'alasan_void','Uji Void setelah koreksi tanggal'));
select is((select saldo::numeric from ck_stok_saldo where item_id=pg_temp.id('botol')),10::numeric,'Void membalik packing pada tanggal baru saja');
select is((select status from ck_stok_terbuang where id=pg_temp.simpan_id('qc-baru')),'Void','QC baru ikut Void');
select ok(jsonb_array_length(ck_data_produksi()->'versi')>0,'Inventory dapat membaca katalog produksi');
select is((select (b->>'harga')::numeric from jsonb_array_elements(ck_data_produksi()->'barang') b
  where b->>'id'=pg_temp.id('samping')::text),0::numeric,'katalog mempertahankan modal nol untuk hasil sampingan');
select is((select (b->>'harga')::numeric from jsonb_array_elements(ck_data_produksi()->'barang') b
  where b->>'id'=pg_temp.id('tepung')::text),10::numeric,'katalog memakai modal bahan yang tersimpan');
select is((select ringkas from jsonb_array_elements(ck_log_produksi('{"ringkas":true}')) ringkas
  where ringkas->>'id'=pg_temp.simpan_id('log')::text),
  (select jsonb_object_agg(key,value) from jsonb_each(ck_log_produksi(jsonb_build_object('id',pg_temp.simpan_id('log')))->0)
   where key in ('id','nomor','tanggal','produk_id','rencana_baris_id','batch','hasil_real','status','status_qc','alasan_void')),
  'daftar Log ringkas membawa status dan nilai yang sama dengan detail');
select is(ck_log_produksi(jsonb_build_object('id',pg_temp.simpan_id('log'),'ringkas',true)),
  ck_log_produksi(jsonb_build_object('id',pg_temp.simpan_id('log'))),'permintaan Log berdasarkan ID tetap lengkap');
select is((select jsonb_agg(jsonb_build_array(b->>'id',b->>'pic',b->>'alasan_void',b#>>'{packing,0,varian_id}',b#>>'{packing,0,jumlah}') order by b->>'id')
  from jsonb_array_elements(ck_rencana(jsonb_build_object('tanggal',pg_temp.hari(),'ringkas',true))->0->'baris') b),
  (select jsonb_agg(jsonb_build_array(b->>'id',b->>'pic',b->>'alasan_void',b#>>'{packing,0,varian_id}',b#>>'{packing,0,jumlah}') order by b->>'id')
  from jsonb_array_elements(ck_rencana(jsonb_build_object('id',pg_temp.simpan_id('rp')))->0->'baris') b),
  'daftar Rencana mempertahankan PIC, Void, dan kemasan untuk Log');
select set_config('request.jwt.claim.sub',md5('p9l-hrd')::uuid::text,true);
select throws_ok('select ck_data_produksi()','42501','AKSES_DITOLAK','HRD tidak bisa membaca katalog produksi');
select throws_ok('select ck_rencana()','42501','AKSES_DITOLAK','HRD tidak bisa membaca Rencana');
select throws_ok('select ck_log_produksi()','42501','AKSES_DITOLAK','HRD tidak bisa membaca Log');
select throws_ok($$select ck_log_produksi('{"ringkas":true}')$$,'42501','AKSES_DITOLAK','mode ringkas Log mengikuti izin yang sama');
select throws_ok($$select ck_simpan_log_masak('{}')$$,'42501','AKSES_DITOLAK','HRD tidak bisa menyimpan Log');
reset role;
select ok(not has_table_privilege('authenticated','ck.log_produksi','select'),'tabel Log tidak dapat dibaca langsung');
select ok(not (select public from storage.buckets where id='foto-qc'),'bucket Foto QC privat');
select is(ck.buku('{"initialCost":"8"}',
  '[{"id":"SO-uji","date":"2026-11-27","kind":"count","physical":20},
    {"id":"LP-b","date":"2026-11-28","kind":"production-in","change":10,"harga":20},
    {"id":"LP-a","date":"2026-11-28","kind":"production-in","change":10,"harga":12}]')->>'cost',
  '12','modal Produk memakai rata-rata tertimbang');
select * from finish();
rollback;
