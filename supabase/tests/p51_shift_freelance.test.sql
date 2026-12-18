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
from (values ('crew','crew'),('lain','crew'),('hrd','hrd'),('finance','finance'),('manager','manager'),('owner','owner'),('owner-baca','owner')) akun(kode,peran);
insert into auth.users(id,email,raw_app_meta_data)
select md5(alamat)::uuid,alamat,'{"provider":"google"}' from public.undangan
where alamat like 'qa-p51-shift-%'||chr(64)||'example.test';
insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web)
values ('P51-S-crew',pg_temp.uid('crew'),'03','Crew Shift Uji','Staff',true),
  ('P51-S-lain',pg_temp.uid('lain'),'04','Crew Lain Uji','Staff',true),
  ('P51-S-owner',pg_temp.uid('owner-baca'),'03','Owner Shift Uji','Staff',true);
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
  'P0001','Absen masuk offline sudah lewat 3 hari. Hubungi HRD untuk memeriksa catatan.','Waktu offline lama ditolak');
select is(hrd_catat_freelance(pg_temp.kirim(1,1,'masuk','07:55')||'{"outlet_id":"04"}')->>'outlet_id','03','Outlet kerja berasal dari sesi Crew');
select is(hrd_catat_freelance(pg_temp.kirim(1,1,'masuk','07:55'))->>'id',pg_temp.id(1)::text,'Ulang kirim UUID mengembalikan peristiwa sama');
select throws_ok($$select hrd_catat_freelance(pg_temp.kirim(3,3,'masuk','08:05'))$$,
  'P0001','Masih ada shift berjalan untuk freelance ini.','Pencatatan masuk ganda saat shift masih berjalan ditolak');
select is((select f->>'aksi' from jsonb_array_elements(hrd_cari_freelance()) f where f->>'id'=pg_temp.id(0)::text),
  'pulang','Crew Outlet kerja mendapat aksi pulang');
select is((select array(select jsonb_object_keys(f) order by 1)
  from jsonb_array_elements(hrd_cari_freelance()) f where f->>'id'=pg_temp.id(0)::text),
  array['aksi','id','nama','outlet_daftar','outlet_daftar_id','shift_id','tanggal_daftar'],
  'Crew hanya menerima tujuh kunci registrasi dan aksi');
select is((select f->>'shift_id' from jsonb_array_elements(hrd_cari_freelance()) f where f->>'id'=pg_temp.id(0)::text),
  pg_temp.id(1)::text,'Crew menerima ID shift yang dibutuhkan untuk pulang');
select throws_ok($$select hrd_baca_shift_freelance()$$,'42501',null,'Crew tidak membaca verifikasi dan nominal');
select throws_ok($$select hrd_freelance_siap_bayar()$$,'42501',null,'Crew tidak membaca antrean Finance');
select set_config('request.jwt.claim.sub',pg_temp.uid('lain')::text,true);
select ok((select not (f ?| array['status','masuk','pulang']) and f->>'aksi' is null
  from jsonb_array_elements(hrd_cari_freelance()) f where f->>'id'=pg_temp.id(0)::text),'Crew Outlet lain tidak membaca shift aktif atau mendapat aksi pulang');
select throws_ok($$select hrd_catat_freelance(pg_temp.kirim(4,1,'pulang','16:00'))$$,
  'P0001','Shift berjalan tidak ditemukan di Outlet ini.','RPC menolak pulang di Outlet lain');
select ok(not hrd_boleh_baca_foto_freelance(pg_temp.uid('crew')||'/freelance/'||pg_temp.id(1)||'.jpg'),
  'Crew tidak membaca selfie yang diunggah akun lain');

select set_config('request.jwt.claim.sub',pg_temp.uid('owner-baca')::text,true);
select ok((select f ?& array['status','masuk','pulang'] and f->>'masuk' is not null
  from jsonb_array_elements(hrd_cari_freelance()) f where f->>'id'=pg_temp.id(0)::text),
  'Owner Outlet tetap menerima data absen lengkap');
select ok((select f ?& array['status','masuk','pulang'] and f->>'masuk' is not null
  from jsonb_array_elements(hrd_baca_shift_freelance()) f where f->>'id'=pg_temp.id(1)::text),
  'Owner Head Office tetap menerima data absen lengkap');
select set_config('request.jwt.claim.sub',pg_temp.uid('hrd')::text,true);
select ok((select f ?& array['status','masuk','pulang'] and f->>'masuk' is not null
  from jsonb_array_elements(hrd_baca_shift_freelance()) f where f->>'id'=pg_temp.id(1)::text),
  'HRD Head Office tetap menerima data absen lengkap');
select throws_ok($$select hrd_cari_freelance()$$,'42501','AKSES_DITOLAK','HRD tetap tidak dapat mencari dari Outlet');
select set_config('request.jwt.claim.sub',pg_temp.uid('manager')::text,true);
select ok((select f ?& array['status','masuk','pulang']
  from jsonb_array_elements(hrd_baca_shift_freelance()) f where f->>'id'=pg_temp.id(1)::text),
  'Manager Head Office tetap menerima data absen lengkap');
select throws_ok($$select hrd_cari_freelance()$$,'42501','AKSES_DITOLAK','Manager tetap tidak dapat mencari dari Outlet');
select set_config('request.jwt.claim.sub',pg_temp.uid('hrd')::text,true);
select throws_ok($$select hrd_putus_shift_freelance(pg_temp.id(1),true,'')$$,
  'P0001','Jam pulang belum tercatat.','HRD tidak menyetujui shift yang masih berjalan');
select ok(hrd_boleh_baca_foto_freelance(pg_temp.uid('crew')||'/freelance/'||pg_temp.id(1)||'.jpg'),
  'HRD boleh membuka bukti privat yang tertaut');

select set_config('request.jwt.claim.sub',pg_temp.uid('crew')::text,true);
select throws_ok($$select hrd_catat_freelance(pg_temp.kirim(2,1,'pulang','16:00')||
  jsonb_build_object('waktu_hp',statement_timestamp()-interval '72 hours 1 second'))$$,
  'P0001','Absen pulang offline sudah lewat 3 hari. Hubungi HRD untuk mengisi jam pulang manual.','Pesan pulang kedaluwarsa sesuai fitur HRD');
reset role;
insert into hrd.broadcast(id,judul,isi,wajib,pengirim_peran,target,batas)
values (md5('p104-freelance')::uuid,'Pengumuman uji Freelance','Baca pengumuman ini.',true,'hrd','semua',
  (statement_timestamp() at time zone 'Asia/Jakarta')::date);
insert into hrd.broadcast_penerima(broadcast_id,karyawan_id)
values (md5('p104-freelance')::uuid,'P51-S-crew');
set local role authenticated;
select ok(hrd_absen_hari()->'tahan_pulang' @> '{"jumlah":1}','Crew pencatat masih memiliki pengumuman yang belum dikonfirmasi');
select is(hrd_catat_freelance(pg_temp.kirim(2,1,'pulang','16:00'))->>'status','menunggu_hrd',
  'Freelance pulang walau Crew pencatat belum konfirmasi');
select is(hrd_catat_freelance(pg_temp.kirim(5,5,'masuk','17:00'))->>'status','berjalan','Setelah pulang, pencatatan bisa membuka shift baru');
select is(hrd_catat_freelance(pg_temp.kirim(6,5,'pulang','17:30'))->>'status','menunggu_hrd','Shift baru dapat ditutup secara mandiri');

select set_config('request.jwt.claim.sub',pg_temp.uid('finance')::text,true);
select throws_ok($$select hrd_putus_shift_freelance(pg_temp.id(1),true,'')$$,
  '42501','AKSES_DITOLAK','Finance tidak memutus shift');
select throws_ok($$select hrd_isi_pulang_freelance(pg_temp.id(1),now(),'Uji peran')$$,
  '42501','AKSES_DITOLAK','Finance tidak mengisi jam pulang');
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
select set_config('request.jwt.claim.sub',pg_temp.uid('owner')::text,true);
select lives_ok($$select hrd_putus_shift_freelance(pg_temp.id(1),true,'Bukti uji lengkap')$$,'Owner menyetujui setelah kedua bukti OK');
select throws_ok($$select hrd_putus_shift_freelance(pg_temp.id(1),true,'')$$,
  'P0001','Shift sudah diputuskan atau tidak ditemukan.','Keputusan yang sudah disimpan tidak diulang');
select is((select f->>'status' from jsonb_array_elements(hrd_baca_shift_freelance()) f where f->>'id'=pg_temp.id(1)::text),
  'menunggu_pembayaran','Owner melihat status siap bayar');
select set_config('request.jwt.claim.sub',pg_temp.uid('finance')::text,true);
select is(jsonb_array_length(hrd_freelance_siap_bayar()),1,'P57 menerima satu shift disetujui');
select ok((select f->>'outlet_id'='03' and (f->>'nominal')::integer=44500 and not (f ? 'nomor_rekening')
  from jsonb_array_elements(hrd_freelance_siap_bayar()) f),'P57 menerima Outlet kerja dan nominal Sheet, data lengkap tetap di server');
reset role;
select ok((select diputus_oleh=pg_temp.uid('hrd') and diputus_pada is not null and catatan_hrd='Bukti uji tidak sesuai'
  from hrd.freelance_shift where id=pg_temp.id(5)),'Penolakan menyimpan pelaku, waktu dan catatan');


insert into hrd.freelance(id,nama,outlet_daftar_id,pelaku_daftar_id,nomor_whatsapp,bank,nomor_rekening,atas_nama)
select pg_temp.id(i),'Subjek Uji '||i,'03','P51-S-crew','08'||repeat('0',7)||i,'Bank Uji',repeat('0',7)||i,'Pemilik Uji'
from (values (30),(31),(32),(33)) x(i);
insert into hrd.freelance_shift(id,freelance_id,outlet_id,masuk)
select pg_temp.id(i+10),pg_temp.id(i),'03',statement_timestamp()-interval '14 hours' from (values (30),(31),(32),(33)) x(i);

set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('crew')::text,true);
select throws_ok($$select hrd_isi_pulang_freelance(pg_temp.id(40),now(),'Uji peran')$$,'42501',null,'Crew tidak mengisi pulang manual');
select set_config('request.jwt.claim.sub',pg_temp.uid('owner')::text,true);
select throws_ok($$select hrd_isi_pulang_freelance(pg_temp.id(40),now(),' ')$$,'P0001',
  'Isi alasan pulang manual (maksimal 500 karakter).','Owner wajib memberi alasan pulang manual');
select set_config('request.jwt.claim.sub',pg_temp.uid('manager')::text,true);
select throws_ok($$select hrd_isi_pulang_freelance(pg_temp.id(40),now(),'Uji peran')$$,'42501',null,'Manager tidak mengisi pulang manual');
select set_config('request.jwt.claim.sub',pg_temp.uid('hrd')::text,true);
select throws_ok($$select hrd_isi_pulang_freelance(pg_temp.id(40),now(),' ')$$,'P0001',
  'Isi alasan pulang manual (maksimal 500 karakter).','Pulang manual wajib alasan');
select throws_ok($$select hrd_isi_pulang_freelance(pg_temp.id(40),now(),repeat('a',501))$$,'P0001',
  'Isi alasan pulang manual (maksimal 500 karakter).','Alasan pulang manual maksimal 500 karakter');
select throws_ok($$select hrd_isi_pulang_freelance(pg_temp.id(40),now()-interval '15 hours','Uji waktu awal')$$,'P0001',
  'Jam pulang harus setelah jam masuk dan tidak melewati jam sekarang.','Pulang sebelum masuk ditolak');
select throws_ok($$select hrd_isi_pulang_freelance(pg_temp.id(40),now()+interval '1 hour','Uji waktu depan')$$,'P0001',
  'Jam pulang harus setelah jam masuk dan tidak melewati jam sekarang.','Waktu masa depan ditolak');
select lives_ok($$select hrd_isi_pulang_freelance(pg_temp.id(42),now()-interval '1 hour','Pulang uji HRD')$$,
  'HRD mengisi pulang manual pada shift tersendiri');
select lives_ok($$select hrd_putus_shift_freelance(pg_temp.id(43),false,'Bukti uji HRD')$$,
  'HRD memutus shift lain');
select set_config('request.jwt.claim.sub',pg_temp.uid('owner')::text,true);
select lives_ok($$select hrd_isi_pulang_freelance(pg_temp.id(40),now()-interval '1 hour','Crew lupa merekam')$$,'Owner mengisi waktu pulang');
select ok((select f->>'status'='menunggu_hrd' and (f->>'nominal')::integer=66000 and
  f->>'alasan_pulang_manual'='Crew lupa merekam'
  from jsonb_array_elements(hrd_baca_shift_freelance()) f where f->>'id'=pg_temp.id(40)::text),
  'Pulang manual tampil dan nominal tetap dibatasi');
select throws_ok($$select hrd_putus_shift_freelance(pg_temp.id(40),true,'')$$,'P0001',
  'Foto masuk dan pulang harus sudah diperiksa dan berstatus OK.','Pulang manual tidak menggantikan bukti foto');
select throws_ok($$select hrd_isi_pulang_freelance(pg_temp.id(40),now(),'Uji isi ulang')$$,'P0001',
  'Shift sudah ditutup atau tidak ditemukan.','Jam pulang yang sudah diisi tidak tertimpa');
select throws_ok($$select hrd_putus_shift_freelance(pg_temp.id(41),false,'')$$,'P0001',
  'Isi putusan dan alasan penolakan yang valid.','Penolakan shift terbuka wajib alasan');
select lives_ok($$select hrd_putus_shift_freelance(pg_temp.id(41),false,'Bukti tidak tersedia')$$,'Owner boleh menolak shift tanpa jam pulang');
reset role;
insert into storage.objects(bucket_id,name)
select 'hrd-absensi',pg_temp.uid('crew')||'/freelance/'||pg_temp.id(i)||'.jpg' from (values(70),(71)) uji(i);
set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('crew')::text,true);
select throws_ok($$select hrd_catat_freelance(pg_temp.kirim(70,40,'pulang','16:00') ||
  jsonb_build_object('freelance_id',pg_temp.id(30),'waktu_hp',statement_timestamp()-interval '2 hours'))$$,
  'P0001','Shift berjalan tidak ditemukan di Outlet ini.','Pulang offline yang tiba setelah isi manual ditolak');
select throws_ok($$select hrd_catat_freelance(pg_temp.kirim(71,41,'pulang','16:00') ||
  jsonb_build_object('freelance_id',pg_temp.id(31),'waktu_hp',statement_timestamp()-interval '2 hours'))$$,
  'P0001','Shift berjalan tidak ditemukan di Outlet ini.','Pulang offline yang tiba setelah shift ditolak HRD gagal');
select is((select f->>'aksi' from jsonb_array_elements(hrd_cari_freelance()) f where f->>'id'=pg_temp.id(31)::text),
  'masuk','Shift ditolak tidak menghalangi aksi masuk');
select is(hrd_catat_freelance(pg_temp.kirim(7,7,'masuk','19:00') ||
  jsonb_build_object('freelance_id',pg_temp.id(31),'offline',false))->>'status',
  'berjalan','Pencatatan baru tidak tertahan indeks shift terbuka');
reset role;
select is((select pulang_manual_oleh from hrd.freelance_shift where id=pg_temp.id(42)),pg_temp.uid('hrd'),
  'Audit pulang manual mencatat akun HRD');
select is((select diputus_oleh from hrd.freelance_shift where id=pg_temp.id(43)),pg_temp.uid('hrd'),
  'Audit putusan shift terpisah mencatat akun HRD');
select ok((select pulang_manual_oleh=pg_temp.uid('owner') and pulang_manual_pada is not null and pulang is not null
  from hrd.freelance_shift where id=pg_temp.id(40)),'Audit pulang manual menyimpan akun dan waktu');
select is((select diputus_oleh from hrd.freelance_shift where id=pg_temp.id(1)),pg_temp.uid('owner'),
  'Audit persetujuan shift mencatat akun Owner');
select ok((select pulang is null and keputusan='ditolak' and catatan_hrd='Bukti tidak tersedia'
  from hrd.freelance_shift where id=pg_temp.id(41)),'Penolakan tetap menyimpan jam pulang kosong dan alasan');
select ok(not exists(select from hrd.freelance_absen where id in (pg_temp.id(70),pg_temp.id(71))),
  'Dua kiriman pulang yang terlambat tidak membuat bukti baru');


insert into hrd.freelance(id,nama,outlet_daftar_id,pelaku_daftar_id,nomor_whatsapp,bank,nomor_rekening,atas_nama)
values (pg_temp.id(50),'Subjek Irisan Uji','04','P51-S-lain','08'||repeat('0',7)||'50','Bank Uji',repeat('0',7)||'50','Pemilik Uji');
insert into hrd.freelance_shift(id,freelance_id,outlet_id,masuk,pulang)
select pg_temp.id(51),pg_temp.id(50),'04',masuk,masuk+interval '2 hours'
from (select (pg_temp.kirim(51,51,'masuk','10:00')->>'waktu_hp')::timestamptz masuk) uji;
insert into storage.objects(bucket_id,name)
select 'hrd-absensi',pg_temp.uid('crew')||'/freelance/'||pg_temp.id(i)||'.jpg'
from generate_series(52,57) i;
create function pg_temp.irisan(n integer,s integer,jenis text,jam time) returns jsonb language sql stable as $$
  select pg_temp.kirim(n,s,jenis,jam)||jsonb_build_object('freelance_id',pg_temp.id(50))
$$;

set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('crew')::text,true);
select throws_ok($$select hrd_catat_freelance(pg_temp.irisan(52,52,'masuk','11:00'))$$,'P0001',
  'Jam shift freelance beririsan dengan shift lain untuk orang ini. Periksa kembali jam absen.',
  'Masuk offline di dalam shift selesai di Outlet lain ditolak');
select is(hrd_catat_freelance(pg_temp.irisan(53,53,'masuk','09:00'))->>'status','berjalan',
  'Masuk offline sebelum shift lain boleh disimpan');
select throws_ok($$select hrd_catat_freelance(pg_temp.irisan(54,53,'pulang','12:30'))$$,'P0001',
  'Jam pulang beririsan dengan shift lain untuk orang ini. Hubungi HRD untuk menyelesaikan shift.',
  'Pulang yang beririsan ditolak dengan petunjuk untuk Crew');
select is((select f->>'aksi' from jsonb_array_elements(hrd_cari_freelance()) f where f->>'id'=pg_temp.id(50)::text),
  'pulang','Pulang yang beririsan meninggalkan shift tetap terbuka');
select set_config('request.jwt.claim.sub',pg_temp.uid('hrd')::text,true);
select throws_ok($$select hrd_isi_pulang_freelance(pg_temp.id(53),
  (pg_temp.irisan(54,53,'pulang','10:30')->>'waktu_hp')::timestamptz,'Uji irisan')$$,'P0001',
  'Jam shift freelance beririsan dengan shift lain untuk orang ini. Periksa kembali jam absen.',
  'Pulang manual juga tidak dapat membuat irisan');
select set_config('request.jwt.claim.sub',pg_temp.uid('crew')::text,true);
select is(hrd_catat_freelance(pg_temp.irisan(54,53,'pulang','10:00'))->>'status','menunggu_hrd',
  'Pulang tepat waktu masuk shift berikutnya tidak beririsan');
select is(hrd_catat_freelance(pg_temp.irisan(55,55,'masuk','12:00'))->>'status','berjalan',
  'Masuk tepat waktu pulang shift sebelumnya tidak beririsan');
reset role;
select ok((select count(*)=3 from hrd.freelance_shift where freelance_id=pg_temp.id(50)),
  'Kiriman dengan waktu beririsan tidak membuat baris tambahan');


set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('hrd')::text,true);
select lives_ok($$select hrd_putus_shift_freelance(pg_temp.id(51),false,'Shift fiktif tidak sah')$$,
  'HRD dapat menolak shift yang sudah punya jam masuk dan pulang');
select set_config('request.jwt.claim.sub',pg_temp.uid('crew')::text,true);
select is(hrd_catat_freelance(pg_temp.irisan(56,55,'pulang','13:00'))->>'status','menunggu_hrd',
  'Shift lain ditutup sebelum mengirim shift pengganti');
select is(hrd_catat_freelance(pg_temp.irisan(52,52,'masuk','11:00'))->>'status','berjalan',
  'Shift ditolak tidak memblokir jam masuk offline yang sah');
select is(hrd_catat_freelance(pg_temp.irisan(57,52,'pulang','12:00'))->>'status','menunggu_hrd',
  'Shift ditolak tidak memblokir rentang shift pengganti');
reset role;

insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web)
values ('P104-owner-shift',pg_temp.uid('owner'),'04','Owner Uji Shift','Staff',true),
  ('P104-manager-shift',pg_temp.uid('manager'),'04','Manager Uji Shift','Staff',true),
  ('P104-hrd-shift',pg_temp.uid('hrd'),'04','HRD Uji Shift','Staff',true);
insert into hrd.freelance_shift(id,freelance_id,outlet_id,masuk)
values (pg_temp.id(60),pg_temp.id(0),'03',((statement_timestamp() at time zone 'Asia/Jakarta')::date-1+time '18:00') at time zone 'Asia/Jakarta');
set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('owner')::text,true);
select ok((select f->>'aksi' is null from jsonb_array_elements(hrd_cari_freelance()) f
  where f->>'id'=pg_temp.id(0)::text),'Owner Outlet lain tidak mendapat aksi pulang Freelance');
select throws_ok($$select hrd_catat_freelance(pg_temp.kirim(61,60,'pulang','18:10'))$$,
  'P0001','Shift berjalan tidak ditemukan di Outlet ini.','Owner tidak menutup shift lintas Outlet');
select throws_ok($$select hrd_daftar_freelance('{}')$$,'P0001',
  'Isi nama freelance (huruf saja, maksimal 40 karakter).','Registrasi Owner tetap mengikuti validasi nama');
reset role;
-- Tutup shift luar untuk menguji pencatatan baru di outlet Owner.
update hrd.freelance_shift set pulang=masuk+interval '10 minutes' where id=pg_temp.id(60);
set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('owner')::text,true);
select lives_ok($$insert into storage.objects(bucket_id,name) values
  ('hrd-absensi',auth.uid()||'/freelance/'||pg_temp.id(62)||'.jpg'),
  ('hrd-absensi',auth.uid()||'/freelance/'||pg_temp.id(63)||'.jpg')$$,
  'Owner dapat mengunggah foto shift pada folder akunnya');
select is(hrd_catat_freelance(pg_temp.kirim(62,62,'masuk','19:00'))->>'outlet_id','04','Shift Owner masuk di Outlet sesi');
select is(hrd_catat_freelance(pg_temp.kirim(63,62,'pulang','20:00'))->>'status','menunggu_hrd','Owner menutup shift di Outlet sesi');
select set_config('request.jwt.claim.sub',pg_temp.uid('manager')::text,true);
select throws_ok($$select hrd_cari_freelance()$$,'42501',null,'Manager tertaut tetap tidak mengakses catat shift');
select set_config('request.jwt.claim.sub',pg_temp.uid('hrd')::text,true);
select throws_ok($$select hrd_catat_freelance(pg_temp.kirim(64,64,'masuk','21:00'))$$,'42501',null,'HRD tertaut tetap tidak mencatat shift Crew');

select * from finish();
rollback;
