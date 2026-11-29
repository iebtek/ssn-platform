create table ck.pembeli (
  id uuid primary key default gen_random_uuid(),
  nama ck.teks not null,
  telepon text not null check (telepon ~ '[^[:space:]]'),
  alamat text,
  kota text,
  keterangan text,
  status ck.status_induk not null default 'aktif',
  dihapus_pada timestamptz
);
create unique index pembeli_nama on ck.pembeli(lower(btrim(nama)));
alter table ck.pembeli enable row level security;
revoke all on ck.pembeli from public, anon, authenticated;

create view public.ck_pembeli with (security_barrier=true) as
select id, nama, telepon, alamat, kota, keterangan, status
from ck.pembeli where public.boleh_buka_ck() and dihapus_pada is null;
revoke all on public.ck_pembeli from public, anon, authenticated;
grant select on public.ck_pembeli to authenticated;

create function public.ck_simpan_pembeli(data jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare hasil uuid;
begin
  perform ck.periksa_akses();
  if coalesce(data->>'telepon','') !~ '[^[:space:]]' then raise exception 'TELEPON_WAJIB'; end if;
  if data->>'id' is null then
    insert into ck.pembeli(nama,telepon,alamat,kota,keterangan,status)
    values(btrim(data->>'nama'),btrim(data->>'telepon'),data->>'alamat',data->>'kota',data->>'keterangan',
      coalesce(data->>'status','aktif')::ck.status_induk) returning id into hasil;
  else
    update ck.pembeli set nama=btrim(data->>'nama'),telepon=btrim(data->>'telepon'),alamat=data->>'alamat',
      kota=data->>'kota',keterangan=data->>'keterangan',status=coalesce(data->>'status',status::text)::ck.status_induk
      where id=(data->>'id')::uuid and dihapus_pada is null returning id into hasil;
    if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  end if;
  return hasil;
exception when unique_violation then raise exception 'Nama pembeli sudah dipakai.';
end $$;

-- Penjualan masih memakai data contoh. Integrasi Penjualan menambahkan cek referensi di sini.
create function public.ck_hapus_pembeli(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
begin
  perform ck.periksa_akses(true);
  update ck.pembeli set dihapus_pada=now() where id=(data->>'id')::uuid and dihapus_pada is null;
  if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
end $$;

revoke all on function public.ck_simpan_pembeli(jsonb),public.ck_hapus_pembeli(jsonb) from public,anon,authenticated;
grant execute on function public.ck_simpan_pembeli(jsonb),public.ck_hapus_pembeli(jsonb) to authenticated;
