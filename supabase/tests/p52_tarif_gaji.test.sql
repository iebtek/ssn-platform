begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(41);

insert into public.undangan(alamat,peran)
select 'p52-'||peran||chr(64)||'example.test',peran::public.peran
from unnest(array['owner','hrd','manager','crew','finance','logistik','inventory','purchasing']) peran;
insert into auth.users(id,email,raw_app_meta_data)
select md5(split_part(alamat,chr(64),1))::uuid,alamat,'{"provider":"google"}'
from public.undangan where alamat like 'p52-%';

-- Data uji M1 mencakup tarif lama Rp0, karyawan CK, dan Head Office.
insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tarif_jam_khusus,setor_tunai_tetap)
values ('p52-ck','00','Staf CK Uji','Staff',0,33000),('p52-out','01','SPV Outlet Uji','SPV',null,null),
       ('p52-ho','HO','Staf HO Uji','Staff',null,null);
insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tanggal_keluar,tarif_jam_khusus)
values ('p52-resign-lalu','00','Staf CK Keluar Uji','Staff',hrd.bulan_mulai_tarif()-1,4700),
       ('p52-resign-kini','01','Staf Outlet Keluar Uji','Staff',hrd.bulan_mulai_tarif(),null);

create function pg_temp.p52_umum(tarif integer default 4100) returns jsonb language sql as $$
  select jsonb_build_object('tab','umum','periode',hrd_baca_tarif_gaji()->>'periode',
    'revisi',hrd_baca_tarif_gaji()->'umum'->'revisi',
    'outlet',jsonb_build_object('tarif_jam',tarif,'transport_harian',4200,'uang_makan_harian',10200,
      'lembur_harian',10400,'tunjangan_spv',252000,'tunjangan_wakil_spv',152000,'denda_atribut',5200),
    'ck','{"tarif_jam":5100,"transport_harian":7600,"lembur_jam":6502}'::jsonb)
$$;
create function pg_temp.p52_orang(tarif numeric, setor numeric default 45000) returns jsonb language sql as $$
  select jsonb_build_object('tab','karyawan','periode',hrd_baca_tarif_gaji()->>'periode',
    'perubahan',jsonb_build_object('p52-ck',jsonb_build_object(
      'revisi',hrd_baca_tarif_gaji()#>'{per_karyawan,p52-ck,revisi}',
      'tunjangan_khusus',145000,'label_tunjangan','Koordinator uji',
      'loyalitas',52000,'setor_tunai_tetap',setor,'tarif_jam_khusus',tarif)))
$$;

select is(hrd.bulan_mulai_tarif('2026-12-31 16:59:59+00'),'2026-12-01'::date,'Sebelum tengah malam masih Desember WIB');
select is(hrd.bulan_mulai_tarif('2026-12-31 17:00:00+00'),'2027-01-01'::date,'Tengah malam WIB beralih ke Januari');
select ok((select bool_and(c.relrowsecurity) from pg_class c
  where c.oid in ('hrd.gaji_tarif_umum'::regclass,'hrd.gaji_tarif_karyawan'::regclass))
  and not has_table_privilege('authenticated','hrd.gaji_tarif_karyawan','select')
  and not has_table_privilege('authenticated','hrd.gaji_tarif_umum','insert'),'Tabel tarif privat dengan RLS di kedua tabel');
select ok(not has_function_privilege('anon','public.hrd_baca_tarif_gaji(date)','execute')
  and not has_function_privilege('anon','public.hrd_simpan_tarif_gaji(jsonb)','execute'),'Anon tidak dapat memanggil RPC');

set local role authenticated;
select set_config('request.jwt.claim.sub',md5('p52-owner')::uuid::text,true);
select lives_ok($$select hrd_simpan_tarif_gaji(pg_temp.p52_umum())$$,'Owner dapat menyimpan tarif umum');
select is(hrd_baca_tarif_gaji()#>>'{umum,outlet,tarif_jam}','4100','Tarif umum terbaca lagi sesudah simpan');
select set_config('p88.tarif_awal',hrd_baca_tarif_gaji()#>>'{umum,revisi}',true);
select lives_ok($$select hrd_simpan_tarif_gaji(jsonb_set(pg_temp.p52_umum(),'{outlet}',
  (pg_temp.p52_umum()->'outlet')-'denda_atribut'))$$,'Penyimpanan aktif menerima payload tanpa denda atribut');
select is((hrd_baca_tarif_gaji()#>>'{umum,revisi}')::bigint,
  current_setting('p88.tarif_awal')::bigint,
  'Penyimpanan aktif identik tidak membuat revisi atribut baru');
select is(hrd_baca_tarif_gaji()#>>'{per_karyawan,p52-ck,tarif_jam_khusus}','0','Tarif M1 Rp0 terbaca apa adanya');
select ok(not exists(select 1 from jsonb_array_elements(hrd_baca_tarif_gaji()->'karyawan') k where k->>'outlet_id'='HO'),
  'Head Office di luar daftar tarif');
select ok(not exists(select 1 from jsonb_array_elements(hrd_baca_tarif_gaji()->'karyawan') k where k->>'id'='p52-resign-lalu')
  and not (hrd_baca_tarif_gaji()->'per_karyawan' ? 'p52-resign-lalu'),'Resign sebelum awal bulan dikeluarkan dari layar');
select ok(exists(select 1 from jsonb_array_elements(hrd_baca_tarif_gaji()->'karyawan') k where k->>'id'='p52-resign-kini'),
  'Resign tepat di awal bulan masih masuk layar');
select is(hrd_baca_tarif_gaji((hrd_baca_tarif_gaji()->>'periode')::date)
  #>>'{per_karyawan,p52-resign-lalu,tarif_jam_khusus}','4700','Pembacaan tarif eksplisit tetap menyertakan revisi karyawan lama');
select throws_ok($$
  select hrd_simpan_tarif_gaji((pg_temp.p52_orang(5100)-'perubahan')||jsonb_build_object('perubahan',jsonb_build_object(
    'p52-resign-lalu',(pg_temp.p52_orang(5100)#>'{perubahan,p52-ck}')||'{"revisi":null}')))
$$,'P0001','Karyawan sudah di luar cakupan gaji. Muat ulang daftar.','Resign sebelum awal bulan ditolak saat simpan');
select lives_ok($$
  select hrd_simpan_tarif_gaji((pg_temp.p52_orang(5100)-'perubahan')||jsonb_build_object('perubahan',jsonb_build_object(
    'p52-resign-kini',(pg_temp.p52_orang(5100)#>'{perubahan,p52-ck}')||'{"revisi":null}')))
$$,'Resign tepat di awal bulan masih bisa disunting');
select throws_ok($$select hrd_simpan_tarif_gaji(pg_temp.p52_umum()||jsonb_build_object('revisi',null))$$,
  'P0001','Tarif umum sudah diubah. Muat ulang sebelum menyimpan.','Simpan umum menolak revisi usang');
select throws_ok($$select hrd_simpan_tarif_gaji(pg_temp.p52_umum()||'{"ck":{"tarif_jam":3}}')$$,
  'P0001','Lengkapi semua tarif umum sebelum menyimpan.','Simpan umum menolak tab yang belum lengkap');
select throws_ok($$select hrd_simpan_tarif_gaji(pg_temp.p52_umum(-1))$$,
  'P0001','Nominal gaji di luar rentang yang bisa disimpan.','Nominal negatif ditolak server');

select set_config('request.jwt.claim.sub',md5('p52-hrd')::uuid::text,true);
select lives_ok($$select hrd_simpan_tarif_gaji(pg_temp.p52_orang(0))$$,'HRD menyimpan label bebas, loyalitas, setor, dan Rp0');
select is(hrd_baca_tarif_gaji()#>>'{per_karyawan,p52-ck,label_tunjangan}','Koordinator uji','Label CK tersimpan');
select is(hrd_detail_karyawan('{"id":"p52-ck"}')->>'setor_tunai_tetap','45000','Pembaca Data Karyawan memakai angka dari P52');
select throws_ok($$select hrd_simpan_tarif_gaji(jsonb_set(pg_temp.p52_orang(1250),'{perubahan,zz-tidak-ada}',
  pg_temp.p52_orang(1250)#>'{perubahan,p52-ck}'))$$,
  'P0001','Karyawan sudah di luar cakupan gaji. Muat ulang daftar.','Baris kedua yang gagal membatalkan semua perubahan');
select is(hrd_baca_tarif_gaji()#>>'{per_karyawan,p52-ck,tarif_jam_khusus}','0','Baris pertama tidak berubah setelah tab gagal');
select lives_ok($$select hrd_simpan_tarif_gaji(pg_temp.p52_orang(null))$$,'HRD bisa mengosongkan override Rp0');
select is(hrd_baca_tarif_gaji()#>'{per_karyawan,p52-ck,tarif_jam_khusus}','null'::jsonb,'Kosong tersimpan sebagai null');

reset role;
update hrd.karyawan set tarif_jam_khusus=4950 where id='p52-ck';
select is((select concat_ws('/',tarif_jam_khusus,label_tunjangan,loyalitas) from hrd.gaji_tarif_karyawan
  where karyawan_id='p52-ck' order by revisi desc limit 1),'4950/Koordinator uji/52000','Tulisan lama ikut berversi dan menjaga isian lainnya');
select is((select count(*) from hrd.gaji_tarif_karyawan where karyawan_id='p52-ck'),4::bigint,
  'Audit satu revisi per perubahan termasuk tulisan lama');
select is((select pelaku from hrd.gaji_tarif_karyawan where karyawan_id='p52-ck' and label_tunjangan is not null
  order by revisi limit 1),md5('p52-hrd')::uuid,'Audit menyimpan pelaku perubahan');

-- Versi bulan lalu tetap dapat dibaca walau bulan berjalan telah berubah.
insert into hrd.gaji_tarif_umum(berlaku_mulai,outlet,ck)
select (berlaku_mulai-interval '1 month')::date,outlet||'{"tarif_jam":3900}',ck from hrd.gaji_tarif_umum;
set local role authenticated;
select set_config('request.jwt.claim.sub',md5('p52-manager')::uuid::text,true);
select ok((hrd_baca_tarif_gaji()->>'boleh_ubah')::boolean is false
  and hrd_baca_tarif_gaji(((hrd_baca_tarif_gaji()->>'periode')::date-interval '1 month')::date)
    #>>'{umum,outlet,tarif_jam}'='3900','Manager bisa membaca versi lalu dan mendapat mode baca saja');
select throws_ok($$select hrd_simpan_tarif_gaji(pg_temp.p52_umum())$$,
  '42501','AKSES_DITOLAK','Manager tidak dapat menulis');
select throws_ok($$select hrd_baca_tarif_gaji('2026-12-02')$$,
  'P0001','Pilih tanggal pertama dari bulan gaji.','Tanggal selain awal bulan ditolak');

select set_config('request.jwt.claim.sub',md5('p52-crew')::uuid::text,true);
select throws_ok($$select hrd_baca_tarif_gaji()$$,'42501','AKSES_DITOLAK','crew tidak dapat membaca tarif');
select throws_ok($$select hrd_simpan_tarif_gaji('{}')$$,'42501','AKSES_DITOLAK','crew tidak dapat menulis tarif');
select set_config('request.jwt.claim.sub',md5('p52-finance')::uuid::text,true);
select throws_ok($$select hrd_baca_tarif_gaji()$$,'42501','AKSES_DITOLAK','finance tidak dapat membaca tarif');
select throws_ok($$select hrd_simpan_tarif_gaji('{}')$$,'42501','AKSES_DITOLAK','finance tidak dapat menulis tarif');
select set_config('request.jwt.claim.sub',md5('p52-logistik')::uuid::text,true);
select throws_ok($$select hrd_baca_tarif_gaji()$$,'42501','AKSES_DITOLAK','logistik tidak dapat membaca tarif');
select throws_ok($$select hrd_simpan_tarif_gaji('{}')$$,'42501','AKSES_DITOLAK','logistik tidak dapat menulis tarif');
select set_config('request.jwt.claim.sub',md5('p52-inventory')::uuid::text,true);
select throws_ok($$select hrd_baca_tarif_gaji()$$,'42501','AKSES_DITOLAK','inventory tidak dapat membaca tarif');
select throws_ok($$select hrd_simpan_tarif_gaji('{}')$$,'42501','AKSES_DITOLAK','inventory tidak dapat menulis tarif');
select set_config('request.jwt.claim.sub',md5('p52-purchasing')::uuid::text,true);
select throws_ok($$select hrd_baca_tarif_gaji()$$,'42501','AKSES_DITOLAK','purchasing tidak dapat membaca tarif');
select throws_ok($$select hrd_simpan_tarif_gaji('{}')$$,'42501','AKSES_DITOLAK','purchasing tidak dapat menulis tarif');

reset role;
select * from finish();
rollback;
