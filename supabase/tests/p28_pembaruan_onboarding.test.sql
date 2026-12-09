begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

create function pg_temp.login(nama text) returns void language sql as $$
  select set_config('request.jwt.claim.sub',md5('p28-'||nama)::uuid::text,true)
$$;

insert into public.undangan(alamat,peran)
select 'p28-'||nama||chr(64)||'example.test',nama::public.peran
from unnest(array['owner','hrd','manager','crew']) nama;
insert into auth.users(id,email,raw_app_meta_data)
select md5('p28-'||nama)::uuid,'p28-'||nama||chr(64)||domain,'{"provider":"google"}'
from (values ('owner','example.test'),('hrd','example.test'),('manager','example.test'),
  ('crew','example.test'),('baru','gmail.com'),('ditolak','gmail.com')) u(nama,domain);
insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tanggal_keluar,tampil_di_web)
values
  ('p28-lama',md5('p28-crew')::uuid,'01','Karyawan Lama Uji','Staff',null,true),
  ('p28-keluar',null,'01','Karyawan Keluar Uji','Staff',current_date-2,true);
insert into hrd.pengajuan_data(id,pengaju_id,outlet_id,jenis,data)
select md5('p28-pengajuan-'||nama)::uuid,md5('p28-'||nama)::uuid,'01','daftar_baru',
  jsonb_build_object('nama_lengkap','Karyawan Uji '||nama,'jabatan','Staff')
from unnest(array['baru','ditolak']) nama;

set local role authenticated;
select pg_temp.login('hrd');
select throws_ok(
  $$select hrd_periksa_pengajuan(jsonb_build_object('id',md5('p28-pengajuan-ditolak')::uuid,'setuju',false,'catatan',' '))$$,
  'P0001','Isi catatan penolakan.','Penolakan tanpa alasan ditolak di server');
select lives_ok(
  $$select hrd_periksa_pengajuan(jsonb_build_object('id',md5('p28-pengajuan-ditolak')::uuid,'setuju',false,'catatan','Foto belum jelas'))$$,
  'HRD bisa menolak dengan alasan');
select pg_temp.login('ditolak');
select is(hrd_status_pengajuan()->>'status','Ditolak','Pendaftar melihat status Ditolak');
select is(hrd_status_pengajuan()->>'catatan','Foto belum jelas','Pendaftar melihat alasan penolakan');
select is(hrd_status_pengajuan()->>'nama_lengkap','Karyawan Uji ditolak','Status penolakan menampilkan identitas ringkas pengajuan sendiri');
select ok(not (hrd_status_pengajuan() ? 'data'),'Status tidak mengirim isian lengkap pendaftar');
select pg_temp.login('hrd');
select lives_ok(
  $$select hrd_periksa_pengajuan(jsonb_build_object('id',md5('p28-pengajuan-baru')::uuid,'setuju',true,'menggantikan_id','bukan_pengganti'))$$,
  'Persetujuan daftar baru tetap berjalan');
reset role;
select results_eq(
  $$select langkah::integer from hrd.onboarding_langkah l join hrd.karyawan k on k.id=l.karyawan_id
    where k.akun_id=md5('p28-baru')::uuid order by langkah$$,
  $$select generate_series(1,7)$$,'Persetujuan memasang tujuh langkah');
select is((select count(*)::int from hrd.onboarding_langkah where karyawan_id='p28-lama'),0,'Migrasi tidak menjalankan pembaruan lama');

set local role authenticated;
select pg_temp.login('manager');
select throws_ok($$select hrd_mulai_pembaruan_lama()$$,'42501',null,'Manager tidak menjalankan pembaruan');
select pg_temp.login('crew');
select throws_ok($$select hrd_mulai_pembaruan_lama()$$,'42501',null,'Crew tidak menjalankan pembaruan');
select pg_temp.login('owner');
select cmp_ok(hrd_mulai_pembaruan_lama(),'>',0,'Owner memasang tugas lama');
select pg_temp.login('hrd');
select is(hrd_mulai_pembaruan_lama(),0,'HRD boleh menjalankan ulang secara idempoten');
select pg_temp.login('crew');
select is(jsonb_array_length(hrd_onboarding_saya('{}')->'langkah'),3,'Karyawan memperoleh tiga langkahnya');
reset role;
select results_eq(
  $$select langkah::integer from hrd.onboarding_langkah where karyawan_id='p28-lama' order by langkah$$,
  $$select generate_series(2,4)$$,'Pembaruan lama hanya membuat dua bacaan dan satu SPK');
select is((select count(*)::int from hrd.onboarding_langkah where karyawan_id='p28-keluar'),0,'Karyawan keluar dilewati');

-- Pembaruan lama melewati bacaan kosong. Jalur pendaftar tetap menunggu isi kategori.
update hrd.dokumen set ikut_onboarding=false;
select results_eq(
  $$select langkah::int,tuntas,total from hrd.langkah_onboarding('p28-lama') where langkah in (2,3)$$,
  $$values (2,true,0),(3,true,0)$$,'Bacaan kosong tuntas untuk pembaruan lama');
select results_eq(
  $$select l.langkah::int,l.tuntas,l.total from hrd.karyawan k cross join lateral hrd.langkah_onboarding(k.id) l
    where k.akun_id=md5('p28-baru')::uuid and l.langkah in (2,3)$$,
  $$values (2,false,0),(3,false,0)$$,'Pendaftar baru tetap menunggu bacaan kosong');
update hrd.onboarding_langkah l set mulai=now()-interval '7 days'
where l.karyawan_id='p28-lama' or exists (select from hrd.karyawan k where k.id=l.karyawan_id and k.akun_id=md5('p28-baru')::uuid);
set local role authenticated;
select pg_temp.login('hrd');
select is((select k->>'yang_ditunggu' from jsonb_array_elements(hrd_ringkasan_onboarding('{}')->'berjalan') k
  where k->>'id'='p28-lama'),'menunggu_karyawan','Pembaruan lama belum terlambat pada hari ketujuh');
select is((select k->>'yang_ditunggu' from jsonb_array_elements(hrd_ringkasan_onboarding('{}')->'berjalan') k
  where k->>'nama'='Karyawan Uji baru'),'lewat_5_hari','Pendaftar baru tetap memakai tenggat lima hari');
reset role;
update hrd.onboarding_langkah set mulai=now()-interval '15 days' where karyawan_id='p28-lama';
set local role authenticated;
select is((select k->>'yang_ditunggu' from jsonb_array_elements(hrd_ringkasan_onboarding('{}')->'berjalan') k
  where k->>'id'='p28-lama'),'menunggu_karyawan','Pembaruan lama tidak diberi label terlambat');
reset role;

insert into hrd.pengajuan_data(id,pengaju_id,karyawan_id,outlet_id,jenis,data)
values (md5('p28-perubahan')::uuid,md5('p28-crew')::uuid,'p28-lama','01','perubahan','{}');
set local role authenticated;
select pg_temp.login('crew');
select is(hrd_status_pengajuan()->>'status','Menunggu','Perubahan terbaru masih menunggu');
reset role;
update hrd.pengajuan_data set status='Ditolak',catatan='Data belum lengkap' where id=md5('p28-perubahan')::uuid;
set local role authenticated;
select is(hrd_status_pengajuan()->>'catatan','Data belum lengkap','Perubahan ditolak menyertakan alasan');
reset role;
insert into hrd.pengajuan_data(pengaju_id,karyawan_id,outlet_id,jenis,data,status,dibuat_pada)
values (md5('p28-crew')::uuid,'p28-lama','01','perubahan','{}','Disetujui',clock_timestamp());
set local role authenticated;
select is(hrd_status_pengajuan(),null::jsonb,'Persetujuan terbaru menyembunyikan banner tanpa menghidupkan penolakan lama');
select * from finish();
rollback;
