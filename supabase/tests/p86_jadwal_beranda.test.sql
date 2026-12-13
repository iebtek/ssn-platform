begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

create function pg_temp.akun(kode text) returns text language sql immutable as $$
  select 'uji-p86-'||kode||chr(64)||'example.test'
$$;
create function pg_temp.uid(kode text) returns uuid language sql immutable as $$
  select md5(pg_temp.akun(kode))::uuid
$$;
create function pg_temp.hari() returns date language sql stable as $$
  select (statement_timestamp() at time zone 'Asia/Jakarta')::date
$$;
with buat as (
  insert into public.undangan(alamat,peran)
  select pg_temp.akun(kode),kode::public.peran from unnest(array['owner','manager','hrd','crew','finance']) kode
  returning alamat
)
insert into auth.users(id,email,raw_app_meta_data)
select md5(alamat)::uuid,alamat,'{"provider":"google"}' from buat;
insert into hrd.outlet(id,nama) values
  ('P86-A','Outlet Uji P86 A'),('P86-B','Outlet Uji P86 B'),('P86-C','Outlet Uji P86 C');
insert into hrd.karyawan(id,nama_lengkap,outlet_id,jabatan,tampil_di_web,akun_id)
values ('P86-crew','Crew Uji P86','P86-A','Staff',true,pg_temp.uid('crew')),
  ('P86-telat','Crew Uji Telat','P86-C','Staff',true,null),('P86-lokasi','Crew Uji Lokasi','P86-C','Staff',true,null);
insert into hrd.jam_kerja_outlet(outlet_id,berlaku_mulai,jam_masuk,jam_pulang,toleransi_telat_menit,
  batas_pulang_cepat_menit,mode_lembur,nominal_lembur)
values ('P86-C',pg_temp.hari(),'09:00','21:00',5,30,'per_hari',0);
with buat as (
  insert into hrd.jadwal_outlet_versi(outlet_id,berlaku_mulai,alasan,peran_penyimpan)
  values ('P86-C',pg_temp.hari(),'Pola uji absensi','owner') returning id
)
insert into hrd.jadwal_outlet_anggota(versi_id,posisi,karyawan_id,nama,jabatan,outlet_asal,tampil,pola)
select buat.id,o.posisi,k.id,k.nama_lengkap,k.jabatan,'P86-C',true,'1111111'
from buat cross join (values (1,'P86-telat'),(2,'P86-lokasi')) o(posisi,id)
join hrd.karyawan k on k.id=o.id;

create function pg_temp.kirim(o text,d integer,pola text) returns jsonb language sql as $$
  select jsonb_build_object('outlet_id',o,'berlaku_mulai',pg_temp.hari()+d,
    'revisi',hrd_jadwal_pengelola(o)->'revisi','alasan','Uji P86',
    'anggota',jsonb_build_array(jsonb_build_object('id','P86-crew','pola',pola)))
$$;
create function pg_temp.celah(o text,h date) returns jsonb language sql as $$
  select x from jsonb_array_elements(hrd.p86_celah_jadwal(h)) x where x->>'outlet'=o
$$;

select ok(not has_table_privilege('authenticated','hrd.jadwal_outlet_versi','UPDATE')
  and not has_function_privilege('anon','public.hrd_p86_jadwal_batal(text,bigint,bigint,text)','EXECUTE'),
  'Tidak ada akses tulis klien maupun pembatalan anonim');
set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('owner')::text,true);
create temp table p86_id(k text primary key,v bigint);
insert into p86_id values ('aktif',hrd_jadwal_simpan(pg_temp.kirim('P86-A',0,'0000000')));
select is(hrd_jadwal_pengelola('P86-A')->>'paling_cepat',(pg_temp.hari()+1)::text,'Aktif hanya dapat direvisi mulai besok WIB');
select throws_ok($$select hrd_jadwal_simpan(pg_temp.kirim('P86-A',0,'1111111'))$$,
  'P0001','Revisi jadwal aktif paling cepat besok WIB.','RPC menyimpan hari ini hanya untuk jadwal pertama');
insert into p86_id values ('lama',hrd_jadwal_simpan(pg_temp.kirim('P86-A',1,'1111111')));
insert into p86_id values ('tengah',hrd_jadwal_simpan(pg_temp.kirim('P86-A',1,'1010101')));
insert into p86_id values ('akhir',hrd_jadwal_simpan(pg_temp.kirim('P86-A',4,'1111111')));
insert into p86_id values ('tab_lama',(hrd_jadwal_pengelola('P86-A')->>'revisi')::bigint);
select throws_ok($$select hrd_p86_jadwal_batal('P86-A',(select v from p86_id where k='lama'),
    (select v from p86_id where k='tab_lama'),'Uji batal')$$,
  'P0001','Hanya rencana yang berlaku setelah hari ini WIB yang dapat dibatalkan.','Versi Diganti tidak dapat dibatalkan');
select throws_ok($$select hrd_p86_jadwal_batal('P86-A',(select v from p86_id where k='aktif'),
    (select v from p86_id where k='tab_lama'),'Uji batal')$$,
  'P0001','Hanya rencana yang berlaku setelah hari ini WIB yang dapat dibatalkan.','Versi Aktif tidak dapat dibatalkan');
select throws_ok($$select hrd_p86_jadwal_batal('P86-A',(select v from p86_id where k='tengah'),
    (select v from p86_id where k='tab_lama'),chr(9)||'  '||chr(10))$$,
  'P0001','Isi alasan pembatalan hingga 240 karakter.','Alasan yang hanya berisi spasi ditolak');
select set_config('request.jwt.claim.sub',pg_temp.uid('manager')::text,true);
select lives_ok($$select hrd_p86_jadwal_batal('P86-A',(select v from p86_id where k='tengah'),
    (select v from p86_id where k='tab_lama'),'  Uji ditunda  ')$$,'Manager membatalkan rencana tengah');
select is(hrd_jadwal_pengelola('P86-A',pg_temp.hari()+1)#>>'{versi,id}',
  (select v::text from p86_id where k='aktif'),'Pendahulu sah berlanjut tanpa menghidupkan versi satu tanggal');
select is(hrd_jadwal_pengelola('P86-A')->>'versi_berikutnya',(pg_temp.hari()+4)::text,'Batas beralih ke versi sah berikutnya');
select is(hrd_jadwal_riwayat('P86-A')#>>'{1,status}','Dibatalkan','Versi batal tetap ada di riwayat');
select is(hrd_jadwal_riwayat('P86-A')#>>'{2,status}','Diganti','Versi satu tanggal tetap Diganti');
select is(hrd_jadwal_riwayat('P86-A')#>>'{1,alasan_pembatalan}','Uji ditunda','Alasan disimpan setelah trim');
select is(hrd_jadwal_riwayat('P86-A',(select v from p86_id where k='tengah'))#>>'{anggota,0,pola}',
  '1010101','Pola versi dibatalkan tetap dapat dilihat');
select ok(not (hrd_jadwal_lintas('P86-B',pg_temp.hari()) @>
  jsonb_build_array(jsonb_build_object('outlet_id','P86-A','tanggal',pg_temp.hari()+1))),
  'Konflik lintas Outlet menggunakan versi sah');
select throws_ok($$select hrd_p86_jadwal_batal('P86-A',(select v from p86_id where k='akhir'),
    (select v from p86_id where k='tab_lama'),'Uji tab lama')$$,
  'P0001','Jadwal sudah diubah. Muat ulang sebelum membatalkan.','Popup lama ditolak setelah dampak berubah');
select throws_ok($$select hrd_jadwal_simpan(pg_temp.kirim('P86-A',2,'1111111') ||
    jsonb_build_object('revisi',(select v from p86_id where k='tab_lama')))$$,
  'P0001','Jadwal sudah diubah. Muat ulang sebelum menyimpan.','Mutasi batal juga menolak simpan draf lama');
select throws_ok($$select hrd_p86_jadwal_batal('P86-A',(select v from p86_id where k='tengah'),
    (hrd_jadwal_pengelola('P86-A')->>'revisi')::bigint,'Uji ulang')$$,
  'P0001','Hanya rencana yang berlaku setelah hari ini WIB yang dapat dibatalkan.','Versi yang sudah batal tidak dapat dibatalkan lagi');
select lives_ok($$select hrd_p86_jadwal_batal('P86-A',(select v from p86_id where k='akhir'),
    (hrd_jadwal_pengelola('P86-A')->>'revisi')::bigint,'Uji versi terakhir')$$,'Rencana terakhir dapat dibatalkan');
select is(hrd_jadwal_pengelola('P86-A')->>'versi_berikutnya',null::text,'Pendahulu berlaku tanpa batas saat tidak ada versi berikutnya');

select set_config('request.jwt.claim.sub',pg_temp.uid('hrd')::text,true);
insert into p86_id values ('popup_lama',hrd_jadwal_simpan(pg_temp.kirim('P86-C',2,'0000000')));
insert into p86_id values ('ditimpa',hrd_jadwal_simpan(pg_temp.kirim('P86-C',2,'1111111')));
select throws_ok($$select hrd_p86_jadwal_batal('P86-C',(select v from p86_id where k='popup_lama'),
    (select v from p86_id where k='popup_lama'),'Uji popup lama')$$,
  'P0001','Jadwal sudah diubah. Muat ulang sebelum membatalkan.','Popup ditolak jika rencana ditimpa di tab lain');
select is(hrd_jadwal_pengelola('P86-C',pg_temp.hari()+2)#>>'{versi,id}',
  (select v::text from p86_id where k='ditimpa'),'Penolakan popup lama mempertahankan versi pengganti');
insert into p86_id values ('pertama',hrd_jadwal_simpan(pg_temp.kirim('P86-B',2,'1111111')));
insert into p86_id values ('sesudah',hrd_jadwal_simpan(pg_temp.kirim('P86-B',5,'1111111')));
select lives_ok($$select hrd_p86_jadwal_batal('P86-B',(select v from p86_id where k='pertama'),
    (hrd_jadwal_pengelola('P86-B')->>'revisi')::bigint,'Uji rencana pertama')$$,'HRD dapat membatalkan rencana pertama');
select ok(hrd_p86_beranda()->'celah' @> jsonb_build_array(jsonb_build_object(
  'outlet','P86-B','mulai',pg_temp.hari()+2,'sampai',pg_temp.hari()+4)), 'Beranda menampilkan celah yang akan datang');
select ok(not (hrd_p86_beranda()->'gaji' ? 'nominal'),'Agregat Beranda tidak mengirim nominal');
select set_config('request.jwt.claim.sub',pg_temp.uid('finance')::text,true);
select throws_ok($$select hrd_p86_beranda()$$,'42501','AKSES_DITOLAK','Finance tidak berhak atas agregat Beranda HRD');
select throws_ok($$select hrd_p86_jadwal_batal('P86-B',(select v from p86_id where k='sesudah'),0,'Uji')$$,
  '42501','AKSES_DITOLAK','Finance tidak bisa membatalkan lewat RPC');
select set_config('request.jwt.claim.sub',pg_temp.uid('crew')::text,true);
select throws_ok($$select hrd_p86_jadwal_batal('P86-B',(select v from p86_id where k='sesudah'),0,'Uji')$$,
  '42501','AKSES_DITOLAK','Crew tidak bisa membatalkan lewat RPC');
select is(hrd_jadwal_crew('P86-A')#>>'{anggota,0,pola}','0000000','Jadwal Crew hari aktif masih utuh');

reset role;
select is((select dibatalkan_oleh from hrd.jadwal_outlet_versi where id=(select v from p86_id where k='tengah')),
  pg_temp.uid('manager'),'Audit mencatat akun pelaku yang sebenarnya');
select ok(pg_temp.celah('P86-B',pg_temp.hari()+3) is not null,'Celah berjalan tetap tampil setelah tanggal mulai');
select is(pg_temp.celah('P86-B',pg_temp.hari()+5),null::jsonb,'Celah berakhir saat jadwal berikutnya berlaku');
select is(hrd.riwayat_jadwal('P86-crew',pg_temp.hari()+1),'libur','Pembaca absen menggunakan jadwal pendahulu');
insert into hrd.absen_kejadian(id,jenis,pelaku_id,subjek_id,outlet_id,tanggal,waktu,diterima_pada,offline,lokasi,foto,perlu_dicek)
values (gen_random_uuid(),'masuk','P86-crew','P86-crew','P86-A',pg_temp.hari(),
  (pg_temp.hari()+time '10:00') at time zone 'Asia/Jakarta',statement_timestamp(),false,'gps_gagal','p86/uji.jpg',true);
insert into hrd.absen_kejadian(id,jenis,pelaku_id,subjek_id,outlet_id,tanggal,waktu,diterima_pada,offline,lokasi,foto,perlu_dicek)
select gen_random_uuid(),'masuk',a.id,a.id,'P86-C',pg_temp.hari(),
  (pg_temp.hari()+time '09:12') at time zone 'Asia/Jakarta',statement_timestamp(),false,a.lokasi,'p86/'||a.id||'.jpg',a.lokasi='gps_gagal'
from (values ('P86-telat','dalam_radius'),('P86-lokasi','gps_gagal')) a(id,lokasi);
set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('owner')::text,true);
select ok(hrd_p86_beranda()->'outlet' @> '[{"id":"P86-A","terjadwal":0,"anggota_jadwal":1,"lokasi":1,"masuk":0}]',
  'Kendala lokasi pada hari semua libur tetap muncul tanpa menambah Masuk sah');
select ok(hrd_p86_beranda()->'outlet' @> '[{"id":"P86-C","terjadwal":2,"belum":0,"lokasi":1,"masuk":1,"telat":1}]',
  'Telat masuk sah. Kendala lokasi yang sudah mencatat jam tidak dihitung belum masuk');
select lives_ok($$select hrd_jadwal_simpan(pg_temp.kirim('P86-B',0,'1111111'))$$,'Penerbitan pertama hari ini boleh mengisi celah');
select ok(not (hrd_p86_beranda()->'celah' @> '[{"outlet":"P86-B"}]'),'Peringatan hilang setelah celah terisi');

select * from finish();
rollback;
