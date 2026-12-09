create function public.hrd_boleh_ajukan_kompensasi() returns boolean
language sql stable security definer set search_path='' as $$
  select coalesce(public.peran_saya()='crew',false) and exists (
    select from hrd.karyawan k
    where k.id=hrd.karyawan_komunikasi() and k.jabatan in ('SPV','Wakil SPV')
  )
$$;
revoke all on function public.hrd_boleh_ajukan_kompensasi() from public,anon,authenticated;
grant execute on function public.hrd_boleh_ajukan_kompensasi() to authenticated;
