begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();
create function pg_temp.uid(n text) returns uuid language sql immutable as $$ select md5('p36-'||n)::uuid $$;
create function pg_temp.alamat(n text) returns text language sql immutable as $$ select 'p36-'||n||chr(64)||'example.test' $$;
insert into public.undangan(alamat,peran)
select pg_temp.alamat(n),p::public.peran from (values
 ('crew','crew'),('beda','crew'),('logistik','logistik'),('owner','owner'),('manager','manager'),('hrd','hrd')) a(n,p);
insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,email)
values ('P36-A','03','Crew contoh A','Staff',true,pg_temp.alamat('crew')),
 ('P36-B','04','Crew contoh B','Staff',true,pg_temp.alamat('beda'));
insert into auth.users(id,email,raw_app_meta_data)
select pg_temp.uid(n),pg_temp.alamat(n),'{"provider":"google"}' from unnest(array['crew','beda','logistik','owner','manager','hrd']) n;
insert into storage.objects(bucket_id,name)
select 'hrd-maintenance',pg_temp.uid(n)||'/00000000-0000-4000-8000-000000000001.jpg' from unnest(array['crew','logistik']) n;
create function pg_temp.foto(n text) returns text language sql immutable as $$ select pg_temp.uid(n)||'/00000000-0000-4000-8000-000000000001.jpg' $$;
create function pg_temp.sebagai(n text) returns text language sql as $$ select set_config('request.jwt.claim.sub',pg_temp.uid(n)::text,true) $$;
create function pg_temp.detail() returns jsonb language sql as $$ select public.hrd_detail_maintenance(current_setting('uji.p36.id')::uuid) $$;
create function pg_temp.ubah(data jsonb) returns void language sql as $$
  select public.hrd_ubah_maintenance(data||jsonb_build_object('id',current_setting('uji.p36.id'),'revisi',(pg_temp.detail()->>'revisi')::int))
$$;
create function pg_temp.verif(hasil text, alasan text default null) returns void language sql as $$
  select public.hrd_verifikasi_maintenance(jsonb_build_object('ids',array[current_setting('uji.p36.id')],'verifikasi',hasil,'alasan',alasan))
$$;
set local role authenticated;
select pg_temp.sebagai('crew');
select throws_ok($$select public.hrd_lapor_kerusakan('{"lokasi":"Outlet","aset":"Kompor contoh","deskripsi":"Uji","foto":[]}')$$,
 'P0001','Unggah 1 sampai 3 foto.','laporan memerlukan foto');
select set_config('uji.p36.id',public.hrd_lapor_kerusakan(jsonb_build_object(
 'lokasi','Outlet','aset','Kompor contoh','deskripsi','Laporan uji','foto',array[pg_temp.foto('crew')]))::text,true);
select matches(pg_temp.detail()->>'nomor','^KR-[0-9]{4}-[0-9]{2,}$','pola nomor');
select is(pg_temp.detail()->>'status','Perlu validasi','status baru');
select ok(public.hrd_boleh_baca_foto_maintenance(pg_temp.foto('crew')),'foto tersedia bagi outlet pelapor');
select throws_ok($$select public.hrd_ubah_maintenance('{"aksi":"validasi"}')$$,'42501','AKSES_DITOLAK','Crew tidak memvalidasi');
select is((public.hrd_pemberitahuan()->>'belum')::int,0,'Crew tidak menerima pesan pengelola');
select pg_temp.sebagai('beda');
select ok(not exists(select from jsonb_array_elements(public.hrd_daftar_maintenance()->'laporan') laporan
  where laporan->>'id'=current_setting('uji.p36.id')),'Crew outlet lain tidak melihat');
select throws_ok($$select pg_temp.detail()$$,'42501','AKSES_DITOLAK','detail outlet lain ditolak');
select ok(not public.hrd_boleh_baca_foto_maintenance(pg_temp.foto('crew')),'foto outlet lain ditolak');
select pg_temp.sebagai('logistik');
select ok(not exists(select from jsonb_array_elements(public.hrd_daftar_maintenance()->'laporan') laporan
  where laporan->>'id'=current_setting('uji.p36.id')),'belum valid tidak terlihat oleh Logistik');
select throws_ok($$select public.hrd_verifikasi_maintenance('{}')$$,'42501','AKSES_DITOLAK','Logistik bukan verifier');
select pg_temp.sebagai('hrd');
select throws_ok($$select public.hrd_daftar_maintenance()$$,'42501','AKSES_DITOLAK','HRD tidak membuka Maintenance');
select pg_temp.sebagai('manager');
select is(public.hrd_pemberitahuan()#>>'{pesan,0,judul}','Laporan kerusakan baru','Manager diberi tahu laporan baru');
select throws_ok($$select pg_temp.ubah('{"aksi":"validasi","validasi":"Valid","tingkat":"Berat","pelaksana":"Vendor","jatuh_tempo":"2026-01-31T12:00:00Z","nominal_manual":1}')$$,
 'P0001','Nominal manual memerlukan catatan validasi.','manual harus beralasan');
select throws_ok($$select pg_temp.ubah('{"aksi":"validasi","validasi":"Valid","tingkat":"Berat","pelaksana":"Vendor","jatuh_tempo":"2026-01-31T12:00:00Z","nominal_manual":-1,"catatan":"Uji nominal"}')$$,
 'P0001','Nominal tidak valid.','angka negatif ditolak walau catatan diisi');
select throws_ok($$select pg_temp.ubah('{"aksi":"validasi","validasi":"Valid","tingkat":"Berat","pelaksana":"Vendor","jatuh_tempo":"2026-01-31T12:00:00Z","nominal_manual":"tidak terbaca","catatan":"Uji nominal"}')$$,
 'P0001','Nominal tidak valid.','teks angka yang rusak ditolak dengan pesan nominal');
select throws_ok($$select pg_temp.ubah('{"aksi":"validasi","validasi":"Valid","tingkat":"Berat","pelaksana":"Vendor","jatuh_tempo":"2026-01-31T12:00:00Z","nominal_manual":2147483648,"catatan":"Uji nominal"}')$$,
 'P0001','Nominal tidak valid.','angka di luar kapasitas penyimpanan ditolak dengan pesan nominal');
select lives_ok($$select pg_temp.ubah('{"aksi":"validasi","validasi":"Valid","tingkat":"Berat","pelaksana":"Vendor","jatuh_tempo":"2026-01-31T12:00:00Z"}')$$,
 'manager memvalidasi');
select is(pg_temp.detail()->>'nominal','50000','tarif server');
select is(pg_temp.detail()->>'status','Belum dikerjakan','tugas diteruskan');
select throws_ok($$select pg_temp.verif('Sesuai')$$,'P0001','Pilihan berisi laporan yang tidak perlu verifikasi.','tidak dapat verifikasi terlalu awal');
select pg_temp.sebagai('logistik');
select is(public.hrd_pemberitahuan()#>>'{pesan,0,judul}','Tugas maintenance baru','Logistik diberi tahu tugas baru');
select lives_ok($$select pg_temp.ubah(jsonb_build_object('aksi','draf','catatan','Draf contoh','foto',array[pg_temp.foto('logistik')]))$$,'simpan draf');
select is(pg_temp.detail()->>'status','Ditangani','draf mengubah status');
select ok(pg_temp.detail()->>'mulai' is not null,'jam mulai dicatat server');
select throws_ok($$select pg_temp.ubah('{"aksi":"selesai"}')$$,'P0001','Isi catatan pengerjaan.','selesai harus ada catatan');
select lives_ok($$select pg_temp.ubah('{"aksi":"selesai","catatan":"Perbaikan contoh"}')$$,'logistik selesai');
select is(pg_temp.detail()->>'status','Perlu verifikasi','hasil menunggu keputusan');
select pg_temp.sebagai('owner');
select is(public.hrd_pemberitahuan()#>>'{pesan,0,judul}','Laporan kerusakan baru','Owner diberi tahu laporan baru');
select throws_ok($$select pg_temp.verif('Belum sesuai')$$,'P0001','Periksa keputusan dan alasan verifikasi.','pengembalian perlu alasan');
select lives_ok($$select pg_temp.verif('Belum sesuai','Periksa kembali')$$,'owner mengembalikan');
select pg_temp.sebagai('logistik');
select ok(exists(select from jsonb_array_elements(public.hrd_pemberitahuan()->'pesan') pesan
  where pesan->>'judul'='Hasil maintenance belum sesuai'), 'Logistik diberi tahu tugas dikembalikan');
select is(pg_temp.detail()->>'alasan_verifikasi','Periksa kembali','pelaksana melihat alasan');
select lives_ok($$select pg_temp.ubah('{"aksi":"selesai","catatan":"Diperbaiki kembali"}')$$,'hasil kirim ulang');
select pg_temp.sebagai('manager');
select throws_ok($$select public.hrd_verifikasi_maintenance(jsonb_build_object(
  'verifikasi','Sesuai','ids',array[current_setting('uji.p36.id'),'00000000-0000-4000-8000-000000000369']))$$,
 'P0001','Verifikasi satu laporan setiap kali.','server menolak verifikasi beberapa laporan');
select is(pg_temp.detail()->>'status','Perlu verifikasi','baris sah tidak ditandai oleh permintaan massal yang gagal');
reset role;
insert into hrd.kerusakan(id,nomor,outlet_id,pelapor,lokasi,aset,deskripsi,
  validasi,tingkat,pelaksana,jatuh_tempo,nominal,mulai,selesai)
values('00000000-0000-4000-8000-000000000368','KR-9999-08','03','P36-A','Outlet','Aset uji massal',
  'Laporan kedua','Valid','Ringan','Vendor','2026-02-15T12:00:00Z',10000,now(),now());
set local role authenticated;
select lives_ok($$select pg_temp.verif('Sesuai')$$,'Manager menerima satu laporan');
select lives_ok($$select public.hrd_verifikasi_maintenance(
  '{"verifikasi":"Sesuai","ids":["00000000-0000-4000-8000-000000000368"]}')$$,'Manager menerima laporan kedua secara terpisah');
select is(pg_temp.detail()->>'status','Terverifikasi','selesai diverifikasi');
select is(public.hrd_detail_maintenance('00000000-0000-4000-8000-000000000368')->>'status','Terverifikasi',
 'laporan kedua ikut terverifikasi');
select throws_ok($$select public.hrd_final_maintenance('2026-01-01')$$,'42501','AKSES_DITOLAK','hanya Owner mengunci bulan');
select pg_temp.sebagai('owner');
select lives_ok($$select pg_temp.ubah('{"aksi":"koreksi","koreksi":"Belum selesai","catatan":"Perlu hasil kerja baru"}')$$,
 'Owner membuka kembali laporan terverifikasi');
select is(pg_temp.detail()->>'verifikasi',null,'koreksi Belum selesai mengosongkan keputusan sebelumnya');
select pg_temp.sebagai('logistik');
select lives_ok($$select pg_temp.ubah('{"aksi":"draf","catatan":"Mulai perbaikan ulang"}')$$,'Logistik menyimpan draf baru');
select is(pg_temp.detail()->>'status','Ditangani','draf laporan yang dibuka kembali tetap menjadi tugas');
select is(pg_temp.detail()->>'selesai',null,'draf belum mencatat jam selesai');
select lives_ok($$select pg_temp.ubah('{"aksi":"selesai","catatan":"Hasil kerja baru"}')$$,'Logistik menyerahkan hasil baru');
select is(pg_temp.detail()->>'status','Perlu verifikasi','hasil baru harus diverifikasi kembali');
select pg_temp.sebagai('owner');
select lives_ok($$select pg_temp.verif('Sesuai')$$,'Owner menerima hasil baru');
select lives_ok($$select pg_temp.ubah('{"aksi":"koreksi","koreksi":"Dikecualikan","catatan":"Koreksi contoh"}')$$,'koreksi audit');
select is(pg_temp.detail()->>'status','Dikecualikan','koreksi didahulukan');
select lives_ok($$select pg_temp.ubah('{"aksi":"koreksi","koreksi":"Selesai","catatan":"Pulihkan hasil yang sudah diperiksa"}')$$,
 'koreksi sebelum Final masuk hitungan');
select is(public.hrd_final_maintenance('2026-01-01')->>'tunjangan','0','terlambat tidak menerima tunjangan');
select is(public.hrd_final_maintenance('2026-01-01')->>'pokok','150000','terlambat tetap dihitung selesai untuk pokok');
select throws_ok($$select pg_temp.ubah('{"aksi":"koreksi","koreksi":"Dikecualikan","catatan":"Koreksi setelah Final"}')$$,
 'P0001','Bulan 2026-01 sudah dikunci.','koreksi setelah Final ditolak');
select is(pg_temp.detail()->>'status','Selesai','penolakan koreksi mempertahankan laporan');
select is(public.hrd_final_maintenance('2026-01-01')->>'selesai','1','snapshot final tidak dihitung ulang');

reset role;
insert into hrd.kerusakan(id,nomor,outlet_id,pelapor,lokasi,aset,deskripsi)
values('00000000-0000-4000-8000-000000000367','KR-9999-07','03','P36-A','Outlet','Aset uji bulan Final','Uji terakhir');
insert into storage.objects(bucket_id,name) values('hrd-maintenance',pg_temp.uid('logistik')||'/00000000-0000-4000-8000-000000000002.jpg');
set local role authenticated;
select set_config('uji.p36.id','00000000-0000-4000-8000-000000000367',true);
select pg_temp.sebagai('manager');
select throws_ok($$select pg_temp.ubah('{"aksi":"validasi","validasi":"Valid","tingkat":"Ringan","pelaksana":"Vendor","jatuh_tempo":"2025-12-31T18:30:00Z"}')$$,
 'P0001','Bulan 2026-01 sudah dikunci.','validasi memakai bulan WIB untuk menolak bulan Final');
select is(pg_temp.detail()->>'status','Perlu validasi','penolakan validasi mempertahankan laporan');
select lives_ok($$select pg_temp.ubah('{"aksi":"validasi","validasi":"Valid","tingkat":"Ringan","pelaksana":"Vendor","jatuh_tempo":"2026-02-28T18:30:00Z"}')$$,
 'validasi masih boleh untuk bulan yang belum Final');
select pg_temp.sebagai('owner');
select is(public.hrd_final_maintenance('2026-03-01')->>'selesai','0','bulan dikunci sebelum hasil terlambat diserahkan');
select pg_temp.sebagai('logistik');
select lives_ok($$select pg_temp.ubah(jsonb_build_object('aksi','selesai','catatan','Hasil untuk bulan terkunci',
 'foto',array[pg_temp.uid('logistik')||'/00000000-0000-4000-8000-000000000002.jpg']))$$,'Logistik tetap dapat menyerahkan hasil kerja');
select pg_temp.sebagai('manager');
select throws_ok($$select pg_temp.verif('Sesuai')$$,'P0001','Bulan 2026-03 sudah dikunci.','verifikasi setelah Final ditolak');
select is(pg_temp.detail()->>'status','Perlu verifikasi','penolakan verifikasi mempertahankan laporan');
-- Owner dapat bekerja dengan akun aslinya pada bulan yang sudah Final.
reset role;
insert into hrd.kerusakan(id,nomor,outlet_id,pelapor,lokasi,aset,deskripsi,
  validasi,tingkat,pelaksana,jatuh_tempo,nominal)
values(pg_temp.uid('tugas-owner'),'KR-9999-06','03','P36-A','Outlet','Tugas uji Owner',
  'Uji dua peran','Valid','Ringan','Sendiri','2026-03-03T12:00:00Z',25000);
set local role authenticated;
select set_config('uji.p36.id',pg_temp.uid('tugas-owner')::text,true);
select pg_temp.sebagai('manager');
select throws_ok($$select pg_temp.ubah('{"aksi":"draf","catatan":"Pengerjaan Manager"}')$$,
  '42501','AKSES_DITOLAK','Manager tetap hanya pemeriksa');
select throws_ok($$insert into storage.objects(bucket_id,name) values('hrd-maintenance',pg_temp.foto('manager'))$$,
  '42501',null,'Manager tidak mendapat hak unggah foto pengerjaan');
select pg_temp.sebagai('owner');
select lives_ok($$insert into storage.objects(bucket_id,name) values('hrd-maintenance',pg_temp.foto('owner'))$$,
  'Owner bisa unggah foto ke jalur sendiri');
select throws_ok($$select pg_temp.ubah(jsonb_build_object('aksi','draf','catatan','Foto akun lain','foto',array[pg_temp.foto('logistik')]))$$,
  'P0001','Foto tidak tersedia.','Owner tidak dapat memakai foto akun lain sebagai foto diri');
select lives_ok($$select pg_temp.ubah(jsonb_build_object('aksi','draf','catatan','Pengerjaan Owner','foto',array[pg_temp.foto('owner')]))$$,
  'Owner menyimpan draf sebagai Owner');
select is(pg_temp.detail()->>'status','Ditangani','Draf Owner berstatus Ditangani');
select lives_ok($$select pg_temp.ubah('{"aksi":"selesai","catatan":"Selesai oleh Owner"}')$$,
  'Owner menyelesaikan tugas memakai foto draf');
select is(pg_temp.detail()->>'status','Perlu verifikasi','Hasil Owner tetap menunggu verifikasi');
select ok(hrd_boleh_baca_foto_maintenance(pg_temp.foto('owner')),'Foto hasil Owner dapat dibuka');
select throws_ok($$select pg_temp.ubah('{"aksi":"draf","catatan":"Draf terlambat"}')$$,
  'P0001','Pengerjaan tidak tersedia.','Owner tidak dapat kembali ke draf setelah Selesai');
select throws_ok($$select pg_temp.verif('Sesuai')$$,
  'P0001','Bulan 2026-03 sudah dikunci.','Owner tetap tunduk pada periode Final saat memeriksa');
select is(public.hrd_final_maintenance('2026-03-01')->>'selesai','0','Snapshot Final tidak berubah');
reset role;
select is((select count(*) from hrd.kerusakan_riwayat where laporan=pg_temp.uid('tugas-owner')
  and pelaku=pg_temp.uid('owner') and aksi in ('Simpan draf','Selesai')),2::bigint,'Audit mencatat akun Owner untuk kedua aksi');
select * from finish();
rollback;
