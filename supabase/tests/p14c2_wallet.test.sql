begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

insert into public.undangan(alamat,peran)
select 'p14c2-wallet-'||r||chr(64)||'example.test',r::public.peran from unnest(array['owner','manager']) r;
insert into auth.users(id,email,raw_app_meta_data)
select md5('p14c2-wallet-'||r)::uuid,'p14c2-wallet-'||r||chr(64)||'example.test','{"provider":"google"}'
from unnest(array['owner','manager']) r;
select ok(not has_table_privilege('authenticated','fin.pengaturan_wallet','SELECT'),'API tidak membaca referensi Vault');
select ok(not has_table_privilege('authenticated','vault.decrypted_secrets','SELECT'),'API tidak membaca isi Vault');
set local role authenticated;
select set_config('request.jwt.claim.sub',md5('p14c2-wallet-manager')::uuid::text,true);
select throws_ok('select fin_pengaturan_wallet()','42501','AKSES_DITOLAK','Manager tidak membaca pengaturan');
select throws_ok($$select fin_simpan_pengaturan_wallet('{"aksi":"putuskan"}')$$,'42501','AKSES_DITOLAK','Manager tidak memutuskan Wallet');
select set_config('request.jwt.claim.sub',md5('p14c2-wallet-owner')::uuid::text,true);
select is(fin_pengaturan_wallet()->>'status','belum','Keadaan awal Wallet');
select lives_ok($$select fin_simpan_pengaturan_wallet(jsonb_build_object('aksi','simpan','akun','["contoh-b"]'::jsonb,
  'token',concat('TOKEN','-','CONTOH')))$$,'Owner menyimpan data uji melalui Vault');
select is(fin_pengaturan_wallet()->>'status','tersambung','Status mengikuti isi Vault');
select is((select count(*) from jsonb_array_elements(fin_pengaturan_wallet()->'akun') a where (a->>'diizinkan')::boolean),
  1::bigint,'Izin akun tersimpan');
select ok(not (fin_pengaturan_wallet() ?| array['token','token_id','secret','decrypted_secret'])
  and strpos(fin_pengaturan_wallet()::text,concat('TOKEN','-','CONTOH'))=0,'RPC Owner tidak mengembalikan token atau referensinya');
reset role;
select ok(exists(select from vault.secrets v join fin.pengaturan_wallet p on p.token_id=v.id
  where v.secret<>concat('TOKEN','-','CONTOH')),'Isi Vault disimpan dalam bentuk terenkripsi');
set local role authenticated;
select lives_ok($$select fin_simpan_pengaturan_wallet('{"aksi":"putuskan"}')$$,'Owner dapat memutuskan Wallet');
select is(fin_pengaturan_wallet()->>'status','terputus','Putuskan mengubah status');
reset role;
select ok(not exists(select from vault.secrets where name='ssn-fin-wallet'),'Rahasia yang diputuskan dihapus dari Vault');

-- Sesi TES aktif, dengan nama Vault lama dan pengaturan tanpa referensi.
insert into fin.wallet_tes_staging default values;
create temp table wallet_lama as
  select vault.create_secret(gen_random_uuid()::text,'ssn-fin-wallet') as id;
set local role authenticated;
select lives_ok($$select fin_simpan_pengaturan_wallet(jsonb_build_object('aksi','simpan',
  'akun','["contoh-kasir"]'::jsonb,'token',concat('TIRUAN','-','BARU')))$$,
  'Owner dapat menyimpan token baru saat nama rahasia lama masih ada');
select is(fin_pengaturan_wallet()->>'status','tersambung','Sambungan pulih pada sesi TES');
reset role;
select is((select token_id from fin.pengaturan_wallet),(select id from wallet_lama),
  'Pengaturan merujuk kembali ke rahasia bernama yang sama');
select ok(exists(select from vault.decrypted_secrets v join wallet_lama l on l.id=v.id
  where v.decrypted_secret=concat('TIRUAN','-','BARU')),
  'Isi rahasia lama diganti dengan token uji yang baru');
select is((select count(*) from fin.wallet_tes_staging where pembayaran_tes is null),1::bigint,
  'Simpan token tidak mengambil jatah pembayaran TES');
select * from finish();
rollback;
