begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

create function pg_temp.login(nama text) returns void language sql as $$
  select set_config('request.jwt.claim.sub',md5('p37-'||nama)::uuid::text,true)
$$;
create function pg_temp.hari() returns date language sql stable as $$
  select (statement_timestamp() at time zone 'Asia/Jakarta')::date
$$;
create function pg_temp.izin(tanggal date,sebab text default 'sakit') returns jsonb language sql as $$
  select jsonb_build_object('jenis','izin','rincian','tidak_masuk','sebab',sebab,'tanggal',tanggal,'alasan','Alasan uji')
$$;
create function pg_temp.kompensasi(absen text) returns jsonb language sql as $$
  select jsonb_build_object('jenis','kompensasi','tanggal',pg_temp.hari(),'absen',absen,'alasan','Kekurangan tim uji')
$$;
create function pg_temp.foto(orang text,jenis text default 'ajuan') returns text language sql as $$
  select jenis||'/'||md5('p37-'||orang)::uuid||'/'||md5(jenis||orang)::uuid||'.png'
$$;
insert into public.undangan(alamat,peran)
select 'p37-'||nama||chr(64)||'example.test',peran::public.peran
from (values ('owner','owner'),('manager','manager'),('hrd','hrd'),('finance','finance'),
  ('crew','crew'),('spv','crew'),('wakil','crew'),('lain','crew'),('tersembunyi','crew'),('keluar','crew')) v(nama,peran);
insert into auth.users(id,email,raw_app_meta_data)
select md5(split_part(alamat,chr(64),1))::uuid,alamat,'{"provider":"google"}'
from public.undangan where alamat like 'p37-%';
insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web) values
  ('p37-crew',md5('p37-crew')::uuid,'01','Karyawan Uji','Staff',true),
  ('p37-spv',md5('p37-spv')::uuid,'01','Penyelia Uji','SPV',true),
  ('p37-wakil',md5('p37-wakil')::uuid,'01','Wakil Uji','Wakil SPV',true),
  ('p37-tersembunyi',md5('p37-tersembunyi')::uuid,'01','Penyelia Nonaktif','SPV',false),
  ('p37-keluar',md5('p37-keluar')::uuid,'01','Wakil Keluar','Wakil SPV',true),
  ('p37-lain',md5('p37-lain')::uuid,'02','Karyawan Outlet Lain','Staff',true);
update hrd.karyawan set tanggal_keluar=pg_temp.hari()-1 where id='p37-keluar';
insert into storage.objects(bucket_id,name)
select 'hrd-bukti-pengajuan',pg_temp.foto('crew') union all
select 'hrd-bukti-pengajuan',pg_temp.foto('finance','transfer');
create temp table id_uji(nama text primary key,id uuid,nomor text);
grant all on id_uji to authenticated;

set local role authenticated;
select pg_temp.login('crew');
select throws_ok($$select hrd_m2_ajukan(pg_temp.izin(pg_temp.hari()-2))$$,'P0001','Tanggal izin melewati batas kirim.','Sakit H+2 ditolak');
select is(jsonb_array_length(hrd_m2_ajukan(pg_temp.izin((date_trunc('month',pg_temp.hari())+interval '1 month')::date+2) || jsonb_build_object('sampai',(date_trunc('month',pg_temp.hari())+interval '1 month')::date+3))),2,'Dua hari sah dipecah');
select throws_ok($$select hrd_m2_ajukan(pg_temp.izin((date_trunc('month',pg_temp.hari())+interval '1 month')::date+2))$$,'P0001','Bukti sakit wajib setelah kuota tanpa bukti habis.','Hari ketiga perlu foto');
select lives_ok($$select hrd_m2_ajukan(pg_temp.izin((date_trunc('month',pg_temp.hari())+interval '1 month')::date+2) || jsonb_build_object('bukti',jsonb_build_array(pg_temp.foto('crew'))))$$,'Hari ketiga dengan foto diterima');
select throws_ok($$select hrd_m2_ajukan(pg_temp.izin(pg_temp.hari()-2,'pribadi'))$$,'P0001','Tanggal izin melewati batas kirim.','Pribadi H+2 ditolak');
select lives_ok($$select hrd_m2_ajukan(pg_temp.izin(pg_temp.hari()+1,'pribadi'))$$,'Pribadi H-1 diterima');
select ok(exists(select from jsonb_array_elements(hrd_m2_daftar('{}')) a where a->>'info'='Mendadak · H-1'),'Mendadak muncul di daftar');
select lives_ok($$select hrd_m2_ajukan(pg_temp.izin((date_trunc('month',pg_temp.hari())+interval '3 months')::date-1)
  || jsonb_build_object('sampai',(date_trunc('month',pg_temp.hari())+interval '3 months')::date))$$,'Kuota terpisah di akhir dan awal bulan');
select is((select count(*) from jsonb_array_elements(hrd_m2_daftar('{}')) a where a->>'info'='Sakit ke-1 bulan ini'),3::bigint,'Nomor sakit dimulai lagi di setiap bulan');
select ok(hrd_m2_boleh_foto(pg_temp.foto('crew'),false),'Pengaju membaca bukti sendiri');
select is((select count(*) from storage.objects where bucket_id='hrd-bukti-pengajuan' and name=pg_temp.foto('crew')),
  1::bigint,'Kebijakan Storage memperlihatkan bukti kepada pengaju');
select throws_ok($$select hrd_m2_ajukan(pg_temp.kompensasi('p37-wakil'))$$,'P0001','Kompensasi hanya untuk SPV atau Wakil SPV.','Staff tidak bisa ajukan kompensasi');
select throws_ok($$select hrd_m2_daftar('{"lingkup":"finance"}')$$,'42501','AKSES_DITOLAK','Crew ditolak dari daftar Finance');
select pg_temp.login('tersembunyi');
select throws_ok($$select hrd_m2_ajukan(pg_temp.kompensasi('p37-crew'))$$,'42501','AKSES_DITOLAK','SPV nonaktif ditolak meski memanggil RPC langsung');
select pg_temp.login('keluar');
select throws_ok($$select hrd_m2_ajukan(pg_temp.kompensasi('p37-crew'))$$,'42501','AKSES_DITOLAK','Wakil SPV yang sudah keluar ditolak dari RPC');
select pg_temp.login('owner');
select throws_ok($$select hrd_m2_ajukan(pg_temp.kompensasi('p37-crew'))$$,'42501','AKSES_DITOLAK','Akun Head Office tidak bisa mengajukan kompensasi');
select pg_temp.login('lain');
select is(jsonb_array_length(hrd_m2_daftar('{}')),0,'Crew lain tidak bisa membaca pengajuan');
select ok(not hrd_m2_boleh_foto(pg_temp.foto('crew'),false),'Crew lain tidak bisa menandatangani tautan bukti');
select is((select count(*) from storage.objects where bucket_id='hrd-bukti-pengajuan' and name=pg_temp.foto('crew')),
  0::bigint,'Kebijakan Storage menyembunyikan bukti dari Crew lain');
select pg_temp.login('spv');
select throws_ok($$select hrd_m2_ajukan(pg_temp.kompensasi('p37-lain'))$$,'P0001','Pilih karyawan lain dari outlet yang sama.','Outlet lain ditolak');
insert into id_uji select 'kompensasi',(r->>'id')::uuid,r->>'nomor' from jsonb_array_elements(hrd_m2_ajukan(pg_temp.kompensasi('p37-crew'))) r;
select pg_temp.login('wakil');
select throws_ok($$select hrd_m2_ajukan(pg_temp.kompensasi('p37-crew'))$$,'P0001',
  'Kompensasi sudah pernah diajukan ('||(select nomor from id_uji where nama='kompensasi')||').','SPV dan Wakil tidak bisa mengajukan orang dan tanggal sama');
select lives_ok($$select hrd_m2_ajukan(pg_temp.kompensasi('p37-crew')||jsonb_build_object('tanggal',pg_temp.hari()-1))$$,
  'Wakil SPV aktif dapat mengajukan untuk tanggal lain');
select pg_temp.login('finance');
select is(jsonb_array_length(hrd_m2_daftar('{}')),0,'Finance belum melihat kompensasi tertunda');
select throws_ok($$select hrd_m2_transfer(jsonb_build_object('id',(select id from id_uji)))$$,'P0001',
  'Transfer hanya untuk kompensasi yang sudah disetujui.','Finance tidak bisa transfer pengajuan tertunda');
select pg_temp.login('manager');
select ok(not hrd_m2_boleh_foto(pg_temp.foto('crew'),false),'Manager tidak bisa membuka bukti kesehatan');
select throws_ok($$select hrd_m2_putuskan(jsonb_build_object('id',(select id from id_uji),'putusan','Ditolak'))$$,
  'P0001','Isi putusan dan catatan yang valid. Catatan wajib saat menolak.','Tolak wajib catatan');
select pg_temp.login('hrd');
select ok(hrd_m2_boleh_foto(pg_temp.foto('crew'),false),'HRD bisa membuka bukti');
select lives_ok($$select hrd_m2_putuskan(jsonb_build_object('id',(select id from id_uji),'putusan','Disetujui'))$$,'HRD menyetujui kompensasi');
select pg_temp.login('owner');
select is(jsonb_array_length(hrd_m2_daftar('{"lingkup":"finance"}')),1,'Owner membaca daftar Finance yang sudah disetujui');
select lives_ok($$select hrd_m2_wallet_status('{}')$$,'Owner dapat membaca status Wallet Kompensasi');
select throws_ok($$select hrd_m2_transfer(jsonb_build_object('id',(select id from id_uji)))$$,'42501','AKSES_DITOLAK',
  'Hak lihat Owner tidak memberi hak transfer');
select pg_temp.login('manager');
select is(jsonb_array_length(hrd_m2_daftar('{"lingkup":"finance"}')),1,'Manager membaca daftar Finance');
select lives_ok($$select hrd_m2_wallet_status('{}')$$,'Manager dapat membaca status Wallet Kompensasi');
select pg_temp.login('finance');
select is(jsonb_array_length(hrd_m2_daftar('{}')),1,'Finance hanya melihat kompensasi yang disetujui');
select throws_ok($$select hrd_m2_transfer(jsonb_build_object('id',(select id from id_uji)))$$,'P0001','Unggah bukti transfer.','Bukti transfer wajib');
select lives_ok($$select hrd_m2_transfer(jsonb_build_object('id',(select id from id_uji),'bukti',pg_temp.foto('finance','transfer')))$$,'Finance menandai sudah transfer');
select throws_ok($$select hrd_m2_transfer(jsonb_build_object('id',(select id from id_uji),'bukti',pg_temp.foto('finance','transfer')))$$,
  'P0001','Transfer hanya untuk kompensasi yang sudah disetujui.','Transfer kedua ditolak');
select pg_temp.login('spv');
select is(hrd_m2_daftar('{}')->0->>'status','Ditransfer','Pengaju melihat hasil transfer');
reset role;
select ok(not (select public from storage.buckets where id='hrd-bukti-pengajuan'),'Bucket foto privat');
select ok(not has_table_privilege('authenticated','hrd.pengajuan','SELECT'),'Tabel dibaca lewat RPC terotorisasi');

select ok((select count(*)=3 and count(distinct penerima)=3 from hrd.pemberitahuan
    where teks='Pengajuan '||(select nomor from id_uji where nama='kompensasi')||' menunggu verifikasi.'
    and penerima in (md5('p37-owner')::uuid,md5('p37-manager')::uuid,md5('p37-hrd')::uuid)),
    'Hanya tiga peran pemeriksa menerima pesan baru');
select is((select array_agg(teks order by teks) from hrd.pemberitahuan where penerima=md5('p37-spv')::uuid
    and teks like 'Pengajuan '||(select nomor from id_uji where nama='kompensasi')||' %'),
    array(select 'Pengajuan '||nomor||' '||status||'.' from id_uji cross join unnest(array['disetujui','ditransfer']) status),
    'Pengaju menerima putusan dan transfer');
select ok(not exists(select from hrd.pemberitahuan where penerima in (md5('p37-lain')::uuid,md5('p37-finance')::uuid)),
    'Crew lain dan Finance tidak mendapat pemberitahuan pengajuan');
select is((select count(*) from hrd.pemberitahuan where penerima=md5('p37-owner')::uuid
  and teks like 'Pengajuan IZ-% menunggu verifikasi.'),4::bigint,'Satu pemberitahuan per pengajuan, termasuk rentang dua hari');
select ok(not has_function_privilege('authenticated','hrd.m2_kabar_hasil(hrd.pengajuan,text)','EXECUTE'),
  'Klien tidak bisa membuat kabar pengajuan lewat fungsi internal');

set local role authenticated;
select pg_temp.login('crew');
select throws_ok($$select hrd_m2_ajukan(pg_temp.izin(pg_temp.hari()+1,'pribadi')
  || jsonb_build_object('sampai',pg_temp.hari()+32))$$,'P0001','Rentang pengajuan maksimal 31 hari.',
  'Rentang 32 hari ditolak dari RPC');
select throws_ok($$select hrd_m2_ajukan(pg_temp.izin(pg_temp.hari()+1,'pribadi')
  || jsonb_build_object('sampai','2099-12-31'))$$,'P0001','Rentang pengajuan maksimal 31 hari.',
  'Rentang hingga 2099 ditolak dari RPC');
select is(jsonb_array_length(hrd_m2_ajukan(pg_temp.izin(pg_temp.hari()+1,'pribadi')
  || jsonb_build_object('sampai',pg_temp.hari()+31))),31,'Rentang 31 hari termasuk kedua tanggal diterima');
reset role;

select * from finish();
rollback;
