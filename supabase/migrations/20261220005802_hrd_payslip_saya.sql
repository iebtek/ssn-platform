create function public.hrd_p58_slip_saya() returns jsonb
language sql stable security definer set search_path='' as $$
  select coalesce(jsonb_agg(to_jsonb(s)-'karyawan_id' order by s.bulan desc),'[]')
  from hrd.p54_slip_resmi s where hrd.p58_milik(s.karyawan_id)
    and s.versi=hrd.p58_versi_terkini(s.bulan,s.karyawan_id)
$$;
revoke all on function public.hrd_p58_slip_saya() from public,anon,authenticated;
grant execute on function public.hrd_p58_slip_saya() to authenticated;
grant create on schema public to hrd_p58_pembaca;
alter function public.hrd_p58_slip_saya() owner to hrd_p58_pembaca;
revoke create on schema public from hrd_p58_pembaca;
