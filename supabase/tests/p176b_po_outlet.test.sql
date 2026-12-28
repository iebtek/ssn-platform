begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

create function pg_temp.uid(n text) returns uuid language sql immutable as $$
  select md5('p176-b-'||n)::uuid
$$;
create function pg_temp.sebagai(n text) returns void language sql as $$
  select set_config('request.jwt.claim.sub',pg_temp.uid(n)::text,true)
$$;
create function pg_temp.hari() returns date language sql stable as $$
  select (statement_timestamp() at time zone 'Asia/Jakarta')::date
$$;
create function pg_temp.jejak(t regclass) returns jsonb language plpgsql as $$
declare ringkas jsonb;
begin
  execute format('select coalesce(jsonb_agg(to_jsonb(x) order by to_jsonb(x)::text),''[]'') from %s x',t) into ringkas;
  return ringkas;
end $$;

insert into public.undangan(alamat,peran)
select 'p176b-'||n||chr(64)||'example.test',p::public.peran from (values
  ('owner','owner'),('manager','manager'),('purchasing','purchasing'),('finance','finance'),
  ('logistik','logistik'),('inventory','inventory'),('crew','crew'),('hrd','hrd'),('nonaktif','manager')) u(n,p);
insert into auth.users(id,email,raw_app_meta_data)
select pg_temp.uid(n),'p176b-'||n||chr(64)||'example.test','{"provider":"google"}'
from unnest(array['owner','manager','purchasing','finance','logistik','inventory','crew','hrd','nonaktif']) n;
update public.undangan set aktif=false where alamat='p176b-nonaktif'||chr(64)||'example.test';
insert into hrd.outlet(id,nama,aktif,ditutup) values ('B176','Outlet Sintetis',false,false),('B-Tutup','Outlet Tutup',false,true);
insert into hrd.rute_pengecualian(tanggal,jenis,outlet,tiba)
values (pg_temp.hari(),'Tambah rute',array['01'],array['23:59']::time[]),
       (pg_temp.hari()+1,'Tambah rute',array['01'],array['23:59']::time[])
on conflict (tanggal) do update set jenis=excluded.jenis,outlet=excluded.outlet,tiba=excluded.tiba;
insert into ck.supplier(id,nama,telepon) values (pg_temp.uid('supplier'),'Supplier Sintetis P176B',repeat('0',10));
insert into outlet.bahan(id,sku,nama) values (pg_temp.uid('bahan'),'UJI-P176B','Bahan Sintetis P176B');
insert into outlet.bahan_satuan(id,bahan_id,urutan,satuan,konversi_ke_dasar,harga_beli)
values (pg_temp.uid('unit'),pg_temp.uid('bahan'),1,'kg',1,1000);
insert into outlet.bahan_outlet(bahan_id,outlet_id) values (pg_temp.uid('bahan'),'B176');
insert into storage.objects(bucket_id,name)
select 'hrd-logistik',pg_temp.uid('logistik')||'/'||pg_temp.uid(n)||'.jpg'
from unnest(array['foto-ambil','foto-serah','foto-ambil-cp','foto-checkpoint']) n;
insert into ck.bahan(id,sku,nama,bisa_dijual) values(pg_temp.uid('ck-bahan'),'P176B-CK','Bahan CK Sintetis',true);
insert into ck.bahan_satuan(bahan_id,urutan,satuan,konversi_ke_dasar,sku)
values(pg_temp.uid('ck-bahan'),1,'kg',1,'P176B-CK-1');
insert into ck.harga_jual(jenis_item,item_id,harga,diubah_oleh,diubah_pada)
values('bahan',pg_temp.uid('ck-bahan'),1500,pg_temp.uid('owner'),statement_timestamp());
insert into outlet.bahan(id,sku,nama,tautan_ck_jenis,tautan_ck_item_id)
values(pg_temp.uid('tautan'),'P176B-LINK','Tautan Sintetis','bahan',pg_temp.uid('ck-bahan'));
insert into outlet.bahan_satuan(id,bahan_id,urutan,satuan,konversi_ke_dasar)
values (pg_temp.uid('link-dasar'),pg_temp.uid('tautan'),1,'kg',1),
       (pg_temp.uid('link-pilihan'),pg_temp.uid('tautan'),2,'karung',2);
insert into outlet.bahan_outlet(bahan_id,outlet_id) values (pg_temp.uid('tautan'),'B176');
update hrd.titik_logistik set lintang=0,bujur=0,radius_meter=200 where outlet_id='01';
create temp table jejak_po as
select t,pg_temp.jejak(t) v from unnest(array['outlet.stok_saldo','outlet.kartu_stok','ck.stok_saldo','ck.kartu_stok',
  'fin.pembayaran','fin.pembayaran_faktur','fin.wallet_bayar','fin.wallet_catatan','ck.harga_jual','ck.riwayat_harga_jual','ck.riwayat_harga_bahan']::regclass[]) t;

create temp table dok (k text primary key,v jsonb);
grant all on dok to authenticated;
create function pg_temp.muat(n text) returns jsonb language sql stable as $$
  select jsonb_build_object('permintaan',pg_temp.uid(n),'tanggal',pg_temp.hari(),'outlet_id','B176',
    'sumber','supplier_luar','supplier_id',pg_temp.uid('supplier'),'baris',jsonb_build_array(
      jsonb_build_object('bahan_id',pg_temp.uid('bahan'),'satuan_id',pg_temp.uid('unit'),'qty',2,'harga_satuan',1000)))
$$;
create function pg_temp.dok(n text) returns jsonb language sql stable as $$
  select jsonb_build_object('id',v->'id','revisi',v->'revisi') from dok where k=n
$$;
create function pg_temp.tugas(n text) returns jsonb language sql stable as $$
  select pg_temp.dok(n)||'{"dari_po":true,"konfirmasi_tanggal":true,"alasan_lokasi":"Lokasi sintetis"}'::jsonb
$$;
create function pg_temp.tugas_tampil(n text) returns jsonb language sql stable as $$
  select e from jsonb_array_elements(hrd_daftar_ambil('{}')->'daftar') e where e->>'id'=pg_temp.dok(n)->>'id'
$$;
create function pg_temp.hapus_master(f text) returns jsonb language plpgsql as $$
declare isi text;
begin
  execute format('select %I($1)',f) using jsonb_build_object('id',pg_temp.uid(case when f='outlet_hapus_bahan' then 'bahan' else 'supplier' end),
    'sumber','supplier_luar');
  return null;
exception when raise_exception then
  if sqlerrm<>'MASIH_DIPAKAI' then raise; end if;
  get stacked diagnostics isi=pg_exception_detail;
  return isi::jsonb;
end $$;
select ok(not has_table_privilege('authenticated','outlet.purchase_order','SELECT,INSERT,UPDATE'), 'Tabel PO privat');
select ok(not has_function_privilege('anon','public.outlet_detail_po(jsonb)','EXECUTE'), 'Anon tidak dapat memanggil detail');

set local role authenticated;
select pg_temp.sebagai('purchasing');
select is(jsonb_array_length(outlet_opsi_po('{"outlet_id":"B176"}')->'bahan'),2,'Pemilih hanya memuat bahan outlet');
select throws_ok($$select outlet_simpan_po(pg_temp.muat('tanpa')-'outlet_id')$$,'P0001','Pilih outlet tujuan.','Tujuan wajib');
select throws_ok($$select outlet_simpan_po(pg_temp.muat('tutup')||'{"outlet_id":"B-Tutup"}')$$,
  'P0001','Outlet tujuan tidak tersedia atau sudah Tutup.','Outlet Tutup ditolak');
select throws_ok($$select outlet_simpan_po(pg_temp.muat('asal')||'{"outlet_id":"HO"}')$$,
  'P0001','Outlet tujuan tidak tersedia atau sudah Tutup.','Outlet sistem ditolak');
select throws_ok($$select outlet_simpan_po(pg_temp.muat('duplikat')||jsonb_build_object('baris',
    (pg_temp.muat('duplikat')->'baris')||(pg_temp.muat('duplikat')->'baris')))$$,
  'P0001','Barang yang sama hanya boleh satu baris.','Bahan ganda ditolak');
select throws_ok($$select outlet_simpan_po(pg_temp.muat('ck-pengambilan')||'{"sumber":"CK","supplier_id":null,"pengambilan":{}}')$$,
  'P0001','Pengambilan hanya tersedia untuk pemasok luar.','CK tidak boleh mengirim rencana');
select throws_ok($$select outlet_simpan_po(pg_temp.muat('ck-tanpa-harga')||'{"sumber":"CK","supplier_id":null,"final":true}')$$,
  'P0001','Bahan Sintetis P176B · Belum ditautkan ke Harga Produk CK.','Harga CK wajib berasal dari master');

insert into dok values ('draf',outlet_simpan_po(pg_temp.muat('draf')||jsonb_build_object('pengambilan',
  jsonb_build_object('mode','manual','tanggal',pg_temp.hari(),'tujuan','01'))));
select is(outlet_simpan_po(pg_temp.muat('draf')),(select v from dok where k='draf'),'Permintaan ulang mengembalikan hasil sama');
select is(outlet_daftar_po('{"outlet_id":"B176","cari":"Bahan Sintetis"}')->>'total','1','Pencarian nama barang');
select is(outlet_daftar_po('{"outlet_id":"01"}')->>'total','0','Filter outlet');
select is(outlet_detail_po(pg_temp.dok('draf'))->>'status','Draf','Draf dapat dibuka ulang');
select throws_ok($$select outlet_izin_kirim_po(pg_temp.dok('draf'))$$,
  'P0001','Kirim WhatsApp hanya untuk PO final pemasok luar.','WhatsApp Draf ditolak');
select throws_ok($$select outlet_simpan_po(pg_temp.muat('revisi')||pg_temp.dok('draf')||'{"revisi":0}')$$,
  'P0001','PO sudah berubah. Muat ulang detail.','Revisi usang ditolak');
select throws_ok($$select outlet_simpan_po(pg_temp.muat('pindah')||pg_temp.dok('draf')||'{"outlet_id":"01"}')$$,
  'P0001','Outlet tujuan PO bernomor tidak bisa diubah.','Outlet terkunci setelah bernomor');
select throws_ok($$select outlet_void_po(pg_temp.dok('draf')||'{"alasan":"uji"}')$$,'P0001','DOKUMEN_TERKUNCI','Draf tidak bisa di-Void');
select is(pg_temp.tugas_tampil('draf'),null::jsonb,'Draf tidak membuat tugas');

select pg_temp.sebagai('manager');
select is(pg_temp.hapus_master(f)#>>'{0,nomor}',(select v->>'nomor' from dok where k='draf'),f||' menyebut PO Outlet')
from unnest(array['ck_hapus_supplier','outlet_hapus_supplier','outlet_hapus_bahan']) f;
select pg_temp.sebagai('purchasing');
insert into dok values ('final',outlet_simpan_po(pg_temp.muat('final')||pg_temp.dok('draf')||'{"final":true}'));
select is((select v->>'nomor' from dok where k='final'),(select v->>'nomor' from dok where k='draf'),'Nomor tetap hingga Final');
select is(outlet_detail_po(pg_temp.dok('final'))->>'total','2000','Subtotal dan total dihitung server');
select is((outlet_pengambilan_po(pg_temp.dok('final'))->'pengambilan')->>'versi_alur','2','Tugas PO versi 2');
select throws_ok($$select outlet_hapus_po(pg_temp.dok('final'))$$,'P0001','DOKUMEN_TERKUNCI','Final tidak bisa dihapus');
select throws_ok($$select outlet_void_po(pg_temp.dok('final')||'{"alasan":" "}')$$,'P0001','Isi alasan Void.','Alasan Void wajib');

insert into dok values ('kosong',outlet_simpan_po(pg_temp.muat('draf-kosong')||'{"baris":[]}'));
select lives_ok($$select outlet_hapus_po(pg_temp.dok('kosong'))$$,'Draf kosong dapat dihapus');
insert into dok values ('tanpa',outlet_simpan_po(pg_temp.muat('tanpa-tugas')||'{"final":true}'));
select is(pg_temp.tugas_tampil('tanpa'),null::jsonb,'Final tanpa rencana tidak menambah tugas');

select pg_temp.sebagai('finance');
select ok(outlet_izin_kirim_po(pg_temp.dok('final')) is not null,'Finance bisa menyiapkan WhatsApp Final');
select throws_ok($$select outlet_simpan_po(pg_temp.muat('finance'))$$,'42501','AKSES_DITOLAK','Finance tidak menulis');
select ok(not ((outlet_pengambilan_po(pg_temp.dok('final'))->'pengambilan') ? 'foto'),'Finance tidak menerima rujukan foto');
select ok(not hrd_boleh_baca_foto_logistik(pg_temp.uid('logistik')||'/'||pg_temp.uid('foto-ambil')||'.jpg'),'Finance tidak membaca foto');

select pg_temp.sebagai('logistik');
select is(pg_temp.tugas_tampil('final')->>'po_outlet_id',pg_temp.dok('final')->>'id','Tugas memakai ID sumber Outlet');
select ok(not ((pg_temp.tugas_tampil('final')#>'{barang,0}') ? 'harga_satuan'),'Barang Logistik tanpa harga');
select is(hrd_lapor_ambil(pg_temp.tugas('final')||jsonb_build_object('hasil','Sudah diambil','foto_id',pg_temp.uid('foto-ambil'))),
  'Dalam perjalanan','Logistik mencatat bukti ambil');
select is(hrd_serah_ambil(pg_temp.tugas('final')||jsonb_build_object('foto_id',pg_temp.uid('foto-serah'))),
  'Diserahkan','Logistik mencatat bukti serah');
select ok(hrd_boleh_baca_foto_logistik(pg_temp.uid('logistik')||'/'||pg_temp.uid('foto-ambil')||'.jpg'),'Foto tugas sah dapat dibaca Logistik');
select pg_temp.sebagai('finance');
select ok(not hrd_boleh_baca_foto_logistik(pg_temp.uid('logistik')||'/'||pg_temp.uid('foto-ambil')||'.jpg'),
  'Finance ditolak setelah foto sah terpasang');

select pg_temp.sebagai('purchasing');
select is(outlet_detail_po(pg_temp.dok('final'))->>'status','Menunggu','Serah Logistik tidak menutup PO');
select lives_ok($$select outlet_void_po(pg_temp.dok('final')||'{"alasan":"Pesanan dibatalkan"}')$$,'Void PO Final');
select is(outlet_detail_po(pg_temp.dok('final'))->>'status','Void','Void masih dapat dibaca');
select is((outlet_pengambilan_po(pg_temp.dok('final'))->'pengambilan')->>'status','Dibatalkan','Void membatalkan tugas');
select throws_ok($$select hrd_lapor_ambil(pg_temp.tugas('final')||'{"hasil":"Sudah diambil"}')$$,
  'P0001','Pengambilan belum tersedia.','Laporan setelah Void ditolak');
select throws_ok($$select outlet_izin_kirim_po(pg_temp.dok('final'))$$,
  'P0001','Kirim WhatsApp hanya untuk PO final pemasok luar.','WhatsApp Void ditolak');

-- Jadwal yang sah berubah antara Draf dan Final, lalu diatur ulang oleh pembuat.
insert into dok values ('manual-draf',outlet_simpan_po(pg_temp.muat('manual-draf')||jsonb_build_object('pengambilan',
  jsonb_build_object('mode','manual','tanggal',pg_temp.hari()+1,'tujuan','01'))));
reset role;
update hrd.rute_pengecualian set jenis='Tidak jalan',outlet='{}',tiba='{}' where tanggal=pg_temp.hari()+1;
set local role authenticated;
insert into dok values ('manual-final',outlet_simpan_po(pg_temp.muat('manual-final')||pg_temp.dok('manual-draf')||'{"final":true}'));
select is(outlet_pengambilan_po(pg_temp.dok('manual-final'))#>>'{pengambilan,status}','Perlu atur ulang','Rute berubah meminta jadwal ulang');
select is(pg_temp.tugas_tampil('manual-final')->>'boleh_jadwal_ulang','true','Daftar Logistik memberi pembuat PO akses jadwal ulang');
select lives_ok($$select hrd_jadwalkan_ulang_ambil(pg_temp.tugas('manual-final')||jsonb_build_object('mode','manual','tanggal',pg_temp.hari()))$$,
  'Purchasing pembuat dapat menjadwalkan ulang');

insert into dok values ('otomatis',outlet_simpan_po(pg_temp.muat('otomatis')||'{"final":true,"pengambilan":{"mode":"otomatis","tujuan":"01"}}'));
select is(outlet_pengambilan_po(pg_temp.dok('otomatis'))#>>'{pengambilan,mode}','otomatis','Final menghitung jadwal otomatis');
select is(hrd_lapor_ambil(pg_temp.tugas('otomatis')||'{"hasil":"Tidak bisa diambil","alasan":"Supplier tutup"}'),
  'Menunggu konfirmasi','Laporan gagal tersimpan');
select throws_ok($$select hrd_konfirmasi_ambil(pg_temp.tugas('otomatis')||'{"keputusan":"Terima"}')$$,
  'P0001','Akun pelapor tidak dapat mengonfirmasi laporannya sendiri.','Pelapor tidak mengonfirmasi sendiri');
reset role;
select ok(exists(select from hrd.pemberitahuan where alamat='/outlet/purchase-order/?id='||(pg_temp.dok('otomatis')->>'id')),
  'Notifikasi mengarah ke PO Outlet');
set local role authenticated;
select pg_temp.sebagai('manager');
select is(hrd_konfirmasi_ambil(pg_temp.tugas('otomatis')||jsonb_build_object('keputusan','Terima','dilaporkan_pada',
  outlet_pengambilan_po(pg_temp.dok('otomatis'))#>>'{pengambilan,dilaporkan_pada}')),'Dikecualikan',
  'Manager mengonfirmasi laporan bukan miliknya');
select pg_temp.sebagai('logistik');
select is(hrd_lapor_ambil(pg_temp.tugas('manual-final')||jsonb_build_object('hasil','Sudah diambil','foto_id',pg_temp.uid('foto-ambil-cp'))),
  'Dalam perjalanan','Ambil sebelum serah melalui Checkpoint');
select ok(exists(select from jsonb_array_elements(hrd_checkpoint_hari()->'dokumen_jalan') e
  where e->>'po_outlet_id'=pg_temp.dok('manual-final')->>'id'),'Checkpoint menampilkan PO Outlet yang dibawa');
select lives_ok($$select hrd_catat_checkpoint(jsonb_build_object(
  'id',pg_temp.uid('foto-checkpoint'),'jenis','Tiba','outlet_id','01','offline',false,
  'jam_hp',statement_timestamp(),'lintang',0,'bujur',0,'dokumen',jsonb_build_array(
    pg_temp.dok('manual-final')||'{"diserahkan":true}'::jsonb)))$$,'Checkpoint menerima serah PO Outlet');
select is(hrd_detail_checkpoint(jsonb_build_object('id',pg_temp.uid('foto-checkpoint')))#>>'{dokumen,0,po_outlet_id}',
  pg_temp.dok('manual-final')->>'id','Detail Checkpoint mengenali sumber Outlet');

select pg_temp.sebagai('purchasing');
insert into dok values ('ck',outlet_simpan_po(pg_temp.muat('ck-final')||'{"sumber":"CK","supplier_id":null,"final":true}'||
  jsonb_build_object('baris',jsonb_build_array(jsonb_build_object('bahan_id',pg_temp.uid('tautan'),
  'satuan_id',pg_temp.uid('link-pilihan'),'qty',2,'harga_satuan',1)))));
select is(outlet_detail_po(pg_temp.dok('ck'))#>>'{baris,0,harga_satuan}','3000.000','CK memakai harga master terkonversi, mengabaikan harga klien');
select is(outlet_detail_po(pg_temp.dok('ck'))->>'total','6000','Total CK dibulatkan dari harga server');
select throws_ok($$select outlet_izin_kirim_po(pg_temp.dok('ck'))$$,
  'P0001','Kirim WhatsApp hanya untuk PO final pemasok luar.','CK tidak menawarkan kirim WhatsApp');
select throws_ok($$select outlet_simpan_po(pg_temp.muat('unit-salah')||jsonb_build_object('baris',jsonb_build_array(
  jsonb_build_object('bahan_id',pg_temp.uid('bahan'),'satuan_id',pg_temp.uid('link-dasar')))))$$,
  'P0001','Satuan tidak aktif atau tidak sah untuk Bahan Sintetis P176B.','Satuan milik bahan lain ditolak');

create function pg_temp.uji_peran(n text) returns setof text language plpgsql as $$
begin
  perform pg_temp.sebagai(n);
  return next throws_ok('select outlet_detail_po(pg_temp.dok(''final''))','42501','AKSES_DITOLAK',n||' ditolak di detail');
  return next throws_ok('select outlet_simpan_po(pg_temp.muat(''tolak''))','42501','AKSES_DITOLAK',n||' ditolak di simpan');
end $$;
select pg_temp.uji_peran(n) from unnest(array['crew','inventory','logistik','hrd','nonaktif','tanpa-sesi']) n;
reset role;
select is((select sisa_dasar from outlet.purchase_order_sisa where po_id=(pg_temp.dok('tanpa')->>'id')::uuid),
  2::numeric,'D hanya melihat sisa PO terbuka');
select ok(not exists(select from outlet.purchase_order_sisa where po_id=(pg_temp.dok('final')->>'id')::uuid),
  'Void tidak tersedia untuk penerimaan');
-- BUG-86: pemasok terhapus lunak yang dirujuk PO lama tetap muncul di filter riwayat, tetapi tidak untuk PO baru.
insert into ck.supplier(id,nama,telepon,dihapus_pada)
values (pg_temp.uid('supplier-lepas'),'Supplier Terhapus Tanpa PO',repeat('0',10),statement_timestamp());
update ck.supplier set dihapus_pada=statement_timestamp() where id=pg_temp.uid('supplier');
set local role authenticated;
select pg_temp.sebagai('purchasing');
select ok(not exists(select from jsonb_array_elements(outlet_opsi_po('{}')->'supplier') s
  where s->>'id'=pg_temp.uid('supplier')::text),
  'Pemasok terhapus lunak tidak ditawarkan untuk PO baru');
select ok(exists(select from jsonb_array_elements(outlet_opsi_po('{}')->'supplier_filter') s
  where s->>'id'=pg_temp.uid('supplier')::text and s->>'status'='nonaktif'),
  'Pemasok terhapus lunak dengan PO lama tetap ada di filter riwayat');
select ok(not exists(select from jsonb_array_elements(outlet_opsi_po('{}')->'supplier_filter') s
  where s->>'id'=pg_temp.uid('supplier-lepas')::text),
  'Pemasok terhapus lunak tanpa PO tidak masuk filter riwayat');
select is((outlet_daftar_po(jsonb_build_object('supplier',jsonb_build_array(pg_temp.uid('supplier'))))->'total')::integer,
  4,'Filter riwayat menemukan PO lama dari pemasok terhapus lunak');
select throws_ok($$select outlet_simpan_po(pg_temp.muat('po-supplier-hapus'))$$,
  'P0001','Supplier tidak aktif atau sudah dihapus.','PO baru menolak pemasok terhapus lunak');
reset role;
select is(pg_temp.jejak(t),v,'Isi '||t||' tetap sama') from jejak_po;
select * from finish();
rollback;
