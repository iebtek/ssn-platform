-- Ringkasan daftar. Identitas token tetap di pengaturan privat.
create function public.fin_ringkasan_wallet() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  tersambung boolean:=false;
begin
  if not public.fin_boleh_bayar() then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
  if to_regclass('fin.pengaturan_wallet') is not null then
    execute 'select exists(select from fin.pengaturan_wallet where token_id is not null)' into tersambung;
  end if;
  return jsonb_build_object('tersambung',tersambung,
    'menunggu',(select count(*) from fin.pembayaran where status_wallet='belum_tercatat'));
end $$;
revoke all on function public.fin_ringkasan_wallet() from public,anon;
grant execute on function public.fin_ringkasan_wallet() to authenticated;
