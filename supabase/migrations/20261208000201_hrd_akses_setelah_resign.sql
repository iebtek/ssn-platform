create function hrd.akun_belum_keluar(uid uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select not exists(select from hrd.karyawan k where k.akun_id=uid
    and k.tanggal_keluar<(now() at time zone 'Asia/Jakarta')::date)
$$;
revoke all on function hrd.akun_belum_keluar(uuid) from public,anon,authenticated;

create or replace function public.peran_saya() returns public.peran
language sql stable security definer set search_path='' as $$
  select u.peran from public.profil p join public.undangan u on u.id=p.undangan_id
    join auth.users a on a.id=p.id and lower(a.email)=u.alamat
  where p.id=(select auth.uid()) and u.aktif
    and hrd.akun_belum_keluar(p.id) and (u.peran<>'crew' or hrd.crew_aktif(p.id))
$$;

create or replace function public.periksa_token(event jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare uid uuid := (event->>'user_id')::uuid;
begin
  if hrd.pendaftar(uid) or exists (
    select from public.profil p join public.undangan u on u.id=p.undangan_id
      join auth.users a on a.id=p.id and lower(a.email)=u.alamat
    where p.id=uid and u.aktif and hrd.akun_belum_keluar(uid) and (u.peran<>'crew' or hrd.crew_aktif(uid))
  ) then return jsonb_build_object('claims',event->'claims'); end if;
  return '{"error":{"http_code":403,"message":"AKSES_DICABUT"}}'::jsonb;
end
$$;
