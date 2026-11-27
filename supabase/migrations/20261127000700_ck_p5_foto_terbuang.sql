insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ck-terbuang-foto', 'ck-terbuang-foto', false, 2097152, array['image/jpeg']);

alter table ck.stok_terbuang add column otomatis_sistem boolean not null default false;
alter table ck.stok_terbuang_baris add column foto_path text;

create or replace view public.ck_stok_terbuang with (security_barrier = true) as
select id, nomor, tanggal, status, otomatis_qc, log_rujukan_id, catatan, dibuat_oleh,
       dibuat_pada, diubah_oleh, diubah_pada, void_oleh, void_pada, alasan_void, otomatis_sistem
from ck.stok_terbuang where public.boleh_buka_ck();

create or replace view public.ck_stok_terbuang_baris with (security_barrier = true) as
select id, terbuang_id, urutan, jenis_item, item_id, satuan, konversi, qty, qty_dasar,
       alasan, catatan, foto_path
from ck.stok_terbuang_baris where public.boleh_buka_ck();

create policy ck_terbuang_foto_baca on storage.objects for select to authenticated
using (bucket_id = 'ck-terbuang-foto' and public.boleh_buka_ck());

create policy ck_terbuang_foto_unggah on storage.objects for insert to authenticated
with check (bucket_id = 'ck-terbuang-foto' and exists (
  select from public.ck_stok_terbuang_baris b join public.ck_stok_terbuang d on d.id = b.terbuang_id
  where d.status = 'Draf' and name = d.id || '/' || b.id || '.jpg'
));

create policy ck_terbuang_foto_ganti on storage.objects for update to authenticated
using (bucket_id = 'ck-terbuang-foto' and exists (
  select from public.ck_stok_terbuang_baris b join public.ck_stok_terbuang d on d.id = b.terbuang_id
  where d.status = 'Draf' and name = d.id || '/' || b.id || '.jpg'
))
with check (bucket_id = 'ck-terbuang-foto' and exists (
  select from public.ck_stok_terbuang_baris b join public.ck_stok_terbuang d on d.id = b.terbuang_id
  where d.status = 'Draf' and name = d.id || '/' || b.id || '.jpg'
));

create policy ck_terbuang_foto_hapus on storage.objects for delete to authenticated
using (bucket_id = 'ck-terbuang-foto' and public.boleh_buka_ck() and not exists (
  select from public.ck_stok_terbuang_baris b
  where name = b.terbuang_id || '/' || b.id || '.jpg'
));

-- Hanya penyesuaian internal dapat memasukkan barang yang sudah dihapus.
create function ck.tandai_terbuang_otomatis() returns trigger
language plpgsql set search_path = '' as $$
begin
  update ck.stok_terbuang set otomatis_sistem = true
  where id = new.terbuang_id and status = 'Tersimpan' and new.jenis_item = 'bahan'
    and exists (select from ck.bahan where id = new.item_id and dihapus_pada is not null);
  return null;
end
$$;
revoke all on function ck.tandai_terbuang_otomatis() from public, anon, authenticated;
create trigger tandai_terbuang_otomatis after insert on ck.stok_terbuang_baris
for each row execute function ck.tandai_terbuang_otomatis();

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

  return hasil;
end
$$;
