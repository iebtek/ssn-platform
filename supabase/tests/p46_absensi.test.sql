begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

insert into public.undangan(alamat,peran)
select 'qa-p46-'||kode||chr(64)||'example.test',peran::public.peran
from (values ('crew','crew'),('teman','crew'),('lain','crew'),('ck','crew'),
  ('manager','manager'),('hrd','hrd'),('inventory','inventory')) as akun(kode,peran);
insert into auth.users(id,email,raw_app_meta_data)
select md5(alamat)::uuid,alamat,'{"provider":"google"}' from public.undangan where alamat like 'qa-p46-%'||chr(64)||'example.test';

create function pg_temp.uid(kode text) returns uuid language sql immutable as $$
  select md5('qa-p46-'||kode||chr(64)||'example.test')::uuid
$$;
create function pg_temp.perangkat(waktu time) returns timestamptz language sql stable as $$
  select (((statement_timestamp() at time zone 'Asia/Jakarta')::date-1)+waktu) at time zone 'Asia/Jakarta'
$$;
create function pg_temp.absen(n integer, subjek text, jenis text, jam time, tambahan jsonb default '{}')
returns jsonb language sql as $$
  select jsonb_build_object('id',md5('p46-kiriman-'||n)::uuid,'subjek_id','P46-'||subjek,'jenis',jenis,
    'offline',true,'waktu_hp',pg_temp.perangkat(jam),'lintang',0,'bujur',0) || tambahan
$$;

insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web)
values ('P46-crew',pg_temp.uid('crew'),'03','Crew Uji P46','Staff',true),
  ('P46-teman',pg_temp.uid('teman'),'03','Crew Teman P46','Staff',true),
  ('P46-lain',pg_temp.uid('lain'),'04','Crew Lain P46','Staff',true),
  ('P46-ck',pg_temp.uid('ck'),'00','Crew CK P46','Staff',true);
update hrd.titik_logistik set lintang=0,bujur=0,radius_meter=100 where outlet_id in ('00','03');
insert into storage.objects(bucket_id,name)
select 'hrd-absensi',pg_temp.uid(pelaku)::text||'/'||md5('p46-kiriman-'||nomor)::uuid::text||'.jpg'
from (values ('crew',1),('crew',2),('crew',3),('crew',4),('crew',5),('crew',6),
  ('ck',8),('ck',9),('lain',10),('crew',11),('crew',12)) as foto(pelaku,nomor);

set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('inventory')::text,true);
select throws_ok($$select hrd_absen_hari()$$,'42501','AKSES_DITOLAK','Inventory tidak melihat daftar absen');
select throws_ok($$select hrd_catat_absen(pg_temp.absen(1,'crew','masuk','11:00'))$$,
  '42501','AKSES_DITOLAK','Inventory tidak boleh mengirim');
select set_config('request.jwt.claim.sub',pg_temp.uid('crew')::text,true);

select is(hrd_jam_kerja_efektif('03')->>'jam_pulang','22:15:00','Kaliombo membaca jam Outlet');
select throws_ok($$select hrd_jam_kerja_efektif('00')$$,'42501','AKSES_DITOLAK','Crew tidak membaca jam Outlet lain');
select is(hrd_absen_hari()->>'outlet_id','03','Hari absen berdasarkan identitas sesi');
select ok((hrd_absen_hari()->'teman') @> '[{"id":"P46-teman","jenis":"masuk"}]','Teman satu Outlet tersedia');
select ok(not ((hrd_absen_hari()->'teman') @> '[{"id":"P46-lain"}]'),'Teman lain Outlet tidak muncul');
select throws_ok($$select * from hrd.absen_kejadian$$,'42501',null,'Akses langsung ke tabel dibatasi');
select throws_ok($$select hrd_catat_absen(pg_temp.absen(1,'lain','masuk','11:00'))$$,
  '42501','AKSES_DITOLAK','Absen wakil lintas Outlet ditolak');
select throws_ok($$select hrd_catat_absen(pg_temp.absen(1,'crew','pulang','11:00'))$$,
  'P0001','Belum ada absen masuk pada tanggal dan Outlet ini.','Pulang tanpa masuk ditolak');
select throws_ok($$select hrd_catat_absen(pg_temp.absen(7,'crew','masuk','11:00'))$$,
  'P0001','Selfie wajib diunggah.','Kiriman tanpa objek selfie ditolak');
select throws_ok($$select hrd_catat_absen(pg_temp.absen(1,'crew','masuk','11:00','{"lintang":null,"bujur":null}'))$$,
  'P4602','Isi alasan lokasi.','GPS gagal wajib alasan');
select is(hrd_catat_absen(pg_temp.absen(1,'crew','masuk','11:00',
  jsonb_build_object('bujur',degrees(100::float8/6371000))))->>'lokasi','dalam_radius','Tepat 100 meter diterima');
select is(hrd_catat_absen(pg_temp.absen(1,'crew','masuk','11:00'))->>'id',
  md5('p46-kiriman-1')::uuid::text,'UUID sama memakai catatan yang sudah ada');
select throws_ok($$select hrd_catat_absen(pg_temp.absen(2,'crew','masuk','11:00'))$$,
  'P0001','Absen ini sudah tercatat hari itu.','UUID lain tidak menggandakan jenis pada hari sama');
select throws_ok($$select hrd_catat_absen(pg_temp.absen(2,'teman','masuk','11:00'))$$,
  'P0001','Isi alasan absenkan teman.','Absen wakil wajib alasan');
select is(hrd_catat_absen(pg_temp.absen(2,'teman','masuk','11:00',
  '{"alasan_wakil":"Perangkat rusak","bujur":0.01,"alasan_lokasi":"Sedang mengantar"}'))->>'lokasi',
  'luar_radius','Lokasi luar radius beralasan diterima');

reset role;
insert into hrd.broadcast(id,judul,isi,wajib,pengirim_peran,target,batas)
values (md5('p46-wajib')::uuid,'Pengumuman uji','Isi pengumuman uji',true,'hrd','semua',(statement_timestamp() at time zone 'Asia/Jakarta')::date);
insert into hrd.broadcast_penerima(broadcast_id,karyawan_id)
values (md5('p46-wajib')::uuid,'P46-crew'),(md5('p46-wajib')::uuid,'P46-teman');
set local role authenticated;
select ok(hrd_absen_hari()->'tahan_pulang' @> '{"jumlah":1,"judul":"Pengumuman uji"}',
  'Dialog akun sendiri menerima jumlah dan judul pengumuman');
select ok(hrd_absen_hari()->'teman' @> '[{"id":"P46-teman","tahan_pulang":{"jumlah":1,"judul":"Pengumuman uji"}}]',
  'Dialog teman menerima jumlah dan judul pengumuman milik subjek');
select ok(not exists (select 1 from jsonb_array_elements(hrd_absen_hari()->'teman') teman
  where (teman->'tahan_pulang') ? 'id'),'Respons teman tidak membawa tautan untuk membuka pengumuman milik teman');
select throws_ok($$select hrd_catat_absen(pg_temp.absen(3,'teman','pulang','21:45','{"alasan_wakil":"Perangkat rusak"}'))$$,
  'P4601','Teman belum mengonfirmasi pengumuman wajib melalui akunnya.','Pulang wakil ditahan jika subjek belum konfirmasi');
select throws_ok($$select hrd_catat_absen(pg_temp.absen(3,'crew','pulang','21:45'))$$,
  'P4601','Konfirmasi pengumuman wajib sebelum absen pulang.','Pulang sendiri ditahan jika belum konfirmasi');
reset role;
update hrd.broadcast_penerima set dikonfirmasi=now()
where broadcast_id=md5('p46-wajib')::uuid and karyawan_id='P46-teman';
set local role authenticated;
select is(hrd_catat_absen(pg_temp.absen(4,'teman','pulang','21:00',
  '{"alasan_wakil":"Perangkat rusak","sebab_cepat":"Sakit"}'))->>'jenis','pulang',
  'Pulang wakil boleh saat teman sudah konfirmasi walau pelaku belum');
reset role;
update hrd.broadcast_penerima set dikonfirmasi=now() where broadcast_id=md5('p46-wajib')::uuid;
set local role authenticated;
select throws_ok($$select hrd_catat_absen(pg_temp.absen(3,'crew','pulang','21:44','{"sebab_cepat":"Izin"}'))$$,
  'P4603','Pilih Sakit atau Izin. Untuk Izin, isi alasan minimal 3 karakter.','Pulang cepat Izin wajib alasan');
select is(hrd_catat_absen(pg_temp.absen(3,'crew','pulang','21:45'))->>'jenis',
  'pulang','Tepat pada batas 30 menit tidak butuh alasan');

select set_config('request.jwt.claim.sub',pg_temp.uid('ck')::text,true);
select is(hrd_absen_hari()->'jam_kerja'->>'batas_pulang_cepat_menit','0','CK membaca ambang 0 menit');
select is(hrd_catat_absen(pg_temp.absen(8,'ck','masuk','07:00'))->>'jenis','masuk','Crew CK bisa absen');
select throws_ok($$select hrd_catat_absen(pg_temp.absen(9,'ck','pulang','14:59'))$$,
  'P4603','Pilih Sakit atau Izin. Untuk Izin, isi alasan minimal 3 karakter.','CK semenit lebih awal tergolong cepat');
select is(hrd_catat_absen(pg_temp.absen(9,'ck','pulang','15:00'))->>'jenis','pulang','CK tepat jam pulang tanpa alasan');

reset role;
delete from hrd.titik_logistik where outlet_id='04';
set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('lain')::text,true);
select throws_ok($$select hrd_catat_absen(pg_temp.absen(10,'lain','masuk','11:00'))$$,
  'P4602','Isi alasan lokasi.','Outlet tanpa titik tetap perlu alasan');
select is(hrd_catat_absen(pg_temp.absen(10,'lain','masuk','11:00',
  jsonb_build_object('alasan_lokasi','Titik belum tersedia','waktu_hp',statement_timestamp()+interval '1 hour')))->>'lokasi',
  'titik_belum_ada','Outlet tanpa titik menerima kiriman dan memberi penanda');

select set_config('request.jwt.claim.sub',pg_temp.uid('crew')::text,true);
select throws_ok($$select hrd_catat_absen(pg_temp.absen(11,'crew','masuk','11:00',
  jsonb_build_object('waktu_hp',statement_timestamp()-interval '72 hours 1 seconds')))$$,
  'P0001','Absen offline sudah lewat 3 hari. Hubungi HRD untuk mengisi manual.','Antrean kedaluwarsa ditolak');
select is((select (nilai->>'waktu')::timestamptz from hrd_catat_absen(pg_temp.absen(11,'crew','masuk','11:00',
  '{"offline":false}')) nilai),statement_timestamp(),'Online memakai jam server');
select ok(public.hrd_boleh_baca_foto_absen(pg_temp.uid('crew')||'/'||md5('p46-kiriman-11')::uuid||'.jpg'),'Pelaku dapat membaca foto sendiri');
select ok(not public.hrd_boleh_baca_foto_absen(pg_temp.uid('lain')||'/'||md5('p46-kiriman-10')::uuid||'.jpg'),'Crew tidak membaca foto absensi Outlet lain');
select set_config('request.jwt.claim.sub',pg_temp.uid('hrd')::text,true);
select ok(public.hrd_boleh_baca_foto_absen(pg_temp.uid('lain')||'/'||md5('p46-kiriman-10')::uuid||'.jpg'),'HRD bisa membaca foto untuk pemeriksaan');
select throws_ok($$select hrd_absen_hari()$$,'42501','AKSES_DITOLAK','HRD tidak bertindak sebagai Crew');
select set_config('request.jwt.claim.sub',pg_temp.uid('manager')::text,true);
select is(hrd_jam_kerja_efektif('00')->>'mode_lembur','per_jam','Manager membaca aturan lembur CK');

reset role;
select ok((select waktu=diterima_pada and waktu_hp>waktu and perlu_dicek from hrd.absen_kejadian
  where id=md5('p46-kiriman-10')::uuid),'Jam HP yang maju dipangkas dan tetap tercatat mentah');
select ok((select pelaku_id<>subjek_id and perlu_dicek from hrd.absen_kejadian
  where id=md5('p46-kiriman-2')::uuid),'Pelaku, subjek dan penanda wakil disimpan');
insert into hrd.jam_kerja_outlet(outlet_id,berlaku_mulai,jam_masuk,jam_pulang,toleransi_telat_menit,
  batas_pulang_cepat_menit,mode_lembur,nominal_lembur)
values ('00',date '2100-01-01','08:00','16:00',5,0,'per_jam',6500);
set local role authenticated;
select is(hrd_jam_kerja_efektif('00',date '2099-12-31')->>'jam_masuk','07:00:00','Versi lama tetap efektif sebelum tanggal baru');
select is(hrd_jam_kerja_efektif('00',date '2100-01-01')->>'jam_masuk','08:00:00','Versi baru berlaku mulai tanggal tersebut');

reset role;
with versi as (
  insert into hrd.jadwal_outlet_versi(outlet_id,berlaku_mulai,alasan,peran_penyimpan)
  values ('03',(pg_temp.perangkat(time '11:00') at time zone 'Asia/Jakarta')::date,'Jadwal uji P104','hrd')
  returning id
)
insert into hrd.jadwal_outlet_anggota(versi_id,posisi,karyawan_id,nama,jabatan,outlet_asal,tampil,pola)
select id,urutan,'P46-'||kode,nama,'Staff','03',true,'0000000' from versi
cross join (values (1,'crew','Crew Uji P46'),(2,'teman','Crew Teman P46')) anggota(urutan,kode,nama);
update hrd.karyawan set nama_panggilan='Teman Uji P46' where id='P46-teman';
update hrd.karyawan set nama_panggilan='Lain Uji P46' where id='P46-lain';
select ok(not has_function_privilege('anon','public.hrd_tim_hari_ini()','execute'),'Tim hari ini tidak tersedia untuk anon');

set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('crew')::text,true);
select is(hrd_absen_hari()->>'libur','true','Absen hari membaca Libur berdasarkan jadwal efektif');
select ok(hrd_tim_hari_ini() @> '[{"nama":"Teman Uji P46","status":"libur"}]',
  'Tim hari ini menampilkan nama panggilan dan status Libur rekan satu outlet');
select ok(not (hrd_tim_hari_ini() @> '[{"nama":"Lain Uji P46"}]') and
  not exists (select 1 from jsonb_array_elements(hrd_tim_hari_ini()) t where t-array['nama','status','jam']<>'{}'::jsonb),
  'Tim hari ini terbatas pada outlet sendiri dan tiga kolom ringkasan');
select ok((select (r->>'perlu_dicek')::boolean from jsonb_array_elements(
  hrd_riwayat_absen(to_char(pg_temp.perangkat(time '11:00') at time zone 'Asia/Jakarta','YYYY-MM'))->'baris'
) r where r->>'tanggal'=(pg_temp.perangkat(time '11:00') at time zone 'Asia/Jakarta')::date::text),
  'Absen lengkap pada Libur perlu dicek di Riwayat');
select set_config('request.jwt.claim.sub',pg_temp.uid('hrd')::text,true);
select throws_ok($$select hrd_tim_hari_ini()$$,'42501','AKSES_DITOLAK','HRD tanpa tautan tidak membaca tim outlet');
select ok((select (r->>'perlu_dicek')::boolean and (r->'sebab') ? 'di_luar_jadwal' from jsonb_array_elements(
  hrd_p48_rekap(date_trunc('month',pg_temp.perangkat(time '11:00') at time zone 'Asia/Jakarta')::date,'03','P46-crew')->'orang'->0->'hari'
) r where r->>'tanggal'=(pg_temp.perangkat(time '11:00') at time zone 'Asia/Jakarta')::date::text),
  'Absen lengkap pada Libur perlu dicek di Rekap dengan sebab di luar jadwal');

select * from finish();
rollback;
