begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

create function pg_temp.uid(n text) returns uuid language sql immutable as $$ select md5('p122-'||n)::uuid $$;
create function pg_temp.email_uji(n text) returns text language sql immutable as $$
  select 'p122-'||n||chr(64)||'example.test'
$$;
create function pg_temp.sebagai(n text) returns text language sql as $$
  select set_config('request.jwt.claim.sub',pg_temp.uid(n)::text,true)
$$;
create function pg_temp.hari() returns date language sql stable as $$
  select (statement_timestamp() at time zone 'Asia/Jakarta')::date
$$;
create function pg_temp.kirim(absen text,tanggal date default pg_temp.hari()) returns jsonb language sql stable as $$
  select jsonb_build_object('jenis','kompensasi','tanggal',tanggal,'absen','P122-'||absen,'alasan','Tim uji kekurangan orang')
$$;

create temp table peran_uji(n text, p public.peran, jabatan text, lokasi text);
insert into peran_uji values
  ('outlet','crew','Staff','03'),('ck','crew','Staff','00'),('spv','crew','SPV','03'),
  ('wakil','crew','Wakil SPV','03'),('owner','owner','Staff','03'),('hrd','hrd','Staff','03'),
  ('manager','manager','Staff','03'),('finance','finance','Staff','03'),
  ('inventory','inventory','Kasir','03'),('purchasing','purchasing','Staff','00'),('logistik','logistik','Staff','03');
grant select on peran_uji to authenticated;
insert into public.undangan(alamat,peran)
select pg_temp.email_uji(n),p from peran_uji
union all select pg_temp.email_uji(n),'inventory'::public.peran from unnest(array['bebas','sembunyi','cabut','keluar']) n;
insert into auth.users(id,email,raw_app_meta_data)
select pg_temp.uid(n),pg_temp.email_uji(n),'{"provider":"google"}'
  from (select n from peran_uji union all select unnest(array['bebas','sembunyi','cabut','keluar'])) x;
insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web)
select 'P122-'||n,pg_temp.uid(n),lokasi,'Pengaju Uji '||n,jabatan,true from peran_uji
union all select 'P122-rekan-'||n,null,lokasi,'Rekan Uji '||n,'Staff',true from peran_uji
union all select 'P122-'||n,pg_temp.uid(n),'03','Karyawan Uji '||n,'Staff',n<>'sembunyi'
  from unnest(array['sembunyi','cabut','keluar']) n;
update hrd.karyawan set tanggal_keluar=pg_temp.hari()-1 where id='P122-keluar';
-- Undangan aktif disiapkan dulu agar Auth membuat profil. Pencabutan diuji pada akun tanpa tautan.
update hrd.karyawan set akun_id=null where id='P122-cabut';
update public.undangan set aktif=false where alamat=pg_temp.email_uji('cabut');
update hrd.karyawan set akun_id=pg_temp.uid('cabut') where id='P122-cabut';
update hrd.karyawan set email=pg_temp.email_uji('kontak-lama') where id='P122-outlet';
insert into hrd.karyawan_rahasia(karyawan_id,nik,nomor_rekening,ovo) values
  ('P122-outlet','NIK-UJI-1221','REKENING-UJI-1222','WALLET-UJI-1223'),
  ('P122-ck','NIK-UJI-1224','REKENING-UJI-1225',null),
  ('P122-rekan-outlet','123','   ',null);
insert into hrd.pengajuan(nomor,jenis,rincian,pengaju,outlet_id,tanggal,kelompok,sebab,alasan)
  values('IZ-UJI-P122','izin','tidak_masuk','P122-inventory','03',pg_temp.hari(),gen_random_uuid(),'pribadi','Izin sintetis');
update hrd.pengaturan_pengajuan set nominal_kompensasi=42500 where tunggal;

create function pg_temp.kirim_peran(n text) returns setof text language plpgsql as $$
declare
  konteks jsonb;
  hasil jsonb;
begin
  perform pg_temp.sebagai(n);
  return next ok(hrd_boleh_ajukan_kompensasi(),'Kelayakan akun '||n);
  konteks:=hrd_m2_konteks('{"jenis":"kompensasi"}');
  return next ok(konteks->'rekan' @> jsonb_build_array(jsonb_build_object('id','P122-rekan-'||n))
    and not (konteks->'rekan' @> jsonb_build_array(jsonb_build_object('id','P122-'||n)))
    and not (konteks ?| array['nominal_kompensasi','sakit','banding']),'Konteks minimum dan rekan setempat '||n);
  hasil:=hrd_m2_ajukan(pg_temp.kirim('rekan-'||n) || '{"penerima":"P122-ck","nominal":1}');
  return next ok(hrd_m2_daftar('{"lingkup":"sendiri"}') @> jsonb_build_array(jsonb_build_object(
    'id',hasil->0->>'id','jenis','kompensasi','pengaju','P122-'||n,'nominal',42500,'status','Menunggu HRD')),
    'Daftar pribadi menerima pengajuan '||n);
end $$;
set local role authenticated;
select pg_temp.kirim_peran(n) from peran_uji order by n;

select pg_temp.sebagai('inventory');
select is(jsonb_array_length(hrd_m2_daftar('{"lingkup":"sendiri"}')),1,'Inventory hanya mendapat Kompensasi miliknya');
select throws_ok($$select hrd_m2_daftar('{}')$$,'42501','AKSES_DITOLAK','Inventory tidak membaca daftar petugas');
select throws_ok($$select hrd_m2_konteks('{"tanggal_banding":"2026-12-01"}')$$,'42501','AKSES_DITOLAK',
  'Inventory tidak memperoleh konteks Banding');
select throws_ok($$select hrd_m2_ajukan(pg_temp.kirim('rekan-inventory')||'{"jenis":"izin"}')$$,
  '42501','AKSES_DITOLAK','Inventory tidak mengajukan izin');
select throws_ok($$select hrd_m2_putuskan('{"putusan":"Disetujui"}')$$,'42501','AKSES_DITOLAK','Inventory tidak memverifikasi');
select pg_temp.sebagai('finance');
select is(jsonb_array_length(hrd_m2_daftar('{}')),0,'Finance hanya membaca yang disetujui di daftar petugas');
select is(jsonb_array_length(hrd_m2_daftar('{"lingkup":"sendiri"}')),1,'Finance melihat pengajuan pribadinya yang menunggu');
select pg_temp.sebagai('outlet');
select is(jsonb_array_length(hrd_m2_daftar('{}')),1,'Crew tetap mendapat daftar sendiri tanpa parameter');
select throws_ok($$select hrd_m2_ajukan(pg_temp.kirim('rekan-outlet'))$$,'P0001',
  'Kompensasi sudah pernah diajukan ('||(hrd_m2_daftar('{"lingkup":"sendiri"}')->0->>'nomor')||').',
  'Duplikat sendiri mengandung nomor sendiri');
select throws_ok($$select hrd_m2_ajukan(pg_temp.kirim('rekan-spv'))$$,'P0001',
  'Kompensasi sudah pernah diajukan.','Duplikat akun lain tidak mengandung nomor atau identitas');
select throws_ok($$select hrd_m2_ajukan(pg_temp.kirim('outlet'))$$,'P0001','Pilih karyawan lain dari outlet yang sama.','Diri sendiri ditolak');
select throws_ok($$select hrd_m2_ajukan(pg_temp.kirim('rekan-ck'))$$,'P0001','Pilih karyawan lain dari outlet yang sama.','Lokasi lain ditolak');
select throws_ok($$select hrd_m2_ajukan(pg_temp.kirim('rekan-outlet',pg_temp.hari()+1))$$,'P0001','Tanggal kompensasi tidak boleh di masa depan.','Masa depan ditolak');
select ok(not (hrd_data_diri('{}')::text like '%NIK-UJI-1221%' or hrd_data_diri('{}')::text like '%REKENING-UJI-1222%'
  or hrd_data_diri('{}')::text like '%'||pg_temp.email_uji('outlet')||'%'),'Payload Data diri awal tersamar');
select is(hrd_buka_data_diri(),jsonb_build_object('nik','NIK-UJI-1221','nomor_rekening','REKENING-UJI-1222',
  'email_login',pg_temp.email_uji('outlet')),'Crew hanya menerima tiga bidang miliknya');
select throws_ok($$select hrd_buka_rahasia('{"id":"P122-ck"}')$$,'42501','AKSES_DITOLAK','Crew ditolak dari pembukaan petugas');
select throws_ok($$select * from hrd.karyawan_rahasia$$,'42501',null,'Crew ditolak dari tabel rahasia');
select throws_ok($$select * from hrd.pengajuan$$,'42501',null,'Crew ditolak dari tabel pengajuan');
reset role;
select is((select count(*) from hrd.karyawan_riwayat where karyawan_id='P122-outlet' and aksi='Buka data sensitif'),0::bigint,
  'Pembukaan Crew tidak tercatat');

create function pg_temp.tolak_audit() returns trigger language plpgsql as $$
begin
  if new.karyawan_id='P122-ck' and new.aksi='Buka data sensitif' then raise exception 'Audit uji ditolak.'; end if;
  return new;
end $$;
create trigger p122_tolak_audit before insert on hrd.karyawan_riwayat
  for each row execute function pg_temp.tolak_audit();
set local role authenticated;
select pg_temp.sebagai('owner');
select ok(not (hrd_detail_karyawan('{"id":"P122-outlet"}')::text like '%'||pg_temp.email_uji('outlet')||'%'),
  'Email login tersamar di payload petugas');
select is(hrd_detail_karyawan('{"id":"P122-rekan-outlet"}')->>'email_login',null::text,'Akun belum tertaut tampil kosong');
select is(hrd_detail_karyawan('{"id":"P122-rekan-outlet"}')#>>'{rahasia,nik}','••••','Nilai lama yang pendek disamarkan seluruhnya');
select is(hrd_detail_karyawan('{"id":"P122-rekan-outlet"}')#>>'{rahasia,nomor_rekening}',null::text,'Rekening berisi spasi tampil kosong');
select throws_ok($$select hrd_buka_rahasia('{"id":"P122-ck"}')$$,'P0001','Audit uji ditolak.',
  'Kegagalan audit menghentikan respons berisi nilai penuh');
select is(hrd_buka_rahasia('{"id":"P122-outlet"}')->>'email_login',pg_temp.email_uji('outlet'),'Owner memakai email akun tertaut');
select lives_ok($$select hrd_buka_rahasia('{"id":"P122-outlet"}')$$,'Pembukaan kedua Owner berhasil');
select pg_temp.sebagai('hrd');
select lives_ok($$select hrd_buka_rahasia('{"id":"P122-outlet"}')$$,'HRD membuka panel');
select is(hrd_detail_karyawan('{"id":"P122-outlet"}')#>>'{terakhir_buka_rahasia,peran}','hrd','Ringkasan memakai peran dari audit terakhir');
select is((select count(*) from jsonb_array_elements(hrd_detail_karyawan('{"id":"P122-outlet"}')->'riwayat') r
  where r->>'aksi'='Buka data sensitif'),3::bigint,'Detail memuat tiga entri terpisah');
select lives_ok($$select hrd_m2_putuskan(jsonb_build_object('id',(select r->>'id' from jsonb_array_elements(hrd_m2_daftar('{}')) r
  where r->>'pengaju'='P122-spv'),'putusan','Ditolak','catatan','Uji penolakan'))$$,'HRD menolak pengajuan awal');
select pg_temp.sebagai('outlet');
select lives_ok($$select hrd_m2_ajukan(pg_temp.kirim('rekan-spv'))$$,'Pengajuan terdahulu Ditolak boleh diajukan kembali');
reset role;
select ok((select count(*)=3 and count(*) filter(where pelaku=pg_temp.uid('owner') and sesudah->>'peran_pelaku'='owner')=2
  and count(*) filter(where pelaku=pg_temp.uid('hrd') and sesudah->>'peran_pelaku'='hrd')=1
  and bool_and(waktu is not null and sebelum is null and sesudah->'jenis'='["email_login","nik","nomor_rekening"]'
    and sesudah-array['jenis','peran_pelaku']='{}'::jsonb)
  from hrd.karyawan_riwayat where karyawan_id='P122-outlet' and aksi='Buka data sensitif'),
  'Audit menyimpan subjek, pelaku, peran, waktu dan jenis tanpa nilai penuh');
select ok(not exists(select from hrd.pengajuan_kompensasi c join hrd.pengajuan a on a.id=c.id
  where a.pengaju like 'P122-%' and c.penerima<>a.pengaju),'Penerima ditentukan dari akun pengaju');
insert into hrd.karyawan_riwayat(karyawan_id,aksi,waktu)
  select 'P122-outlet','Uji aktivitas setelah pembukaan',clock_timestamp() from generate_series(1,51);

set local role authenticated;
select pg_temp.sebagai('hrd');
select is(hrd_detail_karyawan('{"id":"P122-outlet"}')#>>'{terakhir_buka_rahasia,peran}','hrd','Pembukaan terakhir ada di luar 50 entri');
select pg_temp.sebagai('manager');
select ok(not (hrd_detail_karyawan('{"id":"P122-outlet"}') ?| array['rahasia','email_login','terakhir_buka_rahasia']),
  'Manager tidak mendapat proyeksi panel karyawan');
create function pg_temp.tolak(n text) returns setof text language plpgsql as $$
begin
  perform pg_temp.sebagai(n);
  return next throws_ok($q$select hrd_buka_rahasia('{"id":"P122-outlet"}')$q$,'42501','AKSES_DITOLAK','Jalur petugas ditolak untuk '||n);
  return next throws_ok($q$select hrd_buka_data_diri()$q$,'42501','AKSES_DITOLAK','Jalur Crew ditolak untuk '||n);
  return next throws_ok($q$select * from hrd.karyawan_riwayat$q$,'42501',null,'Tabel audit tertutup untuk '||n);
end $$;
select pg_temp.tolak(n) from unnest(array['manager','finance','inventory','bebas','sembunyi','cabut','keluar']) n;
create function pg_temp.tolak_kompensasi(n text) returns setof text language plpgsql as $$
begin
  perform pg_temp.sebagai(n);
  return next ok(not hrd_boleh_ajukan_kompensasi(),'Kelayakan ditolak untuk '||n);
  return next throws_ok($q$select hrd_m2_konteks('{"jenis":"kompensasi"}')$q$,'42501','AKSES_DITOLAK','Konteks ditolak untuk '||n);
  return next throws_ok($q$select hrd_m2_ajukan(pg_temp.kirim('rekan-outlet'))$q$,'42501','AKSES_DITOLAK','Kirim ditolak untuk '||n);
  return next throws_ok($q$select hrd_m2_daftar('{"lingkup":"sendiri"}')$q$,'42501','AKSES_DITOLAK','Daftar pribadi ditolak untuk '||n);
end $$;
select pg_temp.tolak_kompensasi(n) from unnest(array['bebas','sembunyi','cabut','keluar']) n;
reset role;
set local role anon;
select throws_ok($$select hrd_buka_data_diri()$$,'42501',null,'Anonim ditolak dari fungsi Crew');
select throws_ok($$select hrd_buka_rahasia('{"id":"P122-outlet"}')$$,'42501',null,'Anonim ditolak dari fungsi petugas');
select throws_ok($$select hrd_m2_ajukan('{}')$$,'42501',null,'Anonim tidak dapat mengirim');
select * from finish();
rollback;
