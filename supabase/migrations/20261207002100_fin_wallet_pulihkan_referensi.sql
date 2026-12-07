create or replace function public.fin_simpan_pengaturan_wallet(data jsonb) returns void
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
    -- Pulihkan nama yang dicadangkan bila rahasia lama masih ada tanpa referensi.
    if k is null then
      select id into k from vault.secrets where name='ssn-fin-wallet';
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
