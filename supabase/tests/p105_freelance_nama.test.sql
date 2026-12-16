begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(8);

create function pg_temp.akun() returns text language sql immutable as $$
  select 'qa-p105-nama'||chr(64)||'example.test'
$$;
insert into public.undangan(alamat,peran)
values (pg_temp.akun(),'crew');
insert into auth.users(id,email,raw_app_meta_data)
values (md5(pg_temp.akun())::uuid,pg_temp.akun(),'{"provider":"google"}');
insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web)
values ('P105-crew',md5(pg_temp.akun())::uuid,'01','Crew Uji P105','Staff',true);

create function pg_temp.formulir(nama text, kode text) returns jsonb language sql immutable as $$
  select jsonb_build_object('nama', nama, 'nomor_whatsapp', '08'||lpad(kode,9,'1'),
    'bank', 'Bank Uji', 'nomor_rekening', lpad(kode,8,'2'), 'atas_nama', 'Pemilik Uji')
$$;
set local role authenticated;
select set_config('request.jwt.claim.sub',md5(pg_temp.akun())::text,true);
select lives_ok($$select hrd_daftar_freelance(pg_temp.formulir(' Avi ','101'))$$,
  'Nama satu kata kurang dari empat karakter diterima');
select is((select f->>'nama' from jsonb_array_elements(hrd_cari_freelance()) f
  where f->>'nama'='Avi'),'Avi','Nama satu kata bisa dicari setelah spasi dirapikan');
select throws_ok($$select hrd_daftar_freelance(pg_temp.formulir('','102'))$$,
  'P0001','Isi nama freelance (huruf saja, maksimal 40 karakter).','Nama kosong ditolak');
select throws_ok($$select hrd_daftar_freelance(pg_temp.formulir(E' \t ','103'))$$,
  'P0001','Isi nama freelance (huruf saja, maksimal 40 karakter).','Nama hanya spasi ditolak');
select throws_ok($$select hrd_daftar_freelance(pg_temp.formulir(repeat('A',41),'104'))$$,
  'P0001','Isi nama freelance (huruf saja, maksimal 40 karakter).','Nama 41 karakter ditolak');
select throws_ok($$select hrd_daftar_freelance(pg_temp.formulir('Avi2','105'))$$,
  'P0001','Isi nama freelance (huruf saja, maksimal 40 karakter).','Nama berisi angka ditolak');
select throws_ok($$select hrd_daftar_freelance(pg_temp.formulir('aVI','106'))$$,
  'P0001','Nama sudah terdaftar. Cari di daftar freelance.','Nama kembar beda kapitalisasi ditolak');
select lives_ok($$select hrd_daftar_freelance(pg_temp.formulir('A.B-C''D','107'))$$,
  'Titik, strip, dan apostrof tetap diterima');

select * from finish();
rollback;
