begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

create function pg_temp.uid(n text) returns uuid language sql immutable as $$
  select md5('p176g-koreksi-'||n)::uuid
$$;
create function pg_temp.login(n text) returns void language sql as $$
  select set_config('request.jwt.claim.sub',pg_temp.uid(n)::text,true)
$$;
create function pg_temp.hari(n int default 0) returns date language sql stable as $$
  select (statement_timestamp() at time zone 'Asia/Jakarta')::date+n
$$;
create function pg_temp.kirim(n text,qty numeric default 6) returns uuid language sql as $$
  select (public.outlet_simpan_kirim_mutasi(jsonb_build_object(
    'permintaan',pg_temp.uid(n),'asal_id','G176A','tujuan_id','G176B','tanggal',pg_temp.hari(-3),'final',true,
    'baris',jsonb_build_array(
      jsonb_build_object('bahan_id',pg_temp.uid('bahan'),'satuan_id',pg_temp.uid('pak'),'satuan','pak','konversi',2,'qty',qty),
      jsonb_build_object('bahan_id',pg_temp.uid('kosong'),'satuan_id',pg_temp.uid('unit-kosong'),'satuan','kg','konversi',1,'qty',6)
    ))) ->>'id')::uuid
$$;
create function pg_temp.muatan(n text,k uuid,b uuid,j numeric,final boolean default true,t int default -2)
returns jsonb language sql as $$
  select jsonb_build_object('permintaan',pg_temp.uid(n),'kirim_id',k,'tujuan_id','G176B',
    'tanggal',pg_temp.hari(t),'final',final,'baris',jsonb_build_array(jsonb_build_object(
      'kirim_baris_id',b,'bahan_id',pg_temp.uid('bahan'),'qty',j)))
$$;
create function pg_temp.aksi(n text,d uuid,r int,a text) returns jsonb language sql as $$
  select jsonb_build_object('permintaan',pg_temp.uid(n),'id',d,'revisi',r,'aksi',a,'alasan','Koreksi uji')
$$;
create function pg_temp.tutup(n text,k uuid,c text) returns jsonb language sql as $$
  select jsonb_build_object('permintaan',pg_temp.uid(n),'kirim_id',k,'cara',c,'alasan','Penutupan sintetis')
$$;

insert into public.undangan(alamat,peran) select 'p176g-koreksi-'||n||chr(64)||'example.invalid',p::public.peran
from (values ('owner','owner'),('manager','manager'),('purchasing','purchasing'),('crew','crew'),('crew-lain','crew'),
  ('finance','finance'),('logistik','logistik'),('inventory','inventory')) u(n,p);
insert into auth.users(id,email,raw_app_meta_data)
select pg_temp.uid(n),'p176g-koreksi-'||n||chr(64)||'example.invalid','{"provider":"google"}'
from unnest(array['owner','manager','purchasing','crew','crew-lain','finance','logistik','inventory']) n;
insert into hrd.outlet(id,nama) values ('G176A','Outlet Asal Uji'),('G176B','Outlet Tujuan Uji');
insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web,wajib_absen,tanggal_tercatat)
values ('G176-CREW',pg_temp.uid('crew'),'G176B','Crew Uji','Kasir',true,true,pg_temp.hari(-10)),
       ('G176-CREW-LAIN',pg_temp.uid('crew-lain'),'G176A','Crew Lain Uji','Kasir',true,true,pg_temp.hari(-10));

insert into outlet.bahan(id,sku,nama) values (pg_temp.uid('bahan'),'G176-MODAL','Barang Bernilai Uji'),
  (pg_temp.uid('kosong'),'G176-KOSONG','Barang Tanpa Nilai Uji');
insert into outlet.bahan_satuan(id,bahan_id,urutan,satuan,konversi_ke_dasar) values
  (pg_temp.uid('unit'),pg_temp.uid('bahan'),1,'kg',1),(pg_temp.uid('pak'),pg_temp.uid('bahan'),2,'pak',2),
  (pg_temp.uid('unit-kosong'),pg_temp.uid('kosong'),1,'kg',1);
insert into outlet.bahan_outlet(bahan_id,outlet_id,harga_modal_awal)
values (pg_temp.uid('bahan'),'G176A',10),(pg_temp.uid('bahan'),'G176B',20),
       (pg_temp.uid('kosong'),'G176A',null),(pg_temp.uid('kosong'),'G176B',null);
insert into outlet.stok_saldo(bahan_id,outlet_id,saldo,harga_modal)
select bahan_id,outlet_id,case when outlet_id='G176A' then 100 when bahan_id=pg_temp.uid('bahan') then 4 else 0 end,
  harga_modal_awal from outlet.bahan_outlet where outlet_id in ('G176A','G176B');
insert into outlet.kartu_stok(outlet_id,bahan_id,tanggal,jenis_mutasi,kolom_daftar,perubahan,stok_setelah,jenis_dokumen,dokumen_id,dibuat_oleh)
select outlet_id,bahan_id,pg_temp.hari(-10),'Awal','Awal',saldo,saldo,'Awal',gen_random_uuid(),pg_temp.uid('owner')
from outlet.stok_saldo where outlet_id in ('G176A','G176B') and saldo>0;

select ok(not has_table_privilege('authenticated','outlet.terima_mutasi','SELECT'),'Tabel Terima Mutasi privat');
set local role authenticated;
select pg_temp.login('owner');
select pg_temp.kirim('kirim') kirim, pg_temp.kirim('hilang') hilang, pg_temp.kirim('bukti') bukti, pg_temp.kirim('minus') minus \gset
reset role;
select id as kirim_baris from outlet.kirim_mutasi_baris where kirim_id=:'kirim' and bahan_id=pg_temp.uid('bahan') \gset
select id as kosong from outlet.kirim_mutasi_baris where kirim_id=:'kirim' and bahan_id=pg_temp.uid('kosong') \gset
select id as bukti_baris from outlet.kirim_mutasi_baris where kirim_id=:'bukti' and bahan_id=pg_temp.uid('bahan') \gset
select id as minus_baris from outlet.kirim_mutasi_baris where kirim_id=:'minus' and bahan_id=pg_temp.uid('bahan') \gset
select id as hilang_kosong from outlet.kirim_mutasi_baris where kirim_id=:'hilang' and bahan_id=pg_temp.uid('kosong') \gset
update hrd.outlet set ditutup=true where id='G176B';

set local role authenticated;
select pg_temp.login('finance');
select throws_ok(format('select outlet_simpan_terima_mutasi(%L)',pg_temp.muatan('fin',:'kirim',:'kirim_baris',2)),
 '42501','AKSES_DITOLAK','Finance ditolak saat simpan');
select throws_ok(format('select outlet_tutup_sisa_mutasi(%L)',pg_temp.tutup('fin-tutup',:'kirim','Kembali')),
 '42501','AKSES_DITOLAK','Finance ditolak saat menutup');
select pg_temp.login('logistik');
select throws_ok($$select outlet_daftar_terima_mutasi('{}')$$,'42501','AKSES_DITOLAK','Logistik ditolak');
select pg_temp.login('inventory');
select throws_ok($$select outlet_opsi_terima_mutasi('{}')$$,'42501','AKSES_DITOLAK','Inventory ditolak');
select pg_temp.login('crew');
select is(outlet_opsi_terima_mutasi('{}')->>'tujuan_terkunci','G176B','Tujuan Crew dari sesi yang sah');
select ok(outlet_opsi_terima_mutasi('{}')->'kiriman' @> jsonb_build_array(jsonb_build_object('id',:'kirim')),
 'Kiriman Final sebelum outlet Tutup tetap tersedia');
select (outlet_simpan_terima_mutasi(pg_temp.muatan('draf',:'kirim',:'kirim_baris',2,false))->>'id') draf \gset
select pg_temp.login('crew-lain');
select throws_ok(format('select outlet_aksi_terima_mutasi(%L)',pg_temp.aksi('hapus-asing',:'draf',1,'hapus')),
 'P0001','TIDAK_DITEMUKAN','Crew lain tidak bisa menghapus Draf');
select pg_temp.login('owner');
select throws_ok(format('select outlet_aksi_kirim_mutasi(%L)',pg_temp.aksi('void-kirim',:'kirim',1,'void')),
 'P0001','Kirim Mutasi masih memiliki Terima Mutasi atau sisa yang terbuka.','Draf menahan Void Kirim');
select throws_ok(format('select outlet_tutup_sisa_mutasi(%L)',pg_temp.tutup('draf-tutup',:'kirim','Kembali')),
 'P0001','Selesaikan atau hapus Draf Terima Mutasi sebelum menutup sisa.','Tutup sisa tidak membuat Draf buntu');
select pg_temp.login('crew');
select throws_ok(format('select outlet_tutup_sisa_mutasi(%L)',pg_temp.tutup('crew-tutup',:'kirim','Kembali')),
 '42501','AKSES_DITOLAK','Crew tidak berhak menutup sisa');
select (outlet_simpan_terima_mutasi(pg_temp.muatan('final',:'kirim',:'kirim_baris',2)
  ||jsonb_build_object('id',:'draf','revisi',1))->>'status') hasil \gset
select is(:'hasil'::text,'Final'::text,'Crew memfinalkan Draf di outlet sendiri');
select is(outlet_simpan_terima_mutasi(pg_temp.muatan('final',:'kirim',:'kirim_baris',2)
  ||jsonb_build_object('id',:'draf','revisi',1))->>'id',:'draf','Simpan ulang mengembalikan hasil yang sama');
select is(outlet_detail_terima_mutasi(jsonb_build_object('id',:'draf'))#>>'{baris,0,qty_sisa}','4','Sisa empat pak setelah menerima dua dari enam');
select is((outlet_daftar_terima_mutasi('{}')->>'total')::int,1,'Daftar Crew mengembalikan dokumen dan ringkasan tanpa kolom ganda');
select throws_ok(format('select outlet_simpan_terima_mutasi(%L)',pg_temp.muatan('lebih',:'kirim',:'kirim_baris',5)),
 'P0001','Periksa barang yang ditandai.','Penerimaan melampaui sisa ditolak');
reset role;
select is((select qty_dasar from outlet.terima_mutasi_baris where terima_id=:'draf' and kirim_baris_id=:'kosong'),
 null::numeric,'Baris kosong tidak mewarisi stok baris sebelumnya');
select is((select saldo from outlet.stok_saldo where outlet_id='G176B' and bahan_id=pg_temp.uid('bahan')),8::numeric,'Dua pak menambah empat kg sekali');
select is((select harga_modal from outlet.stok_saldo where outlet_id='G176B' and bahan_id=pg_temp.uid('bahan')),15::numeric,'Modal berbobot empat kg lama dan empat kg kiriman');
select is((select jenis_dokumen from outlet.penerimaan_modal_pertama where outlet_id='G176B' and bahan_id=pg_temp.uid('bahan')),
 'Terima Mutasi','Modal pertama tercatat');
select is((select status from hrd.ambil_barang where kirim_mutasi_id=:'kirim'),'Diserahkan','Parsial pertama sudah menutup tugas');
select is((select keterangan_serah from hrd.ambil_barang where kirim_mutasi_id=:'kirim'),'Tanpa Logistik','Tugas tanpa pengambilan diberi penanda');

set local role authenticated;
select pg_temp.login('crew');
select (outlet_simpan_terima_mutasi(pg_temp.muatan('kedua',:'kirim',:'kirim_baris',1))->>'id') terima_kedua \gset
select pg_temp.login('crew-lain');
select throws_ok(format('select outlet_aksi_terima_mutasi(%L)',pg_temp.aksi('void-asing',:'terima_kedua',1,'void')),
 'P0001','TIDAK_DITEMUKAN','Crew luar ditolak Void');
select pg_temp.login('finance');
select lives_ok(format('select outlet_cetak_terima_mutasi(jsonb_build_object(''id'',%L))',:'terima_kedua'),'Finance dapat mencetak Final');
select throws_ok(format('select outlet_aksi_terima_mutasi(%L)',pg_temp.aksi('void-fin',:'terima_kedua',1,'void')),
 '42501','AKSES_DITOLAK','Finance tidak dapat Void');
select pg_temp.login('crew');
select lives_ok(format('select outlet_aksi_terima_mutasi(%L)',pg_temp.aksi('void-kedua',:'terima_kedua',1,'void')),'Crew boleh Void di outlet sendiri');
reset role;
select is((select status from hrd.ambil_barang where kirim_mutasi_id=:'kirim'),'Diserahkan','Void parsial kedua mempertahankan tugas karena Final lain');
select is((select harga_modal from outlet.stok_saldo where outlet_id='G176B' and bahan_id=pg_temp.uid('bahan')),15::numeric,'Void memutar ulang modal ke nilai parsial pertama');

-- Bukti serah asli dipertahankan ketika Terima Final atau di-Void.
update hrd.ambil_barang set status='Diserahkan',diserahkan_oleh=pg_temp.uid('logistik'),diserahkan_pada=clock_timestamp()
where kirim_mutasi_id=:'bukti';
set local role authenticated;
select pg_temp.login('crew');
select (outlet_simpan_terima_mutasi(pg_temp.muatan('terima-bukti',:'bukti',:'bukti_baris',1))->>'id') terima_bukti \gset
select lives_ok(format('select outlet_aksi_terima_mutasi(%L)',pg_temp.aksi('void-bukti',:'terima_bukti',1,'void')),'Bukti serah tidak memblokir Void Terima');
select (outlet_simpan_terima_mutasi(pg_temp.muatan('terima-minus',:'minus',:'minus_baris',1))->>'id') terima_minus \gset
select lives_ok(format('select outlet_aksi_terima_mutasi(%L)',pg_temp.aksi('void-buka',:'terima_minus',1,'void')),'Void Final tunggal tanpa bukti berhasil');
select (outlet_simpan_terima_mutasi(pg_temp.muatan('terima-minus-2',:'minus',:'minus_baris',1))->>'id') terima_minus \gset
reset role;
select is((select diserahkan_oleh from hrd.ambil_barang where kirim_mutasi_id=:'bukti'),pg_temp.uid('logistik'),'Pelaku bukti serah asli bertahan');
select is((select status from hrd.ambil_barang where kirim_mutasi_id=:'bukti'),'Diserahkan','Tugas dengan bukti serah tetap ditutup');
select pg_temp.login('crew');
select (outlet_simpan_terima_mutasi(jsonb_set(pg_temp.muatan('late-accept',:'hilang',:'hilang_kosong',1),'{baris,0,bahan_id}',to_jsonb(pg_temp.uid('kosong')::text)))->>'id') late_accept \gset
select pg_temp.login('purchasing');
select lives_ok(format('select outlet_tetapkan_harga_mutasi(jsonb_build_object(''kirim_id'',%L,''kirim_baris_id'',%L,''harga'',17))',:'hilang',:'hilang_kosong'),
 'Harga terlambat untuk penerimaan tetap dapat ditetapkan');
reset role;
select is((select jenis_dokumen from outlet.penerimaan_modal_pertama where outlet_id='G176B' and bahan_id=pg_temp.uid('kosong')),
 'Terima Mutasi','Penerimaan pertama bertanda setelah harga terlambat ditetapkan');
select pg_temp.login('owner');
select outlet.terapkan_gerakan_stok('G176B',pg_temp.uid('bahan'),pg_temp.hari(-1),'Terbuang','TEST-G176',pg_temp.uid('keluar'),-10,'Terbuang',pg_temp.uid('keluar'),false,null);
set local role authenticated;
select throws_ok(format('select outlet_aksi_terima_mutasi(%L)',pg_temp.aksi('void-minus',:'terima_minus',1,'void')),
 'P0001','Stok Barang Bernilai Uji tidak cukup pada tanggal dokumen atau sesudahnya.','Void yang membuat riwayat minus ditolak');

select pg_temp.login('manager');
select (outlet_tutup_sisa_mutasi(pg_temp.tutup('kembali',:'kirim','Kembali'))->>'id') penutupan \gset
select is(outlet_tutup_sisa_mutasi(pg_temp.tutup('kembali',:'kirim','Kembali'))->>'id',:'penutupan','Tutup ulang idempoten');
select throws_ok(format('select outlet_tutup_sisa_mutasi(%L)',pg_temp.tutup('kembali',:'kirim','Rusak')),
 'P0001','Permintaan sudah dipakai untuk aksi lain.','Token yang sama dengan muatan berbeda ditolak');
select throws_ok(format('select outlet_aksi_terima_mutasi(%L)',pg_temp.aksi('void-tertutup',:'draf',2,'void')),
 'P0001','Void ditolak karena sisa kiriman sudah ditutup. Koreksi lewat Opname.','Void sesudah Tutup sisa ditolak');
select throws_ok(format('select outlet_simpan_terima_mutasi(%L)',pg_temp.muatan('terima-tertutup',:'kirim',:'kirim_baris',1)),
 'P0001','Sisa kiriman sudah ditutup.','Tambah penerimaan setelah sisa ditutup ditolak');
select ok(not (outlet_opsi_terima_mutasi('{"tujuan_id":"G176B"}')->'kiriman' @> jsonb_build_array(jsonb_build_object('id',:'kirim'))),
 'Opsi mengeluarkan kiriman tertutup');
select pg_temp.login('purchasing');
select lives_ok(format('select outlet_tutup_sisa_mutasi(%L)',pg_temp.tutup('hilang',:'hilang','Hilang')),'Purchasing boleh menutup sisa Hilang');
select lives_ok(format('select outlet_tetapkan_harga_mutasi(jsonb_build_object(''kirim_id'',%L,''kirim_baris_id'',%L,''harga'',17))',:'kirim',:'kosong'),
 'Harga kosong untuk pengembalian dapat ditetapkan belakangan');
reset role;
select is((select count(*) from outlet.kartu_stok where dokumen_id=:'penutupan' and bahan_id=pg_temp.uid('kosong')),1::bigint,
 'Penetapan harga tidak membuat gerakan fisik kedua');
select is((select tanggal from outlet.harga_mutasi_ditetapkan where kirim_baris_id=:'kosong'),pg_temp.hari(),'Jejak nilai memakai tanggal penetapan');
select is((select count(*) from outlet.kartu_stok k join outlet.kirim_mutasi_sisa s on s.id=k.dokumen_id where s.kirim_id=:'hilang'),0::bigint,
 'Hilang tidak menambah stok');
select is((select perubahan from outlet.kartu_stok where dokumen_id=:'penutupan' and bahan_id=pg_temp.uid('bahan')),8::numeric,
 'Kembali menambah delapan kg tersisa pada outlet asal');
select is((select status from hrd.ambil_barang where kirim_mutasi_id=:'kirim'),'Diserahkan','Tutup sisa tidak membatalkan tugas yang selesai');
select * from finish();
rollback;
