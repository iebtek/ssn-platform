begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();
select ok(not has_function_privilege('anon','hrd.p167_shift_terbuka(text,text,date)','execute')
  and not has_function_privilege('authenticated','hrd.p167_shift_terbuka(text,text,date)','execute'),
  'Helper shift tidak dapat dipanggil langsung');

create function pg_temp.uid(nama text) returns uuid language sql immutable as $$
  select md5('p167-'||nama)::uuid
$$;
create function pg_temp.mail(nama text) returns text language sql immutable as $$
  select 'p167-'||nama||chr(64)||'example.test'
$$;
create function pg_temp.hari() returns date language sql stable as $$
  select (statement_timestamp() at time zone 'Asia/Jakarta')::date
$$;
create function pg_temp.kemarin(jam time) returns timestamptz language sql stable as $$
  select ((pg_temp.hari()-1)+jam) at time zone 'Asia/Jakarta'
$$;
create function pg_temp.foto(id text, pelaku text default 'crew') returns text language sql immutable as $$
  select pg_temp.uid(pelaku)::text||'/'||md5('p167-foto-'||id)::uuid::text||'.jpg'
$$;
create function pg_temp.absen(id text, subjek text, jenis text, pelaku text default 'crew') returns jsonb language sql as $$
  select jsonb_build_object('id',md5('p167-kiriman-'||id)::uuid,'jenis',jenis,'subjek_id',subjek,
    'offline',false,'lintang',0,'bujur',0,'alasan_lokasi','Lokasi uji P167','sebab_cepat','Sakit',
    'alasan_wakil',case when pelaku<>subjek then 'Perangkat subjek bermasalah' end)
$$;
create function pg_temp.absen_offline(id text, subjek text, jenis text, waktu_hp timestamptz,
  pelaku text default 'crew') returns jsonb language sql as $$
  select jsonb_build_object('id',md5('p167-kiriman-'||id)::uuid,'jenis',jenis,'subjek_id',subjek,
    'offline',true,'waktu_hp',waktu_hp,'lintang',0,'bujur',0,'alasan_lokasi','Lokasi uji P167',
    'sebab_cepat','Sakit','alasan_wakil',case when pelaku<>subjek then 'Perangkat subjek bermasalah' end)
$$;

insert into public.undangan(alamat,peran)
select pg_temp.mail(nama), peran::public.peran
from (values ('crew','crew'),('other','crew'),('incomplete','crew'),('noshift','crew'),('owner','owner')) a(nama,peran);
insert into auth.users(id,email,raw_app_meta_data)
select pg_temp.uid(nama),pg_temp.mail(nama),'{"provider":"google"}'
from unnest(array['crew','other','incomplete','noshift','owner']) as nama;

insert into hrd.outlet(id,nama,aktif,ditutup)
values ('P167-I','Outlet Belum Lengkap P167',false,false);
insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web,wajib_absen,tanggal_keluar)
values ('P167-CREW',pg_temp.uid('crew'),'03','Crew Uji P167','Staff',true,true,null),
  ('P167-FRIEND',null,'03','Teman Uji P167','Staff',true,true,null),
  ('P167-HIDDEN',null,'03','Karyawan Tersembunyi P167','Staff',false,true,null),
  ('P167-RESIGNED',null,'03','Karyawan Keluar P167','Staff',true,true,(pg_temp.hari()-1)),
  ('P167-OTHER',pg_temp.uid('other'),'04','Crew Outlet Lain P167','Staff',true,true,null),
  ('P167-INCOMPLETE',pg_temp.uid('incomplete'),'P167-I','Crew Belum Lengkap P167','Staff',true,true,null),
  ('P167-NOSHIFT',pg_temp.uid('noshift'),'03','Crew Tanpa Shift P167','Staff',true,true,null);

update hrd.titik_logistik set lintang=0,bujur=0,radius_meter=100 where outlet_id='03';
insert into hrd.jam_kerja_outlet(outlet_id,berlaku_mulai,jam_masuk,jam_pulang,toleransi_telat_menit,
  batas_pulang_cepat_menit,mode_lembur,nominal_lembur)
values ('03',pg_temp.hari()-1,'10:00','23:00',5,30,'per_hari',10000);
update hrd.outlet set aktif=false,ditutup=true where id='03';
insert into hrd.absen_kejadian(id,jenis,pelaku_id,akun_pelaku,subjek_id,outlet_id,tanggal,waktu,diterima_pada,offline,lokasi,foto,perlu_dicek)
values
  (md5('p167-masuk-crew')::uuid,'masuk','P167-CREW',pg_temp.uid('crew'),'P167-CREW','03',pg_temp.hari(),statement_timestamp()-interval '1 hour',statement_timestamp(),false,'dalam_radius',pg_temp.foto('masuk-crew'),false),
  (md5('p167-masuk-friend')::uuid,'masuk','P167-CREW',pg_temp.uid('crew'),'P167-FRIEND','03',pg_temp.hari(),statement_timestamp()-interval '1 hour',statement_timestamp(),false,'dalam_radius',pg_temp.foto('masuk-friend'),false),
  (md5('p167-masuk-hidden')::uuid,'masuk','P167-CREW',pg_temp.uid('crew'),'P167-HIDDEN','03',pg_temp.hari(),statement_timestamp()-interval '1 hour',statement_timestamp(),false,'dalam_radius',pg_temp.foto('masuk-hidden'),false),
  (md5('p167-masuk-resigned')::uuid,'masuk','P167-CREW',pg_temp.uid('crew'),'P167-RESIGNED','03',pg_temp.hari(),statement_timestamp()-interval '1 hour',statement_timestamp(),false,'dalam_radius',pg_temp.foto('masuk-resigned'),false),
  (md5('p167-masuk-offline')::uuid,'masuk','P167-CREW',pg_temp.uid('crew'),'P167-CREW','03',pg_temp.hari()-1,pg_temp.kemarin(time '10:00'),statement_timestamp(),true,'dalam_radius',pg_temp.foto('masuk-offline'),true),
  (md5('p167-masuk-teman-offline')::uuid,'masuk','P167-FRIEND',null,'P167-FRIEND','03',pg_temp.hari()-1,
    pg_temp.kemarin(time '10:00'),statement_timestamp(),false,'dalam_radius',pg_temp.foto('masuk-teman-offline'),false);
insert into storage.objects(bucket_id,name)
values ('hrd-absensi',pg_temp.foto('masuk-crew')),('hrd-absensi',pg_temp.foto('masuk-friend')),
  ('hrd-absensi',pg_temp.foto('masuk-hidden')),('hrd-absensi',pg_temp.foto('masuk-resigned')),
  ('hrd-absensi',pg_temp.foto('masuk-offline'));
insert into storage.objects(bucket_id,name)
select 'hrd-absensi',pg_temp.uid('crew')::text||'/'||md5('p167-kiriman-'||id)::uuid::text||'.jpg'
from unnest(array['masuk-diri-sebelum','masuk-teman-sebelum','pulang-noshift','pulang-friend',
  'masuk-lagi','tersembunyi','resigned','wakil-sebelum','wakil-sesudah']) as kiriman(id);
insert into storage.objects(bucket_id,name)
values ('hrd-absensi',pg_temp.uid('noshift')::text||'/'||md5('p167-kiriman-pulang-noshift')::uuid::text||'.jpg'),
  ('hrd-absensi',pg_temp.uid('other')::text||'/'||md5('p167-kiriman-lintas-outlet')::uuid::text||'.jpg');

set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('crew')::text,true);
select is(hrd_absen_hari()->>'outlet_ditutup','true','Crew dengan shift terbuka tetap membuka RPC Absen saat outlet Tutup');
select is(hrd_absen_hari()->'teman' @> '[{"id":"P167-FRIEND","jenis":"pulang"}]'::jsonb,true,
  'Teman dengan shift terbuka tersedia untuk Absenkan teman');
select ok(not (hrd_absen_hari()->'teman' @> '[{"id":"P167-NOSHIFT"}]'::jsonb),
  'Teman tanpa shift tidak ditawarkan saat outlet Tutup');
select lives_ok($$insert into storage.objects(bucket_id,name) values ('hrd-absensi',pg_temp.foto('unggah-tutup'))$$,
  'Crew tetap boleh mengunggah selfie saat outlet Tutup');
select throws_ok($$select hrd_catat_absen(pg_temp.absen('masuk-diri-sebelum','P167-CREW','masuk'))$$,
  '42501','AKSES_DITOLAK','Absen masuk diri ditolak sebelum pulang tercatat');
select throws_ok($$select hrd_catat_absen(pg_temp.absen('masuk-teman-sebelum','P167-NOSHIFT','masuk'))$$,
  '42501','AKSES_DITOLAK','Absen masuk teman ditolak sebelum pulang tercatat');
select set_config('request.jwt.claim.sub',pg_temp.uid('noshift')::text,true);
select throws_ok($$select hrd_absen_hari()$$,
  '42501','AKSES_DITOLAK','Akun Crew tanpa shift tidak membuka Absen');
select throws_ok($$select hrd_catat_absen(pg_temp.absen('pulang-noshift','P167-NOSHIFT','pulang','noshift'))$$,
  '42501','AKSES_DITOLAK','Akun Crew tanpa shift tidak dapat mencatat pulang sendiri');
select throws_ok($$select hrd_catat_absen(pg_temp.absen('pulang-noshift','P167-FRIEND','pulang','noshift'))$$,
  '42501','AKSES_DITOLAK','Pelaku nyata tanpa shift tidak dapat mengabsenkan teman');
select set_config('request.jwt.claim.sub',pg_temp.uid('other')::text,true);
select throws_ok($$select hrd_catat_absen(pg_temp.absen('lintas-outlet','P167-FRIEND','pulang','other'))$$,
  '42501','AKSES_DITOLAK','Crew outlet lain ditolak');
select set_config('request.jwt.claim.sub',pg_temp.uid('crew')::text,true);
select throws_ok($$select hrd_catat_absen(pg_temp.absen('pulang-tanpa-masuk','P167-NOSHIFT','pulang'))$$,
  '42501','AKSES_DITOLAK','Pelaku dengan shift tidak dapat mewakili subjek tanpa shift');
select throws_ok($$select hrd_catat_absen(pg_temp.absen('tersembunyi','P167-HIDDEN','pulang'))$$,
  '42501','AKSES_DITOLAK','Karyawan yang tidak Tampil di Web ditolak');
select throws_ok($$select hrd_catat_absen(pg_temp.absen('resigned','P167-RESIGNED','pulang'))$$,
  '42501','AKSES_DITOLAK','Karyawan yang sudah keluar ditolak');
select throws_ok($$select hrd_catat_absen(pg_temp.absen('pulang-friend','P167-FRIEND','pulang')
  || '{"bujur":0.01,"alasan_lokasi":""}')$$,'P4602','Isi alasan lokasi.','Pulang di luar radius wajib alasan lokasi');
select is(hrd_catat_absen(pg_temp.absen('pulang-friend','P167-FRIEND','pulang') || '{"bujur":0.01}')->>'jenis','pulang',
  'Absenkan teman untuk pulang diterima saat outlet Tutup');
select lives_ok($$insert into storage.objects(bucket_id,name)
  values ('hrd-absensi',auth.uid()::text||'/'||md5('p167-kiriman-pulang-crew')::uuid||'.jpg')$$,
  'Crew boleh mengunggah selfie pulang hari ini');
select is(hrd_catat_absen(pg_temp.absen_offline('pulang-crew','P167-CREW','pulang',statement_timestamp()+interval '1 day'))->>'tanggal',
  pg_temp.hari()::text,'Jam HP yang maju dipangkas ke tanggal server');
select is(hrd_catat_absen(pg_temp.absen('pulang-crew','P167-CREW','pulang'))->>'jenis','pulang',
  'ID pulang hari ini tetap bisa diulang setelah akses harian berakhir');
select is(hrd_catat_absen(jsonb_set(pg_temp.absen('id-lama-masuk','P167-CREW','masuk'), '{id}',
  to_jsonb(md5('p167-masuk-crew')::uuid)))->>'jenis','masuk',
  'ID masuk lama yang cocok tetap idempotent setelah outlet Tutup');
reset role;
select is((select count(*)::int from hrd.absen_kejadian where id=md5('p167-masuk-crew')::uuid),1,
  'Kiriman ulang ID masuk lama tidak menulis baris baru');
set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('other')::text,true);
select throws_ok($$select hrd_catat_absen(jsonb_set(pg_temp.absen('id-lama-akun','P167-CREW','masuk'), '{id}',
  to_jsonb(md5('p167-masuk-crew')::uuid)))$$,'42501','AKSES_DITOLAK',
  'ID lama dengan akun berbeda tetap ditolak');
select set_config('request.jwt.claim.sub',pg_temp.uid('crew')::text,true);
select throws_ok($$select hrd_catat_absen(jsonb_set(pg_temp.absen('id-lama-subjek','P167-FRIEND','masuk'), '{id}',
  to_jsonb(md5('p167-masuk-crew')::uuid)))$$,'42501','AKSES_DITOLAK',
  'ID lama dengan subjek berbeda tetap ditolak');
select throws_ok($$select hrd_catat_absen(jsonb_set(pg_temp.absen('id-lama-jenis','P167-CREW','pulang'), '{id}',
  to_jsonb(md5('p167-masuk-crew')::uuid)))$$,'42501','AKSES_DITOLAK',
  'ID lama dengan jenis berbeda tetap ditolak');
select throws_ok($$select hrd_catat_absen(pg_temp.absen('masuk-lagi','P167-CREW','masuk'))$$,
  '42501','AKSES_DITOLAK','Absen masuk baru tetap ditolak sesudah pulang');
select throws_ok($$select hrd_absen_hari()$$,
  '42501','AKSES_DITOLAK','Sesudah pulang akses Absen kembali ditolak');
reset role;
select is((select lokasi from hrd.absen_kejadian where id=md5('p167-kiriman-pulang-friend')::uuid),
  'luar_radius','Pulang teman menyimpan hasil radius dari jalur biasa');
insert into hrd.broadcast(id,judul,isi,wajib,pengirim_peran,target,batas)
values (md5('p167-wajib')::uuid,'Pengumuman P167','Isi uji P167',true,'hrd','semua',pg_temp.hari());
insert into hrd.broadcast_penerima(broadcast_id,karyawan_id)
values (md5('p167-wajib')::uuid,'P167-CREW');
set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('crew')::text,true);
select throws_ok($$select hrd_catat_absen(pg_temp.absen_offline('kedaluwarsa','P167-CREW','pulang',
  statement_timestamp()-interval '73 hours'))$$,'P0001',null,'Pulang offline lebih dari 72 jam ditolak');
select throws_ok($$select hrd_catat_absen(pg_temp.absen_offline('offline-tahan','P167-CREW','pulang',pg_temp.kemarin(time '22:00')))$$,
  'P4601','Konfirmasi pengumuman wajib sebelum absen pulang.','Kiriman offline tetap ditahan pengumuman');
reset role;
update hrd.broadcast_penerima set dikonfirmasi=statement_timestamp()
where broadcast_id=md5('p167-wajib')::uuid and karyawan_id='P167-CREW';
set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('crew')::text,true);
select throws_ok($$select hrd_catat_absen(pg_temp.absen_offline('offline-tahan','P167-CREW','pulang',
  pg_temp.kemarin(time '22:00'))-'sebab_cepat')$$,'P4603',null,'Pulang pukul 22.00 sebelum batas efektif 22.30 wajib alasan');
select throws_ok($$select hrd_catat_absen(pg_temp.absen_offline('offline-tahan','P167-CREW','pulang',
  pg_temp.kemarin(time '22:00')))$$,'P0001','Selfie wajib diunggah.','Pulang offline tanpa selfie ditolak');
select lives_ok($$insert into storage.objects(bucket_id,name)
  values ('hrd-absensi',auth.uid()::text||'/'||md5('p167-kiriman-offline-tahan')::uuid||'.jpg')$$,
  'Crew boleh mengunggah selfie untuk kiriman lintas hari');
select is(hrd_catat_absen(pg_temp.absen_offline('offline-tahan','P167-CREW','pulang',pg_temp.kemarin(time '22:00')))->>'tanggal',
  (pg_temp.hari()-1)::text,'Pulang offline pukul 22.00 memakai tanggal sebelum tengah malam WIB');
select is(hrd_catat_absen(pg_temp.absen_offline('offline-tahan','P167-CREW','pulang',pg_temp.kemarin(time '22:00')))->>'jenis',
  'pulang','Pengiriman ulang ID yang sama tetap idempotent sesudah pulang');
select throws_ok($$select hrd_catat_absen(pg_temp.absen_offline('wakil-sesudah','P167-FRIEND','pulang',
  pg_temp.kemarin(time '22:15')))$$,'42501','AKSES_DITOLAK','Waktu kiriman wakil setelah pelaku pulang ditolak');
select is(hrd_catat_absen(pg_temp.absen_offline('wakil-sebelum','P167-FRIEND','pulang',
  pg_temp.kemarin(time '21:45')))->>'jenis','pulang','Wakil offline berhak bila shift pelaku masih terbuka saat foto diambil');
reset role;
select is((select sebab_cepat from hrd.absen_kejadian where id=md5('p167-kiriman-offline-tahan')::uuid),
  'Sakit','Batas pulang cepat tetap dinilai pada waktu kiriman');
set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('incomplete')::text,true);
select throws_ok($$select hrd_absen_hari()$$,
  '42501','AKSES_DITOLAK','Outlet Belum lengkap yang belum pernah Buka tetap ditolak');

select set_config('request.jwt.claim.sub',pg_temp.uid('owner')::text,true);
select ok(exists (
  select from jsonb_array_elements(hrd_p48_rekap(date_trunc('month',pg_temp.hari()-1)::date,'03','P167-CREW')
    ->'orang'->0->'hari') h
  where h->>'tanggal'=(pg_temp.hari()-1)::text and h->>'masuk' like '10:00%' and h->>'pulang' like '22:00%'
), 'Rekap Absen memuat pasangan 10.00 dan 22.00 dari outlet Tutup');
reset role;
select is((select (h->>'durasi')::numeric
  from jsonb_array_elements(hrd.p54_masukan(date_trunc('month',pg_temp.hari()-1)::date)->'orang') o
  cross join lateral jsonb_array_elements(o->'hari') h
  where o->>'id'='P167-CREW' and h->>'tanggal'=(pg_temp.hari()-1)::text),
  720::numeric,'Sumber rekap gaji memuat durasi 720 menit dari pulang di outlet Tutup');

select * from finish();
rollback;
