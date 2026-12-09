begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

insert into public.undangan(alamat,peran) values ('p37wallet-owner'||chr(64)||'example.test','owner'),
  ('p37wallet-finance'||chr(64)||'example.test','finance');
insert into auth.users(id,email,raw_app_meta_data)
select md5(split_part(alamat,chr(64),1))::uuid,alamat,'{"provider":"google"}' from public.undangan where alamat like 'p37wallet-%';
insert into fin.wallet_akun_diizinkan(id_akun,nama,diizinkan) values
  ('p37-wallet-01','Akun Outlet Uji',false),('p37-wallet-ck','Akun CK Uji',true);
create temp table tugas_m2 (hasil jsonb, lama jsonb);
grant all on tugas_m2 to service_role;
select set_config('request.jwt.claim.sub',md5('p37wallet-owner')::uuid::text,true);
set local role authenticated;
select throws_ok($$select hrd_m2_wallet_simpan('{"aksi":"simpan","akun":["p37-wallet-ck"],"outlet":{"01":"p37-wallet-ck"}}')$$,
  'P0001','Pilih akun outlet yang tersedia dan terpisah dari akun supplier.','Satu akun tidak bisa dipakai kedua alur');
select throws_ok($$select hrd_m2_wallet_simpan('{"aksi":"simpan","akun":["p37-wallet-ck"],"outlet":{"01":"p37-wallet-01","02":"p37-wallet-01"}}')$$,
  'P0001','Tiap outlet harus memakai akun Wallet yang berbeda.','Outlet memakai akun berbeda');
select lives_ok($$select hrd_m2_wallet_simpan(jsonb_build_object('aksi','simpan','akun','["p37-wallet-ck"]'::jsonb,
  'outlet','{"01":"p37-wallet-01"}'::jsonb,'token',concat('wallet','-uji')))$$,'Owner menyimpan pemetaan');
select throws_ok($$select hrd_m2_wallet_ambil('{}')$$,'42501',null,'Owner tidak dapat membaca klaim Wallet');
reset role;
select is((select count(*) from fin.akun_bayar() where id='p37-wallet-01'),0::bigint,'Akun outlet tidak dapat dipilih dari Bayar supplier');
select is((select count(*) from fin.akun_bayar() where id='p37-wallet-ck'),1::bigint,'Akun supplier tetap tersedia');
insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan) values
 ('p37-wallet-spv','01','Penyelia Uji','SPV'), ('p37-wallet-staff','01','Karyawan Uji','Staff');
insert into hrd.pengajuan(id,nomor,jenis,rincian,pengaju,outlet_id,tanggal,kelompok,alasan,status)
values(md5('p37-kp')::uuid,'KP-UJI','kompensasi','tidak_hadir','p37-wallet-spv','01',current_date,gen_random_uuid(),'uji','Disetujui');
insert into hrd.pengajuan_kompensasi(id,absen,penerima,nominal)
values(md5('p37-kp')::uuid,'p37-wallet-staff','p37-wallet-spv',40000);
update hrd.pengajuan_kompensasi set ditransfer=now() where id=md5('p37-kp')::uuid;
update hrd.wallet_kompensasi set coba_pada=now() where id=md5('p37-kp')::uuid;
update fin.pengaturan_wallet set generasi_daftar=generasi,ambil_daftar_pada=now()+interval '1 hour' where tunggal;
set local role service_role;
insert into tugas_m2 select hrd_m2_wallet_ambil('{}') - 'token';
select is(hasil->'bayar'->>'akun','p37-wallet-01','Klaim menggunakan akun outlet') from tugas_m2;
select is(hrd_m2_wallet_ambil('{}'),null,'Pekerja kedua tidak mendapat klaim');
select hrd_m2_wallet_selesai(hasil || '{"hasil":"ulang","cocokkan":true}') from tugas_m2;
reset role;
update hrd.wallet_kompensasi set coba_pada=now() where id=md5('p37-kp')::uuid;
set local role service_role;
update tugas_m2 set hasil=(hrd_m2_wallet_ambil('{}') - 'token');
select is(hasil->'bayar'->>'cocokkan','true','Klaim setelah timeout harus mencocokkan') from tugas_m2;
select is(hasil->'bayar'->>'boleh_post','true','Klaim setelah timeout boleh POST jika cocok kosong') from tugas_m2;
select hrd_m2_wallet_selesai(hasil || '{"hasil":"gagal","kode":"tidak_pasti","cocokkan":true}') from tugas_m2;
reset role;
select set_config('request.jwt.claim.sub',md5('p37wallet-finance')::uuid::text,true);
set local role authenticated;
select lives_ok($$select hrd_m2_wallet_ulang(jsonb_build_object('id',md5('p37-kp')::uuid))$$,'Finance dapat mencoba lagi kiriman tak pasti');
reset role;
set local role service_role;
update tugas_m2 set hasil=(hrd_m2_wallet_ambil('{}') - 'token');
select ok((hasil->'bayar'->>'cocokkan')::boolean and (hasil->'bayar'->>'boleh_post')::boolean,
  'Coba lagi tetap mencocokkan dan memulihkan jatah POST') from tugas_m2;
reset role;
-- Edge mati setelah mengambil klaim, sebelum memanggil Wallet atau RPC selesai.
update fin.pengaturan_wallet set pekerja_sampai=now()-interval '1 second' where tunggal;
set local role service_role;
update tugas_m2 set lama=hasil,hasil=(hrd_m2_wallet_ambil('{}') - 'token');
select ok(hasil->>'klaim'<>lama->>'klaim' and (hasil->'bayar'->>'cocokkan')::boolean and (hasil->'bayar'->>'boleh_post')::boolean,
  'Pekerja baru pulih setelah klaim kedaluwarsa dan memeriksa sebelum POST') from tugas_m2;
select hrd_m2_wallet_selesai(lama || '{"hasil":"gagal"}') from tugas_m2;
select is(hrd_m2_wallet_ambil('{}'),null,'Respons pekerja lama tidak membebaskan klaim baru');
select hrd_m2_wallet_selesai(hasil || '{"hasil":"ulang","cocokkan":true}') from tugas_m2;
reset role;
update hrd.wallet_kompensasi set coba_pada=now(),upaya=4 where id=md5('p37-kp')::uuid;
set local role service_role;
update tugas_m2 set hasil=(hrd_m2_wallet_ambil('{}') - 'token');
select ok((hasil->'bayar'->>'cocokkan')::boolean and not (hasil->'bayar'->>'boleh_post')::boolean,
  'Sesudah empat upaya masih dapat mengakui catatan yang sudah tersimpan') from tugas_m2;
select hrd_m2_wallet_selesai(hasil || '{"hasil":"tercatat","id_wallet":"p37-record-uji"}') from tugas_m2;
select is(hrd_m2_wallet_ambil('{}'),null,'Catatan Wallet selesai tidak diambil ulang');
reset role;
select is((select status from hrd.wallet_kompensasi where id=md5('p37-kp')::uuid),'tercatat','Hasil Wallet tersimpan');

select * from finish();
rollback;
