begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

create function pg_temp.pakai(nama text) returns void language sql as $$
  select set_config('request.jwt.claim.sub',md5('p24-' || nama)::uuid::text,true)
$$;
insert into public.undangan(alamat,peran)
select 'p24-' || peran || chr(64) || 'example.test',peran::public.peran
from unnest(array['owner','hrd','manager','inventory','crew']) peran;
insert into auth.users(id,email,raw_app_meta_data)
select md5('p24-' || peran)::uuid,alamat,'{"provider":"google"}'
from public.undangan where alamat like 'p24-%';
insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web)
values('p24-crew',md5('p24-crew')::uuid,'01','Crew Contoh','Staff',true);

select is((select count(*) from hrd.kategori_dokumen),6::bigint,'Enam kategori lama dimigrasikan');
select is((select count(*) from hrd.kategori_dokumen where template_spk and aktif),1::bigint,'Tepat satu sumber template aktif');
select ok((select count(*)=3 and bool_and(relrowsecurity) from pg_class where oid in
  ('hrd.kategori_dokumen'::regclass,'hrd.kategori_dokumen_riwayat'::regclass,'hrd.antrean_sinkron_dokumen'::regclass)),
  'Kategori, riwayat, dan antrean memakai RLS');
select ok(not has_table_privilege('authenticated','hrd.kategori_dokumen','SELECT'),'Kategori hanya dibaca melalui RPC');
select ok(not has_table_privilege('authenticated','hrd.kategori_dokumen_riwayat','SELECT'),'Audit tidak terbuka langsung');
select ok(not has_function_privilege('authenticated','public.hrd_simpan_sumber_dokumen(jsonb)','EXECUTE'),'Penyimpanan link khusus Edge');

create temp table kategori_uji (id uuid);
create temp table dokumen_uji (id uuid, versi uuid);
grant select on kategori_uji,dokumen_uji to authenticated;
insert into kategori_uji select hrd_simpan_sumber_dokumen(jsonb_build_object(
  'pelaku',md5('p24-manager')::uuid,'nama','Panduan Shift','target','team_outlet','wajib',true,'langkah',2));

create function pg_temp.berkas(id text, isi text) returns jsonb language sql as $$
  select jsonb_build_object('drive_id',id,'judul',id,'isi',jsonb_build_array(jsonb_build_object('jenis','paragraf','teks',isi)))
$$;

select hrd_simpan_sinkron_dokumen(pg_temp.berkas('p24-dok','Isi uji') || jsonb_build_object('kategori_id',(select id from kategori_uji)));
insert into dokumen_uji select id,versi_tampil_id from hrd.dokumen where drive_id='p24-dok';
select ok((select wajib and ikut_onboarding and target='team_outlet' and versi_tampil_id is not null from hrd.dokumen where drive_id='p24-dok'),
  'Dokumen baru langsung berlaku sesuai bawaan kategori');

set local role authenticated;
create function pg_temp.atur() returns jsonb language sql as $$
  select jsonb_build_object('id',id,'versi_terbaru_id',versi,'target','team_outlet','wajib',true,'ikut_onboarding',true) from dokumen_uji
$$;
select pg_temp.pakai('owner');
select lives_ok($$select hrd_sumber_dokumen('{}'),hrd_daftar_dokumen('{}'),hrd_lihat_dokumen(pg_temp.atur()),hrd_atur_dokumen(pg_temp.atur())$$,'Owner dapat membuka dan mengatur dokumen');
select pg_temp.pakai('hrd');
select lives_ok($$select hrd_sumber_dokumen('{}'),hrd_daftar_dokumen('{}'),hrd_lihat_dokumen(pg_temp.atur()),hrd_atur_dokumen(pg_temp.atur())$$,'HRD dapat membuka dan mengatur dokumen');
select pg_temp.pakai('manager');
select lives_ok($$select hrd_sumber_dokumen('{}'),hrd_daftar_dokumen('{}'),hrd_lihat_dokumen(pg_temp.atur()),hrd_atur_dokumen(pg_temp.atur())$$,'Manager dapat membuka dan mengatur dokumen');
select ok(hrd_baca_gambar_dokumen('contoh.png'),'Manager dapat melihat gambar pratinjau');
select ok(not exists(select from jsonb_array_elements(hrd_daftar_dokumen('{}')->'dokumen') d where d ? 'isi'),'Daftar tidak memuat isi');
select is((select (d->>'dikecualikan')::boolean from jsonb_array_elements(hrd_daftar_dokumen('{}')->'dokumen') d
  where d->>'id'=(select id::text from dokumen_uji)),false,'Atur dengan bawaan tidak menjadi pengecualian');
select hrd_atur_dokumen(pg_temp.atur() || '{"ikut_onboarding":false}');
select pg_temp.pakai('inventory');
select throws_ok($$select hrd_sumber_dokumen('{}')$$,'42501','AKSES_DITOLAK','Inventory ditolak di sumber');
select throws_ok($$select hrd_daftar_dokumen('{}')$$,'42501','AKSES_DITOLAK','Inventory ditolak di daftar');
select throws_ok($$select hrd_lihat_dokumen(pg_temp.atur())$$,'42501','AKSES_DITOLAK','Inventory ditolak di pratinjau');
select throws_ok($$select hrd_atur_dokumen(pg_temp.atur())$$,'42501','AKSES_DITOLAK','Inventory ditolak di pengaturan');
select pg_temp.pakai('crew');
select throws_ok($$select hrd_spk_karyawan('{"id":"lain"}')$$,'42501','AKSES_DITOLAK','Crew tidak bisa membaca salinan dari menu HRD');
select hrd_konfirmasi_panduan(jsonb_build_object('id',id,'versi_id',versi)) from dokumen_uji;
reset role;

select throws_ok($$select hrd_simpan_sumber_dokumen(jsonb_build_object(
  'pelaku',md5('p24-inventory')::uuid,'nama','Kategori ditolak','target','semua'))$$,
  '42501','AKSES_DITOLAK','Server menolak perubahan kategori dari Inventory');
select throws_ok($$select hrd_simpan_sumber_dokumen(jsonb_build_object(
  'pelaku',md5('p24-owner')::uuid,'id',id,'nama',nama,'aktif',false) )
  from hrd.kategori_dokumen where template_spk$$,'P0001','Sumber Template SPK masih dipakai dan tidak bisa dinonaktifkan.',
  'Kategori template terlindung');
select hrd_simpan_sumber_dokumen(jsonb_build_object('pelaku',md5('p24-hrd')::uuid,
  'id',(select id from kategori_uji),'nama','Panduan Shift Baru','target','head_office','aktif',false));
select ok((select target='team_outlet' and dikecualikan from hrd.dokumen where drive_id='p24-dok'),'Bawaan baru tidak menimpa pengecualian');
select ok((select exists(select from hrd.dokumen_konfirmasi where versi_id=versi) from dokumen_uji),'Arsip mempertahankan konfirmasi');
select is((select count(*) from hrd.panduan_karyawan('p24-crew')),0::bigint,'Arsip tidak lagi tampil bagi karyawan');
select ok(exists(select from hrd.kategori_dokumen_riwayat where pelaku=md5('p24-hrd')::uuid),'Perubahan mencatat pelaku');

select hrd_simpan_sinkron_dokumen(pg_temp.berkas('p24-dok','Isi uji') || '{"kategori":"SOP Outlet"}');
select ok((select kat.nama='SOP Outlet' and not d.dikecualikan and d.versi_konfirmasi_id=u.versi
  from hrd.dokumen d join hrd.kategori_dokumen kat on kat.id=d.kategori_id join dokumen_uji u on u.id=d.id),
  'Pindah kategori memakai bawaan baru tanpa menghapus penanda konfirmasi');
select throws_ok($$select hrd_simpan_sinkron_dokumen(jsonb_build_object('kategori','SOP Outlet',
  'ditemukan',(select jsonb_agg('id-' || n) from generate_series(1,201) n)))$$,
  'P0001','Daftar dokumen tidak lengkap.','Listing yang terpotong tidak diterima untuk menandai dokumen hilang');
select ok((select not tidak_ada_di_drive from hrd.dokumen where drive_id='p24-dok'),'Listing gagal tidak mengarsip dokumen');
select hrd_simpan_sinkron_dokumen('{"kategori":"SOP Outlet","ditemukan":[]}');
select ok((select tidak_ada_di_drive from hrd.dokumen where drive_id='p24-dok'),'Listing lengkap menandai dokumen hilang');
select ok((select exists(select from hrd.dokumen_konfirmasi where versi_id=versi) from dokumen_uji),
  'Dokumen hilang tetap menyimpan konfirmasi');
select is(hrd.nama_kategori_onboarding('team_outlet',3),'SOP Outlet','Label onboarding memakai kategori aktif untuk kelompoknya');

select hrd_simpan_sinkron_dokumen(pg_temp.berkas('p24-wajib','Baca sebelum bekerja') || '{"kategori":"SOP Outlet"}');
insert into hrd.dokumen_konfirmasi(karyawan_id,versi_id)
  select 'p24-crew',versi_konfirmasi_id from hrd.dokumen where drive_id='p24-wajib';
select hrd_simpan_sumber_dokumen(jsonb_build_object('id',id,'nama',nama,'pelaku',md5('p24-owner')::uuid,
  'target','team_outlet','langkah',3,'wajib',true)) from hrd.kategori_dokumen where nama='SOP Outlet';
select ok((select wajib and versi_tampil_id=versi_konfirmasi_id and not exists(
  select from hrd.dokumen_konfirmasi c where c.versi_id=d.versi_konfirmasi_id)
  from hrd.dokumen d where drive_id='p24-wajib'),'Menyalakan Wajib membuka konfirmasi baru walau teks sama');
select is((select count(*) from hrd.dokumen_konfirmasi c join hrd.dokumen_versi v on v.id=c.versi_id
  join hrd.dokumen d on d.id=v.dokumen_id where d.drive_id='p24-wajib'),1::bigint,'Konfirmasi terdahulu tidak dihapus');

select hrd_simpan_sinkron_dokumen(pg_temp.berkas('p24-template','{{no_ktp}} {{tgl_surat}}') || '{"kategori":"Template"}');
select hrd_simpan_sinkron_dokumen(pg_temp.berkas('p24-template','{{Nama}}') || '{"kategori":"Template"}');
select ok((select versi_tampil_id is not null and versi_tampil_id<>versi_terbaru_id from hrd.dokumen where drive_id='p24-template'),
  'Kolom tak dikenal tidak mengganti template yang berlaku');
select throws_ok($$select hrd_simpan_sinkron_dokumen(pg_temp.berkas('p24-template',repeat('0',16)) || '{"kategori":"Template"}')$$,
  'P0001','Template memuat nomor pribadi. Ganti dengan kolom isian.','Template yang menyimpan nomor 16 digit ditolak');
select throws_ok($$select hrd_simpan_sinkron_dokumen(pg_temp.berkas('p24-template',
  repeat('0',4)||' '||repeat('0',4)||'-'||repeat('0',4)||'./'||repeat('0',4)) || '{"kategori":"Template"}')$$,
  'P0001','Template memuat nomor pribadi. Ganti dengan kolom isian.','NIK berformat spasi, strip, titik dan garis miring ditolak');
select ok(not exists(select from hrd.dokumen_versi where isi::text ~ '[0-9]{16}'),'Isi versi tidak memuat KTP');
select is(hrd.tanggal_surat(date '2026-12-09'),'9 Des 2026','Tanggal isi menggunakan bulan Indonesia');
insert into hrd.onboarding_langkah(karyawan_id,langkah) values ('p24-crew',4);
select throws_ok($$select * from hrd.template_spk('p24-crew')$$,'P0001','Lengkapi Data diri sebelum menandatangani SPK.',
  'SPK tidak disusun bila NIK kosong');
select hrd_simpan_sinkron_dokumen(pg_temp.berkas('panduan-tanpa-langkah','Panduan uji') || '{"kategori":"Panduan aplikasi"}');
update hrd.dokumen set ikut_onboarding=true where drive_id='panduan-tanpa-langkah';
select hrd_simpan_sinkron_dokumen(pg_temp.berkas('panduan-lebih-awal','Peraturan uji') || '{"kategori":"Peraturan SN"}');
set local role authenticated;
select pg_temp.pakai('crew');
select is(hrd_panduan('{}')->0->>'kategori','Peraturan SN','Panduan mengikuti urutan kategori, meski disinkron belakangan');
select is((select (d->>'perlu_konfirmasi')::boolean from jsonb_array_elements(hrd_panduan('{}')) d
  where d->>'kategori'='Panduan aplikasi'),false,'Panduan tanpa langkah tidak menagih konfirmasi onboarding');
select is((hrd_pengingat_onboarding('{}')->>'panduan_belum')::int,2,
  'Pengingat menghitung Peraturan dan SOP yang belum dibaca tanpa panduan di luar langkah');
reset role;

create temp table link_snapshot as
select jsonb_agg(jsonb_build_object('id',id,'drive_id',drive_id,'aktif',aktif,'template_spk',template_spk)
  order by urutan) as data from hrd.kategori_dokumen;
update hrd.kategori_dokumen set sync_pada=now(),hasil_sinkron='{"jumlah":1}' where nama='SOP CK';
select lives_ok($$select hrd_simpan_sumber_dokumen(jsonb_build_object('nama','Link uji','target','semua',
  'pelaku',md5('p24-owner')::uuid,'drive_id','folder-uji','kategori_diperiksa',data)) from link_snapshot$$,
  'Status sinkron kategori lain tidak membatalkan Simpan link');
select throws_ok($$select hrd_simpan_sumber_dokumen(jsonb_build_object('nama','Link lain','target','semua',
  'pelaku',md5('p24-owner')::uuid,'drive_id','folder-lain','kategori_diperiksa',data)) from link_snapshot$$,
  'P0001','Sumber dokumen berubah. Uji link lagi.','Perubahan kumpulan link tetap mewajibkan validasi ulang');

select is((select schedule from cron.job where jobname='hrd-sinkron-dokumen'),'0 23 * * 0',
  'Pemicu otomatis tetap terdaftar untuk Senin 06.00 WIB');
update hrd.kategori_dokumen set sync_pada=now(),hasil_sinkron='{"jumlah":7}' where nama='Peraturan SN';
select hrd.jalankan_sinkron_dokumen();
select is((select hasil_sinkron from hrd.kategori_dokumen where nama='Peraturan SN'),'{"jumlah":7}'::jsonb,
  'Vault kosong tidak menimpa hasil sinkron terakhir');
select is((select count(*) from hrd.antrean_sinkron_dokumen),0::bigint,
  'Vault kosong tidak menjadwalkan permintaan');
update hrd.kategori_dokumen set sync_pada=null where nama='Peraturan SN';
select vault.create_secret('http://127.0.0.1','dokumen_project_url');
select vault.create_secret('penanda-uji-lokal','dokumen_cron_secret');
select hrd.jalankan_sinkron_dokumen();
select is((select k.nama from hrd.antrean_sinkron_dokumen a join hrd.kategori_dokumen k on k.id=a.kategori_id
  where a.permintaan is not null),'Peraturan SN','Cron memulai satu permintaan pada kategori pertama');
select ok(not exists(select from hrd.antrean_sinkron_dokumen a join hrd.kategori_dokumen k on k.id=a.kategori_id
  where not k.aktif),'Cron melewati kategori nonaktif');
select hrd.lanjutkan_sinkron_dokumen();
select is((select count(*) from hrd.antrean_sinkron_dokumen where permintaan is not null),1::bigint,
  'Pekerja menunggu respons sebelum mengirim kategori berikutnya');
insert into net._http_response(id,status_code,timed_out)
  select permintaan,503,false from hrd.antrean_sinkron_dokumen where permintaan is not null;
select hrd.lanjutkan_sinkron_dokumen();
select is((select hasil_sinkron->>'galat' from hrd.kategori_dokumen where nama='Peraturan SN'),
  'Sinkron otomatis belum berhasil. Coba Sinkron sekarang.','Galat HTTP otomatis tersimpan pada kategorinya');
select is((select k.nama from hrd.antrean_sinkron_dokumen a join hrd.kategori_dokumen k on k.id=a.kategori_id
  where a.permintaan is not null),'SOP Outlet','Galat tidak menghalangi kategori berikutnya');
insert into net._http_response(id,status_code,timed_out)
  select permintaan,204,false from hrd.antrean_sinkron_dokumen where permintaan is not null;
update hrd.kategori_dokumen set aktif=false where nama='SOP CK';
select hrd.lanjutkan_sinkron_dokumen();
select ok(not exists(select from hrd.antrean_sinkron_dokumen a join hrd.kategori_dokumen k on k.id=a.kategori_id
  where k.nama in ('SOP Outlet','SOP CK')),'Respons 2xx selesai dan kategori nonaktif di tengah antrean dilewati');
select is((select k.nama from hrd.antrean_sinkron_dokumen a join hrd.kategori_dokumen k on k.id=a.kategori_id
  where a.permintaan is not null),'SOP HO','Antrean melanjutkan kategori aktif berikutnya');
update hrd.antrean_sinkron_dokumen set mulai=statement_timestamp()-interval '3 minutes' where permintaan is not null;
create function pg_temp.gagalkan_http_post() returns trigger language plpgsql as $$
begin
  raise exception 'Galat jaringan tiruan';
end $$;
create trigger p24_gagal_http before insert on net.http_request_queue for each row execute function pg_temp.gagalkan_http_post();
select hrd.lanjutkan_sinkron_dokumen();
select is((select hasil_sinkron->>'galat' from hrd.kategori_dokumen where nama='SOP HO'),
  'Sinkron otomatis melewati batas waktu.','Permintaan tanpa respons kedaluwarsa setelah tiga menit');
select ok(not exists(select from hrd.antrean_sinkron_dokumen a join hrd.kategori_dokumen k on k.id=a.kategori_id
  where k.nama in ('SOP HO','Panduan aplikasi')),'Baris kedaluwarsa dan galat http_post tidak diulang');
select is((select hasil_sinkron->>'galat' from hrd.kategori_dokumen where nama='Panduan aplikasi'),
  'Permintaan sinkron otomatis belum bisa dikirim.','Galat http_post dicatat pada kategori yang bersangkutan');
select * from finish();
rollback;
