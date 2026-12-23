begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();

insert into public.undangan(alamat,peran)
select 'p132-'||r||chr(64)||'example.test',r from unnest(enum_range(null::public.peran)) r;
insert into auth.users(id,email,raw_app_meta_data)
select md5('p132-'||r)::uuid,'p132-'||r||chr(64)||'example.test','{"provider":"google"}'
from unnest(enum_range(null::public.peran)) r;

create function pg_temp.peran(n text) returns text language sql as $$
  select set_config('request.jwt.claim.sub',md5('p132-'||n)::uuid::text,true)
$$;
create function pg_temp.tgl() returns date language sql stable as $$
  select (now() at time zone 'Asia/Jakarta')::date
$$;
create function pg_temp.item(n text) returns uuid language sql immutable as $$
  select md5('p132:'||n)::uuid
$$;
create function pg_temp.baris(n text, jumlah numeric, unit text default 'g') returns jsonb language sql as $$
  select jsonb_build_object('item_id',pg_temp.item(n),'qty',jumlah,'satuan',unit,'alasan','Rusak')
$$;
create function pg_temp.opname(n text, jumlah numeric, tanggal date) returns jsonb language sql as $$
  select ck_simpan_opname(jsonb_build_object('tanggal',tanggal,'baris',jsonb_build_array(
    jsonb_build_object('item_id',pg_temp.item(n),'rincian_satuan',jsonb_build_object('g',jumlah)))))
$$;

select ok(not has_function_privilege('anon','public.ck_putuskan_terbuang(jsonb)','execute'),'anon tidak dapat memutuskan');
insert into ck.bahan(id,sku,nama,harga_modal_awal)
select pg_temp.item(n),'P132-'||n,'Uji P132 '||n,4
from unnest(array['a','b','telat','nonaktif','faktur']) n;
insert into ck.bahan_satuan(bahan_id,urutan,satuan,konversi_ke_dasar)
select pg_temp.item(n),1,'g',1 from unnest(array['a','b','telat','nonaktif','faktur']) n
union all select pg_temp.item('a'),2,'bungkus',5;

set local role authenticated;
select pg_temp.peran('inventory');
select pg_temp.opname(n,100,pg_temp.tgl()-4) from unnest(array['a','b','telat','nonaktif','faktur']) n;

create temp table pengajuan(nama text primary key,id uuid not null,data jsonb not null);
create function pg_temp.buat(n text, t date, baris jsonb) returns void language plpgsql as $$
declare data_baru jsonb:=jsonb_build_object('tanggal',t,'baris',baris);
begin
  insert into pengajuan values(n,(ck_simpan_terbuang(data_baru||'{"draf":true}')->>'id')::uuid,data_baru);
  insert into storage.objects(bucket_id,name)
  select 'ck-terbuang-foto',b.terbuang_id||'/'||b.id||'.jpg'
  from ck_stok_terbuang_baris b join pengajuan p on p.id=b.terbuang_id where p.nama=n;
end $$;
create function pg_temp.id(n text) returns uuid language sql as $$select id from pengajuan where nama=n$$;
create function pg_temp.ajukan(n text) returns text language sql as $$
  select ck_simpan_terbuang(data||jsonb_build_object('id',id))->>'status' from pengajuan where nama=n
$$;
create function pg_temp.putus(n text, keputusan text, alasan text default null, versi timestamptz default null) returns text language sql as $$
  select ck_putuskan_terbuang(jsonb_build_object('id',id,'keputusan',keputusan,'alasan',alasan,
    'diubah_pada',coalesce(versi,diubah_pada)))->>'status'
  from ck_stok_terbuang where id=pg_temp.id(n)
$$;
create function pg_temp.void(n text) returns text language sql as $$
  select ck_void_terbuang(jsonb_build_object('id',pg_temp.id(n),'alasan_void','Uji Void'))->>'status'
$$;
create function pg_temp.saldo(n text) returns numeric language sql as $$
  select saldo from ck_stok_saldo where item_id=pg_temp.item(n)
$$;
create function pg_temp.kartu(n text) returns bigint language sql as $$
  select count(*) from ck_kartu_stok where dokumen_id=pg_temp.id(n)
$$;
create function pg_temp.status(n text) returns text language sql as $$
  select status from ck_stok_terbuang where id=pg_temp.id(n)
$$;

create temp table beranda_awal as select (ck_beranda()->>'terbuang')::numeric as nilai;
select pg_temp.buat('utama',pg_temp.tgl(),jsonb_build_array(pg_temp.baris('a',2,'bungkus')));
reset role;
create temp table sebelum as
select to_jsonb(s) as saldo,(select count(*) from ck.peristiwa where item_id=s.item_id) as kejadian
from ck.stok_saldo s where item_id=pg_temp.item('a');
set local role authenticated;
select is(pg_temp.ajukan('utama'),'Menunggu persetujuan','Inventory dapat mengajukan dokumen');
select is(pg_temp.kartu('utama'),0::bigint,'Ajukan belum membuat baris kartu stok');
select is(pg_temp.saldo('a'),100::numeric,'Ajukan belum mengurangi saldo');
select is((select terbuang from ck_rekap_stok(pg_temp.tgl()-1,pg_temp.tgl()) where item_id=pg_temp.item('a')),
  0::numeric,'rekap Inventori belum menghitung pengajuan');
reset role;
select is(to_jsonb(s),x.saldo,'Ajukan mempertahankan seluruh rekaman saldo')
from ck.stok_saldo s,sebelum x where s.item_id=pg_temp.item('a');
select is((select count(*) from ck.peristiwa where item_id=pg_temp.item('a')),kejadian,'Ajukan tanpa peristiwa') from sebelum;
update ck.bahan_satuan set konversi_ke_dasar=9 where bahan_id=pg_temp.item('a') and satuan='bungkus';
set local role authenticated;
select throws_ok($$select pg_temp.putus('utama','setujui')$$,'42501','AKSES_DITOLAK','Inventory tidak bisa menyetujui lewat RPC');
select throws_ok($$select pg_temp.putus('utama','tolak','Uji')$$,'42501','AKSES_DITOLAK','Inventory tidak bisa menolak lewat RPC');
select throws_ok($$select pg_temp.void('utama')$$,'P0001','VOID_HANYA_FINAL','Menunggu tidak bisa di-Void');
select throws_ok($$select ck_hapus_terbuang_draf(jsonb_build_object('id',pg_temp.id('utama')))$$,
  'P0001','DOKUMEN_TERKUNCI','Menunggu tidak bisa dihapus');
select throws_ok($$select ck_simpan_terbuang(data||jsonb_build_object('id',id,'draf',true,'perbaiki',true))
  from pengajuan where nama='utama'$$,'P0001','DOKUMEN_TERKUNCI','Menunggu tidak bisa diubah');
select pg_temp.peran('finance');
select throws_ok($$select pg_temp.putus('utama','setujui')$$,'42501','AKSES_DITOLAK','Finance tidak bisa menyetujui lewat RPC');
select throws_ok($$select pg_temp.putus('utama','tolak','Uji')$$,'42501','AKSES_DITOLAK','Finance tidak bisa menolak lewat RPC');
select throws_ok($$select pg_temp.ajukan('utama')$$,'42501','AKSES_DITOLAK','Finance tidak bisa mengajukan');
select pg_temp.peran('purchasing');
select is((ck_beranda()->>'terbuang')::numeric,nilai,'Beranda belum menghitung Menunggu') from beranda_awal;
select throws_ok($$select ck_putuskan_terbuang(jsonb_build_object('id',pg_temp.id('utama'),'keputusan','setujui'))$$,
  'P0001','Status dokumen berubah. Muat ulang.','RPC keputusan wajib menerima versi dokumen');
select is(pg_temp.putus('utama','setujui'),'Disetujui','Purchasing berwenang menyetujui');
select is(pg_temp.saldo('a'),90::numeric,'Setujui memakai konversi 5 yang tersimpan saat Ajukan');
select is(pg_temp.kartu('utama'),1::bigint,'Setujui membuat satu baris kartu stok');
select results_eq($$select tanggal,perubahan::numeric from ck_kartu_stok where dokumen_id=pg_temp.id('utama')$$,
  $$select pg_temp.tgl(),-10::numeric$$,'pengurangan bertanggal dokumen');
select is((select terbuang from ck_rekap_stok(pg_temp.tgl()-1,pg_temp.tgl()) where item_id=pg_temp.item('a')),
  10::numeric,'rekap Inventori menghitung pengurangan setelah Setujui');
select throws_ok($$select pg_temp.putus('utama','setujui')$$,'P0001','Status dokumen berubah. Muat ulang.','Setujui kedua tidak mengulang mutasi');
select is(pg_temp.kartu('utama'),1::bigint,'pengiriman ulang tidak menambah kartu stok');

select pg_temp.peran('owner');
select is((ck_beranda()->>'terbuang')::numeric-nilai,40::numeric,'Beranda memasukkan nilai Disetujui') from beranda_awal;
select is(pg_temp.void('utama'),'Void','Void dokumen Disetujui');
select is(pg_temp.saldo('a'),100::numeric,'Void mengembalikan saldo');
select is(pg_temp.kartu('utama'),2::bigint,'Void menambah satu baris pembalik');
select pg_temp.buat('kedua',pg_temp.tgl()-2,jsonb_build_array(pg_temp.baris('a',20),pg_temp.baris('b',90)));
select is(pg_temp.ajukan('kedua'),'Menunggu persetujuan','dua barang cukup saat diajukan');
create temp table versi_kedua as select diubah_pada from ck_stok_terbuang where id=pg_temp.id('kedua');
select pg_temp.buat('habiskan',pg_temp.tgl()-1,jsonb_build_array(pg_temp.baris('b',80)));
select pg_temp.ajukan('habiskan');
select is(pg_temp.putus('habiskan','setujui'),'Disetujui','Owner boleh menyetujui pengajuan sendiri');
select throws_ok($$select pg_temp.putus('kedua','setujui')$$,'P0001','STOK_MINUS','Setujui memeriksa ulang minus sesudah tanggal dokumen');
select is(pg_temp.kartu('kedua'),0::bigint,'gagal satu barang tidak mencatat pergerakan barang lain');
select is(pg_temp.saldo('a'),100::numeric,'barang yang cukup tetap utuh saat barang lain kurang');
select is(pg_temp.saldo('b'),20::numeric,'barang kurang juga tetap utuh');
select is(pg_temp.status('kedua'),'Menunggu persetujuan','dokumen tetap Menunggu setelah gagal');
select pg_temp.buat('mundur',pg_temp.tgl()-3,jsonb_build_array(pg_temp.baris('b',30)));
select throws_ok($$select pg_temp.ajukan('mundur')$$,'P0001','STOK_MINUS','Ajukan menolak minus pada tanggal sesudah dokumen');
select is(pg_temp.status('mundur'),'Draf','Ajukan yang ditolak mesin tidak mengubah draf');
select is(pg_temp.kartu('mundur'),0::bigint,'Ajukan minus tidak membuat kartu stok');

select pg_temp.peran('manager');
select throws_ok($$select pg_temp.putus('kedua','tolak',E' \t\n ')$$,'P0001','Isi alasan penolakan.','alasan spasi dan baris kosong ditolak');
select is(pg_temp.putus('kedua','tolak',' Jumlah perlu dikoreksi '),'Ditolak','Manager boleh menolak');
select is(pg_temp.kartu('kedua'),0::bigint,'Tolak belum membuat kartu stok');
select is(pg_temp.saldo('a'),100::numeric,'Tolak mempertahankan saldo');
select is((select catatan from ck_riwayat_status where dokumen_id=pg_temp.id('kedua') and status='Ditolak'),
  'Jumlah perlu dikoreksi','alasan ditulis di riwayat');
select throws_ok($$select pg_temp.void('kedua')$$,'P0001','VOID_HANYA_FINAL','Ditolak tidak bisa di-Void');
select throws_ok($$select ck_hapus_terbuang_draf(jsonb_build_object('id',pg_temp.id('kedua')))$$,
  'P0001','DOKUMEN_TERKUNCI','Ditolak tidak bisa dihapus langsung');
select throws_ok($$select ck_simpan_terbuang(data||jsonb_build_object('id',id,'draf',true))
  from pengajuan where nama='kedua'$$,'P0001','DOKUMEN_TERKUNCI','Ditolak harus lewat Perbaiki');
select pg_temp.peran('inventory');
create temp table foto_lama as select id,foto_path from ck_stok_terbuang_baris where terbuang_id=pg_temp.id('kedua');
update pengajuan set data=jsonb_set(data,'{baris,1,qty}','10') where nama='kedua';
select is(ck_simpan_terbuang(data||jsonb_build_object('id',id,'draf',true,'perbaiki',true))->>'status','Draf',
  'Perbaiki menyimpan sebagai Draf') from pengajuan where nama='kedua';
select results_eq($$select id,foto_path from ck_stok_terbuang_baris where terbuang_id=pg_temp.id('kedua') order by id$$,
  $$select id,foto_path from foto_lama order by id$$,'Perbaiki mempertahankan ID baris dan foto');
select throws_ok($$select ck_hapus_terbuang_draf(jsonb_build_object('id',pg_temp.id('kedua')))$$,
  'P0001','Draf pernah ditolak. Riwayat penolakan harus disimpan.','Draf hasil Perbaiki tetap dilindungi dari Hapus');
select is(pg_temp.ajukan('kedua'),'Menunggu persetujuan','dokumen hasil perbaikan dapat diajukan kembali');
select isnt(d.diubah_pada,v.diubah_pada,'Ajukan ulang mendapat versi baru meski masih dalam transaksi yang sama')
from ck_stok_terbuang d,versi_kedua v where d.id=pg_temp.id('kedua');
select pg_temp.peran('manager');
select throws_ok($$select pg_temp.putus('kedua','setujui',null,diubah_pada) from versi_kedua$$,
  'P0001','Status dokumen berubah. Muat ulang.','Setujui versi lama ditolak setelah Ajukan ulang');
select throws_ok($$select pg_temp.putus('kedua','tolak','Alasan dari versi lama',diubah_pada) from versi_kedua$$,
  'P0001','Status dokumen berubah. Muat ulang.','Tolak versi lama ditolak setelah Ajukan ulang');
select is(pg_temp.kartu('kedua'),0::bigint,'Keputusan basi tidak mengubah kartu stok');
select is(pg_temp.status('kedua'),'Menunggu persetujuan','Keputusan basi tidak mengubah status');
select pg_temp.peran('inventory');
select is((select catatan from ck_riwayat_status where dokumen_id=pg_temp.id('kedua') and status='Ditolak'),
  'Jumlah perlu dikoreksi','riwayat penolakan tetap ada setelah ajukan ulang');

select pg_temp.buat('telat',pg_temp.tgl()-2,jsonb_build_array(pg_temp.baris('telat',30)));
select pg_temp.ajukan('telat');
select pg_temp.opname('telat',60,pg_temp.tgl()-1);
select pg_temp.buat('nonaktif',pg_temp.tgl()-2,jsonb_build_array(pg_temp.baris('nonaktif',10)));
select pg_temp.ajukan('nonaktif');
reset role;
update ck.bahan set status='nonaktif' where id=pg_temp.item('nonaktif');
set local role authenticated;
select pg_temp.peran('manager');
select is(pg_temp.putus('telat','setujui'),'Disetujui','Manager dapat menyetujui dokumen setelah opname');
select is(pg_temp.saldo('telat'),60::numeric,'Telat Input mempertahankan saldo patokan');
select results_eq($$select tanggal,kolom_daftar,perubahan::numeric from ck_kartu_stok
  where dokumen_id=pg_temp.id('telat') order by tanggal$$,
  $$values (pg_temp.tgl()-2,'Terbuang'::text,-30::numeric),(pg_temp.tgl()-1,'Telat Input'::text,30::numeric)$$,
  'persetujuan menerbitkan Terbuang dan penyesuaian Telat Input bertanggal benar');
select ok(ck_beranda()->'telat' @> jsonb_build_array(jsonb_build_object('id',pg_temp.id('telat'))),
  'rincian Telat Input di Beranda memuat dokumen Disetujui');
select throws_ok($$select pg_temp.putus('nonaktif','setujui')$$,'P0001',
  'Barang Uji P132 nonaktif sudah tidak aktif. Tolak dokumen agar bisa diperbaiki.','Setujui menolak barang yang dinonaktifkan');
select is(pg_temp.putus('nonaktif','tolak','Barang dinonaktifkan'),'Ditolak','Barang nonaktif tetap bisa ditolak');
select is(pg_temp.kartu('nonaktif'),0::bigint,'barang nonaktif tidak menimbulkan pergerakan');

-- Bentuk dokumen warisan seperti keadaan sebelum P132, dengan peristiwa yang sudah ada.
reset role;
update ck.stok_terbuang set status='Tersimpan' where id=pg_temp.id('habiskan');
set local role authenticated;
select is(pg_temp.void('habiskan'),'Void','dokumen manual Tersimpan warisan masih bisa di-Void');
select is(pg_temp.saldo('b'),100::numeric,'Void warisan mengembalikan saldo');
-- Bahan terhapus warisan yang masih bersaldo setelah Void Faktur memakai penyesuaian internal.
select pg_temp.peran('owner');
create temp table faktur_uji as
select ck_simpan_supplier('{"nama":"Pemasok P132 Uji","telepon":"uji"}') supplier,
  auth.uid()::text||'/'||gen_random_uuid()||'.jpg' foto, null::uuid id;
reset role;
insert into storage.objects(bucket_id,name) select 'ck-nota',foto from faktur_uji;
set local role authenticated;
update faktur_uji set id=(ck_simpan_faktur(jsonb_build_object(
  'tanggal',pg_temp.tgl()-1,'supplier_id',supplier,'foto_nota',jsonb_build_array(foto),
  'baris',jsonb_build_array(jsonb_build_object('bahan_id',pg_temp.item('faktur'),'satuan','g','qty',20,'harga_satuan',4))
))->>'id')::uuid;
select is(pg_temp.saldo('faktur'),120::numeric,'Faktur uji menambah 20 sebelum Void');
reset role;
update ck.bahan set dihapus_pada=now() where id=pg_temp.item('faktur');
set local role authenticated;
select is(ck_void_faktur(jsonb_build_object('id',id,'alasan_void','Uji Void Faktur'))->>'status','Void',
  'Void Faktur tetap dapat memanggil penyesuaian internal') from faktur_uji;
insert into pengajuan
select 'dari-faktur',d.id,'{}'::jsonb from ck_stok_terbuang d
join ck_stok_terbuang_baris b on b.terbuang_id=d.id
where d.otomatis_sistem and b.item_id=pg_temp.item('faktur');
select is(pg_temp.status('dari-faktur'),'Tersimpan','dokumen otomatis Void Faktur langsung Tersimpan');
select is(pg_temp.saldo('faktur'),0::numeric,'Void Faktur membalik 20 dan penyesuaian otomatis membuang sisa 100');
select is(pg_temp.kartu('dari-faktur'),1::bigint,'dokumen otomatis langsung mencatat kartu stok');
select throws_ok($$select pg_temp.void('dari-faktur')$$,'P0001',
  'Stok Terbuang penyesuaian Void Faktur tidak bisa di-Void langsung.','RPC memblokir Void langsung dengan asal dokumen');
select * from finish();
rollback;
