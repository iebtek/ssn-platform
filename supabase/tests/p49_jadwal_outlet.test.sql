begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

insert into public.undangan(alamat,peran)
select 'qa-p49-db-'||kode||chr(64)||'example.test',peran::public.peran
from (values ('crew','crew'),('hrd','hrd'),('owner','owner'),('manager','manager'),('inventory','inventory')) as u(kode,peran);
insert into auth.users(id,email,raw_app_meta_data)
select md5(alamat)::uuid,alamat,'{"provider":"google"}' from public.undangan
where alamat like 'qa-p49-db-%'||chr(64)||'example.test';

create function pg_temp.uid(kode text) returns uuid language sql immutable as $$
  select md5('qa-p49-db-'||kode||chr(64)||'example.test')::uuid
$$;
create function pg_temp.kiriman(outlet text, pindah integer default 0, tambahan jsonb default '{}') returns jsonb
language sql stable as $$
  select jsonb_build_object('outlet_id',outlet,
    'berlaku_mulai',(statement_timestamp() at time zone 'Asia/Jakarta')::date+pindah,
    'revisi',hrd_jadwal_pengelola(outlet)->'revisi','alasan','Jadwal uji',
    'anggota',jsonb_build_array(jsonb_build_object('id','P49-crew','pola','1111111'))) || tambahan
$$;

insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web)
values ('P49-crew',pg_temp.uid('crew'),'03','Crew Uji P49','Staff',true),
  ('P49-cadangan',null,'03','Crew Cadangan P49','Staff',true);
update hrd.karyawan set tanggal_keluar=hrd.hari_pengaturan_jadwal()+3 where id='P49-cadangan';
insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,tanggal_tercatat)
values ('P49-mulai','03','Crew Baru P49','Staff',true,hrd.hari_pengaturan_jadwal()+4);
insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web)
values ('P49-sembunyi','03','Crew Sembunyi P49','Staff',true),
  ('P49-keluar','03','Crew Keluar P49','Staff',true),
  ('P49-hari-terakhir','03','Crew Hari Terakhir P49','Staff',true);



select ok((select relrowsecurity from pg_class where oid='hrd.jadwal_outlet_versi'::regclass)
  and (select relrowsecurity from pg_class where oid='hrd.jadwal_outlet_anggota'::regclass), 'Kedua tabel dilindungi RLS');
select ok(not has_function_privilege('anon','public.hrd_jadwal_crew(text)','execute')
  and not has_function_privilege('anon','public.hrd_jadwal_simpan(jsonb)','execute'), 'Anon tanpa akses jadwal');

set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('hrd')::text,true);
select ok(hrd_jadwal_pengelola('03')->'versi'='null'::jsonb,'Outlet tanpa versi tidak memiliki jadwal aktif');
select throws_ok($$select hrd_jadwal_simpan(pg_temp.kiriman('03',-1))$$,
  'P0001','Tanggal berlaku paling awal adalah hari ini.','Tanggal mundur ditolak');
select throws_ok($$select hrd_jadwal_simpan(pg_temp.kiriman('03',0,'{"alasan":" "}'))$$,
  'P0001','Isi alasan perubahan hingga 480 karakter.','Alasan wajib');
select throws_ok($$select hrd_jadwal_simpan(pg_temp.kiriman('03',0,'{"anggota":[{"id":"P49-crew","pola":"111111-"}]}'))$$,
  'P0001','Isi Masuk atau Libur untuk ketujuh hari setiap anggota.','Draf belum lengkap ditolak');
select is(jsonb_array_length(hrd_jadwal_riwayat('03')),0,'Simpan yang gagal tidak membuat riwayat');

select lives_ok($$select hrd_jadwal_simpan(pg_temp.kiriman('03',0,
  '{"anggota":[{"id":"P49-crew","pola":"1111111"},{"id":"P49-cadangan","pola":"1100011"}]}'))$$,
  'HRD dapat menyimpan jadwal dengan peringatan 7 hari');
select is(hrd_jadwal_pengelola('03')#>>'{anggota,1,id}','P49-cadangan','Roster awal tersimpan sesuai urutan');
-- Data historis lintas tanggal tetap terbaca setelah P86. Simulasikan revisi lama yang sudah ada.
reset role;
with versi as (
  insert into hrd.jadwal_outlet_versi(outlet_id,berlaku_mulai,alasan,peran_penyimpan,perubahan)
  values ('03',hrd.hari_pengaturan_jadwal(),'Jadwal uji','hrd',
    '[{"id":"P49-crew","sebelum":{"pola":"1111111"},"sesudah":{"pola":"0000000"}},{"id":"P49-cadangan","sesudah":null}]')
  returning id
)
insert into hrd.jadwal_outlet_anggota(versi_id,posisi,karyawan_id,nama,jabatan,outlet_asal,tampil,pola)
select id,1,'P49-crew','Crew Uji P49','Staff','03',true,'0000000' from versi;
set local role authenticated;
select throws_ok($$select hrd_jadwal_simpan(pg_temp.kiriman('03',0,'{"anggota":[{"id":"P49-crew","pola":"0000000"}]}'))$$,
  'P0001','Revisi jadwal aktif paling cepat besok WIB.','HRD hanya dapat merevisi jadwal aktif mulai besok');
select is(hrd_jadwal_pengelola('03')#>>'{anggota,0,pola}','0000000','Revisi terbaru pada tanggal yang sama aktif');
select is(hrd_jadwal_riwayat('03')#>>'{1,diganti}','true','Revisi lama tetap ada dan ditandai');
select is(hrd_jadwal_riwayat('03',(hrd_jadwal_riwayat('03')#>>'{1,id}')::bigint)#>>'{anggota,0,pola}',
  '1111111','Snapshot lama tidak berubah');
select is(hrd_jadwal_riwayat('03')#>>'{0,perubahan,0,sesudah,pola}','0000000','Riwayat mencatat pola yang berubah');
select ok(hrd_jadwal_riwayat('03')->0->'perubahan' @> '[{"id":"P49-cadangan","sesudah":null}]',
  'Riwayat mencatat anggota yang dikeluarkan sesuai ID');
select is(hrd_jadwal_riwayat('04',(hrd_jadwal_riwayat('03')#>>'{1,id}')::bigint),null::jsonb,
  'Snapshot harus diminta lewat Outlet versinya');
select throws_ok($$select hrd_jadwal_simpan(pg_temp.kiriman('03',0,'{"revisi":null}'))$$,
  'P0001','Jadwal sudah diubah. Muat ulang sebelum menyimpan.','Draf usang tidak menimpa jadwal');
select lives_ok($$select hrd_jadwal_simpan(pg_temp.kiriman('03',2))$$,'Versi mendatang dapat disimpan');
select is(hrd_jadwal_pengelola('03')#>>'{anggota,0,pola}','0000000','Versi mendatang belum aktif');
select lives_ok($$select hrd_jadwal_simpan(pg_temp.kiriman('03',1,
  '{"anggota":[{"id":"P49-crew","pola":"0000000"}],"alasan":"Sisipkan sebelum versi mendatang"}'))$$,
  'Keputusan 133: HRD dapat menyisipkan versi sebelum versi mendatang');
select is(hrd_jadwal_riwayat('03')#>>'{0,alasan}','Jadwal uji','Versi mendatang tetap berada di riwayat');
select is(hrd_jadwal_riwayat('03')#>>'{0,diganti}','false','Versi mendatang tidak ditandai diganti');
select is(hrd_jadwal_pengelola('03')->>'versi_berikutnya',
  ((hrd_jadwal_pengelola()->>'hari_ini')::date+1)::text,'Rentang Analisa hari ini berakhir saat versi sisipan mulai');
select is(hrd_jadwal_pengelola('03',(hrd_jadwal_pengelola()->>'hari_ini')::date+1)->>'versi_berikutnya',
  ((hrd_jadwal_pengelola()->>'hari_ini')::date+2)::text,'Versi dengan tanggal sama bukan batas draf');
select is(hrd_jadwal_pengelola('03',(hrd_jadwal_pengelola()->>'hari_ini')::date+2)->>'versi_berikutnya',
  null::text,'Versi terakhir tidak memiliki tanggal akhir');



select set_config('request.jwt.claim.sub',pg_temp.uid('owner')::text,true);
select lives_ok($$select hrd_jadwal_simpan(pg_temp.kiriman('04'))$$,'Owner menyimpan penugasan ke Outlet lain');
select is(hrd_jadwal_lintas('03',(hrd_jadwal_pengelola()->>'hari_ini')::date),
  jsonb_build_array(jsonb_build_object('id','P49-crew','outlet_id','04',
    'tanggal',hrd_jadwal_pengelola()->>'hari_ini')),
  'Konflik hanya berlaku pada hari sebelum versi Outlet tujuan berikutnya');
select ok(hrd_jadwal_lintas('01',(hrd_jadwal_pengelola()->>'hari_ini')::date)
  @> '[{"id":"P49-crew","outlet_id":"04"}]',
  'Peringatan lintas Outlet tersedia saat roster dasar Outlet tujuan kosong');
select lives_ok($$select hrd_jadwal_simpan(pg_temp.kiriman('05',14))$$,'Owner menjadwalkan Outlet ketiga dua minggu lagi');
select ok(hrd_jadwal_lintas('05',(hrd_jadwal_pengelola()->>'hari_ini')::date)
  @> '[{"id":"P49-crew","outlet_id":"04"}]','Outlet dengan versi pertama mendatang tetap bisa memeriksa konflik draf kosong');
select ok(hrd_jadwal_lintas('03',(hrd_jadwal_pengelola()->>'hari_ini')::date+2)
  @> '[{"id":"P49-crew","outlet_id":"05"}]','Draf tanpa versi sesudahnya melihat konflik lebih dari sepekan kemudian');
select lives_ok($$select hrd_jadwal_simpan(pg_temp.kiriman('01',2,
  '{"anggota":[{"id":"P49-cadangan","pola":"0000000"},{"id":"P49-mulai","pola":"1111111"}]}'))$$,
  'Versi mendatang punya susunan anggota tersendiri');
select is(jsonb_array_length(hrd_jadwal_pengelola('01')->'anggota'),0,'Roster hari ini masih kosong');
select is(hrd_jadwal_pengelola('01',(hrd_jadwal_pengelola()->>'hari_ini')::date+2)#>>'{anggota,0,id}',
  'P49-cadangan','Draf mendatang memuat roster versi efektif pada tanggalnya');
select is(hrd_jadwal_pengelola('01',(hrd_jadwal_pengelola()->>'hari_ini')::date+3)#>>'{anggota,0,tampil}',
  'true','Anggota masih aktif pada tanggal keluar');
select is(hrd_jadwal_pengelola('01',(hrd_jadwal_pengelola()->>'hari_ini')::date+3)#>>'{anggota,1,tampil}',
  'false','Anggota belum aktif sebelum tanggal tercatat');
select is(hrd_jadwal_pengelola('01',(hrd_jadwal_pengelola()->>'hari_ini')::date+4)#>>'{anggota,0,tampil}',
  'false','Anggota sudah tidak aktif setelah tanggal keluar');
select is(hrd_jadwal_pengelola('01',(hrd_jadwal_pengelola()->>'hari_ini')::date+4)#>>'{anggota,1,tampil}',
  'true','Anggota mulai aktif pada tanggal tercatat');
select ok(not (hrd_jadwal_pengelola('01',(hrd_jadwal_pengelola()->>'hari_ini')::date+4)->'calon'
  @> '[{"id":"P49-cadangan"}]'),'Daftar calon memakai status pada tanggal draf');
select lives_ok($$select hrd_jadwal_simpan(pg_temp.kiriman('01',4,
  '{"anggota":[{"id":"P49-cadangan","pola":"0000000"},{"id":"P49-mulai","pola":"1111111"}]}'))$$,
  'Status roster disimpan pada tanggal yang sedang diedit');
select is(
  (select jsonb_agg(a->'tampil') from jsonb_array_elements(hrd_jadwal_riwayat('01',
    (hrd_jadwal_riwayat('01')#>>'{0,id}')::bigint)->'anggota') a),
  '[false,true]'::jsonb,'Status snapshot sama dengan pembaca pada tanggal berlaku');

select set_config('request.jwt.claim.sub',pg_temp.uid('manager')::text,true);
select is(hrd_jadwal_pengelola('03')->>'outlet_id','03','Manager dapat membaca jadwal pengelola');
select is(hrd_jadwal_pengelola('02')->>'boleh_ubah','true','Keputusan 136: layar mengizinkan Manager mengubah jadwal');
select ok(hrd_jadwal_pengelola('02')->'calon' @> '[{"id":"P49-cadangan"}]','Manager dapat memilih calon anggota draf');
select lives_ok($$select hrd_jadwal_simpan(pg_temp.kiriman('02',0,
  '{"anggota":[{"id":"P49-cadangan","pola":"0000000"}]}'))$$,'Manager dapat menyimpan versi');
select is(hrd_jadwal_riwayat('02')#>>'{0,peran_penyimpan}','manager','Riwayat mencatat simpan oleh Manager');
reset role;
with versi as (
  insert into hrd.jadwal_outlet_versi(outlet_id,berlaku_mulai,alasan,peran_penyimpan)
  values ('03',hrd.hari_pengaturan_jadwal(),'Roster lama untuk uji Crew','manager') returning id
)
insert into hrd.jadwal_outlet_anggota(versi_id,posisi,karyawan_id,nama,jabatan,outlet_asal,tampil,pola)
select versi.id,a.posisi,k.id,k.nama_lengkap,k.jabatan,k.outlet_id,true,a.pola
from versi cross join (values (1,'P49-crew','0000000'),(2,'P49-sembunyi','1111111'),
  (3,'P49-keluar','1111111'),(4,'P49-hari-terakhir','1111111')) a(posisi,id,pola)
join hrd.karyawan k on k.id=a.id;
select is((select count(*) from hrd.jadwal_outlet_anggota
  where versi_id=hrd.jadwal_versi_pada('03',hrd.hari_pengaturan_jadwal())),4::bigint,
  'Roster hari ini terbit sebelum status karyawan berubah');
update hrd.karyawan set tampil_di_web=false where id='P49-sembunyi';
update hrd.karyawan set tanggal_keluar=hrd.hari_pengaturan_jadwal()-1 where id='P49-keluar';
update hrd.karyawan set tanggal_keluar=hrd.hari_pengaturan_jadwal() where id='P49-hari-terakhir';
set local role authenticated;


select set_config('request.jwt.claim.sub',pg_temp.uid('inventory')::text,true);
select throws_ok($$select hrd_jadwal_pengelola('03')$$,'42501','AKSES_DITOLAK','Inventory tidak mengakses jadwal pengelola');
select throws_ok($$select hrd_jadwal_simpan('{}')$$,'42501','AKSES_DITOLAK','Inventory tidak menyimpan versi');


select set_config('request.jwt.claim.sub',pg_temp.uid('crew')::text,true);
select is(hrd_jadwal_crew()->>'outlet_id','03','Crew tetap mendapat Outlet asal');
select is(hrd_jadwal_crew()#>>'{anggota,0,pola}','0000000','Crew membaca versi aktif saja');
select is(
  (select array_agg(a->>'nama' order by (a->>'id')::int) from jsonb_array_elements(hrd_jadwal_crew()->'anggota') a),
  array['Crew Uji P49','Crew Hari Terakhir P49'],
  'Crew menyaring Tidak tampil dan tanggal keluar lewat meski orangnya ada di roster terbit');

select ok(not (hrd_jadwal_crew()->'anggota'->0 ? 'jenis_kelamin' or hrd_jadwal_crew() ? 'alasan'),
  'Respons Crew hanya berisi data untuk menampilkan jadwal');
select is(hrd_jadwal_crew()#>>'{outlet_lain,0,outlet_id}','04','Crew mendapat Outlet pinjaman dengan roster efektif');
select is(jsonb_array_length(hrd_jadwal_crew()->'outlet_lain'),1,'Outlet dengan versi mendatang belum ditampilkan');
select is(hrd_jadwal_crew('04')#>>'{anggota,0,pola}','1111111','Crew dapat membuka Outlet yang menugaskannya');
select throws_ok($$select hrd_jadwal_crew('05')$$,'42501','AKSES_DITOLAK','Crew tidak membuka Outlet dengan versi mendatang saja');
select throws_ok($$select hrd_jadwal_crew('02')$$,'42501','AKSES_DITOLAK','Crew tidak membuka Outlet yang tidak menugaskannya');
select throws_ok($$select hrd_jadwal_riwayat('03')$$,'42501','AKSES_DITOLAK','Crew tidak melihat riwayat');
select throws_ok($$select hrd_jadwal_simpan('{}')$$,'42501','AKSES_DITOLAK','Crew tidak menyimpan jadwal');
select throws_ok($$select * from hrd.jadwal_outlet_anggota$$,'42501',null,'Crew tidak membaca tabel privat langsung');

reset role;
select is(hrd.jadwal_efektif_karyawan('P49-crew','03',hrd.hari_pengaturan_jadwal()),'libur','Pembaca kejadian memakai Outlet dan tanggal');
select is(hrd.jadwal_efektif_karyawan('P49-crew','04',hrd.hari_pengaturan_jadwal()),'masuk','Penugasan Outlet lain terpisah');
select is((select alasan from hrd.jadwal_outlet_versi
  where id=hrd.jadwal_versi_pada('03',hrd.hari_pengaturan_jadwal()+1)),
  'Sisipkan sebelum versi mendatang','Pembaca memilih versi sisipan pada tanggal mulainya');
select is(hrd.jadwal_efektif_karyawan('P49-crew','03',hrd.hari_pengaturan_jadwal()+1),'libur',
  'Versi sisipan berlaku sebelum tanggal versi mendatang');
select is(hrd.jadwal_efektif_karyawan('P49-crew','03',hrd.hari_pengaturan_jadwal()+2),'masuk','Versi mendatang berlaku tepat pada tanggal');
select is(hrd.jadwal_efektif_karyawan('P49-crew','03',hrd.hari_pengaturan_jadwal()-1),null::text,'Belum ada jadwal menghasilkan null');
select is((select outlet_id from hrd.karyawan where id='P49-crew'),'03','Data Karyawan tidak berubah');
select is((select v.disimpan_oleh from hrd.jadwal_outlet_versi v where v.outlet_id='04' order by v.id desc limit 1),
  pg_temp.uid('owner'),'Audit menyimpan akun pelaku');

select is(hrd.riwayat_jadwal('P49-crew',hrd.hari_pengaturan_jadwal()),'masuk',
  'Keputusan 134: tanpa kejadian, Masuk di Outlet lain mengungguli Libur di Outlet asal');
select is(hrd.riwayat_absen_hari('P49-crew','03',hrd.hari_pengaturan_jadwal(),
  statement_timestamp()+interval '1 day')->>'bagian_kosong','keduanya','Riwayat menandai absen kosong pada hari kerja lintas Outlet');
select is(hrd.riwayat_jadwal('P49-cadangan',hrd.hari_pengaturan_jadwal()),'libur',
  'Tanpa kejadian, jadwal yang seluruhnya Libur tetap tercatat sebagai Libur');
select is(hrd.riwayat_jadwal('P49-crew',hrd.hari_pengaturan_jadwal()-1),null::text,
  'Tanpa kejadian dan versi, Riwayat tidak menebak Masuk atau Libur');

insert into hrd.absen_kejadian(id,jenis,pelaku_id,subjek_id,outlet_id,tanggal,waktu,diterima_pada,
  offline,lokasi,foto,perlu_dicek)
select md5('p49-kejadian-'||selisih||'-'||jenis)::uuid,jenis,'P49-crew','P49-crew',outlet,
  hrd.hari_pengaturan_jadwal()+selisih, ((hrd.hari_pengaturan_jadwal()+selisih)+jam::time) at time zone 'Asia/Jakarta',
  statement_timestamp(),false,'dalam_radius','p49-uji-'||selisih||'-'||jenis,false
from (values (0,'masuk','03','10:15'),(0,'pulang','03','22:15'),
  (1,'pulang','04','21:45'),(3,'masuk','05','09:45')) u(selisih,jenis,outlet,jam);

select is(hrd.riwayat_jadwal('P49-crew',hrd.hari_pengaturan_jadwal()),'libur',
  'Kejadian memakai jadwal Outlet tempat absen meski Outlet lain menjadwalkan Masuk');
select is(hrd.riwayat_absen_hari('P49-crew','03',hrd.hari_pengaturan_jadwal(),
  statement_timestamp())->>'perlu_dicek','true','Riwayat menandai kehadiran pada hari Libur di Outlet kejadian');
select is(hrd.riwayat_absen_hari('P49-crew','03',hrd.hari_pengaturan_jadwal()+1,
  statement_timestamp()+interval '2 days')->>'jadwal','masuk','Absen pulang saja mengikuti jadwal Outlet kejadian');
select is(hrd.riwayat_jadwal('P49-crew',hrd.hari_pengaturan_jadwal()+3),null::text,
  'Kejadian di Outlet tanpa versi tidak mengambil jadwal dari Outlet lain');

set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('crew')::text,true);
select is(hrd_riwayat_absen()#>>'{baris,0,jadwal}','libur',
  'RPC Riwayat Crew memakai versi pada Outlet tempat kejadian');

select * from finish();
rollback;
