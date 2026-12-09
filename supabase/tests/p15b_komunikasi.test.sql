begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();

create function pg_temp.akun(alias text, peran public.peran) returns uuid language plpgsql as $$
declare
  sub uuid := md5('p15b-' || alias)::uuid;
  alamat text := 'p15b-' || alias || chr(64) || 'example.test';
begin
  insert into public.undangan(alamat, peran) values (alamat,peran);
  insert into auth.users(id,email,raw_app_meta_data) values (sub,alamat,'{"provider":"google"}');
  return sub;
end $$;

select pg_temp.akun('owner','owner'), pg_temp.akun('manager','manager'), pg_temp.akun('hrd','hrd'),
  pg_temp.akun('inventory','inventory'),
  pg_temp.akun('crew-a','crew'), pg_temp.akun('crew-b','crew'), pg_temp.akun('crew-spv','crew');
insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tanggal_keluar,tampil_di_web) values
  ('p15b-a',md5('p15b-crew-a')::uuid,'01','Crew Uji A','Staff',null,true),
  ('p15b-b',md5('p15b-crew-b')::uuid,'02','Crew Uji B','Kasir',null,true),
  ('p15b-spv',md5('p15b-crew-spv')::uuid,'01','SPV Uji','SPV',null,true),
  ('p15b-resign',null,'01','Crew Uji Resign','Staff',current_date-1,false);

update hrd.karyawan set tempat_lahir='Kota Uji',tanggal_lahir=date '2000-01-01',alamat='Alamat Uji'
where id in ('p15b-a','p15b-b');
insert into hrd.karyawan_rahasia(karyawan_id,nik) values ('p15b-a','nik-uji-a'),('p15b-b','nik-uji-b')
on conflict(karyawan_id) do update set nik=excluded.nik;

create function pg_temp.pakai(alias text) returns void language sql as $$
  select set_config('request.jwt.claim.sub',md5('p15b-' || alias)::uuid::text,true)
$$;

create function pg_temp.pesan() returns jsonb language sql as $$
  select jsonb_build_object('judul','Pengumuman uji','isi','Isi pengumuman','wajib',true,'batas',current_date+2,
    'target','outlet','sasaran',jsonb_build_array('01'))
$$;

create temp table contoh (nama text primary key, id uuid);
grant select, insert on contoh to authenticated;
select ok(not has_table_privilege('authenticated','hrd.broadcast_penerima','SELECT'),'Penerima tidak dapat dibaca dari tabel langsung');
select ok(not has_table_privilege('authenticated','hrd.spk','UPDATE'),'SPK tidak dapat diperbarui langsung');
select ok(not has_function_privilege('authenticated','public.hrd_simpan_sinkron_dokumen(jsonb)','EXECUTE'),'Sinkron tulis khusus server');
select ok(not exists(select from storage.buckets where id in ('hrd-broadcast','hrd-dokumen','hrd-spk') and public), 'Bucket HRD privat');

set local role authenticated;
select pg_temp.pakai('manager');
insert into contoh values ('wajib', hrd_kirim_broadcast(pg_temp.pesan()));
select is((hrd_daftar_broadcast('{}')->0->>'total')::int,2,'Target outlet mencakup dua karyawan aktif');
select pg_temp.pakai('owner');
select lives_ok($$select hrd_kirim_broadcast('{"judul":"Info","isi":"Isi info","target":"jabatan","sasaran":["Kasir"]}')$$,'Management bisa mengirim ke jabatan');
select pg_temp.pakai('hrd');
select lives_ok($$select hrd_kirim_broadcast('{"judul":"Semua","isi":"Isi info","target":"semua"}')$$,'HRD bisa mengirim semua');

select pg_temp.pakai('crew-a');
select throws_ok($$select hrd_kirim_broadcast(pg_temp.pesan())$$,'42501','AKSES_DITOLAK','Crew tidak boleh kirim');
select throws_ok($$select hrd_daftar_dokumen('{}')$$,'42501','AKSES_DITOLAK','Crew tidak mengelola dokumen');
select is(jsonb_array_length(hrd_pengumuman((select jsonb_build_object('id',id) from contoh where nama='wajib'))),1,'Crew menerima pesan untuk outletnya');
select lives_ok($$select hrd_baca_broadcast((select jsonb_build_object('id',id,'konfirmasi',true) from contoh where nama='wajib'))$$,
  'Crew mengonfirmasi miliknya');
select ok((hrd_pengumuman((select jsonb_build_object('id',id) from contoh where nama='wajib'))->0->>'dikonfirmasi')::timestamptz <= clock_timestamp(),
  'Konfirmasi mencatat jam server');
select throws_ok($$select hrd_pengingat_broadcast((select jsonb_build_object('id',id) from contoh where nama='wajib'))$$,
  '42501','AKSES_DITOLAK','Crew tidak mengirim pengingat');

select pg_temp.pakai('crew-b');
select is(hrd_pengumuman((select jsonb_build_object('id',id) from contoh where nama='wajib')), '[]'::jsonb,'Pesan outlet lain tidak terbaca');
select throws_ok($$select hrd_baca_broadcast((select jsonb_build_object('id',id,'konfirmasi',true) from contoh where nama='wajib'))$$,
  '42501','AKSES_DITOLAK','Crew tidak mengonfirmasi milik outlet lain');
select pg_temp.pakai('crew-spv');
select throws_ok($$select hrd_kirim_broadcast(pg_temp.pesan())$$,'42501','AKSES_DITOLAK','SPV tidak boleh kirim');
select pg_temp.pakai('hrd');
select is(hrd_pengingat_broadcast((select jsonb_build_object('id',id) from contoh where nama='wajib')),1,'Pengingat hanya untuk penerima belum konfirmasi');
select pg_temp.pakai('crew-spv');
select ok(hrd_pengumuman((select jsonb_build_object('id',id) from contoh where nama='wajib'))->0->>'diingatkan' is not null,'Pengingat tercatat');

select pg_temp.pakai('inventory');
select is(jsonb_array_length(hrd_pengumuman('{}')),3,'Inventory membaca terbitan tanpa akun karyawan');
select pg_temp.pakai('pendaftar');
select throws_ok($$select hrd_panduan('{}')$$,'42501','AKSES_DITOLAK','Sesi tanpa peran tidak membaca panduan');

reset role;
create function pg_temp.dok(isi text, kategori text default 'Peraturan SN') returns jsonb language sql as $$
  select jsonb_build_object('drive_id','uji-'||kategori,'judul','Dokumen uji','kategori',kategori,
    'isi',jsonb_build_array(jsonb_build_object('jenis','paragraf','teks',isi)))
$$;
select is(hrd_simpan_sinkron_dokumen(pg_temp.dok('Awal')),true,'Sinkron pertama membuat versi');
select is(hrd_simpan_sinkron_dokumen(pg_temp.dok('Awal')),false,'Sinkron ulang identik tidak membuat versi');
insert into contoh select 'dokumen',id from hrd.dokumen where drive_id='uji-Peraturan SN';

create function pg_temp.atur(ubah text default null) returns jsonb language sql as $$
  select jsonb_build_object('id',d->>'id','versi_terbaru_id',d->>'versi_terbaru_id','target','semua',
    'wajib',true,'ikut_onboarding',true,'perubahan',ubah,'catatan_perubahan','Catatan uji')
  from jsonb_array_elements(hrd_daftar_dokumen('{}')->'dokumen') d where d->>'id' = (select id::text from contoh where nama='dokumen')
$$;
set local role authenticated;
select pg_temp.pakai('crew-a');
select is(hrd_panduan('{}')->0->'isi'->0->>'teks','Awal','Dokumen baru langsung tampil dengan bawaan kategori');
select pg_temp.pakai('manager');
select lives_ok($$select hrd_atur_dokumen(pg_temp.atur())$$,'Manager dapat mengatur dokumen');
select pg_temp.pakai('hrd');
select lives_ok($$select hrd_atur_dokumen(pg_temp.atur())$$,'HRD menerbitkan dokumen wajib');
select pg_temp.pakai('crew-a');
select lives_ok($$select hrd_konfirmasi_panduan(jsonb_build_object('id',p->>'id','versi_id',p->>'versi_id'))
  from jsonb_array_elements(hrd_panduan('{}')) p$$,'Crew konfirmasi versi berlaku');

reset role;
select hrd_simpan_sinkron_dokumen(pg_temp.dok('Beda tanda baca'));
set local role authenticated;
select pg_temp.pakai('crew-a');
select is(hrd_panduan('{}')->0->'isi'->0->>'teks','Awal','Versi baru menunggu keputusan');
select pg_temp.pakai('hrd');
select lives_ok($$select hrd_atur_dokumen(pg_temp.atur('kecil'))$$,'HRD terbitkan perubahan kecil');
select pg_temp.pakai('crew-a');
select ok(hrd_panduan('{}')->0->>'dikonfirmasi' is not null,'Perubahan kecil mempertahankan konfirmasi');
reset role;
select ok(not hrd.ada_wajib_belum_konfirmasi('p15b-a'),'Perubahan kecil tidak membuka bacaan wajib lagi');

reset role;
select hrd_simpan_sinkron_dokumen(pg_temp.dok('Aturan baru'));
select hrd_simpan_sinkron_dokumen(pg_temp.dok('Rahasia template','Template'));
set local role authenticated;
select pg_temp.pakai('hrd');
select lives_ok($$select hrd_atur_dokumen(pg_temp.atur('penting'))$$,'HRD terbitkan perubahan penting');
select pg_temp.pakai('crew-a');
select is(hrd_panduan('{}')->0->>'dikonfirmasi',null,'Perubahan penting meminta konfirmasi lagi');
select is(jsonb_array_length(hrd_panduan('{}')),1,'Template tak masuk panduan');

reset role;
select is((select schedule from cron.job where jobname = 'hrd-sinkron-dokumen'), '0 23 * * 0',
  'Jadwal sinkron Senin 06.00 WIB');
select ok(not has_function_privilege('authenticated','hrd.jalankan_sinkron_dokumen()','EXECUTE'),
  'Jadwal sinkron tidak bisa dipicu langsung oleh akun web');
insert into contoh select 'template',id from hrd.dokumen where drive_id='uji-Template';
set local role authenticated;
select pg_temp.pakai('hrd');
select lives_ok($$select hrd_atur_dokumen(jsonb_build_object(
  'id',d->>'id','versi_terbaru_id',d->>'versi_terbaru_id','target','semua'))
  from jsonb_array_elements(hrd_daftar_dokumen('{}')->'dokumen') d where d->>'id' = (select id::text from contoh where nama='template')$$,
  'HRD mengaktifkan template SPK');
reset role;

insert into hrd.pengajuan_data(pengaju_id, karyawan_id, jenis, data)
select akun_id,id,'daftar_baru','{}' from hrd.karyawan where id in ('p15b-a','p15b-b');
update hrd.pengajuan_data set status = 'Disetujui', diperiksa_pada = now() - interval '6 days'
where karyawan_id in ('p15b-a','p15b-b');
select is((select count(*) from hrd.onboarding_langkah where karyawan_id = 'p15b-a'),7::bigint,
  'Persetujuan pendaftaran membuat tujuh langkah');
update hrd.pengajuan_data set status = 'Disetujui' where karyawan_id = 'p15b-a';
select is((select count(*) from hrd.onboarding_langkah where karyawan_id = 'p15b-a'),7::bigint,
  'Persetujuan ulang tidak menggandakan langkah');

set local role authenticated;
select pg_temp.pakai('crew-a');
select is(jsonb_array_length(hrd_onboarding_saya('{}')->'langkah'),7,'Karyawan melihat tujuh langkah miliknya');
select throws_ok($$select hrd_daftar_onboarding('{}')$$,'42501','AKSES_DITOLAK','Crew biasa tidak membaca daftar petugas');
select throws_ok($$select hrd_centang_onboarding('{"id":"p15b-a","langkah":5}')$$,
  '42501','AKSES_DITOLAK','Crew biasa tidak mencentang seragam sendiri');
select is(hrd_pratinjau_spk('{}')->'kolom'->>'id','p15b-a','Template berisi identitas karyawan dari sesi');
select pg_temp.pakai('crew-spv');
select is(hrd_pratinjau_spk('{}'),null,'Karyawan tanpa onboarding tidak menerima template SPK');
select is(jsonb_array_length(hrd_daftar_onboarding('{}')),1,'SPV melihat onboarding outlet sendiri');
select throws_ok($$select hrd_centang_onboarding('{"id":"p15b-a","langkah":5}')$$,
  '42501','AKSES_DITOLAK','P22: SPV tidak mencentang seragam meski satu outlet');
select throws_ok($$select hrd_centang_onboarding('{"id":"p15b-b","langkah":5}')$$,
  '42501','AKSES_DITOLAK','SPV tidak mencentang seragam outlet lain');
select throws_ok($$select hrd_centang_onboarding('{"id":"p15b-a","langkah":6}')$$,
  '42501','AKSES_DITOLAK','SPV tidak mencentang Meeting');
select pg_temp.pakai('manager');
select throws_ok($$select hrd_daftar_onboarding('{}')$$,'42501','AKSES_DITOLAK','Manager tidak membaca daftar petugas');
select pg_temp.pakai('hrd');
select is(jsonb_array_length(hrd_daftar_onboarding('{}')),2,'HRD melihat seluruh outlet');
select ok((hrd_daftar_onboarding('{}')->0->>'pengingat')::boolean,'Permulaan enam hari lalu memicu tanda pengingat');
select lives_ok($$select hrd_centang_onboarding('{"id":"p15b-a","langkah":6}')$$,'HRD boleh mencentang Meeting');
select pg_temp.pakai('owner');
select lives_ok($$select hrd_centang_onboarding('{"id":"p15b-a","langkah":7}')$$,'Management boleh mencentang Grup WA');

reset role;
create function pg_temp.uji_persetujuan_p15a() returns setof text language plpgsql as $$
declare
  akun uuid := md5('p15b-pelamar')::uuid;
  pengajuan uuid;
  karyawan text;
  foto text := akun || '/karyawan/00000000-0000-0000-0000-000000000001.jpg';
  foto_ktp text := akun || '/ktp/00000000-0000-0000-0000-000000000002.jpg';
begin
  insert into auth.users(id,email,raw_app_meta_data)
    values (akun,'p15b-pelamar-fiktif' || chr(64) || 'gmail.com','{"provider":"google"}');
  perform set_config('request.jwt.claim.sub',akun::text,true);
  return next throws_ok($tes$select hrd_pengumuman('{}')$tes$,'42501','AKSES_DITOLAK','Pendaftar P15a tidak membaca pengumuman');
  insert into storage.objects(bucket_id,name) values ('hrd-foto',foto),('hrd-foto',foto_ktp);
  perform public.hrd_ajukan_data(jsonb_build_object('jenis','daftar_baru','outlet_id','01','isi',
    '{"nama_lengkap":"Pelamar Uji P15b","jabatan":"Staff","nama_panggilan":"Contoh","tempat_lahir":"Kota Uji",
      "tanggal_lahir":"2000-01-01","alamat":"Alamat fiktif","provinsi":"Jawa Timur","kota":"Kabupaten Nganjuk","kode_pos":"00000",
      "jenis_kelamin":"Perempuan","ukuran_seragam":"M","telepon":"+628000000000","nik":"0000000000000001","tanggal_tercatat":"2025-01-01",
      "jenis_rekening":"bank","bank":"Bank Uji","nomor_rekening":"00000000","nama_pemilik_rekening":"Contoh"}'::jsonb
      || jsonb_build_object('foto',foto,'foto_ktp',foto_ktp)));
  select id into strict pengajuan from hrd.pengajuan_data where pengaju_id = akun;
  perform pg_temp.pakai('hrd');
  karyawan := public.hrd_periksa_pengajuan(jsonb_build_object('id',pengajuan,'setuju',true,'menggantikan_id','bukan_pengganti'));
  return next is((select count(*) from hrd.onboarding_langkah where karyawan_id = karyawan),7::bigint,
    'RPC persetujuan P15a memulai tujuh langkah untuk karyawan yang baru dibuat');
end $$;
select * from pg_temp.uji_persetujuan_p15a();

reset role;
select ok(not has_function_privilege('authenticated','hrd.ada_wajib_belum_konfirmasi(text)','EXECUTE'),
  'Pemeriksaan bacaan bukan RPC terbuka bagi pengguna');
select ok(hrd.ada_wajib_belum_konfirmasi('p15b-spv'),'Broadcast wajib yang belum dikonfirmasi menahan');
select ok(hrd.ada_wajib_belum_konfirmasi('p15b-a'),'Perubahan penting Panduan menahan meskipun Broadcast sudah dikonfirmasi');
select ok(not hrd.ada_wajib_belum_konfirmasi('tidak-ada'),'Tidak ada bacaan wajib bagi ID yang tidak terdaftar');

create function pg_temp.permohonan_spk() returns jsonb language sql as $$
  select (hrd_pratinjau_spk('{}') - 'isi') || '{"dibaca":true,"perangkat":"Browser QA","png":"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aN6kAAAAASUVORK5CYII="}'
$$;
update hrd.dokumen_versi set isi = '[{"jenis":"judul","tingkat":1,"teks":"SPK {{nama}}"},
 {"jenis":"daftar","butir":["{{outlet}}","{{jabatan}}"]},{"jenis":"tabel","baris":[["{{id}}","{{tgl_mulai}}"], ["{{no_ktp}}","{{tempat_lahir}}","{{tanggal_lahir}}","{{alamat}}","{{tgl_surat}}"]]}]'
where id = (select versi_tampil_id from hrd.dokumen where drive_id='uji-Template');
set local role authenticated;
select pg_temp.pakai('crew-a');
select throws_ok($$select hrd_tandatangani_spk(pg_temp.permohonan_spk() || '{"dibaca":false}')$$,
  'P0001','SPK_BELUM_DIBACA','Centang membaca wajib di server');
select throws_ok($$select hrd_tandatangani_spk(pg_temp.permohonan_spk() || '{"png":"bukan-png"}')$$,
  'P0001','PNG_TIDAK_VALID','Basis gambar divalidasi');
select throws_ok($$select hrd_tandatangani_spk(pg_temp.permohonan_spk() || '{"versi_id":"versi-lama"}')$$,
  'P0001','SPK_SUDAH_BERUBAH','RPC menolak versi yang berbeda dari tampilan server');
select set_config('p15b.permohonan_spk', (pg_temp.permohonan_spk()-'kolom')::text, true);
select set_config('p15b.tgl_uji',hrd_pratinjau_spk('{}')->'kolom'->>'tgl_surat',true);
select throws_ok($$select hrd_tandatangani_spk(pg_temp.permohonan_spk() || jsonb_build_object('png',repeat('A',273072)))$$,
  'P0001','PNG_TIDAK_VALID','PNG lebih dari 200 KB ditolak sebelum dekode');
select lives_ok($$select hrd_tandatangani_spk(pg_temp.permohonan_spk() ||
  '{"kolom":{"id":"p15b-b"},"isi":[{"jenis":"paragraf","teks":"SPK palsu"}]}')$$,'Crew menandatangani SPK sendiri');
select throws_ok($$select hrd_tandatangani_spk(current_setting('p15b.permohonan_spk')::jsonb)$$,
  'P0001','SPK_SUDAH_DITANDATANGANI','Pengiriman ulang tidak mengganti SPK yang sudah ditandatangani');
select is((hrd_spk_saya('{}')->>'versi')::int,1,'Tanda tangan pertama membuat SPK versi 1');
select is(hrd_spk_saya('{}')->'isi'->0->>'teks','SPK Crew Uji A','Isi final dibentuk server dari template');
select is(hrd_spk_saya('{}')->'isi'->2->'baris'->0->>0,'p15b-a','Identitas dari klien diabaikan saat mengisi tabel template');
select is(hrd_spk_saya('{}')->'isi'->2->'baris'->1,jsonb_build_array(
  'nik-uji-a','Kota Uji','1 Jan 2000','Alamat Uji',current_setting('p15b.tgl_uji')),
  'Kelima kolom tambahan terisi dari server dan tanggal memakai WIB');
select ok(position('{{' in (hrd_spk_saya('{}')->'isi')::text)=0,'Isi final tidak menyisakan penanda kolom');
select throws_ok($$update hrd.spk set perangkat='Ubah'$$,'42501',null,'Crew tidak dapat mengubah SPK');
select throws_ok($$delete from hrd.spk$$,'42501',null,'Crew tidak dapat menghapus SPK');
select pg_temp.pakai('crew-b');
select is(hrd_spk_saya('{"karyawan":"p15b-a"}'),null,'Crew lain tidak membaca SPK milik karyawan lain');
select pg_temp.pakai('hrd');
select throws_ok($$select hrd_tandatangani_spk('{}')$$,'42501','AKSES_DITOLAK','HRD tidak dapat menandatangani atas nama crew');
reset role;
select ok(not exists(select from hrd.karyawan_riwayat where karyawan_id='p15b-a'
  and (coalesce(sebelum::text,'') || coalesce(sesudah::text,'')) ~ 'kolom|nik-uji-a'),
  'Kolom dari permintaan atau sumber SPK tidak tersimpan dalam riwayat');
select ok(sidik = extensions.digest(convert_to(isi::text,'UTF8') || tanda_tangan,'sha256'),
  'Sidik cocok dengan isi final dan byte PNG') from hrd.spk where karyawan_id='p15b-a';
select ok(sidik <> extensions.digest(convert_to((isi || '["ubah"]'::jsonb)::text,'UTF8') || tanda_tangan,'sha256'),
  'Perubahan isi membuat sidik berbeda') from hrd.spk where karyawan_id='p15b-a';

select * from finish();
rollback;
