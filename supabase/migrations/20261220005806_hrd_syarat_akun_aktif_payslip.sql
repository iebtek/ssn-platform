alter policy p58_baca_slip on hrd.p54_slip_resmi using (
  (select public.peran_saya()) in ('owner','manager','hrd')
  or ((select public.peran_saya())='finance'
      or ((select public.peran_saya()) is not null and hrd.p58_milik(karyawan_id)))
    and versi=hrd.p58_versi_terkini(bulan,karyawan_id)
);

create or replace function public.hrd_p58_slip_saya() returns jsonb
language sql stable security definer set search_path='' as $$
  select coalesce(jsonb_agg(to_jsonb(s)-'karyawan_id' order by s.bulan desc),'[]')
  from hrd.p54_slip_resmi s where (select public.peran_saya()) is not null
    and hrd.p58_milik(s.karyawan_id)
    and s.versi=hrd.p58_versi_terkini(s.bulan,s.karyawan_id)
$$;
