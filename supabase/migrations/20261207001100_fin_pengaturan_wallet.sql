create schema if not exists fin;
-- Database baru dari template0 belum punya skema bawaan Supabase.
create schema if not exists vault;
create extension if not exists supabase_vault with schema vault;

create table fin.pengaturan_wallet (
  tunggal boolean primary key default true check (tunggal),
  token_id uuid references vault.secrets(id),
  terputus_pada timestamptz
);
insert into fin.pengaturan_wallet default values;
create table fin.wallet_akun_diizinkan (
  id_akun text primary key,
  nama text not null,
  diizinkan boolean not null default false,
  dipakai_terakhir timestamptz
);
-- Contoh sebelum integrasi P14c-3. ID contoh mengikuti kontrak dialog Bayar.
insert into fin.wallet_akun_diizinkan(id_akun,nama,diizinkan) values
  ('contoh-kasir','Kasir',true),('contoh-b','Akun B',true),('contoh-c','Akun C',true);
alter table fin.pengaturan_wallet enable row level security;
alter table fin.wallet_akun_diizinkan enable row level security;
revoke all on fin.pengaturan_wallet,fin.wallet_akun_diizinkan from public,anon,authenticated,service_role;

create function fin.periksa_owner() returns void
language plpgsql stable set search_path='' as $$
begin
  if public.peran_saya() is distinct from 'owner' then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
end $$;
revoke all on function fin.periksa_owner() from public,anon,authenticated;

create function public.fin_pengaturan_wallet() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform fin.periksa_owner();
  return (select jsonb_build_object(
    'status',case when p.terputus_pada is not null then 'terputus'
      when p.token_id is not null then 'tersambung' else 'belum' end,
    'ada_token',p.token_id is not null,'terputus_pada',p.terputus_pada,
    'akun',(select coalesce(jsonb_agg(jsonb_build_object('id',a.id_akun,'nama',a.nama,'diizinkan',a.diizinkan)
      order by a.diizinkan desc,a.nama),'[]') from fin.wallet_akun_diizinkan a)
  ) from fin.pengaturan_wallet p);
end $$;

create function public.fin_simpan_pengaturan_wallet(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  aksi text:=data->>'aksi';
  k uuid;
begin
  perform fin.periksa_owner();
  select token_id into strict k from fin.pengaturan_wallet where tunggal for update;
  if aksi='putuskan' then
    update fin.pengaturan_wallet set token_id=null,terputus_pada=coalesce(terputus_pada,now()) where tunggal;
    delete from vault.secrets where id=k;
    return;
  end if;
  if aksi is distinct from 'simpan' or jsonb_typeof(data->'akun') is distinct from 'array' then
    raise exception 'Pengaturan Wallet tidak valid.';
  end if;
  if exists(select from jsonb_array_elements_text(data->'akun') x(id)
    where not exists(select from fin.wallet_akun_diizinkan a where a.id_akun=x.id)) then
    raise exception 'Akun Wallet tidak dikenal.';
  end if;
  if data ? 'token' then
    if coalesce(length(btrim(data->>'token')),0) not between 1 and 4096 then
      raise exception 'Token Wallet belum valid.';
    end if;
    if k is null then
      k:=vault.create_secret(btrim(data->>'token'),'ssn-fin-wallet','Token Wallet untuk pembayaran supplier');
    else
      perform vault.update_secret(k,btrim(data->>'token'));
    end if;
    update fin.pengaturan_wallet set token_id=k,terputus_pada=null where tunggal;
  end if;
  update fin.wallet_akun_diizinkan a set diizinkan=(data->'akun' ? a.id_akun);
end $$;

revoke all on function public.fin_pengaturan_wallet(),public.fin_simpan_pengaturan_wallet(jsonb)
from public,anon,authenticated;
grant execute on function public.fin_pengaturan_wallet(),public.fin_simpan_pengaturan_wallet(jsonb) to authenticated;
