alter table fin.pembayaran add column peran_pembayar text;
alter table fin.pembayaran alter column peran_pembayar set default public.peran_saya()::text;

create function fin.catat_akun_wallet() returns trigger
language plpgsql set search_path='' as $$
begin
  update fin.wallet_akun_diizinkan
    set dipakai_terakhir=greatest(dipakai_terakhir,new.dibuat_pada)
    where id_akun=new.akun_wallet;
  return new;
end $$;
revoke all on function fin.catat_akun_wallet() from public,anon,authenticated;
create trigger catat_akun_wallet after insert on fin.pembayaran
for each row execute function fin.catat_akun_wallet();

create or replace function fin.akun_bayar() returns table(id text,nama text)
language sql stable set search_path='' as $$
  select a.id_akun,a.nama from fin.wallet_akun_diizinkan a where a.diizinkan
  order by a.dipakai_terakhir desc nulls last,a.nama,a.id_akun
$$;

create function public.fin_laporan_pembayaran() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not coalesce(public.peran_saya()::text in ('owner','manager','finance','purchasing'),false) then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  return (select coalesce(jsonb_agg(jsonb_build_object(
    'id',p.id,'nomor',p.nomor,'tanggal',p.tanggal,'supplier',s.nama,
    'faktur',(select coalesce(jsonb_agg(f.nomor order by f.nomor),'[]')
      from fin.pembayaran_faktur l join ck.faktur f on f.id=l.faktur_id where l.pembayaran_id=p.id),
    'metode',p.metode,'akun',coalesce(a.nama,p.akun_wallet),'total',p.total,'peran',p.peran_pembayar,
    'status_wallet',p.status_wallet,'bukti',p.bukti
  ) order by p.tanggal desc,p.nomor desc),'[]')
  from fin.pembayaran p join ck.supplier s on s.id=p.supplier_id
  left join fin.wallet_akun_diizinkan a on a.id_akun=p.akun_wallet);
end $$;
revoke all on function public.fin_laporan_pembayaran() from public,anon;
grant execute on function public.fin_laporan_pembayaran() to authenticated;

create function privat.fin_boleh_baca_bukti_laporan(jalur text) returns boolean
language sql stable security definer set search_path='' as $$
  select coalesce(public.peran_saya()::text='purchasing',false) and exists(
    select from fin.pembayaran where bukti=jalur
  )
$$;
revoke all on function privat.fin_boleh_baca_bukti_laporan(text) from public,anon;
grant execute on function privat.fin_boleh_baca_bukti_laporan(text) to authenticated;
create policy fin_bukti_laporan_baca on storage.objects for select to authenticated
using (bucket_id='fin-bukti-bayar' and privat.fin_boleh_baca_bukti_laporan(name));
