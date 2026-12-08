begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();

create function pg_temp.akun(p public.peran) returns uuid language plpgsql as $$
declare
  uid uuid := md5('p21f-' || p)::uuid;
  alamat text := 'p21f-' || p || chr(64) || 'example.test';
begin
  insert into public.undangan(alamat,peran) values(alamat,p);
  insert into auth.users(id,email,raw_app_meta_data) values(uid,alamat,'{"provider":"google"}');
  return uid;
end $$;
select pg_temp.akun(p) from unnest(enum_range(null::public.peran)) p;

insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web)
values ('P21F-CREW',md5('p21f-crew')::uuid,'01','Crew Fiktif','Staff',true);

insert into hrd.broadcast(id,judul,isi,target,pengirim_peran,wajib,batas,lampiran,lampiran_nama,lampiran_mime,dikirim) values
  (md5('p21f-a')::uuid,'Terbit A','Isi A','semua','hrd',true,current_date+1,'uji/a.pdf','Contoh.pdf','application/pdf',now()),
  (md5('p21f-b')::uuid,'Terbit B','Isi B','semua','hrd',false,null,'uji/b.pdf','Contoh.pdf','application/pdf',now()),
  (md5('p21f-c')::uuid,'Belum terbit','Isi C','semua','hrd',false,null,'uji/c.pdf','Contoh.pdf','application/pdf',now()+interval '1 day');
insert into hrd.broadcast_penerima(broadcast_id,karyawan_id) values(md5('p21f-a')::uuid,'P21F-CREW');
insert into storage.objects(bucket_id,name) select 'hrd-broadcast','uji/' || nama || '.pdf' from unnest(array['a','b','c']) nama;

set local role authenticated;
create function pg_temp.uji_baca_saja(p public.peran) returns setof text language plpgsql as $$
declare daftar jsonb;
begin
  perform set_config('request.jwt.claim.sub',md5('p21f-' || p)::uuid::text,true);
  daftar := hrd_pengumuman('{}');
  return next is((select count(*) from jsonb_array_elements(daftar) k where k->>'judul' in ('Terbit A','Terbit B')),2::bigint,p || ' membaca kedua terbitan');
  return next ok(not exists(select from jsonb_array_elements(daftar) k where k->>'judul'='Belum terbit' or (k->>'wajib')::boolean
    or k->>'dibaca' is not null or k->>'dikonfirmasi' is not null or k->>'diingatkan' is not null),p || ' tidak menerima kewajiban atau jadwal mendatang');
  return next is((select k->>'batas' from jsonb_array_elements(daftar) k where k->>'judul'='Terbit A'),
    (current_date+1)::text,p || ' melihat batas sebagai informasi');
  return next is((select count(*) from storage.objects where bucket_id='hrd-broadcast' and name in ('uji/a.pdf','uji/b.pdf','uji/c.pdf')),
    2::bigint,p || ' hanya membaca lampiran terbit');
  return next throws_ok($q$select hrd_baca_broadcast(jsonb_build_object('id',md5('p21f-a')::uuid,'konfirmasi',true))$q$,
    '42501','AKSES_DITOLAK',p || ' tidak mencatat konfirmasi');
end $$;
select pg_temp.uji_baca_saja(p) from unnest(enum_range(null::public.peran)) p where p<>'crew';
select set_config('request.jwt.claim.sub',md5('p21f-crew')::uuid::text,true);
select is(jsonb_array_length(hrd_pengumuman('{}')),1,'Crew hanya menerima pengumuman miliknya');
select ok((hrd_pengumuman('{}')->0->>'wajib')::boolean,'Crew tetap menerima status wajib');
select is((select count(*) from storage.objects where bucket_id='hrd-broadcast' and name in ('uji/a.pdf','uji/b.pdf','uji/c.pdf')),
  1::bigint,'Crew hanya membaca lampiran yang ditujukan kepadanya');
reset role;
insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web,tanggal_keluar)
values ('P21F-KELUAR',md5('p21f-finance')::uuid,'01','Finance Fiktif','Staff',true,
  (now() at time zone 'Asia/Jakarta')::date - 1);
insert into hrd.broadcast_penerima(broadcast_id,karyawan_id) values(md5('p21f-a')::uuid,'P21F-KELUAR');
set local role authenticated;
select set_config('request.jwt.claim.sub',md5('p21f-finance')::uuid::text,true);
select throws_ok($$select hrd_pengumuman('{}')$$,'42501','AKSES_DITOLAK','Karyawan keluar tidak membaca terbitan dengan sesi lama');
select is((select count(*) from storage.objects where bucket_id='hrd-broadcast' and name='uji/a.pdf'),
  0::bigint,'Karyawan keluar tidak membaca lampiran yang dahulu ditujukan kepadanya');
select set_config('request.jwt.claim.sub',md5('p21f-tanpa-peran')::uuid::text,true);
select throws_ok($$select hrd_pengumuman('{}')$$,'42501','AKSES_DITOLAK','Sesi tanpa peran tidak membaca terbitan');
select is((select count(*) from storage.objects where bucket_id='hrd-broadcast' and name in ('uji/a.pdf','uji/b.pdf','uji/c.pdf')),
  0::bigint,'Sesi tanpa peran tidak membaca lampiran');
select * from finish();
rollback;
