begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

create function pg_temp.uid(nama text) returns uuid language sql immutable as $$
  select md5('p167-'||nama)::uuid
$$;
create function pg_temp.mail(nama text) returns text language sql immutable as $$
  select 'p167-'||nama||chr(64)||'example.test'
$$;
create function pg_temp.hari() returns date language sql stable as $$
  select (statement_timestamp() at time zone 'Asia/Jakarta')::date
$$;
create function pg_temp.foto(id text, pelaku text default 'crew') returns text language sql immutable as $$
  select pg_temp.uid(pelaku)::text||'/'||md5('p167-foto-'||id)::uuid::text||'.jpg'
$$;
create function pg_temp.absen(id text, subjek text, jenis text, pelaku text default 'crew') returns jsonb language sql as $$
  select jsonb_build_object('id',md5('p167-kiriman-'||id)::uuid,'jenis',jenis,'subjek_id',subjek,
    'offline',false,'lintang',0,'bujur',0,'alasan_lokasi','Lokasi uji P167','sebab_cepat','Sakit',
    'alasan_wakil',case when pelaku<>subjek then 'Perangkat subjek bermasalah' end)
$$;

insert into public.undangan(alamat,peran)
select pg_temp.mail(nama), 'crew'::public.peran
from unnest(array['crew','other','incomplete']) as nama;
insert into auth.users(id,email,raw_app_meta_data)
select pg_temp.uid(nama),pg_temp.mail(nama),'{"provider":"google"}'
from unnest(array['crew','other','incomplete']) as nama;

insert into hrd.outlet(id,nama,aktif,ditutup)
values ('P167-I','Outlet Belum Lengkap P167',false,false);
insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web,wajib_absen,tanggal_keluar)
values ('P167-CREW',pg_temp.uid('crew'),'03','Crew Uji P167','Staff',true,true,null),
  ('P167-FRIEND',null,'03','Teman Uji P167','Staff',true,true,null),
  ('P167-HIDDEN',null,'03','Karyawan Tersembunyi P167','Staff',false,true,null),
  ('P167-RESIGNED',null,'03','Karyawan Keluar P167','Staff',true,true,(pg_temp.hari()-1)),
  ('P167-OTHER',pg_temp.uid('other'),'04','Crew Outlet Lain P167','Staff',true,true,null),
  ('P167-INCOMPLETE',pg_temp.uid('incomplete'),'P167-I','Crew Belum Lengkap P167','Staff',true,true,null);

update hrd.outlet set aktif=false,ditutup=true where id='03';
insert into hrd.absen_kejadian(id,jenis,pelaku_id,akun_pelaku,subjek_id,outlet_id,tanggal,waktu,diterima_pada,offline,lokasi,foto,perlu_dicek)
values
  (md5('p167-masuk-crew')::uuid,'masuk','P167-CREW',pg_temp.uid('crew'),'P167-CREW','03',pg_temp.hari(),statement_timestamp()-interval '1 hour',statement_timestamp(),false,'dalam_radius',pg_temp.foto('masuk-crew'),false),
  (md5('p167-masuk-friend')::uuid,'masuk','P167-CREW',pg_temp.uid('crew'),'P167-FRIEND','03',pg_temp.hari(),statement_timestamp()-interval '1 hour',statement_timestamp(),false,'dalam_radius',pg_temp.foto('masuk-friend'),false),
  (md5('p167-masuk-hidden')::uuid,'masuk','P167-CREW',pg_temp.uid('crew'),'P167-HIDDEN','03',pg_temp.hari(),statement_timestamp()-interval '1 hour',statement_timestamp(),false,'dalam_radius',pg_temp.foto('masuk-hidden'),false),
  (md5('p167-masuk-resigned')::uuid,'masuk','P167-CREW',pg_temp.uid('crew'),'P167-RESIGNED','03',pg_temp.hari(),statement_timestamp()-interval '1 hour',statement_timestamp(),false,'dalam_radius',pg_temp.foto('masuk-resigned'),false);
insert into storage.objects(bucket_id,name)
values ('hrd-absensi',pg_temp.foto('masuk-crew')),('hrd-absensi',pg_temp.foto('masuk-friend')),('hrd-absensi',pg_temp.foto('masuk-hidden')),('hrd-absensi',pg_temp.foto('masuk-resigned'));
insert into storage.objects(bucket_id,name)
select 'hrd-absensi',pg_temp.uid('crew')::text||'/'||md5('p167-kiriman-'||id)::uuid::text||'.jpg'
from unnest(array['pulang-friend','pulang-crew','masuk-lagi','tersembunyi','resigned','tanpa-shift']) as kiriman(id);
insert into storage.objects(bucket_id,name)
values ('hrd-absensi',pg_temp.uid('other')::text||'/'||md5('p167-kiriman-lintas-outlet')::uuid::text||'.jpg');

set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('crew')::text,true);
select is(hrd_absen_hari()->>'outlet_ditutup','true','Crew dengan shift terbuka tetap membuka RPC Absen saat outlet Tutup');
select is(hrd_absen_hari()->'teman' @> '[{"id":"P167-FRIEND","jenis":"pulang"}]'::jsonb,true,
  'Teman dengan shift terbuka tetap tersedia untuk Absenkan teman');
select lives_ok($$insert into storage.objects(bucket_id,name) values ('hrd-absensi',pg_temp.foto('unggah-tutup'))$$,
  'Crew tetap boleh mengunggah selfie saat outlet Tutup');
select is(hrd_catat_absen(pg_temp.absen('pulang-friend','P167-FRIEND','pulang'))->>'jenis','pulang',
  'Absenkan teman untuk pulang tetap diterima saat outlet Tutup');
select throws_ok($$select hrd_catat_absen(pg_temp.absen('tanpa-shift','P167-NONE','pulang'))$$,
  '42501','AKSES_DITOLAK','Subjek tanpa shift terbuka ditolak');
select set_config('request.jwt.claim.sub',pg_temp.uid('other')::text,true);
select throws_ok($$select hrd_catat_absen(pg_temp.absen('lintas-outlet','P167-FRIEND','pulang','other'))$$,
  '42501','AKSES_DITOLAK','Crew outlet lain ditolak');
select set_config('request.jwt.claim.sub',pg_temp.uid('crew')::text,true);
select throws_ok($$select hrd_catat_absen(pg_temp.absen('tersembunyi','P167-HIDDEN','pulang'))$$,
  '42501','AKSES_DITOLAK','Karyawan yang tidak Tampil di Web ditolak');
select throws_ok($$select hrd_catat_absen(pg_temp.absen('resigned','P167-RESIGNED','pulang'))$$,
  '42501','AKSES_DITOLAK','Karyawan yang sudah keluar ditolak');
select is(hrd_catat_absen(pg_temp.absen('pulang-crew','P167-CREW','pulang'))->>'jenis','pulang',
  'Crew dengan shift terbuka tetap bisa absen pulang saat outlet Tutup');
select throws_ok($$select hrd_catat_absen(pg_temp.absen('masuk-lagi','P167-CREW','masuk'))$$,
  '42501','AKSES_DITOLAK','Absen masuk baru tetap ditolak saat outlet Tutup');
select throws_ok($$select hrd_absen_hari()$$,
  '42501','AKSES_DITOLAK','Sesudah pulang, akses Absen kembali ditolak');
select set_config('request.jwt.claim.sub',pg_temp.uid('incomplete')::text,true);
select throws_ok($$select hrd_absen_hari()$$,
  '42501','AKSES_DITOLAK','Outlet Belum lengkap yang belum pernah Buka tetap ditolak');

select * from finish();
rollback;
