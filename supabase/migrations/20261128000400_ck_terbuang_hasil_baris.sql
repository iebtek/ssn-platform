-- Identitas baris dihasilkan bersama transaksi agar unggah foto dapat dimulai langsung.
create or replace function public.ck_simpan_terbuang(data jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  dokumen uuid := nullif(data->>'id', '')::uuid;
  draf boolean := coalesce((data->>'draf')::boolean, false);
  status_lama text;
  hasil jsonb;
  foto_lama jsonb;
  nama_tanpa_foto text;
begin
  perform ck.periksa_akses();
  if dokumen is not null then
    select status into status_lama from ck.stok_terbuang where id = dokumen for update;
    if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
    if status_lama <> 'Draf' then raise exception 'DOKUMEN_TERKUNCI'; end if;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'jenis_item', b.jenis_item,
    'item_id', b.item_id, 'foto_path', o.name)), '[]'::jsonb) into foto_lama
  from ck.stok_terbuang_baris b
  left join storage.objects o
    on o.bucket_id = 'ck-terbuang-foto' and o.name = dokumen || '/' || b.id || '.jpg'
  where b.terbuang_id = dokumen;

  if not draf and jsonb_typeof(data->'baris') = 'array' then
    select string_agg(coalesce(bahan.nama, produk.nama, barang.id::text), ', ' order by x.urutan)
    into nama_tanpa_foto
    from jsonb_array_elements(data->'baris') with ordinality x(baris, urutan)
    cross join lateral (select
      coalesce(x.baris->>'item_id', x.baris->>'bahan_id')::uuid as id,
      coalesce(x.baris->>'jenis_item', 'bahan')::ck.jenis_item as jenis) barang
    left join ck.bahan bahan on barang.jenis = 'bahan' and bahan.id = barang.id
    left join ck.produk produk on barang.jenis = 'produk' and produk.id = barang.id
    where not exists (
      select from jsonb_to_recordset(foto_lama) f(jenis_item ck.jenis_item, item_id uuid, foto_path text)
      where f.jenis_item = barang.jenis and f.item_id = barang.id and f.foto_path is not null
    );
    if nama_tanpa_foto is not null then
      raise exception using message = 'FOTO_TERBUANG_WAJIB', detail = nama_tanpa_foto;
    end if;
  end if;

  hasil := ck.dokumen('ST', data, false);
  dokumen := (hasil->>'id')::uuid;

  update ck.stok_terbuang_baris b set id = lama.id, foto_path = lama.foto_path
  from jsonb_to_recordset(foto_lama) lama(id uuid, jenis_item ck.jenis_item, item_id uuid, foto_path text)
  where b.terbuang_id = dokumen and b.jenis_item = lama.jenis_item and b.item_id = lama.item_id;

  return hasil || jsonb_build_object('baris', coalesce((
    select jsonb_agg(jsonb_build_object('id', b.id, 'item_id', b.item_id) order by b.urutan)
    from ck.stok_terbuang_baris b
    where b.terbuang_id = dokumen
  ), '[]'::jsonb));
end
$$;
