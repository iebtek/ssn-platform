begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

create function pg_temp.akun(kode text) returns text language sql immutable as $$
  select 'qa-p51-shift-'||kode||chr(64)||'example.test'
$$;
create function pg_temp.uid(kode text) returns uuid language sql immutable as $$
  select md5(pg_temp.akun(kode))::uuid
$$;
create function pg_temp.id(nomor integer) returns uuid language sql immutable as $$
  select md5('p51-shift-'||nomor)::uuid
$$;
create function pg_temp.kirim(nomor integer,shift integer,jenis text,jam time) returns jsonb language sql stable as $$
  select jsonb_build_object('id',pg_temp.id(nomor),'shift_id',pg_temp.id(shift),'jenis',jenis,
    'freelance_id',pg_temp.id(0),'offline',true,'lintang',0,'bujur',0,'alasan_lokasi','Lokasi uji',
    'waktu_hp',(((statement_timestamp() at time zone 'Asia/Jakarta')::date-1)+jam) at time zone 'Asia/Jakarta')
$$;

insert into public.undangan(alamat,peran)
select pg_temp.akun(kode), peran::public.peran
from (values ('crew','crew'),('lain','crew'),('hrd','hrd'),('finance','finance'),('manager','manager')) akun(kode,peran);
insert into auth.users(id,email,raw_app_meta_data)
select md5(alamat)::uuid,alamat,'{"provider":"google"}' from public.undangan
where alamat like 'qa-p51-shift-%'||chr(64)||'example.test';
insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web)
values ('P51-S-crew',pg_temp.uid('crew'),'03','Crew Shift Uji','Staff',true),
  ('P51-S-lain',pg_temp.uid('lain'),'04','Crew Lain Uji','Staff',true);
insert into hrd.freelance(id,nama,outlet_daftar_id,pelaku_daftar_id,nomor_whatsapp,bank,nomor_rekening,atas_nama)
values (pg_temp.id(0),'Pekerja Shift Uji','04','P51-S-lain','08'||repeat('0',9),'Bank Uji',repeat('0',9),'Pemilik Uji');
update hrd.titik_logistik set lintang=0,bujur=0,radius_meter=100 where outlet_id='03';
insert into storage.objects(bucket_id,name)
select 'hrd-absensi',pg_temp.uid(pelaku)::text||'/freelance/'||pg_temp.id(nomor)::text||'.jpg'
from (values ('crew',1),('crew',2),('crew',3),('lain',4),('crew',5),('crew',6),('crew',7)) foto(pelaku,nomor);

select is((select nominal from hrd.hitung_shift_freelance(now(),now()+interval '8 hours 5 minutes')),44500,'Nominal Sheet terkonfirmasi Owner');
select is((select nominal from hrd.hitung_shift_freelance(now(),now()+interval '30 minutes')),3000,'Pembulatan tengah ke atas');
select is((select nominal from hrd.hitung_shift_freelance(now(),now()+interval '13 hours')),66000,'Batas nominal per shift 12 jam');
select ok((select nominal is null and detik_dibayar is null from hrd.hitung_shift_freelance(now(),null)),'Pulang kosong tidak punya nominal');
select ok(not has_function_privilege('anon','public.hrd_catat_freelance(jsonb)','execute'),'Anon tidak bisa mencatat shift');

set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('crew')::text,true);
select throws_ok($$select hrd_catat_freelance(pg_temp.kirim(8,8,'masuk','07:55'))$$,
  'P0001','Selfie wajib diunggah.','Absen tanpa selfie ditolak');
select throws_ok($$select hrd_catat_freelance(pg_temp.kirim(1,1,'masuk','07:55')||
  jsonb_build_object('waktu_hp',statement_timestamp()-interval '72 hours 1 second'))$$,
  'P0001','Absen offline sudah lewat 3 hari. Hubungi HRD untuk mengisi manual.','Waktu offline lama ditolak');
select is(hrd_catat_freelance(pg_temp.kirim(1,1,'masuk','07:55')||'{"outlet_id":"04"}')->>'outlet_id','03','Outlet kerja berasal dari sesi Crew');
select is(hrd_catat_freelance(pg_temp.kirim(1,1,'masuk','07:55'))->>'id',pg_temp.id(1)::text,'Ulang kirim UUID mengembalikan peristiwa sama');
select throws_ok($$select hrd_catat_freelance(pg_temp.kirim(3,3,'masuk','08:05'))$$,
  'P0001','Masih ada shift berjalan untuk freelance ini.','Pencatatan masuk ganda saat shift masih berjalan ditolak');
select is((select f->>'aksi' from jsonb_array_elements(hrd_cari_freelance()) f where f->>'id'=pg_temp.id(0)::text),
  'pulang','Crew Outlet kerja mendapat aksi pulang');
select throws_ok($$select hrd_baca_shift_freelance()$$,'42501',null,'Crew tidak membaca verifikasi dan nominal');
select throws_ok($$select hrd_freelance_siap_bayar()$$,'42501',null,'Crew tidak membaca antrean Finance');
select set_config('request.jwt.claim.sub',pg_temp.uid('lain')::text,true);
select ok((select f->>'masuk' is null and f->>'aksi' is null
  from jsonb_array_elements(hrd_cari_freelance()) f where f->>'id'=pg_temp.id(0)::text),'Crew Outlet lain tidak membaca shift aktif atau mendapat aksi pulang');
select throws_ok($$select hrd_catat_freelance(pg_temp.kirim(4,1,'pulang','16:00'))$$,
  'P0001','Shift berjalan tidak ditemukan di Outlet ini.','RPC menolak pulang di Outlet lain');
select ok(not hrd_boleh_baca_foto_freelance(pg_temp.uid('crew')||'/freelance/'||pg_temp.id(1)||'.jpg'),
  'Crew tidak membaca selfie yang diunggah akun lain');

select set_config('request.jwt.claim.sub',pg_temp.uid('hrd')::text,true);
select throws_ok($$select hrd_putus_shift_freelance(pg_temp.id(1),true,'')$$,
  'P0001','Jam pulang belum tercatat.','HRD tidak menyetujui shift yang masih berjalan');
select ok(hrd_boleh_baca_foto_freelance(pg_temp.uid('crew')||'/freelance/'||pg_temp.id(1)||'.jpg'),
  'HRD boleh membuka bukti privat yang tertaut');

select set_config('request.jwt.claim.sub',pg_temp.uid('crew')::text,true);
select is(hrd_catat_freelance(pg_temp.kirim(2,1,'pulang','16:00'))->>'status','menunggu_hrd','Pulang mengubah status menjadi Menunggu HRD');
select is(hrd_catat_freelance(pg_temp.kirim(5,5,'masuk','17:00'))->>'status','berjalan','Setelah pulang, pencatatan bisa membuka shift baru');
select is(hrd_catat_freelance(pg_temp.kirim(6,5,'pulang','17:30'))->>'status','menunggu_hrd','Shift baru dapat ditutup secara mandiri');

select set_config('request.jwt.claim.sub',pg_temp.uid('manager')::text,true);
select throws_ok($$select hrd_putus_shift_freelance(pg_temp.id(1),true,'')$$,'42501',null,'Manager tidak memberi persetujuan HRD');
select set_config('request.jwt.claim.sub',pg_temp.uid('hrd')::text,true);
select throws_ok($$select hrd_putus_shift_freelance(pg_temp.id(1),true,'')$$,
  'P0001','Foto masuk dan pulang harus sudah diperiksa dan berstatus OK.','HRD tidak dapat melewati pemeriksaan foto');
select throws_ok($$select hrd_putus_shift_freelance(pg_temp.id(5),false,'   ')$$,
  'P0001','Isi putusan dan alasan penolakan yang valid.','Penolakan membutuhkan catatan');
select lives_ok($$select hrd_putus_shift_freelance(pg_temp.id(5),false,'Bukti uji tidak sesuai')$$,'HRD mencatat penolakan');

reset role;
select is((select count(*)::int from hrd.foto_shift_freelance where shift_id=pg_temp.id(1)),2,'P48 mendapat dua bukti berpasangan');
-- Fixture hasil P48 untuk menguji batas persetujuan P51 di level database.
update hrd.freelance_absen set status_foto='ok',diperiksa_oleh=pg_temp.uid('hrd'),diperiksa_pada=now()
where id=pg_temp.id(1);
set local role authenticated;
select throws_ok($$select hrd_putus_shift_freelance(pg_temp.id(1),true,'')$$,
  'P0001','Foto masuk dan pulang harus sudah diperiksa dan berstatus OK.','Satu hasil foto OK belum cukup');
reset role;
update hrd.freelance_absen set status_foto='ok',diperiksa_oleh=pg_temp.uid('hrd'),diperiksa_pada=now()
where id=pg_temp.id(2);
update hrd.freelance set bank='  ' where id=pg_temp.id(0);
set local role authenticated;
select throws_ok($$select hrd_putus_shift_freelance(pg_temp.id(1),true,'')$$,
  'P0001','Data rekening freelance belum lengkap.','Dua foto OK belum cukup jika data bayar belum lengkap');
reset role;
update hrd.freelance set bank='Bank Uji' where id=pg_temp.id(0);

set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('finance')::text,true);
select is(jsonb_array_length(hrd_freelance_siap_bayar()),0,'Foto OK belum membuat tagihan tanpa keputusan HRD');
select set_config('request.jwt.claim.sub',pg_temp.uid('hrd')::text,true);
select lives_ok($$select hrd_putus_shift_freelance(pg_temp.id(1),true,'Bukti uji lengkap')$$,'HRD menyetujui setelah kedua bukti OK');
select throws_ok($$select hrd_putus_shift_freelance(pg_temp.id(1),true,'')$$,
  'P0001','Shift sudah diputuskan atau tidak ditemukan.','Keputusan yang sudah disimpan tidak diulang');
select is((select f->>'status' from jsonb_array_elements(hrd_baca_shift_freelance()) f where f->>'id'=pg_temp.id(1)::text),
  'menunggu_pembayaran','HRD melihat status siap bayar');
select set_config('request.jwt.claim.sub',pg_temp.uid('finance')::text,true);
select is(jsonb_array_length(hrd_freelance_siap_bayar()),1,'P57 menerima satu shift disetujui');
select ok((select f->>'outlet_id'='03' and (f->>'nominal')::integer=44500 and not (f ? 'nomor_rekening')
  from jsonb_array_elements(hrd_freelance_siap_bayar()) f),'P57 menerima Outlet kerja dan nominal Sheet, data lengkap tetap di server');
reset role;
select ok((select diputus_oleh=pg_temp.uid('hrd') and diputus_pada is not null and catatan_hrd='Bukti uji tidak sesuai'
  from hrd.freelance_shift where id=pg_temp.id(5)),'Penolakan menyimpan pelaku, waktu dan catatan');

select * from finish();
rollback;
