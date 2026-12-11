begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

create function pg_temp.uid(nama text) returns uuid language sql immutable as $$select md5('p21b-'||nama)::uuid$$;
create function pg_temp.aktor(nama text) returns text language sql as $$
  select set_config('request.jwt.claim.sub',pg_temp.uid(nama)::text,true)
$$;
insert into public.undangan(alamat,peran)
select 'p21b-'||nama||chr(64)||'example.test',nama::public.peran
from unnest(array['owner','hrd','manager','finance']) nama;
insert into auth.users(id,email,raw_app_meta_data)
select pg_temp.uid(nama),'p21b-'||nama||chr(64)||'example.test','{"provider":"google"}'
from unnest(array['owner','hrd','manager','finance']) nama;
insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web,wajib_absen,tarif_jam_khusus,setor_tunai_tetap,
  skema_manual,menggantikan_id,tanggal_tercatat,email,telepon)
select 'P21B-'||nama,pg_temp.uid(nama),'03','Karyawan Uji '||nama,'Staff',true,true,12000,4000,'Manual','UJI-LAMA',
  '2025-01-01','p21b-'||nama||chr(64)||'example.test',repeat('0',8)||'1234'
from unnest(array['owner','finance']) nama;
insert into hrd.karyawan_rahasia(karyawan_id,nik,nomor_rekening,foto_ktp)
values('P21B-finance',repeat('0',12)||'1234','uji-rekening-1234','foto-uji/ktp/berkas-uji.jpg');
insert into hrd.pengajuan_data(id,pengaju_id,karyawan_id,outlet_id,jenis,data)
values(pg_temp.uid('foto'),pg_temp.uid('finance'),'P21B-finance','03','perubahan',
  '{"foto":"uji/karyawan/p21b-pengajuan.jpg","foto_ktp":"uji/ktp/p21b-pengajuan.jpg"}'),
  (pg_temp.uid('hubung'),pg_temp.uid('manager'),'P21B-finance','03','hubungkan_akun','{}');
insert into storage.objects(bucket_id,name) values
  ('hrd-foto','uji/karyawan/p21b-pengajuan.jpg'),('hrd-foto','uji/ktp/p21b-pengajuan.jpg');

set local role authenticated;
select pg_temp.aktor('manager');
select is(hrd_daftar_karyawan()->'pengelola','[]'::jsonb,'Manager tidak mendapat daftar pengelola');
select is_empty('select alamat from public.undangan','131: Manager tidak membaca alamat lengkap lewat RLS');
select throws_ok($$select hrd_ganti_peran_karyawan('{"id":"P21B-finance","peran":"crew"}')$$,'42501','AKSES_DITOLAK','Manager tidak mengganti peran');
select throws_ok($$insert into public.undangan(alamat,peran) values('tes-p21b'||chr(64)||'example.test','hrd')$$,'42501',null,'Manager tidak mengundang');
select throws_ok($$select hrd_akses_karyawan('{"id":"P21B-finance","aksi":"aktifkan_kembali","alasan":"Uji"}')$$,'42501','AKSES_DITOLAK','Manager tidak mengaktifkan kembali');
select throws_ok($$select hrd_buka_foto_ktp('{"id":"P21B-finance"}')$$,'42501','AKSES_DITOLAK','Manager tidak membuka KTP');

select pg_temp.aktor('hrd');
select is(hrd_daftar_karyawan()->'pengelola','[]'::jsonb,'HRD tidak mendapat daftar pengelola');
select is_empty('select alamat from public.undangan','131: HRD tidak membaca alamat lengkap lewat RLS');
select throws_ok($$select hrd_ganti_peran_karyawan('{"id":"P21B-finance","peran":"crew"}')$$,'42501','AKSES_DITOLAK','HRD tidak mengganti peran');
select throws_ok($$insert into public.undangan(alamat,peran) values('tes-p21b'||chr(64)||'example.test','hrd')$$,'42501',null,'HRD tidak mengundang');
select is((select count(*) from public.hrd_terakhir_masuk() where karyawan_id='P21B-finance'),0::bigint,
  'P59: waktu masuk pengelola dikecualikan dari HRD');
select is(hrd_detail_karyawan('{"id":"P21B-finance"}')->>'akun','Aktif','Peran Finance terhubung tampil Aktif');
select is(hrd_detail_karyawan('{"id":"P21B-finance"}')->>'telepon','•••• 1234','No. HP tersamar saat detail dibuka');
select ok(not (hrd_buka_rahasia('{"id":"P21B-finance"}') ? 'foto_ktp'),'Buka data rahasia tidak membuka KTP');
select is(hrd_buka_foto_ktp('{"id":"P21B-finance"}'),'foto-uji/ktp/berkas-uji.jpg','HRD dapat membuka KTP secara terpisah');
select is(hrd_foto_pengajuan(jsonb_build_object('id',pg_temp.uid('foto')))->>'foto',
  'uji/karyawan/p21b-pengajuan.jpg','HRD boleh melihat foto pengajuan');
select is((select count(*) from storage.objects where bucket_id='hrd-foto' and name='uji/ktp/p21b-pengajuan.jpg'),
  0::bigint,'Pratinjau foto karyawan tidak membuka KTP dalam pengajuan');
select is(hrd_foto_pengajuan(jsonb_build_object('id',pg_temp.uid('foto'),'buka_ktp',true))->>'foto',
  'uji/ktp/p21b-pengajuan.jpg','HRD mencatat pembukaan foto KTP pengajuan');
select ok(exists(select from jsonb_array_elements(hrd_detail_karyawan('{"id":"P21B-finance"}')->'riwayat') r
  where (r->>'id')::bigint<0 and r->>'aksi'='Buka foto KTP'),'Riwayat juga memuat pembukaan KTP pengajuan');
select is(hrd_foto_pengajuan(jsonb_build_object('id',pg_temp.uid('hubung')))->>'gmail_lama',
  'p21•••'||chr(64)||'example.test','Gmail lama tersamar saat persetujuan');
select is(hrd_foto_pengajuan(jsonb_build_object('id',pg_temp.uid('hubung')))->>'gmail_baru',
  'p21b-manager'||chr(64)||'example.test','HRD bisa membandingkan Gmail baru');
select lives_ok($$select hrd_ubah_karyawan('{"id":"P21B-finance","nama_lengkap":"Nama Uji Baru","tarif_jam_khusus":null,"tampil_di_web":false}')$$,
  'Simpan perubahan kerja menolak perubahan kolom tersembunyi dengan mengabaikannya');
reset role;
select ok((select nama_lengkap='Nama Uji Baru' and tarif_jam_khusus=12000 and setor_tunai_tetap=4000
  and tampil_di_web and wajib_absen and skema_manual='Manual' and menggantikan_id='UJI-LAMA' from hrd.karyawan where id='P21B-finance'),
  'Kolom tersembunyi tetap utuh');
select is((select count(*) from hrd.karyawan_riwayat where karyawan_id='P21B-finance' and aksi='Buka foto KTP'),1::bigint,'Buka KTP masuk Riwayat');

update auth.users set last_sign_in_at='2026-12-11T02:00:00Z' where id=pg_temp.uid('finance');
set local role authenticated;
select pg_temp.aktor('owner');
select ok(exists(select from jsonb_array_elements(hrd_daftar_karyawan()->'pengelola') u
  where u->>'alamat'='p21b-hrd'||chr(64)||'example.test'),'Owner membaca akun pengelola tanpa karyawan');
select ok(not exists(select from jsonb_array_elements(hrd_daftar_karyawan()->'pengelola') u
  where u->>'alamat'='p21b-finance'||chr(64)||'example.test'),'Akun terhubung tidak diduplikasi');
select is((select terakhir_masuk from public.hrd_terakhir_masuk() where karyawan_id='P21B-finance'),
  '2026-12-11T02:00:00Z'::timestamptz,'P59: Owner menerima jam masuk dari Supabase Auth');
select lives_ok($$select hrd_ganti_peran_karyawan('{"id":"P21B-finance","peran":"crew"}')$$,'Owner bisa menjadikan Team Outlet');
select pg_temp.aktor('hrd');
select is((select terakhir_masuk from public.hrd_terakhir_masuk() where karyawan_id='P21B-finance'),
  '2026-12-11T02:00:00Z'::timestamptz,'P59: HRD menerima jam masuk Crew dari Supabase Auth');
select pg_temp.aktor('owner');
select lives_ok($$select hrd_ganti_peran_karyawan('{"id":"P21B-finance","peran":"finance"}')$$,'Owner bisa mengembalikan peran Finance');
select results_eq($$
  select r.peran_lama::text,r.peran_baru::text,r.peran_pelaku::text
  from public.hrd_riwayat_akses r join public.hrd_terakhir_masuk() m on m.undangan_id=r.undangan_id
  where m.karyawan_id='P21B-finance' and r.aksi='ganti_peran' order by r.id
$$,$$values ('finance','crew','owner'),('crew','finance','owner')$$,'P59: RPC ganti peran menulis satu peristiwa per perubahan');
savepoint p59_akun_tertaut;
reset role;
update hrd.karyawan set email=(select email from auth.users where id=pg_temp.uid('manager')) where id='P21B-finance';
set local role authenticated;
select is((select peran from public.hrd_terakhir_masuk() where karyawan_id='P21B-finance'),
  'finance'::public.peran,'P59: peran dibaca dari profil tertaut saat Gmail karyawan berbeda');
select lives_ok($$select hrd_ganti_peran_karyawan('{"id":"P21B-finance","peran":"inventory"}')$$,
  'P59: perubahan peran memakai undangan yang tertaut');
select is((select peran from public.hrd_terakhir_masuk() where karyawan_id='P21B-finance'),
  'inventory'::public.peran,'P59: peran baru terlihat pada profil tertaut');
select pg_temp.aktor('manager');
select is(public.peran_saya(),'manager'::public.peran,'P59: undangan milik akun lain tetap Manager');
rollback to savepoint p59_akun_tertaut;
select throws_ok($$update public.undangan set aktif=false
  where alamat='p21b-finance'||chr(64)||'example.test'$$,'P0001',
  'Gunakan Resign / dikeluarkan untuk menutup akses karyawan.','Owner tidak mencabut akses karyawan lewat undangan');
select pg_temp.aktor('hrd');
select throws_ok($$select hrd_akses_karyawan(jsonb_build_object('id','P21B-finance','aksi','resign',
  'tanggal_keluar',(now() at time zone 'Asia/Jakarta')::date-1,'jenis_resign','baik-baik'))$$,
  'P0001','Tanggal keluar paling awal hari ini.','Resign tidak boleh diberi tanggal lampau');
select lives_ok($$select hrd_akses_karyawan(jsonb_build_object('id','P21B-finance','aksi','resign',
  'tanggal_keluar',(now() at time zone 'Asia/Jakarta')::date,'jenis_resign','baik-baik'))$$,'HRD bisa menyimpan resign Finance hari ini');
select is(hrd_detail_karyawan('{"id":"P21B-finance"}')->>'akun','Aktif','Status akun masih Aktif pada hari keluar');
select set_config('p21k.broadcast',hrd_kirim_broadcast('{"judul":"Pengumuman Uji","isi":"Uji hari keluar","target":"semua"}')::text,true);
select pg_temp.aktor('finance');
select is(peran_saya(),'finance'::public.peran,'RLS mempertahankan peran pada hari keluar');
select is(jsonb_array_length(hrd_pengumuman(jsonb_build_object('id',current_setting('p21k.broadcast')))),1,
  'Lonceng masih menerima pengumuman pada hari keluar');
reset role;
select is(periksa_token(jsonb_build_object('user_id',pg_temp.uid('finance'),'claims','{}'::jsonb))->'claims',
  '{}'::jsonb,'Refresh masih berhasil pada hari keluar');
set local role authenticated;
select pg_temp.aktor('hrd');
select lives_ok($$select hrd_akses_karyawan('{"id":"P21B-finance","aksi":"aktifkan_kembali","alasan":"Batal keluar"}')$$,
  'HRD dapat membatalkan resign sebelum akses tertutup');
select pg_temp.aktor('finance');
select is(peran_saya(),'finance'::public.peran,'Membatalkan resign tidak memutus akses');
select pg_temp.aktor('hrd');
select lives_ok($$select hrd_akses_karyawan(jsonb_build_object('id','P21B-finance','aksi','resign',
  'tanggal_keluar',(now() at time zone 'Asia/Jakarta')::date+1,'jenis_resign','baik-baik'))$$,'HRD bisa menjadwalkan resign besok');
reset role;
-- Simulasikan hari berikutnya tanpa mengubah tanggal lewat RPC.
update hrd.karyawan set tanggal_keluar=(now() at time zone 'Asia/Jakarta')::date-1 where id='P21B-finance';
set local role authenticated;
select pg_temp.aktor('owner');
select throws_ok($$select hrd_ganti_peran_karyawan('{"id":"P21B-finance","peran":"crew"}')$$,
  'P0001','Aktifkan kembali karyawan sebelum mengganti peran.','Ganti peran terkunci setelah tanggal keluar');
select pg_temp.aktor('hrd');
select throws_ok($$select hrd_akses_karyawan('{"id":"P21B-finance","aksi":"kirim_ulang"}')$$,
  'P0001','Aktifkan kembali karyawan sebelum mengubah akses.','Kirim ulang terkunci setelah tanggal keluar');
select pg_temp.aktor('finance');
select is(peran_saya(),null::public.peran,'Finance kehilangan akses setelah tanggal keluar');
select throws_ok($$select hrd_pengumuman('{}')$$,'42501','AKSES_DITOLAK','Lonceng tertutup setelah tanggal keluar');
reset role;
select ok((select u.aktif and u.peran='finance' and u.alamat=k.email
  from hrd.karyawan k join public.profil p on p.id=k.akun_id join public.undangan u on u.id=p.undangan_id
  where k.id='P21B-finance'),'Resign menyimpan undangan aktif, peran, Gmail, dan tautan profil');
select is(periksa_token(jsonb_build_object('user_id',pg_temp.uid('finance'),'claims','{}'::jsonb))#>>'{error,message}',
  'AKSES_DICABUT','Refresh Finance ditolak setelah tanggal keluar');
set local role authenticated;
select pg_temp.aktor('hrd');
select throws_ok($$select hrd_akses_karyawan('{"id":"P21B-finance","aksi":"aktifkan_kembali","alasan":" "}')$$,
  'P0001','Isi alasan aktifkan kembali.','Alasan aktifkan kembali wajib');
select lives_ok($$select hrd_akses_karyawan('{"id":"P21B-finance","aksi":"aktifkan_kembali","alasan":"Kembali bekerja"}')$$,
  'HRD boleh mengaktifkan kembali');
select pg_temp.aktor('finance');
select is(peran_saya(),'finance'::public.peran,'Peran dan Gmail yang sama kembali aktif');
select is(hrd_detail_karyawan('{}')->>'id','P21B-finance','Finance terhubung kembali membaca data diri sendiri');
select throws_ok($$select hrd_detail_karyawan('{"id":"P21B-owner"}')$$,
  '42501','AKSES_DITOLAK','Finance terhubung tidak membaca detail karyawan lain');
reset role;
select is(periksa_token(jsonb_build_object('user_id',pg_temp.uid('finance'),'claims','{}'::jsonb))->'claims',
  '{}'::jsonb,'Refresh Finance dipulihkan ke Gmail yang sama');
select ok((select tanggal_keluar is null and jenis_resign is null and akun_id=pg_temp.uid('finance') from hrd.karyawan where id='P21B-finance'),
  'Aktifkan kembali mengosongkan status resign dan menjaga referensi akun');
select is((select sesudah->>'alasan' from hrd.karyawan_riwayat where karyawan_id='P21B-finance' and aksi='Aktifkan kembali' order by id desc limit 1),
  'Kembali bekerja','Alasan tersimpan di Riwayat');
update public.undangan set aktif=false where peran='owner' and alamat<>'p21b-owner'||chr(64)||'example.test';
set local role authenticated;
select pg_temp.aktor('hrd');
select throws_ok($$select hrd_akses_karyawan(jsonb_build_object('id','P21B-owner','aksi','resign',
  'tanggal_keluar',(now() at time zone 'Asia/Jakarta')::date+2,'jenis_resign','baik-baik'))$$,
  'P0001','Owner terakhir tidak dapat di-resign.','Resign terjadwal juga melindungi Owner terakhir');
reset role;
-- Keadaan sesudah P21a mengganti Gmail lama dengan akun penghubung.
update hrd.karyawan set email='p21b-manager'||chr(64)||'example.test',akun_id=pg_temp.uid('manager')
where id='P21B-finance';
set local role authenticated;
select pg_temp.aktor('owner');
select ok(exists(select from jsonb_array_elements(hrd_daftar_karyawan()->'pengelola') u
  where u->>'alamat'='p21b-finance'||chr(64)||'example.test' and (u->>'aktif')::boolean),
  'Gmail pengelola lama muncul sebagai baris sendiri setelah karyawan ditautkan ulang');
update public.undangan set aktif=false where alamat='p21b-finance'||chr(64)||'example.test';
select pg_temp.aktor('finance');
select is(peran_saya(),null::public.peran,'Owner bisa mencabut akses Gmail pengelola lama');
reset role;
insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,email,tanggal_keluar)
values('P21K-crew','03','Contoh Crew','Staff',true,'p21k-crew'||chr(64)||'example.test',(now() at time zone 'Asia/Jakarta')::date-1);
insert into public.undangan(alamat,peran) values('p21k-crew'||chr(64)||'example.test','crew');
set local role authenticated;
select pg_temp.aktor('owner');
select throws_ok($$update public.undangan set peran='manager' where alamat='p21k-crew'||chr(64)||'example.test'$$,
  'P0001','Karyawan harus menautkan akun sebelum mengganti peran.','Undangan Crew yang belum ditautkan tidak bisa dipromosikan untuk melewati resign');
reset role;
insert into auth.users(id,email,raw_app_meta_data)
values(pg_temp.uid('crew-baru'),'p21k-crew'||chr(64)||'example.test','{"provider":"google"}');
select is(periksa_token(jsonb_build_object('user_id',pg_temp.uid('crew-baru'),'claims','{}'::jsonb))#>>'{error,message}',
  'AKSES_DICABUT','Masuk pertama sesudah tanggal keluar ditolak');
select is((select akun_id from hrd.karyawan where id='P21K-crew'),pg_temp.uid('crew-baru'),
  'Masuk pertama tetap menautkan satu karyawan yang cocok');
-- Simulasi profil lama yang dibuat ketika login pertama belum menyimpan tautan.
update hrd.karyawan set akun_id=null where id='P21K-crew';
set local role authenticated;
select pg_temp.aktor('hrd');
select lives_ok($$select hrd_akses_karyawan('{"id":"P21K-crew","aksi":"aktifkan_kembali","alasan":"Bekerja kembali"}')$$,
  'Aktifkan kembali memulihkan Crew yang pertama mencoba masuk saat resign');
select pg_temp.aktor('crew-baru');
select is(peran_saya(),'crew'::public.peran,'Crew bisa masuk dengan undangan dan profil yang sama');
reset role;
-- Undangan pengelola tidak menautkan profil ke baris karyawan saat masuk.
insert into public.undangan(alamat,peran)
select 'p21k-belum-'||nama||chr(64)||'example.test',nama::public.peran
from unnest(array['hrd','manager','finance']) nama;
insert into public.undangan(alamat,peran)
values('p21k-belum-finance-cabut'||chr(64)||'example.test','finance');
insert into auth.users(id,email,raw_app_meta_data)
select pg_temp.uid('belum-'||nama),'p21k-belum-'||nama||chr(64)||'example.test','{"provider":"google"}'
from unnest(array['hrd','manager','finance','finance-cabut']) nama;
update public.undangan set aktif=false where alamat='p21k-belum-finance-cabut'||chr(64)||'example.test';
insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,email,tanggal_keluar)
select 'P21K-belum-'||nama,'03','Contoh '||nama,'Staff',nama<>'finance-cabut','p21k-belum-'||nama||chr(64)||'example.test',
  (now() at time zone 'Asia/Jakarta')::date
from unnest(array['hrd','manager','finance','finance-cabut']) nama;
insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,email,tanggal_keluar)
values('P21K-arsip-finance','03','Contoh Arsip Finance','Staff','p21k-belum-finance'||chr(64)||'example.test',
  (now() at time zone 'Asia/Jakarta')::date-10);
select is(periksa_token(jsonb_build_object('user_id',pg_temp.uid('belum-finance'),'claims','{}'::jsonb))->'claims',
  '{}'::jsonb,'Refresh Finance tanpa tautan masih aktif pada hari keluar meski ada arsip Gmail sama');
set local role authenticated;
select pg_temp.aktor('belum-finance');
select is(peran_saya(),'finance'::public.peran,'Sesi Finance tanpa tautan tetap aktif bila Gmail juga dipakai baris aktif');
reset role;
update hrd.karyawan set tanggal_keluar=tanggal_keluar-1 where id like 'P21K-belum-%';
select results_eq($$select nama,periksa_token(jsonb_build_object('user_id',pg_temp.uid('belum-'||nama),'claims','{}'::jsonb))#>>'{error,message}'
  from unnest(array['finance','hrd','manager']) nama$$,
  $$values ('finance','AKSES_DICABUT'),('hrd','AKSES_DICABUT'),('manager','AKSES_DICABUT')$$,
  'Refresh Finance, HRD, dan Manager tanpa tautan ditolak setelah tanggal keluar');
set local role authenticated;
select pg_temp.aktor('belum-finance');
select is(peran_saya(),null::public.peran,'Sesi Finance tanpa tautan kehilangan peran setelah tanggal keluar');
select pg_temp.aktor('owner');
select throws_ok($$update public.undangan set aktif=false where alamat='p21k-belum-finance'||chr(64)||'example.test'$$,
  'P0001','Gunakan Resign / dikeluarkan untuk menutup akses karyawan.','Owner tidak dapat mencabut undangan pengelola yang cocok lewat Gmail');
select lives_ok($$select hrd_akses_karyawan('{"id":"P21K-belum-finance","aksi":"aktifkan_kembali","alasan":"Kembali bekerja"}')$$,
  'Owner dapat mengaktifkan kembali Finance tanpa tautan');
select pg_temp.aktor('belum-finance');
select is(peran_saya(),'finance'::public.peran,'Sesi Finance tanpa tautan pulih dengan peran yang sama');
reset role;
select is(periksa_token(jsonb_build_object('user_id',pg_temp.uid('belum-finance'),'claims','{}'::jsonb))->'claims',
  '{}'::jsonb,'Refresh Finance tanpa tautan pulih dengan akun yang sama');
select ok((select akun_id is null from hrd.karyawan where id='P21K-belum-finance'),'Pemulihan Finance tidak mengubah tautan profil');

set local role authenticated;
select pg_temp.aktor('owner');
select lives_ok($$select hrd_akses_karyawan('{"id":"P21K-belum-finance-cabut","aksi":"aktifkan_kembali","alasan":"Kembali bekerja"}')$$,
  'Status kerja dapat dipulihkan walau undangan nonaktif tanpa jejak Cabut akses');
reset role;
select is(periksa_token(jsonb_build_object('user_id',pg_temp.uid('belum-finance-cabut'),'claims','{}'::jsonb))#>>'{error,message}',
  'AKSES_DICABUT','Undangan nonaktif tanpa jejak Cabut akses tetap nonaktif');

-- Jejak Cabut akses lama, termasuk undangan yang kemudian dipakai karyawan lain.
insert into public.undangan(alamat,peran)
select 'p21k-lama-'||nama||chr(64)||'example.test',peran::public.peran
from (values ('crew','crew'),('manager','manager'),('bersama','crew'),('arsip','crew'),('tanpa-tautan','manager'),('tanpa-undangan','crew')) x(nama,peran);
insert into auth.users(id,email,raw_app_meta_data)
select pg_temp.uid('lama-'||nama),'p21k-lama-'||nama||chr(64)||'example.test','{"provider":"google"}'
from unnest(array['crew','manager','bersama','arsip','tanpa-tautan','tanpa-undangan']) nama;
update public.undangan set aktif=false where alamat like 'p21k-lama-%';
insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web,email)
select 'P21K-lama-'||nama,case when nama in ('crew','manager') then pg_temp.uid('lama-'||nama) end,'03','Contoh Lama '||nama,'Staff',false,
  'p21k-lama-'||nama||chr(64)||'example.test'
from unnest(array['crew','manager','bersama','arsip','tanpa-tautan','tanpa-undangan']) nama;
insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web,email,tanggal_keluar)
values('P21K-pemakai-lain',pg_temp.uid('lama-bersama'),'03','Contoh Pemakai','Staff',true,
  'p21k-alamat-lain'||chr(64)||'example.test',(now() at time zone 'Asia/Jakarta')::date-10);
insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,email,tanggal_keluar)
values('P21K-duplikat-arsip','03','Contoh Arsip Crew','Staff','p21k-lama-arsip'||chr(64)||'example.test',
  (now() at time zone 'Asia/Jakarta')::date-10);
insert into hrd.karyawan_riwayat(karyawan_id,aksi,sebelum,sesudah)
select k.id,'cabut',hrd.proyeksi(k,false) || '{"tampil_di_web":true}',
  case k.id when 'P21K-lama-crew' then hrd.proyeksi(k,false)-'peran'
    when 'P21K-lama-tanpa-undangan' then hrd.proyeksi(k,false) || '{"peran":null}'
    else hrd.proyeksi(k,false) end
from hrd.karyawan k where k.id like 'P21K-lama-%';

set local role authenticated;
select pg_temp.aktor('hrd');
select throws_ok($$select hrd_akses_karyawan('{"id":"P21K-lama-crew","aksi":"aktifkan_kembali","alasan":"Kembali bekerja"}')$$,
  'P0001','Karyawan belum resign.','Akses lama memerlukan Resign sebelum Aktifkan kembali');
select lives_ok($$select hrd_akses_karyawan(jsonb_build_object('id',id,'aksi','resign','jenis_resign','baik-baik',
  'tanggal_keluar',(now() at time zone 'Asia/Jakarta')::date))
  from unnest(array['P21K-lama-crew','P21K-lama-manager','P21K-lama-bersama','P21K-lama-arsip','P21K-lama-tanpa-tautan','P21K-lama-tanpa-undangan']) id$$,
  'Karyawan dengan riwayat cabut lama dapat dijadwalkan resign');
select lives_ok($$select hrd_akses_karyawan(jsonb_build_object('id',id,'aksi','aktifkan_kembali','alasan','Kembali bekerja'))
  from unnest(array['P21K-lama-crew','P21K-lama-manager']) id$$,
  'HRD dapat memulihkan Crew dan Manager yang tertaut');
select lives_ok($$select hrd_akses_karyawan('{"id":"P21K-lama-arsip","aksi":"aktifkan_kembali","alasan":"Kembali bekerja"}')$$,
  'Arsip dengan Gmail sama tidak menghalangi pemulihan undangan Crew');
select throws_ok($$select hrd_akses_karyawan('{"id":"P21K-lama-bersama","aksi":"aktifkan_kembali","alasan":"Kembali bekerja"}')$$,
  'P0001','Undangan dipakai atau cocok dengan data karyawan lain.',
  'Pemulihan ditolak ketika undangan masih tertaut ke karyawan lain yang sudah resign');
select lives_ok($$select hrd_akses_karyawan('{"id":"P21K-lama-tanpa-tautan","aksi":"aktifkan_kembali","alasan":"Kembali bekerja"}')$$,
  'Status kerja Manager tanpa tautan dapat pulih tanpa mengaktifkan undangan yang dimatikan terpisah');
select lives_ok($$select hrd_akses_karyawan('{"id":"P21K-lama-tanpa-undangan","aksi":"aktifkan_kembali","alasan":"Kembali bekerja"}')$$,
  'Status kerja Crew dapat dipulihkan jika saat Cabut akses belum ada undangan');
reset role;
select results_eq($$select k.id,k.tampil_di_web,u.aktif,u.peran::text from hrd.karyawan k
  join public.undangan u on u.alamat=k.email where k.id like 'P21K-lama-%' order by k.id$$,
  $$values ('P21K-lama-arsip',true,true,'crew'),('P21K-lama-bersama',false,false,'crew'),('P21K-lama-crew',true,true,'crew'),('P21K-lama-manager',true,true,'manager'),('P21K-lama-tanpa-tautan',false,false,'manager'),('P21K-lama-tanpa-undangan',false,false,'crew')$$,
  'Tampil di Web dan undangan pulih hanya pada karyawan yang berhak dengan peran semula');
select results_eq($$select nama,periksa_token(jsonb_build_object('user_id',pg_temp.uid('lama-'||nama),'claims','{}'::jsonb))->'claims'
  from unnest(array['crew','manager','arsip']) nama$$,$$values ('crew','{}'::jsonb),('manager','{}'::jsonb),('arsip','{}'::jsonb)$$,
  'Akun lama yang dipulihkan dapat masuk dengan identitas yang sama');
select is(periksa_token(jsonb_build_object('user_id',pg_temp.uid('lama-tanpa-tautan'),'claims','{}'::jsonb))#>>'{error,message}',
  'AKSES_DICABUT','Jejak cabut pada pengelola tanpa tautan tidak menghidupkan undangan yang dimatikan terpisah');
select ok((select tanggal_keluar is not null from hrd.karyawan where id='P21K-lama-bersama'),
  'Kegagalan pemulihan tidak mengosongkan tanggal keluar');
select is((select count(*) from hrd.karyawan_riwayat
  where karyawan_id like 'P21K-lama-%' and sesudah->>'pulihkan_cabut_lama'='true'),3::bigint,
  'Pemulihan undangan lama tercatat di Riwayat');

-- Arsip ganda dengan Gmail sama tidak mengalahkan tautan profil seorang Owner.
insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,email,tanggal_keluar)
values('P21K-owner-arsip','03','Contoh Arsip Owner','Staff','p21b-owner'||chr(64)||'example.test',
  (now() at time zone 'Asia/Jakarta')::date-1);
select is(periksa_token(jsonb_build_object('user_id',pg_temp.uid('owner'),'claims','{}'::jsonb))->'claims',
  '{}'::jsonb,'Refresh Owner tertaut tetap aktif walau ada arsip lepas dengan Gmail sama');
set local role authenticated;
select pg_temp.aktor('owner');
select is(peran_saya(),'owner'::public.peran,'Sesi Owner tertaut mengikuti baris yang tertaut');
reset role;
-- Uji Owner tanpa tautan dengan baris kerja dan arsip sekaligus.
update hrd.karyawan set akun_id=null where id='P21B-owner';
select is(periksa_token(jsonb_build_object('user_id',pg_temp.uid('owner'),'claims','{}'::jsonb))->'claims',
  '{}'::jsonb,'Baris aktif lewat Gmail menjaga refresh Owner tanpa tautan walau ada arsip');
set local role authenticated;
select pg_temp.aktor('owner');
select is(peran_saya(),'owner'::public.peran,'Baris aktif lewat Gmail menjaga peran Owner tanpa tautan');
select throws_ok($$select hrd_akses_karyawan(jsonb_build_object('id','P21B-owner','aksi','resign',
  'tanggal_keluar',(now() at time zone 'Asia/Jakarta')::date,'jenis_resign','baik-baik'))$$,
  'P0001','Owner terakhir tidak dapat di-resign.','Gmail Owner terakhir tetap dilindungi bila akun_id kosong');
reset role;
insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,email)
values('P21K-owner-aktif-lain','03','Contoh Baris Aktif Owner','Staff','p21b-owner'||chr(64)||'example.test');
set local role authenticated;
select pg_temp.aktor('owner');
select lives_ok($$select hrd_akses_karyawan(jsonb_build_object('id','P21K-owner-aktif-lain','aksi','resign',
  'tanggal_keluar',(now() at time zone 'Asia/Jakarta')::date,'jenis_resign','baik-baik'))$$,
  'Resign satu baris tidak menghilangkan Owner bila baris aktif lain menjaga akun yang sama');
reset role;
update hrd.karyawan set tanggal_keluar=(now() at time zone 'Asia/Jakarta')::date-1 where id='P21K-owner-aktif-lain';
insert into public.undangan(alamat,peran) values('p21k-owner-cadangan'||chr(64)||'example.test','owner');
insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,email,tanggal_keluar)
values('P21K-owner-cadangan','03','Contoh Owner Cadangan','Staff','p21k-owner-cadangan'||chr(64)||'example.test',
  (now() at time zone 'Asia/Jakarta')::date+1);
insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,email,tanggal_keluar)
values('P21K-arsip-cadangan','03','Contoh Arsip Cadangan','Staff','p21k-owner-cadangan'||chr(64)||'example.test',
  (now() at time zone 'Asia/Jakarta')::date-10);
set local role authenticated;
select pg_temp.aktor('owner');
select throws_ok($$select hrd_akses_karyawan(jsonb_build_object('id','P21B-owner','aksi','resign',
  'tanggal_keluar',(now() at time zone 'Asia/Jakarta')::date,'jenis_resign','baik-baik'))$$,
  'P0001','Owner terakhir tidak dapat di-resign.','Owner cadangan yang sudah dijadwalkan resign tidak dihitung');
select lives_ok($$select hrd_akses_karyawan('{"id":"P21K-owner-cadangan","aksi":"aktifkan_kembali","alasan":"Batal keluar"}')$$,
  'Jadwal resign Owner cadangan bisa dibatalkan');
select lives_ok($$select hrd_akses_karyawan(jsonb_build_object('id','P21B-owner','aksi','resign',
  'tanggal_keluar',(now() at time zone 'Asia/Jakarta')::date,'jenis_resign','baik-baik'))$$,
  'Owner boleh resign jika Owner cadangan tetap aktif');
reset role;
update hrd.karyawan set tanggal_keluar=(now() at time zone 'Asia/Jakarta')::date-1 where id='P21B-owner';
select is(periksa_token(jsonb_build_object('user_id',pg_temp.uid('owner'),'claims','{}'::jsonb))#>>'{error,message}',
  'AKSES_DICABUT','Refresh Owner tanpa tautan ditolak sesudah tanggal keluar saat Owner cadangan tersedia');
select * from finish();
rollback;
