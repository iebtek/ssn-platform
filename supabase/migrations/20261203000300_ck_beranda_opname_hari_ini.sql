-- Beranda tetap satu permintaan dan memakai tanggal yang sama dengan sumber Opname hari ini.
alter function public.ck_beranda(jsonb) set schema ck;
revoke all on function ck.ck_beranda(jsonb) from public, anon, authenticated;

create function public.ck_beranda(data jsonb default '{}'::jsonb) returns jsonb
language sql stable security definer set search_path='' as $$
  select beranda || jsonb_build_object('opname',public.ck_opname_hari_ini((beranda->>'hari')::date))
  from ck.ck_beranda(data) beranda
$$;

revoke all on function public.ck_beranda(jsonb) from public, anon, authenticated;
grant execute on function public.ck_beranda(jsonb) to authenticated;
