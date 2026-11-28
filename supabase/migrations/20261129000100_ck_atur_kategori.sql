create function ck.pemakai_kategori(kategori uuid) returns bigint
language sql stable set search_path = '' as $$
  select (select count(*) from ck.bahan b where b.kategori_id = kategori)
       + (select count(*) from ck.produk p where p.kategori_id = kategori);
$$;

create function ck.nama_kategori(nilai text) returns text
language plpgsql immutable set search_path = '' as $$
begin
  if nullif(btrim(nilai), '') is null then
    raise exception 'Isi nama kategori.';
  end if;
  if char_length(btrim(nilai)) > 30 then
    raise exception 'Nama kategori maksimal 30 karakter.';
  end if;
  return btrim(nilai);
end $$;

create function public.ck_kategori_daftar(jenis text)
returns table (id uuid, nama text, dipakai bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform ck.periksa_akses();
  return query
    select k.id, k.nama::text, ck.pemakai_kategori(k.id)
    from ck.kategori k where k.jenis = $1::ck.jenis_item order by lower(k.nama), k.id;
end $$;

create function public.ck_kategori_tambah(nama text, jenis text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  hasil uuid;
begin
  perform ck.periksa_akses();
  insert into ck.kategori(nama, jenis) values(ck.nama_kategori($1), $2::ck.jenis_item)
    returning id into hasil;
  return hasil;
exception when unique_violation then
  raise exception 'Nama kategori sudah dipakai.';
end $$;

create function public.ck_kategori_ubah(id uuid, nama text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform ck.periksa_akses();
  update ck.kategori k set nama = ck.nama_kategori($2) where k.id = $1;
  if not found then raise exception 'Kategori tidak ditemukan.'; end if;
exception when unique_violation then
  raise exception 'Nama kategori sudah dipakai.';
end $$;

create function public.ck_kategori_hapus(id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  tipe ck.jenis_item;
  jumlah bigint;
begin
  perform ck.periksa_akses();
  -- Kunci kategori sebelum menghitung agar referensi FK baru tidak masuk saat penghapusan.
  select k.jenis into tipe from ck.kategori k where k.id = $1 for update;
  if not found then raise exception 'Kategori tidak ditemukan.'; end if;
  jumlah := ck.pemakai_kategori($1);
  if jumlah > 0 then
    raise exception 'Dipakai % %. Pindahkan dulu ke kategori lain.', jumlah,
      case when tipe = 'bahan' then 'bahan' else 'produk' end;
  end if;
  delete from ck.kategori k where k.id = $1;
end $$;

revoke all on function ck.pemakai_kategori(uuid), ck.nama_kategori(text) from public, anon, authenticated;
revoke all on function public.ck_kategori_daftar(text), public.ck_kategori_tambah(text, text),
  public.ck_kategori_ubah(uuid, text), public.ck_kategori_hapus(uuid) from public, anon;
grant execute on function public.ck_kategori_daftar(text), public.ck_kategori_tambah(text, text),
  public.ck_kategori_ubah(uuid, text), public.ck_kategori_hapus(uuid) to authenticated;
