begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(15);

-- Suntik peran khusus transaksi tes untuk menguji kebijakan tanpa membuat alamat akun.
create or replace function public.peran_saya() returns public.peran
language sql stable security definer set search_path='' as $$
  select nullif(current_setting('p59.peran',true),'')::public.peran
$$;

select has_trigger('public','undangan','riwayat_undangan_baru','undangan baru memicu audit');
select has_trigger('public','undangan','riwayat_undangan_ubah','ganti peran, cabut, dan aktifkan memicu audit');
select has_trigger('hrd','karyawan_riwayat','riwayat_akses_karyawan','resign dan aktif kembali memicu audit');
select has_trigger('public','profil','riwayat_tautan_akses','tautan akun memicu audit');
insert into public.hrd_riwayat_akses (undangan_id,alamat_samar,aksi,peran_lama,peran_baru) values
  ('00000000-0000-4000-8000-000000000591','•••','diundang',null,'crew'),
  ('00000000-0000-4000-8000-000000000591','•••','resign','crew','crew'),
  ('00000000-0000-4000-8000-000000000592','•••','diundang',null,'inventory'),
  ('00000000-0000-4000-8000-000000000593','•••','ganti_peran','inventory','crew');

set local role authenticated;
set local p59.peran='owner';
select is((select count(*) from public.hrd_riwayat_akses where alamat_samar='•••'),4::bigint,'Owner membaca semua perubahan akses');
select throws_ok('update public.hrd_riwayat_akses set aksi=''dicabut''','42501',null,'Owner tidak bisa mengubah audit');
select throws_ok('delete from public.hrd_riwayat_akses','42501',null,'Owner tidak bisa menghapus audit');
select throws_ok($$insert into public.hrd_riwayat_akses(undangan_id,alamat_samar,aksi) values (gen_random_uuid(),'•••','dicabut')$$,
  '42501',null,'Owner tidak bisa membuat audit dari API');
set local p59.peran='hrd';
select results_eq($$select aksi from public.hrd_riwayat_akses where alamat_samar='•••' order by id$$,
  $$values ('diundang'),('resign')$$,'HRD hanya melihat riwayat Crew tanpa transisi pengelola');
set local p59.peran='manager';
select is((select count(*) from public.hrd_riwayat_akses),0::bigint,'Manager tidak dapat membaca audit');
set local p59.peran='finance';
select is((select count(*) from public.hrd_riwayat_akses),0::bigint,'Finance tidak dapat membaca audit');
set local p59.peran='crew';
select is((select count(*) from public.hrd_riwayat_akses),0::bigint,'Crew tidak dapat membaca audit');
reset role;
set local role anon;
select throws_ok('select * from public.hrd_riwayat_akses','42501',null,'Anon tidak dapat membaca audit');
reset role;
set local role service_role;
select throws_ok('delete from public.hrd_riwayat_akses','42501',null,'API service role tidak bisa menghapus audit');

reset role;

-- Jalankan pemicu asli pada tabel sementara dengan bentuk baris undangan.
-- Isian alamat di sini hanya penanda, karena uji ini memeriksa peristiwa.
create temporary table undangan_uji (like public.undangan including defaults);
create trigger audit_baru after insert on undangan_uji
  for each row execute function privat.catat_riwayat_undangan();
create trigger audit_ubah before update on undangan_uji
  for each row execute function privat.catat_riwayat_undangan();
set local p59.peran='owner';
insert into undangan_uji(id,alamat,peran)
  values ('00000000-0000-4000-8000-000000000594','Pengelola Uji','inventory');
update undangan_uji set aktif=false;
update undangan_uji set aktif=true;
update undangan_uji set aktif=true;
select results_eq($$
  select aksi,peran_pelaku::text,aktif_lama,aktif_baru
  from public.hrd_riwayat_akses where undangan_id='00000000-0000-4000-8000-000000000594' order by id
$$, $$values ('diundang','owner',null::boolean,true),('dicabut','owner',true,false),('diaktifkan','owner',false,true)$$,
  'setiap perubahan akses pengelola menghasilkan satu peristiwa dan simpan ulang dilewati');

select * from finish();
rollback;
