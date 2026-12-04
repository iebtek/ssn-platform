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
insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tanggal_keluar) values
  ('p15b-a',md5('p15b-crew-a')::uuid,'01','Crew Uji A','Staff',null),
  ('p15b-b',md5('p15b-crew-b')::uuid,'02','Crew Uji B','Kasir',null),
  ('p15b-spv',md5('p15b-crew-spv')::uuid,'01','SPV Uji','SPV',null),
  ('p15b-resign',null,'01','Crew Uji Resign','Staff',current_date-1);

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
select throws_ok($$select hrd_pengumuman('{}')$$,'42501','AKSES_DITOLAK','Inventory tidak membaca pengumuman');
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
  from jsonb_array_elements(hrd_daftar_dokumen('{}')) d where d->>'id' = (select id::text from contoh where nama='dokumen')
$$;
set local role authenticated;
select pg_temp.pakai('crew-a');
select is(hrd_panduan('{}'),'[]'::jsonb,'Dokumen baru belum tampil');
select pg_temp.pakai('manager');
select throws_ok($$select hrd_atur_dokumen('{}')$$,'42501','AKSES_DITOLAK','Manager tidak bisa mengatur dokumen');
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
select hrd_simpan_sinkron_dokumen(pg_temp.dok('Aturan baru'));
select hrd_simpan_sinkron_dokumen(pg_temp.dok('Rahasia template','Template'));
set local role authenticated;
select pg_temp.pakai('hrd');
select lives_ok($$select hrd_atur_dokumen(pg_temp.atur('penting'))$$,'HRD terbitkan perubahan penting');
select pg_temp.pakai('crew-a');
select is(hrd_panduan('{}')->0->>'dikonfirmasi',null,'Perubahan penting meminta konfirmasi lagi');
select is(jsonb_array_length(hrd_panduan('{}')),1,'Template tak masuk panduan');

select * from finish();
rollback;
