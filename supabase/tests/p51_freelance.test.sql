begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(22);

create function pg_temp.akun(kode text) returns text language sql immutable as $$
  select 'qa-p51-'||kode||chr(64)||'example.test'
$$;
create function pg_temp.uid(kode text) returns uuid language sql immutable as $$
  select md5(pg_temp.akun(kode))::uuid
$$;
insert into public.undangan(alamat,peran)
select pg_temp.akun(kode), peran::public.peran
from (values ('crew','crew'), ('lain','crew'), ('hrd','hrd'), ('finance','finance')) as akun(kode,peran);
insert into auth.users(id,email,raw_app_meta_data)
select md5(alamat)::uuid, alamat, '{"provider":"google"}'
from public.undangan where alamat in (pg_temp.akun('crew'), pg_temp.akun('lain'), pg_temp.akun('hrd'), pg_temp.akun('finance'));
insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web)
values ('P51-crew',pg_temp.uid('crew'),'03','Crew Uji P51','Staff',true),
  ('P51-lain',pg_temp.uid('lain'),'04','Crew Lain P51','Staff',true);

create function pg_temp.formulir(nama text, wa text, rekening text) returns jsonb language sql immutable as $$
  select jsonb_build_object('nama', nama, 'nomor_whatsapp', wa, 'bank', 'Bank Uji',
    'nomor_rekening', rekening, 'atas_nama', nama)
$$;
create function pg_temp.formulir_utama() returns jsonb language sql immutable as $$
  select pg_temp.formulir('Subjek Fiktif', '08 '||repeat('0',7), '00-0.0 0') || '{"outlet_daftar_id":"04"}'
$$;

select ok(not has_function_privilege('anon','public.hrd_cari_freelance()','execute')
  and not has_function_privilege('anon','public.hrd_daftar_freelance(jsonb)','execute'),'Anon tidak punya akses RPC');
select ok((select relrowsecurity from pg_class where oid='hrd.freelance'::regclass),'Registri dilindungi RLS');
select ok((select count(*)=2 from pg_constraint where conrelid='hrd.freelance'::regclass
  and conname in ('freelance_whatsapp_unik','freelance_rekening_unik') and contype='u'),'Dua kendala unik database melindungi kiriman bersamaan');

set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('crew')::text,true);
select ok(hrd_daftar_freelance(pg_temp.formulir_utama()) ? 'id','Crew dapat mendaftarkan subjek fiktif');
select is(hrd_daftar_freelance(pg_temp.formulir('Subjek Kedua','+62 8-'||repeat('0',7),repeat('1',5)))->'duplikat',
  '["nomor_whatsapp"]'::jsonb,'WhatsApp dengan format lain tetap duplikat');
select is(hrd_daftar_freelance(pg_temp.formulir('Subjek Kedua','08'||repeat('1',7),repeat('0',5)))->'duplikat',
  '["nomor_rekening"]'::jsonb,'Rekening dengan format lain tetap duplikat');
select is(hrd_daftar_freelance(pg_temp.formulir_utama())->'duplikat',
  '["nomor_whatsapp","nomor_rekening"]'::jsonb,'Kedua isian duplikat dilaporkan tanpa membocorkan identitas terkait');
select throws_ok($$select hrd_daftar_freelance(pg_temp.formulir('Subjek Kedua','bukan nomor',repeat('1',5)))$$,
  'P0001','Isi nomor WhatsApp yang valid.','Bentuk nomor yang tidak sah ditolak');
select throws_ok($$select * from hrd.freelance$$,'42501',null,'Crew tidak boleh membaca tabel privat');

select set_config('request.jwt.claim.sub',pg_temp.uid('lain')::text,true);
select is((select f->>'outlet_daftar_id' from jsonb_array_elements(hrd_cari_freelance()) f
  where f->>'nama'='Subjek Fiktif'),'03','Crew lintas Outlet melihat registrasi dengan Outlet dari sesi pelaku');
select ok((select count(*)=1 and bool_and(not (f ?| array['nomor_whatsapp','nomor_rekening','bank','atas_nama','pelaku_daftar_id']))
  from jsonb_array_elements(hrd_cari_freelance()) f where f->>'nama'='Subjek Fiktif'),
  'Daftar Crew tidak menggandakan subjek atau memuat data bayar');

select set_config('request.jwt.claim.sub',pg_temp.uid('hrd')::text,true);
select throws_ok($$select hrd_daftar_freelance(pg_temp.formulir_utama())$$,
  '42501','AKSES_DITOLAK','HRD tidak bertindak sebagai Crew');
select set_config('request.jwt.claim.sub',pg_temp.uid('finance')::text,true);
select throws_ok($$select hrd_cari_freelance()$$,'42501','AKSES_DITOLAK','Finance tidak membaca daftar pencarian Crew');


select set_config('request.jwt.claim.sub',pg_temp.uid('crew')::text,true);
select ok(hrd_daftar_freelance(pg_temp.formulir('Dompet Pertama','08'||repeat('2',9),'+62 8-'||repeat('3',9))
  ||'{"bank":"DANA"}') ? 'id','E-wallet menerima format internasional');
select is(hrd_daftar_freelance(pg_temp.formulir('Dompet Kedua','08'||repeat('3',9),'08'||repeat('3',9))
  ||'{"bank":"OVO"}')->'duplikat','["nomor_rekening"]'::jsonb,'Format lokal e-wallet dikenali sebagai rekening duplikat');
select ok(hrd_daftar_freelance(pg_temp.formulir('Bank Pertama','08'||repeat('4',9),'628'||repeat('4',9))) ? 'id',
  'Rekening bank dengan awalan angka disimpan apa adanya');
select ok(hrd_daftar_freelance(pg_temp.formulir('Bank Kedua','08'||repeat('5',9),'08'||repeat('4',9))) ? 'id',
  'Awalan rekening bank yang berbeda tidak dianggap setara');
select is(hrd_daftar_freelance(pg_temp.formulir('Dompet Ketiga','08'||repeat('6',9),'08'||repeat('3',9))
  ||'{"bank":"Dompet Fiktif","e_wallet":true}')->'duplikat','["nomor_rekening"]'::jsonb,
  'Penyedia e-wallet lain juga memakai aturan duplikat');


reset role;
select ok((select nomor_rekening='08'||repeat('3',9) from hrd.freelance where nama='Dompet Pertama'),
  'RPC menyimpan nomor e-wallet baru dengan awalan lokal');
insert into hrd.freelance(nama,outlet_daftar_id,pelaku_daftar_id,nomor_whatsapp,bank,nomor_rekening,atas_nama,e_wallet)
values('Dompet Lama','03','P51-crew','08'||repeat('7',9),'DANA','628'||repeat('7',9),'Pemilik Uji',true);
set local role authenticated;
select is(hrd_daftar_freelance(pg_temp.formulir('Dompet Pengganti','08'||repeat('8',9),'08'||repeat('7',9))
  ||'{"bank":"OVO"}')->'duplikat','["nomor_rekening"]'::jsonb,'Nomor lama berawalan 62 tetap terdeteksi tanpa diubah');


select ok(hrd_daftar_freelance(pg_temp.formulir('Dompet Ejaan','08'||repeat('8',9),'628'||repeat('8',9))
  ||'{"bank":"Go-Pay"}') ? 'id','Ejaan Go-Pay diterima sebagai e-wallet');
select is(hrd_daftar_freelance(pg_temp.formulir('Dompet Spasi','08'||repeat('9',9),'628'||repeat('8',9))
  ||'{"bank":"Shopee Pay"}')->'duplikat','["nomor_rekening"]'::jsonb,
  'Ejaan Shopee Pay juga menormalkan nomor untuk deteksi ganda');

select * from finish();
rollback;
