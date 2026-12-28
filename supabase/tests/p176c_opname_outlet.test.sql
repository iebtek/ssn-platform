begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();

create function pg_temp.id(n text) returns uuid language sql immutable as $$
  select md5('p176c-' || n)::uuid
$$;
create function pg_temp.alamat(n text) returns text language sql immutable as $$
  select 'p176c-' || n || chr(64) || 'example.invalid'
$$;
create function pg_temp.login(n text) returns void language sql as $$
  select set_config('request.jwt.claim.sub',pg_temp.id(n)::text,true)
$$;
create function pg_temp.tgl(jarak integer) returns date language sql stable as $$
  select (now() at time zone 'Asia/Jakarta')::date + jarak
$$;
create function pg_temp.baris(n numeric, pak numeric default null) returns jsonb language sql as $$
  select jsonb_build_array(jsonb_build_object(
    'bahan_id',pg_temp.id('bahan'),'satuan',jsonb_build_array(
      jsonb_build_object('id',pg_temp.id('gram'),'nama','gram','faktor',1,'jumlah',n),
      jsonb_build_object('id',pg_temp.id('pak'),'nama','pak','faktor',500,'jumlah',pak)
    )
  ))
$$;
create function pg_temp.isian(token text, tujuan text, tanggal date, baris jsonb, final boolean)
returns jsonb language sql as $$
  select jsonb_build_object('permintaan',pg_temp.id(token),'outlet_id',tujuan,'tanggal',tanggal,
    'baris',baris,'final',final,'catatan','Hitungan uji')
$$;
create function pg_temp.aksi(dok uuid, token text, versi integer) returns jsonb language sql as $$
  select jsonb_build_object('id',dok,'permintaan',pg_temp.id(token),'revisi',versi,'alasan','Koreksi uji')
$$;

insert into public.undangan(alamat,peran)
select pg_temp.alamat(n),p::public.peran
from (values ('owner','owner'),('crew','crew'),('finance','finance'),('hrd','hrd')) v(n,p);
insert into auth.users(id,email,raw_app_meta_data)
select pg_temp.id(n),pg_temp.alamat(n),'{"provider":"google"}'::jsonb
from unnest(array['owner','crew','finance','hrd']) n;

insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web,wajib_absen,tanggal_tercatat)
values ('P176C-CREW',pg_temp.id('crew'),'02','Crew Uji','Kasir',true,true,pg_temp.tgl(-10));

insert into ck.bahan(id,sku,nama,status,bisa_dijual)
values (pg_temp.id('bahan-ck'),'P176C-CK','Bahan Tertaut Uji','aktif',true);
insert into ck.stok_saldo(jenis_item,item_id,saldo,harga_modal)
values ('bahan',pg_temp.id('bahan-ck'),200,10);
insert into ck.kartu_stok(jenis_item,item_id,tanggal,jenis_mutasi,kolom_daftar,perubahan,stok_setelah,
  jenis_dokumen,dokumen_id,posisi_id,dibuat_oleh)
values ('bahan',pg_temp.id('bahan-ck'),pg_temp.tgl(-1),'Awal','Awal',200,200,
  'Opname',pg_temp.id('awal-ck'),pg_temp.id('awal-ck'),pg_temp.id('owner'));

insert into outlet.bahan(id,sku,nama,monitor,tautan_ck_jenis,tautan_ck_item_id,frekuensi_opname)
values (pg_temp.id('bahan'),'P176C-UJI','Bahan Uji',true,'bahan',pg_temp.id('bahan-ck'),
  '{"setiap":1,"periode":"hari","hari":[],"urutan":"pertama","tanggal":1,"bulanan":"tanggal"}');
insert into outlet.bahan_satuan(id,bahan_id,urutan,satuan,konversi_ke_dasar)
values (pg_temp.id('gram'),pg_temp.id('bahan'),1,'gram',1),
  (pg_temp.id('pak'),pg_temp.id('bahan'),2,'pak',500);
insert into outlet.bahan_outlet(bahan_id,outlet_id)
select pg_temp.id('bahan'),id from hrd.outlet where id in ('01','02');
insert into outlet.stok_saldo(bahan_id,outlet_id)
select pg_temp.id('bahan'),id from hrd.outlet where id in ('01','02');
create temp table ck_sebelum as select
  (select count(*) from ck.kartu_stok) as kartu,
  (select md5(coalesce(jsonb_agg(to_jsonb(s) order by s.jenis_item,s.item_id)::text,'')) from ck.stok_saldo s) as saldo;

select ok(not has_table_privilege('authenticated','outlet.stok_opname','SELECT')
  and not has_function_privilege('anon','public.outlet_detail_opname(jsonb)','EXECUTE'), 'Akses langsung tabel dan anon ditolak');

set local role authenticated;
select pg_temp.login('crew');
select throws_ok($$select public.outlet_opsi_opname('{"outlet_id":"01"}')$$,
  '42501','AKSES_DITOLAK','Crew tidak bisa membaca opsi outlet lain');
select throws_ok($$select public.outlet_simpan_opname(pg_temp.isian('salah-outlet','01',pg_temp.tgl(0),'[]',false))$$,
  '42501','AKSES_DITOLAK','Crew tidak bisa menyimpan untuk outlet lain');
select throws_ok($$select public.outlet_simpan_opname(pg_temp.isian('kosong','02',pg_temp.tgl(0),pg_temp.baris(null),true))$$,
  'P0001','Isi hitungan minimal satu barang, termasuk jika hasilnya 0.','Final kosong ditolak');

select (public.outlet_simpan_opname(pg_temp.isian('draf','02',pg_temp.tgl(0),pg_temp.baris(null),false))->>'id') as draf \gset
select is(public.outlet_simpan_opname(pg_temp.isian('draf','02',pg_temp.tgl(0),pg_temp.baris(null),false))->>'id',
  :'draf','Permintaan berulang memakai dokumen sama');
select is(public.outlet_detail_opname(jsonb_build_object('id',:'draf'))#>>'{baris,0,fisik}',null,
  'Isian kosong Draf tetap kosong');
select ok(not (public.outlet_detail_opname(jsonb_build_object('id',:'draf'))#>'{baris,0}' ?| array[
  'stok_sistem','selisih_hitung','telat_input','total','rujukan_telat','awal'
]),'Draf Crew tidak memuat angka turunan');
select ok(not (select o ?| array['stok_sistem','awal'] from jsonb_array_elements(public.outlet_opsi_opname(
  jsonb_build_object('outlet_id','02','tanggal',pg_temp.tgl(0))
)) o where o->>'id'=pg_temp.id('bahan')::text),'Opsi hitung Crew tidak memuat saldo');
select ok((select o ? 'saldo_akhir' from jsonb_array_elements(public.outlet_rekap_stok()) o
  where o->>'bahan_id'=pg_temp.id('bahan')::text),'Saldo tetap tersedia di Inventori Stok Crew');

select pg_temp.login('owner');
select (public.outlet_simpan_opname(pg_temp.isian('awal-draf-finance','01',pg_temp.tgl(0),pg_temp.baris(20),false))->>'id') as awal_draf \gset
select pg_temp.login('finance');
select ok(public.outlet_detail_opname(jsonb_build_object('id',:'awal_draf'))#>'{baris,0}'
  @> '{"awal":true,"fisik":20,"stok_sistem":null,"selisih_hitung":null}'::jsonb,
  'Finance melihat Awal dan fisik 20 di Draf pertama tanpa stok sistem atau selisih palsu');
select ok((select o @> '{"awal":true}' and not (o ? 'stok_sistem')
  from jsonb_array_elements(public.outlet_opsi_opname(jsonb_build_object('outlet_id','01','tanggal',pg_temp.tgl(0)))) o
  where o->>'id'=pg_temp.id('bahan')::text),'Opsi hitung menandai pasangan tanpa kartu sebagai Awal');
select throws_ok(format('select public.outlet_detail_opname(jsonb_build_object(''id'',%L,''cetak'',true))',:'draf'),
  '42501','CETAK_TIDAK_TERSEDIA','Draf tidak dapat dicetak Finance');
select throws_ok($$select public.outlet_simpan_opname(pg_temp.isian('finance','02',pg_temp.tgl(0),'[]',false))$$,
  '42501','AKSES_DITOLAK','Finance tidak dapat menyimpan Draf');
select pg_temp.login('hrd');
select throws_ok($$select public.outlet_daftar_opname()$$,'42501','AKSES_DITOLAK','HRD tidak dapat membaca daftar');

select pg_temp.login('owner');
select throws_ok($$select public.outlet_hapus_bahan(jsonb_build_object('id',pg_temp.id('bahan')))$$,
  'P0001','MASIH_DIPAKAI','Baris kosong pada Draf menahan hapus Bahan Baku');
select throws_ok(format('select public.outlet_simpan_opname(pg_temp.isian(''usang'',''02'',pg_temp.tgl(0),pg_temp.baris(0),true) || pg_temp.aksi(%L,''usang'',0))',:'draf'),
  'P0001','Opname sudah berubah. Muat ulang detail.','Revisi usang ditolak');

set local role postgres;
select is((select count(*) from outlet.kartu_stok where bahan_id=pg_temp.id('bahan')),0::bigint,'Draf tidak menambah kartu stok');
insert into hrd.outlet(id,nama) values ('96','Outlet Dokumen Uji');
select ok(not hrd.outlet_dipakai('96'),'Outlet sintetis semula belum dirujuk');
select public.outlet_simpan_opname(pg_temp.isian('outlet-terpakai','96',pg_temp.tgl(0),'[]',false));
select ok(hrd.outlet_dipakai('96'),'Draf Opname saja cukup untuk menahan hapus Outlet');
update outlet.bahan_satuan set konversi_ke_dasar=600 where id=pg_temp.id('pak');
select throws_ok(format('select public.outlet_simpan_opname(pg_temp.isian(''satuan'',''02'',pg_temp.tgl(0),pg_temp.baris(0,1),true) || pg_temp.aksi(%L,''satuan'',1))',:'draf'),
  'P0001','Satuan Bahan Uji sudah berubah. Muat ulang dan periksa jumlahnya.','Faktor Draf usang menahan Final');
update outlet.bahan_satuan set konversi_ke_dasar=500 where id=pg_temp.id('pak');
select is((select revisi from outlet.stok_opname where id=:'draf'::uuid),1,'Final gagal tidak mengubah revisi');
update hrd.outlet set ditutup = true where id = '02';
set local role authenticated;
select pg_temp.login('crew');
select throws_ok($$select public.outlet_simpan_opname(pg_temp.isian('tutup','02',pg_temp.tgl(0),'[]',false))$$,
  'P0001','Outlet tidak tersedia atau sudah Tutup.','Outlet Tutup menolak dokumen baru');
select lives_ok(format('select public.outlet_simpan_opname(pg_temp.isian(''final'',''02'',pg_temp.tgl(0),pg_temp.baris(0,1),true) || pg_temp.aksi(%L,''final'',1))',:'draf'),
  'Draf lama boleh difinalkan di outlet Tutup, termasuk jumlah nol dan satuan pak');
select is(public.outlet_detail_opname(jsonb_build_object('id',:'draf','cetak',true))#>>'{baris,0,fisik}',
  '500','Final dapat dicetak Crew dan fisik dikonversi ke gram');
reset role;
select results_eq($$select kolom_daftar,perubahan from outlet.kartu_stok where bahan_id=pg_temp.id('bahan')$$,
  $$values ('Awal'::text,500::numeric)$$,'Hitungan pertama masuk Awal satu kali');
select is((select harga_modal from outlet.stok_saldo where outlet_id='02' and bahan_id=pg_temp.id('bahan')),null,
  'Opname Final boleh selesai tanpa harga');
select is((select saldo from outlet.stok_saldo where outlet_id='01' and bahan_id=pg_temp.id('bahan')),0::numeric,
  'Outlet lain tidak berubah');

select pg_temp.login('owner');
select lives_ok($$select outlet.terapkan_gerakan_stok('02',pg_temp.id('bahan'),pg_temp.tgl(-1),'Faktur',
  'FP-UJI',pg_temp.id('faktur'),100,'Faktur',pg_temp.id('faktur'),false,null)$$,
  'Penerimaan bertanggal mundur masuk buku meski sesudah simpan Awal');
select is((select saldo from outlet.stok_saldo where outlet_id='02' and bahan_id=pg_temp.id('bahan')),600::numeric,
  'Awal 500 dan penerimaan bertanggal mundur 100 menghasilkan saldo 600');
select ok(not exists(select from outlet.kartu_stok where dokumen_id=pg_temp.id('faktur') and kolom_daftar='Telat Input'),
  'Awal tidak membuat penyeimbang Telat Input');
select throws_ok($$select outlet.terapkan_gerakan_stok('02',pg_temp.id('bahan'),pg_temp.tgl(-2),'Kirim Mutasi',
  'KM-UJI',pg_temp.id('mutasi'),-1,'Kirim Mutasi',pg_temp.id('mutasi'),false,null)$$,
  'P0001','Stok Bahan Uji tidak cukup pada tanggal dokumen atau sesudahnya.','Pengeluaran sebelum ada stok ditolak');
select is((public.outlet_detail_opname(jsonb_build_object('id',:'draf'))#>>'{baris,0,total}')::numeric,0::numeric,
  'Angka Awal dilaporkan terpisah dari penyesuaian');

update hrd.outlet set ditutup = false where id = '02';
select (public.outlet_simpan_opname(pg_temp.isian('kedua','02',pg_temp.tgl(0),pg_temp.baris(650),true))->>'id') as kedua \gset
select (public.outlet_simpan_opname(pg_temp.isian('ketiga','02',pg_temp.tgl(0),pg_temp.baris(700),true))->>'id') as ketiga \gset
select lives_ok($$select outlet.terapkan_gerakan_stok('02',pg_temp.id('bahan'),pg_temp.tgl(-1),'Faktur',
  'FP-UJI-2',pg_temp.id('faktur2'),30,'Faktur',pg_temp.id('faktur2'),false,null)$$,
  'Penerimaan lama memakai Selisih Hitung sah pertama');
select is((select perubahan from outlet.kartu_stok where dokumen_id=pg_temp.id('faktur2') and posisi_id=:'kedua'::uuid),
  -30::numeric,'Telat Input membedakan pemicu dan posisi Selisih Hitung');
select is((public.outlet_detail_opname(jsonb_build_object('id',:'kedua'))#>>'{baris,0,total}')::numeric,20::numeric,
  'Total Selisih Hitung 50 dan Telat Input minus 30 menjadi 20');
update hrd.outlet set ditutup = true where id = '02';
select lives_ok(format('select public.outlet_void_opname(pg_temp.aksi(%L,''void-awal'',2))',:'draf'),
  'Void dokumen Awal di outlet Tutup tetap memakai posisi asal');
select lives_ok(format('select public.outlet_void_opname(pg_temp.aksi(%L,''void-kedua'',1))',:'kedua'),
  'Void Selisih Hitung memakai patokan penerus pada tanggal yang sama');
select is((select saldo from outlet.stok_saldo where outlet_id='02' and bahan_id=pg_temp.id('bahan')),700::numeric,
  'Patokan penerus mempertahankan hitungan fisiknya');
select is((select sum(perubahan) from outlet.kartu_stok
  where dokumen_id=pg_temp.id('faktur2') and posisi_id=:'kedua'::uuid),0::numeric,'Penyeimbang lama dinetralkan');
select is((select sum(perubahan) from outlet.kartu_stok
  where dokumen_id=pg_temp.id('faktur2') and posisi_id=:'ketiga'::uuid),-30::numeric,'Penyeimbang dipindah ke patokan penerus');
select throws_ok(format('select public.outlet_detail_opname(jsonb_build_object(''id'',%L,''cetak'',true))',:'draf'),
  '42501','CETAK_TIDAK_TERSEDIA','Void tidak dapat dicetak');
select lives_ok(format('select public.outlet_void_opname(pg_temp.aksi(%L,''void-akhir'',1))',:'ketiga'),
  'Void tanpa patokan penerus menyisakan penerimaan');
update hrd.outlet set ditutup = false where id = '02';
select is((select saldo from outlet.stok_saldo where outlet_id='02' and bahan_id=pg_temp.id('bahan')),130::numeric,
  'Saldo tanpa patokan kembali ke dua penerimaan efektif');
select is((select terakhir_opname from outlet.stok_saldo where outlet_id='02' and bahan_id=pg_temp.id('bahan')),null,
  'Void patokan terakhir mengosongkan terakhir opname');
select is((select v->>'nomor_dokumen' from jsonb_array_elements(public.outlet_detail_stok(
  jsonb_build_object('bahan_id',pg_temp.id('bahan'),'outlet_id','02')
)->'kartu_stok') v where v->>'dokumen_id'=:'draf' and v->>'jenis_mutasi'='Void Opname'),
  public.outlet_detail_opname(jsonb_build_object('id',:'draf'))->>'nomor','Pembalikan membawa nomor Opname asal');

create function pg_temp.ubah_bahan(modal numeric, jadwal jsonb) returns jsonb language sql as $$
  select public.outlet_simpan_bahan(jsonb_build_object(
    'id',pg_temp.id('bahan'),'sku','P176C-UJI','nama','Bahan Uji','monitor',true,
    'satuan',jsonb_build_array(
      jsonb_build_object('id',pg_temp.id('gram'),'satuan','gram','konversi_ke_dasar',1),
      jsonb_build_object('id',pg_temp.id('pak'),'satuan','pak','konversi_ke_dasar',500)
    ),
    'outlet',jsonb_build_array(jsonb_build_object('outlet_id','02','berlaku',true,'harga_modal_awal',modal)),
    'frekuensi_opname',jadwal
  ))
$$;
select throws_ok($$select pg_temp.ubah_bahan(0,'{"periode":"salah"}')$$,
  '22023','JADWAL_OPNAME_TIDAK_SAH','Bentuk jadwal tidak sah ditolak');
select lives_ok($$select pg_temp.ubah_bahan(0,null)$$,'Harga 0 boleh diisi sesudah opname');
select results_eq($$select sebelum,sesudah from outlet.riwayat_modal_awal where bahan_id=pg_temp.id('bahan') and outlet_id='02'$$,
  $$values (null::numeric,0::numeric)$$,'Audit membedakan harga kosong dan nol');
select results_eq($$select saldo,harga_modal from outlet.stok_saldo where bahan_id=pg_temp.id('bahan') and outlet_id='02'$$,
  $$values (130::numeric,0::numeric)$$,'Harga awal hanya mengubah modal, tanpa mengubah saldo kuantitas');
select lives_ok($$select outlet.tandai_penerimaan_modal(pg_temp.id('bahan'),'02','Faktur',pg_temp.id('faktur'))$$,
  'Kontrak D/G menandai penerimaan saat nilai modal ditetapkan');
select throws_ok($$select pg_temp.ubah_bahan(1,null)$$,
  'P0001','Harga modal awal outlet 02 sudah terkunci oleh penerimaan.','Harga awal terkunci hanya setelah penanda nilai');
select ok((select (o->>'modal_awal_terkunci')::boolean
  from jsonb_array_elements(public.outlet_daftar_bahan()) b,
    lateral jsonb_array_elements(b->'outlet') o
  where b->>'id'=pg_temp.id('bahan')::text and o->>'outlet_id'='02'),'Daftar bahan mengembalikan status kunci yang eksplisit');

select (public.outlet_simpan_opname(pg_temp.isian('nol','02',pg_temp.tgl(0),pg_temp.baris(0),true))->>'id') as nol \gset
select is((select fisik from outlet.stok_opname_baris where opname_id=:'nol'::uuid),0::numeric,
  'Final menerima baris dengan hasil fisik nol');
update outlet.bahan_outlet set berlaku=false where bahan_id=pg_temp.id('bahan') and outlet_id='02';
select throws_ok(format('select public.outlet_void_opname(pg_temp.aksi(%L,''void-nol'',1))',:'nol'),
  'P0001',(select 'Void akan memunculkan stok Bahan Uji di ' || nama || '. Aktifkan kembali bahan untuk outlet tersebut.'
    from hrd.outlet where id='02'),
  'Void ditolak bila memunculkan kembali stok di outlet yang sudah dilepas');
select is((select status from outlet.stok_opname where id=:'nol'::uuid),'Tersimpan','Void gagal tidak mengubah dokumen');
update outlet.bahan_outlet set berlaku=true where bahan_id=pg_temp.id('bahan') and outlet_id='02';
select (public.outlet_simpan_opname(pg_temp.isian('hapus','01',pg_temp.tgl(0),pg_temp.baris(null),false))->>'id') as hapus \gset
select lives_ok(format('select public.outlet_hapus_opname(pg_temp.aksi(%L,''hapus-draf'',1))',:'hapus'),'Hapus Draf berhasil');
select lives_ok(format('select public.outlet_hapus_opname(pg_temp.aksi(%L,''hapus-draf'',1))',:'hapus'),'Ulang Hapus Draf aman');
select ok(not exists(select from outlet.stok_opname where id=:'hapus'::uuid),'Draf yang dihapus tidak tersedia');

reset role;
select pg_temp.login('owner');
-- Contoh Owner: Faktur dicatat sesudah Opname, dengan tanggal efektif sebelum Awal.
select lives_ok($$select public.outlet_simpan_opname(
  pg_temp.isian('contoh-awal','01',date '2026-01-10',pg_temp.baris(20),true)
)$$,'Contoh Owner: opname pertama tanggal 10 Jan berjumlah 20');
select results_eq(
  $$select kolom_daftar,perubahan from outlet.kartu_stok where outlet_id='01' and bahan_id=pg_temp.id('bahan')$$,
  $$values ('Awal'::text,20::numeric)$$,'Hitungan pertama dicatat sebagai Awal 20');
select lives_ok($$select outlet.terapkan_gerakan_stok('01',pg_temp.id('bahan'),date '2026-01-08','Faktur',
  'FP-CONTOH-OWNER',pg_temp.id('faktur-contoh'),5,'Faktur',pg_temp.id('faktur-contoh'),false,null)$$,
  'Contoh Owner: Faktur 5 bertanggal 8 Jan dicatat sesudah Opname');
select is((select saldo from outlet.stok_saldo where outlet_id='01' and bahan_id=pg_temp.id('bahan')),25::numeric,
  'Contoh Owner: saldo sesudah Awal 20 dan Faktur mundur 5 menjadi 25');
select is(public.outlet_detail_opname(jsonb_build_object('id',:'awal_draf'))#>'{baris,0}'->>'awal',
  'false','Sesudah ada kartu stok, Draf yang sama bukan lagi Awal');
select ok(not exists(select from outlet.kartu_stok
  where outlet_id='01' and bahan_id=pg_temp.id('bahan') and kolom_daftar='Telat Input'),
  'Awal 10 Jan tidak menjadi posisi penyeimbang Faktur 8 Jan');
select a.opname_id as contoh_awal from outlet.aksi_stok_opname a
where a.pelaku=pg_temp.id('owner') and a.permintaan=pg_temp.id('contoh-awal') \gset
select lives_ok($$select outlet.terapkan_gerakan_stok('01',pg_temp.id('bahan'),date '2026-01-12','Terbuang',
  'TB-CONTOH',pg_temp.id('terbuang-contoh'),-23,'Terbuang',pg_temp.id('terbuang-contoh'),false,null)$$,
  'Pengeluaran 23 menyisakan saldo 2 dari stok 25');
select throws_ok(format('select public.outlet_void_opname(pg_temp.aksi(%L,''void-minus'',1))',:'contoh_awal'),
  'P0001','Stok Bahan Uji tidak cukup pada tanggal dokumen atau sesudahnya.',
  'Void Opname ditolak jika pengeluaran berikutnya akan membuat stok minus');
select results_eq(
  format('select status,revisi from outlet.stok_opname where id=%L',:'contoh_awal'),
  $$values ('Tersimpan'::text,1)$$,'Void minus tidak mengubah status atau revisi dokumen');
select is((select saldo from outlet.stok_saldo where outlet_id='01' and bahan_id=pg_temp.id('bahan')),2::numeric,
  'Void minus tidak mengubah saldo');
select ok(not exists(select from outlet.kartu_stok where posisi_id=:'contoh_awal'::uuid and jenis_mutasi='Void Opname'),
  'Void minus tidak meninggalkan baris pembalik');

select outlet.terapkan_gerakan_stok('01',pg_temp.id('bahan'),date '2026-01-20','Faktur',
  'FP-BATAS',pg_temp.id('faktur-batas'),999999999999995,'Faktur',pg_temp.id('faktur-batas'),false,null);
select throws_ok($$select public.outlet_simpan_opname(
  pg_temp.isian('jumlah-melebihi-batas','01',date '2026-01-14',pg_temp.baris(5),true)
)$$,'P0001','Jumlah barang di luar batas pencatatan stok.',
  'Saldo di luar batas mendapat pesan batas jumlah');

alter table outlet.stok_opname add constraint p176c_catatan_uji check (catatan is distinct from 'Hitungan uji') not valid;
select throws_ok($$select public.outlet_simpan_opname(
  pg_temp.isian('cek-lain','01',pg_temp.tgl(0),'[]',false)
)$$,'23514','new row for relation "stok_opname" violates check constraint "p176c_catatan_uji"',
  'Kegagalan constraint selain batas jumlah diteruskan');
alter table outlet.stok_opname drop constraint p176c_catatan_uji;

select lives_ok($$select outlet.terapkan_gerakan_stok('02',pg_temp.id('bahan'),pg_temp.tgl(1),'Faktur',
  'FP-DRAF-KARTU',pg_temp.id('faktur-draf-kartu'),100,'Faktur',pg_temp.id('faktur-draf-kartu'),false,null)$$,
  'Pasangan outlet 02 sudah memiliki kartu stok');
set local role authenticated;
select pg_temp.login('owner');
select (public.outlet_simpan_opname(pg_temp.isian('draf-kartu','02',pg_temp.tgl(1),pg_temp.baris(150),false))->>'id') as draf_kartu \gset
select pg_temp.login('finance');
select ok(public.outlet_detail_opname(jsonb_build_object('id',:'draf_kartu'))#>'{baris,0}'
  @> '{"awal":false,"fisik":150,"stok_sistem":100,"selisih_hitung":50}'::jsonb,
  'Finance melihat stok sistem 100 dan selisih 50 pada Draf dengan kartu stok');
select ok((select o @> '{"awal":false,"stok_sistem":100}'
  from jsonb_array_elements(public.outlet_opsi_opname(jsonb_build_object('outlet_id','02','tanggal',pg_temp.tgl(1)))) o
  where o->>'id'=pg_temp.id('bahan')::text),
  'Opsi Finance melihat stok sistem pasangan yang sudah memiliki kartu');
select pg_temp.login('crew');
select ok(not (public.outlet_detail_opname(jsonb_build_object('id',:'draf_kartu'))#>'{baris,0}' ?| array[
  'stok_sistem','selisih_hitung','awal']),
  'Crew tidak melihat stok sistem atau selisih pada Draf dengan kartu stok');
select ok(not (select o ?| array['stok_sistem','awal'] from jsonb_array_elements(public.outlet_opsi_opname(
  jsonb_build_object('outlet_id','02','tanggal',pg_temp.tgl(1))) ) o
  where o->>'id'=pg_temp.id('bahan')::text),
  'Opsi Crew tidak memuat stok sistem pasangan yang sudah memiliki kartu');
reset role;

select is((select count(*) from ck.kartu_stok),(select kartu from ck_sebelum),'Jumlah kartu stok CK tetap');
select is((select md5(coalesce(jsonb_agg(to_jsonb(s) order by s.jenis_item,s.item_id)::text,'')) from ck.stok_saldo s),
  (select saldo from ck_sebelum),'Saldo CK tetap');

select * from finish();
rollback;
