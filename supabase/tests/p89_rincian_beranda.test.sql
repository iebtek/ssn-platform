begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(31);

create function pg_temp.akun(kode text) returns text language sql immutable as $$
  select 'uji-p89-'||kode||chr(64)||'example.test'
$$;
create function pg_temp.uid(kode text) returns uuid language sql immutable as $$
  select md5(pg_temp.akun(kode))::uuid
$$;
create function pg_temp.hari() returns date language sql stable as $$
  select (statement_timestamp() at time zone 'Asia/Jakarta')::date
$$;
with buat as (
  insert into public.undangan(alamat,peran)
  select pg_temp.akun(kode),kode::public.peran from unnest(array['owner','manager','hrd','crew','finance']) kode
  returning alamat
)
insert into auth.users(id,email,raw_app_meta_data)
select md5(alamat)::uuid,alamat,'{"provider":"google"}' from buat;

insert into hrd.outlet(id,nama) values ('P89-A','Outlet Uji P89'),('P89-B','Outlet Baru P89');
insert into hrd.karyawan(id,nama_lengkap,outlet_id,jabatan,tampil_di_web,tanggal_keluar)
values ('P89-aktif','Crew Uji P89','P89-A','Staff',true,null),
  ('P89-keluar','Crew Keluar P89','P89-A','Staff',true,greatest(pg_temp.hari(),date '2026-11-01'));
insert into hrd.onboarding_langkah(karyawan_id,langkah,mulai)
values ('P89-aktif',4,statement_timestamp());
insert into hrd.absen_kejadian(id,jenis,pelaku_id,subjek_id,outlet_id,tanggal,waktu,diterima_pada,offline,lokasi,foto,perlu_dicek)
values (gen_random_uuid(),'masuk','P89-aktif','P89-aktif','P89-A',pg_temp.hari(),
  (pg_temp.hari()+time '09:00') at time zone 'Asia/Jakarta',statement_timestamp(),false,'gps_gagal','p89/foto-uji.jpg',true),
  (gen_random_uuid(),'pulang','P89-aktif','P89-aktif','P89-A',pg_temp.hari(),
  (pg_temp.hari()+time '17:00') at time zone 'Asia/Jakarta',statement_timestamp(),false,'dalam_radius','p89/pulang-uji.jpg',false);
update hrd.karyawan set outlet_id='P89-B' where id='P89-aktif';

-- Hari yang tidak dapat dibuka di Rekap walau punya pasangan kejadian.
insert into hrd.karyawan(id,nama_lengkap,outlet_id,jabatan,tampil_di_web,tanggal_tercatat,tanggal_keluar)
values ('P89-HO','Crew Uji HO','HO','Staff',true,null,null),
  ('P89-belum','Crew Uji Belum','P89-A','Staff',true,pg_temp.hari()+1,null),
  ('P89-lewat','Crew Uji Lewat','P89-B','Staff',true,null,pg_temp.hari()-1);
insert into hrd.absen_kejadian(id,jenis,pelaku_id,subjek_id,outlet_id,tanggal,waktu,diterima_pada,offline,lokasi,foto,perlu_dicek)
select gen_random_uuid(),b.jenis,k.id,k.id,k.outlet_id,pg_temp.hari(),
  (pg_temp.hari()+b.pukul) at time zone 'Asia/Jakarta',statement_timestamp(),false,b.lokasi,'p89/'||k.id||'/'||b.jenis||'.jpg',b.jenis='masuk'
from hrd.karyawan k cross join (values ('masuk',time '09:00','gps_gagal'),
  ('pulang',time '17:00','dalam_radius')) b(jenis,pukul,lokasi)
where k.id in ('P89-HO','P89-belum','P89-lewat');
insert into hrd.p54_tf1_beku(bulan,karyawan_id,nominal)
values (date_trunc('month',pg_temp.hari()::timestamp)::date,'P89-HO',10000);
insert into hrd.p54_slip_resmi(bulan,karyawan_id,versi,terbit_pada,isi)
values (date_trunc('month',pg_temp.hari()::timestamp)::date,'P89-HO',1,statement_timestamp(),'{"id":"P89-HO"}');


create function pg_temp.kompensasi() returns jsonb language sql immutable as $$
  select jsonb_build_object('id','89500000-0000-4000-8000-000000000001')
$$;
insert into hrd.karyawan(id,nama_lengkap,outlet_id,jabatan,tampil_di_web)
values ('P89-calon-1','Crew Sama','P89-A','Staff',true),
       ('P89-calon-2','Crew Sama','P89-A','Staff',true),
       ('P89-absen','Crew Tidak Masuk','P89-A','Staff',true);
insert into hrd.pengajuan(id,nomor,jenis,rincian,pengaju,outlet_id,tanggal,kelompok,alasan)
values ((pg_temp.kompensasi()->>'id')::uuid,'P89-KOMP','kompensasi','tidak_hadir','P89-aktif','P89-A',
  pg_temp.hari(),gen_random_uuid(),'Fixture sintetis');
insert into hrd.pengajuan_kompensasi(id,absen,penerima,nominal)
values ((pg_temp.kompensasi()->>'id')::uuid,'P89-absen','P89-aktif',40000);

select ok(not has_function_privilege('anon','public.hrd_p86_beranda()','execute')
  and not has_function_privilege('authenticated','public.hrd_p86_beranda_dasar()','execute')
  and not has_function_privilege('authenticated','hrd.p89_temuan_rekap(date,date)','execute'),
  'Pembaca anonim, fungsi dasar dan daftar hari internal ditolak');

set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('owner')::text,true);
select ok(hrd_p86_beranda()#>'{rincian,foto}' @> '[{"outlet_id":"P89-A","jumlah":2}]'::jsonb,
  'Kendala foto dikelompokkan menurut Outlet');
select ok(hrd_p86_beranda()#>'{rincian,gaji}' @> '[{"outlet_id":"P89-A","jumlah":1}]'::jsonb,
  'Temuan satu orang dan tanggal tercatat sekali di Outlet kejadian');
select ok(not (hrd_p86_beranda()#>'{rincian,gaji}' @> '[{"outlet_id":"P89-B"}]'::jsonb),
  'Outlet penempatan baru tidak menerima temuan historis');
select is((select count(*)::int from jsonb_array_elements(hrd_p86_beranda()#>'{rincian,gaji}') x
    where x->>'outlet_id'='P89-A'),1,'Agregat hanya memiliki satu baris untuk Outlet kejadian');
with panel as (select hrd_p86_beranda() data)
select is((data#>>'{gaji,temuan}')::bigint,
  (select coalesce(sum((o->>'jumlah')::int),0) from jsonb_array_elements(data#>'{rincian,gaji}') o),
  'Jumlah temuan panel sama dengan penjumlahan semua Outlet kejadian') from panel;
select is((select count(*)::int from jsonb_array_elements(hrd_p48_rekap(
    date_trunc('month',pg_temp.hari()::timestamp)::date,'P89-A','P89-aktif')->'orang') o
    cross join lateral jsonb_array_elements(o->'hari') h where (h->>'perlu_dicek')::boolean),1,
  'Filter Rekap Outlet lama menampilkan hari kejadian');
select is((select count(*)::int from jsonb_array_elements(hrd_p48_rekap(
    date_trunc('month',pg_temp.hari()::timestamp)::date,'P89-B','P89-aktif')->'orang') o
    cross join lateral jsonb_array_elements(o->'hari') h where (h->>'perlu_dicek')::boolean),0,
  'Filter Rekap Outlet baru tidak memuat temuan hari kejadian');
select ok(hrd_p86_beranda()#>'{rincian,onboarding}' @> '[{"outlet_id":"P89-B","langkah":4,"jumlah":1}]'::jsonb,
  'Tugas onboarding yang belum tuntas dikelompokkan menurut langkah dan Outlet');
select is((hrd_p86_beranda()#>>'{rincian,batas_banding}')::timestamptz,
  (date_trunc('month',pg_temp.hari()::timestamp)+interval '1 month 1 day 23 hours 59 minutes')
    at time zone 'Asia/Jakarta','Batas banding berasal dari aturan reguler');
select ok(hrd_p86_beranda()#>'{rincian,pengganti}' @> '[{"outlet_id":"P89-A","jumlah":1}]'::jsonb,
  'Posisi yang perlu pengganti dikelompokkan menurut Outlet');
select ok(hrd_p86_beranda()::text not like '%Crew Uji P89%','Nama karyawan tidak dikirim');

select is(hrd_m2_penerima(pg_temp.kompensasi())->0,
  '{"id":"P89-aktif","nama":"Crew Uji P89","tetap":true}'::jsonb,'Penerima yang pindah Outlet tetap ditandai berdasarkan ID');
select ok(hrd_m2_penerima(pg_temp.kompensasi()) @>
  '[{"id":"P89-calon-1","nama":"Crew Sama","tetap":false},{"id":"P89-calon-2","nama":"Crew Sama","tetap":false}]'::jsonb,
  'Karyawan senama tetap dua pilihan');
select ok(not (hrd_m2_penerima(pg_temp.kompensasi()) @> '[{"id":"P89-absen"}]'::jsonb),
  'Karyawan yang tidak masuk tetap tidak bisa dipilih');

select set_config('request.jwt.claim.sub',pg_temp.uid('manager')::text,true);
select throws_ok($$select hrd_m2_penerima(pg_temp.kompensasi())$$,'42501','AKSES_DITOLAK','Manager tidak memperoleh pilihan penerima');
select lives_ok($$select hrd_p86_beranda()$$,'Manager dapat membaca agregat');
select set_config('request.jwt.claim.sub',pg_temp.uid('hrd')::text,true);
select lives_ok($$select hrd_p86_beranda()$$,'HRD dapat membaca agregat');
select set_config('request.jwt.claim.sub',pg_temp.uid('finance')::text,true);
select throws_ok($$select hrd_p86_beranda()$$,'42501','AKSES_DITOLAK','Finance ditolak');
select set_config('request.jwt.claim.sub',pg_temp.uid('crew')::text,true);
select throws_ok($$select hrd_p86_beranda()$$,'42501','AKSES_DITOLAK','Crew ditolak');
reset role;

create temporary table peringatan_p89 as
select bulan,hrd.p54_masukan(bulan) asli,hrd_p54_sumber(bulan,pg_temp.uid('owner')) baca,
  hrd_p86_beranda() beranda,hrd_p48_rekap(bulan)->'orang' rekap
from (select date_trunc('month',pg_temp.hari()::timestamp)::date bulan) b;
select is((baca#>>'{sumber,temuan,perluDicek}')::bigint,
  (select count(*) from jsonb_array_elements(rekap) o cross join lateral jsonb_array_elements(o->'hari') h
    where (h->>'perlu_dicek')::boolean),'Peringatan Periode sama dengan baris yang bisa dibuka di Rekap') from peringatan_p89;
select is((beranda#>>'{gaji,temuan}')::bigint,(baca#>>'{sumber,temuan,perluDicek}')::bigint,
  'Beranda dan tujuan Periode gaji menampilkan angka yang sama') from peringatan_p89;
select is((asli#>>'{temuan,perluDicek}')::bigint-(baca#>>'{sumber,temuan,perluDicek}')::bigint,3::bigint,
  'HO, sebelum tercatat, dan sesudah keluar tidak masuk angka peringatan') from peringatan_p89;
select is((baca->'sumber') #- '{temuan,perluDicek}',asli #- '{temuan,perluDicek}',
  'Sumber nominal, orang, hari dan peringatan lain sama persis') from peringatan_p89;
select is(baca->>'tanda',hrd.p54_tanda(bulan,asli),
  'Tanda pagar tutup tetap berdasarkan sumber asli') from peringatan_p89;
select ok(baca#>'{overlay,slip,P89-HO,isi}' @> '{"id":"P89-HO"}' and
  baca#>'{overlay,tf1Beku}' @> '{"P89-HO":10000}' and
  exists (select from jsonb_array_elements(baca#>'{sumber,orang}') o
    cross join lateral jsonb_array_elements(o->'hari') h where o->>'id'='P89-belum' and h->>'perlu_dicek'='true'),
  'Slip, TF 1 beku dan tanggal asal tetap dibaca') from peringatan_p89;

-- Arsip berisi hitungan dan peringatan lama. Overlay resmi boleh berubah setelah tutup.
insert into hrd.absen_kejadian(id,jenis,pelaku_id,subjek_id,outlet_id,tanggal,waktu,diterima_pada,offline,lokasi,foto,perlu_dicek)
select gen_random_uuid(),b.jenis,'P89-aktif','P89-aktif','P89-A',date '2025-05-10',
  (date '2025-05-10'+b.pukul) at time zone 'Asia/Jakarta',statement_timestamp(),false,
  b.lokasi,'p89/arsip/'||b.jenis||'.jpg',b.jenis='masuk'
from (values ('masuk',time '09:00','gps_gagal'),('pulang',time '17:00','dalam_radius')) b(jenis,pukul,lokasi);
insert into hrd.p54_periode_tutup(bulan,ditutup_oleh,tanda_sumber,snapshot,sumber)
values ('2025-05-01',pg_temp.uid('owner'),'sumber-contoh',
  '{"bulan":"2025-05-01","orang":[{"id":"P89-aktif","nominalHitung":{"tf1":10000,"tf2":20000,"total":30000}}],
    "temuan":{"perluDicek":7,"fotoBelum":8,"absenKosong":9,"bandingMenunggu":2,"izinMenunggu":3},"tidakTampil":[]}',
  hrd.p54_masukan('2025-05-01'));
create temporary table arsip_p89 as
select to_jsonb(t) sebelum,hrd_p54_sumber(t.bulan,pg_temp.uid('owner')) baca
from hrd.p54_periode_tutup t where t.bulan='2025-05-01';
select is((baca#>>'{snapshot,temuan,perluDicek}')::int,1,
  'Bacaan periode tertutup mengambil satu temuan Rekap, berbeda dari angka lama') from arsip_p89;
select is((baca->'snapshot') #- '{temuan,perluDicek}',(sebelum->'snapshot') #- '{temuan,perluDicek}',
  'Snapshot respons selain satu peringatan tetap sama') from arsip_p89;

insert into hrd.p54_transfer_resmi(bulan,karyawan_id,tahap,status,pada,nominal)
values ('2025-05-01','P89-aktif',2,'dibayar','2025-06-15 12:00:00+07',20000);
insert into hrd.p54_slip_resmi(bulan,karyawan_id,versi,terbit_pada,isi)
values ('2025-05-01','P89-aktif',1,'2025-06-15 12:00:00+07','{"id":"P89-aktif","nominalTercatat":{"tf2":20000}}');
create temporary table arsip_p89_ulang as
select to_jsonb(t) tersimpan,hrd_p54_sumber(t.bulan,pg_temp.uid('owner')) baca
from hrd.p54_periode_tutup t where t.bulan='2025-05-01';
select is(ulang.baca-'overlay',awal.baca-'overlay',
  'Pembayaran dan slip baru hanya mengubah overlay resmi')
  from arsip_p89 awal cross join arsip_p89_ulang ulang;
select ok(baca#>'{overlay,bayar}' @> '[{"karyawan_id":"P89-aktif","status":"dibayar","nominal":20000}]'
  and baca#>'{overlay,slip,P89-aktif,isi}' @> '{"id":"P89-aktif"}'
  and baca->'sumber'='null' and baca->'tanda'='null',
  'Overlay membawa pembayaran dan slip resmi tanpa membaca ulang sumber hitung') from arsip_p89_ulang;
select is(ulang.tersimpan,awal.sebelum,'Seluruh baris arsip tersimpan identik sesudah dibaca ulang')
  from arsip_p89 awal cross join arsip_p89_ulang ulang;

select * from finish();
rollback;
