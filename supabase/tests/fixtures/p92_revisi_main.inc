-- Revisi P58 baseline e6853424. Dipasang hanya dalam transaksi tes lalu di-rollback.
create or replace function public.hrd_p58_revisi(p_bulan date,p_tanda text,p_isi jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare orang record;
begin
  perform hrd.p48_kunci_periode(p_bulan);
  if exists(select from hrd.p54_periode_tutup where bulan=p_bulan)
    or p_tanda is distinct from hrd.p57_tanda_gaji(p_bulan) then return null; end if;
  for orang in select key,value from jsonb_each(p_isi) loop
    perform hrd.p58_terbit(p_bulan,orang.key,orang.value,true);
  end loop;
  return hrd.p54_overlay(p_bulan)->'slip';
end $$;
