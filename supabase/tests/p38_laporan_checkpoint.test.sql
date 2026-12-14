begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

create function pg_temp.p38_akun(r text) returns uuid language sql as $$
  select md5('p38-laporan-'||r)::uuid
$$;
create function pg_temp.p38_peran(r text) returns void language sql as $$
  select set_config('request.jwt.claim.sub',pg_temp.p38_akun(r)::text,true)
$$;
insert into public.undangan(alamat,peran)
select 'p38-laporan-'||r||chr(64)||'example.test',r::public.peran from unnest(array['owner','manager','logistik']) r;
insert into auth.users(id,email,raw_app_meta_data)
select pg_temp.p38_akun(peran::text),alamat,'{"provider":"google"}' from public.undangan where alamat like 'p38-laporan-%';
create function pg_temp.p38_koreksi(n int,j jsonb) returns void language sql as $$
  select hrd_koreksi_checkpoint(jsonb_build_object('id',md5('p38-laporan-'||n)::uuid)||j)
$$;
insert into hrd.log_checkpoint(id,pelaku,tanggal,jenis,outlet_id,jam_server,waktu,batas,status_waktu,jadwal_dikecualikan,
  lintang,bujur,jarak_meter,radius_meter,alasan_lokasi)
select md5('p38-laporan-'||n)::uuid,pg_temp.p38_akun('logistik'),tgl,
  case when n>=3 then 'Berangkat' else 'Tiba' end,case when n>=3 then '00' else '01' end,
  tgl+'10:00'::time,tgl+'10:00'::time,'09:30','Telat',false,0,0,1500,150,'GPS di luar radius'
from (values(1,'2040-01-04'::date),(2,'2040-02-04'::date),(3,'2040-01-04'::date),(4,'2040-03-04'::date)) d(n,tgl);

set local role authenticated;
select pg_temp.p38_peran('logistik');
select throws_ok($$select hrd_laporan_checkpoint('{}')$$,'42501','AKSES_DITOLAK','Logistik tidak membuka laporan');
select throws_ok($$select pg_temp.p38_koreksi(1,'{"koreksi":"Tepat","alasan":"Uji"}')$$,
  '42501','AKSES_DITOLAK','Logistik tidak mengoreksi');
select pg_temp.p38_peran('manager');
select is((select count(*) from jsonb_array_elements(hrd_laporan_checkpoint('{"bulan":"2040-01-01"}')->'baris') b
  where b->>'tanggal' like '2040-01-%'),1::bigint,'Laporan hanya menampilkan kejadian tiba bulan Januari');
select ok(not exists(select from jsonb_array_elements(hrd_laporan_checkpoint('{"bulan":"2040-01-01"}')->'baris') b
  where b->>'jenis'='Berangkat'),'Laporan tidak memuat Berangkat lama');
select ok(not (hrd_laporan_checkpoint()->'bulan_tersedia' ? '2040-03-01'),
  'Bulan yang hanya berisi Berangkat tidak ditampilkan sebagai pilihan');
select is((select b->>'alasan_lokasi' from jsonb_array_elements(hrd_laporan_checkpoint('{"bulan":"2040-02-01"}')->'baris') b
  where b->>'id'=md5('p38-laporan-2')::uuid::text),'GPS di luar radius','Detail memuat alasan GPS');
select throws_ok($$select pg_temp.p38_koreksi(1,'{"barang_lengkap":true}')$$,'42501','AKSES_DITOLAK','Sampling hanya Owner');
select throws_ok($$select pg_temp.p38_koreksi(1,'{"koreksi":"Tepat","alasan":" "}')$$,
  'P0001','Pilih koreksi dan isi alasan.','Koreksi tanpa alasan ditolak');
select lives_ok($$select pg_temp.p38_koreksi(1,'{"koreksi":"Tepat","alasan":"Foto sesuai"}')$$,'Manager dapat mengoreksi');
select throws_ok($$select hrd_putuskan_checkpoint(jsonb_build_object('keputusan','Tolak','ids',array[md5('p38-laporan-2')::uuid]))$$,
  'P0001','Pilih kejadian dan isi alasan bila ditolak.','Tolak wajib alasan');
select is(hrd_putuskan_checkpoint(jsonb_build_object('keputusan','Tolak','alasan','Foto tidak sesuai','ids',array[md5('p38-laporan-2')::uuid])),
  1,'Manager dapat menolak catatan');
select pg_temp.p38_peran('owner');
select lives_ok($$select pg_temp.p38_koreksi(1,'{"barang_lengkap":true}')$$,'Owner dapat mencatat barang lengkap');
select lives_ok($$select pg_temp.p38_koreksi(2,'{"barang_lengkap":false}')$$,'Owner dapat mencatat barang tidak lengkap');
select throws_ok($$select pg_temp.p38_koreksi(3,'{"barang_lengkap":true}')$$,
  'P0001','CheckPoint atau baris untuk sampling tidak ditemukan.','Sampling hanya untuk kedatangan');
reset role;

select is((select barang_lengkap from hrd.log_checkpoint where id=md5('p38-laporan-1')::uuid),true,'Hasil sampling disimpan');
select is((select barang_lengkap from hrd.log_checkpoint where id=md5('p38-laporan-2')::uuid),false,'Tidak lengkap terpisah dari belum diperiksa');
select is((select hrd.status_checkpoint(c) from hrd.log_checkpoint c where id=md5('p38-laporan-1')::uuid),'Tepat','Koreksi mengganti status');
select is((select hrd.status_checkpoint(c) from hrd.log_checkpoint c where id=md5('p38-laporan-2')::uuid),'Tidak dihitung','Tolak tidak dihitung');
select is((select alasan_koreksi from hrd.log_checkpoint where id=md5('p38-laporan-1')::uuid),'Foto sesuai','Sampling mempertahankan audit koreksi');
select is((select jenis from hrd.log_checkpoint where id=md5('p38-laporan-3')::uuid),'Berangkat','Baris lama tetap tersimpan');
select * from finish();
rollback;
