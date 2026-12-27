create table outlet.riwayat_supplier (
  id bigint generated always as identity primary key,
  supplier_id uuid not null,
  aksi text not null check (aksi in ('tambah', 'ubah', 'hapus')),
  pelaku uuid not null default auth.uid(),
  peran public.peran not null default public.peran_saya(),
  waktu timestamptz not null default now()
);
alter table outlet.riwayat_supplier enable row level security;
revoke all on outlet.riwayat_supplier from public, anon, authenticated;

create function public.outlet_daftar_supplier() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform hrd.periksa(array['owner', 'manager', 'purchasing', 'finance']::public.peran[]);
  return (
    select jsonb_agg(to_jsonb(s) order by (s.sumber = 'CK') desc, s.nama, s.id)
    from (
      select id::text, 'supplier_luar'::text as sumber, nama::text, kota, telepon, alamat, keterangan,
        status::text, termin_hari, kategori_wallet, kategori_wallet_id, ada_metode_bayar
      from public.ck_supplier
      union all
      select 'CK', 'CK', 'Central Kitchen', null, null, null, null, 'aktif', null, null, null, null
    ) s
  );
end $$;

create function public.outlet_rincian_metode_supplier(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform hrd.periksa(array['owner', 'manager', 'purchasing']::public.peran[]);
  if data->>'supplier' = 'CK' then
    raise exception 'Central Kitchen hanya bisa dilihat.';
  end if;
  if not exists (select 1 from public.ck_supplier where id = (data->>'supplier')::uuid) then
    raise exception 'TIDAK_DITEMUKAN';
  end if;
  return public.ck_rincian_metode_supplier(data);
end $$;

create function public.outlet_simpan_supplier(data jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare k uuid;
begin
  perform hrd.periksa(array['owner', 'manager', 'purchasing']::public.peran[]);
  if data->>'sumber' = 'CK' or data->>'id' = 'CK' then
    raise exception 'Central Kitchen hanya bisa dilihat.';
  end if;
  if data->>'sumber' is distinct from 'supplier_luar' then
    raise exception 'Sumber supplier tidak valid.';
  end if;
  if coalesce(data->>'nama', '') !~ '[^[:space:]]' then
    raise exception 'Nama supplier wajib diisi.';
  end if;
  if data ? 'kategori_wallet' then
    raise exception 'Pilih kategori yang masih tersedia di Wallet.';
  end if;

  k := public.ck_simpan_supplier(data);
  insert into outlet.riwayat_supplier(supplier_id, aksi)
  values (k, case when data->>'id' is null then 'tambah' else 'ubah' end);
  return k;
end $$;

create function public.outlet_hapus_supplier(data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform hrd.periksa(array['owner', 'manager']::public.peran[]);
  if data->>'sumber' = 'CK' or data->>'id' = 'CK' then
    raise exception 'Central Kitchen hanya bisa dilihat.';
  end if;
  if data->>'sumber' is distinct from 'supplier_luar' then
    raise exception 'Sumber supplier tidak valid.';
  end if;

  perform public.ck_hapus_supplier(data);
  insert into outlet.riwayat_supplier(supplier_id, aksi)
  values ((data->>'id')::uuid, 'hapus');
end $$;

revoke all on function public.outlet_daftar_supplier(), public.outlet_rincian_metode_supplier(jsonb),
  public.outlet_simpan_supplier(jsonb), public.outlet_hapus_supplier(jsonb) from public, anon, authenticated, service_role;
grant execute on function public.outlet_daftar_supplier(), public.outlet_rincian_metode_supplier(jsonb),
  public.outlet_simpan_supplier(jsonb), public.outlet_hapus_supplier(jsonb) to authenticated;
