create type public.peran as enum ('owner','manager','inventory','ppic');

create table public.undangan (
  id uuid primary key default gen_random_uuid(),
  alamat text not null unique check (alamat = lower(trim(alamat)) and alamat ~ '^[^[:space:]@]+@[^[:space:]@]+$'),
  peran public.peran not null,
  aktif boolean not null default true,
  diundang_oleh uuid references auth.users(id) on delete set null default auth.uid(),
  dibuat_pada timestamptz not null default now()
);
-- Peran selalu berasal dari undangan, termasuk untuk sesi yang sudah berjalan.
create table public.profil (
  id uuid primary key references auth.users(id) on delete cascade,
  undangan_id uuid not null unique references public.undangan(id),
  nama text not null
);
alter table public.undangan enable row level security;
alter table public.profil enable row level security;
revoke all on public.undangan, public.profil from public, anon, authenticated;
grant select on public.undangan, public.profil to authenticated;
grant insert (alamat, peran), update (peran, aktif) on public.undangan to authenticated;

create function public.peran_saya() returns public.peran
language sql stable security definer set search_path = '' as $$
  select u.peran from public.profil p join public.undangan u on u.id = p.undangan_id
  join auth.users a on a.id = p.id and lower(a.email) = u.alamat
  where p.id = (select auth.uid()) and u.aktif
$$;
create function public.boleh_lihat_harga() returns boolean
language sql stable set search_path = '' as $$
  select coalesce(public.peran_saya() in ('owner','manager','inventory'), false)
$$;
revoke all on function public.peran_saya(), public.boleh_lihat_harga() from public, anon, authenticated;
grant execute on function public.peran_saya(), public.boleh_lihat_harga() to authenticated;

create policy profil_sendiri on public.profil for select to authenticated
  using (id = (select auth.uid()) and (select public.peran_saya()) is not null);
create policy kelola_undangan on public.undangan to authenticated
  using ((select public.peran_saya()) = 'owner')
  with check ((select public.peran_saya()) = 'owner');

create function public.periksa_undangan_baru(event jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  status_aktif boolean;
begin
  if event #>> '{user,app_metadata,provider}' = 'google' then
    select aktif into status_aktif from public.undangan
      where alamat = lower(event #>> '{user,email}');
  end if;
  if status_aktif then return '{}'::jsonb; end if;
  return jsonb_build_object('error', jsonb_build_object('http_code', 403,
    'message', case when status_aktif is false then 'AKSES_DICABUT' else 'BELUM_DIUNDANG' end));
end
$$;
revoke all on function public.periksa_undangan_baru(jsonb) from public, anon, authenticated;
grant execute on function public.periksa_undangan_baru(jsonb) to supabase_auth_admin;
grant usage on schema public to supabase_auth_admin;

create schema if not exists privat;
revoke all on schema privat from public, anon, authenticated;
create function privat.buat_profil() returns trigger
language plpgsql security definer set search_path = '' as $$
declare undangan_id uuid;
begin
  select id into undangan_id from public.undangan where alamat = lower(new.email) and aktif for share;
  if undangan_id is null or new.raw_app_meta_data->>'provider' is distinct from 'google' then
    raise exception 'BELUM_DIUNDANG';
  end if;
  insert into public.profil (id, undangan_id, nama) values
    (new.id, undangan_id, coalesce(nullif(new.raw_user_meta_data->>'full_name',''), 'Pengguna'));
  return new;
end
$$;
create trigger buat_profil after insert on auth.users for each row execute function privat.buat_profil();

-- Login ulang akun lama tidak melewati hook pembuatan pengguna.
create function privat.periksa_sesi() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.profil p join public.undangan u on u.id = p.undangan_id
    join auth.users a on a.id = p.id and lower(a.email) = u.alamat
    where p.id = new.user_id and u.aktif for share of u;
  if not found then raise exception 'AKSES_DICABUT'; end if;
  return new;
end
$$;
-- Tunda pemeriksaan terakhir hingga commit agar Auth Hook bisa mengirim alasan ke browser.
create constraint trigger periksa_sesi after insert on auth.sessions
  deferrable initially deferred for each row execute function privat.periksa_sesi();

create function public.periksa_token(event jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from public.profil p join public.undangan u on u.id = p.undangan_id
    join auth.users a on a.id = p.id and lower(a.email) = u.alamat
    where p.id = (event->>'user_id')::uuid and u.aktif
  ) then
    return '{"error":{"http_code":403,"message":"AKSES_DICABUT"}}'::jsonb;
  end if;
  return jsonb_build_object('claims', event->'claims');
end
$$;
revoke all on function public.periksa_token(jsonb) from public, anon, authenticated;
grant execute on function public.periksa_token(jsonb) to supabase_auth_admin;

create function privat.jaga_undangan() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.alamat := lower(trim(new.alamat));
    return new;
  end if;
  if old.peran = 'owner' and old.aktif and
     (tg_op = 'DELETE' or new.peran <> 'owner' or not new.aktif) then
    -- Serialisasi dua penurunan Owner di transaksi terpisah.
    perform pg_advisory_xact_lock(260111, 1);
    if not exists (select 1 from public.undangan where id <> old.id and aktif and peran = 'owner') then
      raise exception 'OWNER_TERAKHIR';
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end
$$;
create trigger jaga_undangan before insert or update or delete on public.undangan
  for each row execute function privat.jaga_undangan();
revoke all on all functions in schema privat from public, anon, authenticated;
