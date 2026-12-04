alter table public.profil alter column undangan_id drop not null;
alter table public.profil add column alamat_pendaftar text;
alter table public.profil add constraint profil_punya_sumber_akses
  check ((undangan_id is null) <> (alamat_pendaftar is null));

create function hrd.gmail(alamat text) returns boolean
language sql immutable set search_path='' as $$
  select coalesce(lower(alamat) ~ '^[a-z0-9][a-z0-9.+_-]*@gmail[.]com$', false)
$$;

create function hrd.pendaftar(uid uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select exists (
    select from public.profil p join auth.users a on a.id=p.id
    where p.id=uid and p.undangan_id is null and p.alamat_pendaftar=lower(a.email)
      and a.raw_app_meta_data->>'provider'='google'
      and not exists (select from public.undangan u where u.alamat=p.alamat_pendaftar and not u.aktif)
  )
$$;

create function hrd.crew_aktif(uid uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select exists (
    select from hrd.karyawan k where k.akun_id=uid and k.tampil_di_web
      and (k.tanggal_keluar is null or k.tanggal_keluar >= (now() at time zone 'Asia/Jakarta')::date)
  )
$$;

create or replace function public.peran_saya() returns public.peran
language sql stable security definer set search_path='' as $$
  select u.peran from public.profil p join public.undangan u on u.id=p.undangan_id
    join auth.users a on a.id=p.id and lower(a.email)=u.alamat
  where p.id=(select auth.uid()) and u.aktif
    and (u.peran<>'crew' or hrd.crew_aktif(p.id))
$$;

create or replace function public.periksa_undangan_baru(event jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  alamat_baru text := lower(event #>> '{user,email}');
  aktif_undangan boolean;
begin
  if event #>> '{user,app_metadata,provider}' = 'google' then
    select u.aktif into aktif_undangan from public.undangan u where u.alamat=alamat_baru;
    if aktif_undangan or (aktif_undangan is null and hrd.gmail(alamat_baru)) then return '{}'::jsonb; end if;
  end if;
  return jsonb_build_object('error', jsonb_build_object('http_code',403,'message',
    case when aktif_undangan is false then 'AKSES_DICABUT' else 'BELUM_DIUNDANG' end));
end
$$;

create or replace function privat.buat_profil() returns trigger
language plpgsql security definer set search_path='' as $$
declare
  alamat_baru text := lower(new.email);
  undangan public.undangan%rowtype;
begin
  if new.raw_app_meta_data->>'provider' is distinct from 'google' then raise exception 'BELUM_DIUNDANG'; end if;
  select * into undangan from public.undangan where alamat=alamat_baru for update;
  if undangan.aktif is false then raise exception 'AKSES_DICABUT'; end if;
  if undangan.id is null and not hrd.gmail(alamat_baru) then raise exception 'BELUM_DIUNDANG'; end if;
  if undangan.peran='crew' then
    update hrd.karyawan k set akun_id=new.id where k.email=alamat_baru and k.akun_id is null and k.tampil_di_web
      and (k.tanggal_keluar is null or k.tanggal_keluar >= (now() at time zone 'Asia/Jakarta')::date);
    -- Bila undangan tidak cocok dengan karyawan aktif, hook token tetap menolak akses.
  end if;
  insert into public.profil (id,undangan_id,alamat_pendaftar,nama) values (
    new.id,undangan.id,case when undangan.id is null then alamat_baru end,
    coalesce(nullif(new.raw_user_meta_data->>'full_name',''),'Pengguna'));
  return new;
end
$$;

create or replace function public.periksa_token(event jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare uid uuid := (event->>'user_id')::uuid;
begin
  if hrd.pendaftar(uid) or exists (
    select from public.profil p join public.undangan u on u.id=p.undangan_id
      join auth.users a on a.id=p.id and lower(a.email)=u.alamat
    where p.id=uid and u.aktif and (u.peran<>'crew' or hrd.crew_aktif(uid))
  ) then return jsonb_build_object('claims',event->'claims'); end if;
  return '{"error":{"http_code":403,"message":"AKSES_DICABUT"}}'::jsonb;
end
$$;

create function public.hrd_status_pendaftar() returns boolean
language sql stable security definer set search_path='' as $$
  select hrd.pendaftar(auth.uid())
$$;
revoke all on function public.hrd_status_pendaftar() from public, anon, authenticated;
grant execute on function public.hrd_status_pendaftar() to authenticated;
revoke all on all functions in schema hrd from public, anon, authenticated;
