-- P146 bagian Produk: Kategori, Satuan, Master Resep, Produk Ekstra, Produk Utama, Produk Paket,
-- harga 6 saluran, Pilih Outlet (Semua vs Sebagian), versi berlaku/draf/terjadwal WIB, riwayat hanya-tambah,
-- dan bucket privat outlet-produk.
-- Rentang nomor migrasi milik Produk: 20261227020000 - 20261227029999.
-- Tidak menyentuh skema ck.*, hrd.outlet, jam kerja, titik lokasi, maupun hrd.wallet_outlet.

create schema if not exists outlet;
revoke all on schema outlet from public, anon, authenticated;
alter default privileges in schema outlet revoke execute on functions from public;

-- ============================================================
-- 1. Tabel master kategori dan satuan khusus Produk/Master Resep
-- ============================================================
create table outlet.kategori_produk (
  id uuid primary key default gen_random_uuid(),
  nama text not null check (length(btrim(nama)) between 1 and 30),
  dibuat_oleh uuid references auth.users,
  dibuat_pada timestamptz not null default now(),
  diubah_pada timestamptz not null default now()
);
create unique index outlet_kategori_produk_nama on outlet.kategori_produk (lower(btrim(nama)));

create table outlet.satuan_produk (
  id uuid primary key default gen_random_uuid(),
  nama text not null check (length(btrim(nama)) between 1 and 30),
  dibuat_oleh uuid references auth.users,
  dibuat_pada timestamptz not null default now(),
  diubah_pada timestamptz not null default now()
);
create unique index outlet_satuan_produk_nama on outlet.satuan_produk (lower(btrim(nama)));

-- ============================================================
-- 2. Master Resep (terpisah versi berlaku, draf, dan terjadwal)
-- ============================================================
create table outlet.master_resep (
  id uuid primary key default gen_random_uuid(),
  status text not null default 'nonaktif' check (status in ('aktif', 'nonaktif')),
  kode_berlaku text not null check (btrim(kode_berlaku) <> ''),
  nama_berlaku text not null check (btrim(nama_berlaku) <> ''),
  berlaku_versi_id uuid,
  draf_versi_id uuid,
  jadwal_waktu timestamp,
  jadwal_versi_id uuid,
  jadwal_gagal text,
  dihapus_pada timestamptz,
  dibuat_oleh uuid references auth.users,
  dibuat_pada timestamptz not null default now(),
  diubah_pada timestamptz not null default now()
);
create unique index outlet_master_resep_kode_aktif on outlet.master_resep (lower(btrim(kode_berlaku))) where dihapus_pada is null;
create unique index outlet_master_resep_nama_aktif on outlet.master_resep (lower(btrim(nama_berlaku))) where dihapus_pada is null;

create table outlet.master_resep_versi (
  id uuid primary key default gen_random_uuid(),
  master_resep_id uuid not null references outlet.master_resep on delete cascade,
  nomor integer not null check (nomor > 0),
  kode text not null check (btrim(kode) <> ''),
  nama text not null check (btrim(nama) <> ''),
  hasil_jumlah numeric not null check (hasil_jumlah > 0),
  satuan_id uuid references outlet.satuan_produk on delete restrict,
  dibuat_oleh uuid references auth.users,
  dibuat_pada timestamptz not null default now(),
  unique (master_resep_id, nomor)
);

-- ============================================================
-- 3. Produk Ekstra (kelompok bebas + pilihan Buat baru / Inventori)
-- ============================================================
create table outlet.produk_ekstra (
  id uuid primary key default gen_random_uuid(),
  status text not null default 'nonaktif' check (status in ('aktif', 'nonaktif')),
  nama_berlaku text not null check (btrim(nama_berlaku) <> ''),
  berlaku_versi_id uuid,
  draf_versi_id uuid,
  jadwal_waktu timestamp,
  jadwal_versi_id uuid,
  jadwal_gagal text,
  dihapus_pada timestamptz,
  dibuat_oleh uuid references auth.users,
  dibuat_pada timestamptz not null default now(),
  diubah_pada timestamptz not null default now()
);
create unique index outlet_produk_ekstra_nama_aktif on outlet.produk_ekstra (lower(btrim(nama_berlaku))) where dihapus_pada is null;

create table outlet.produk_ekstra_versi (
  id uuid primary key default gen_random_uuid(),
  ekstra_id uuid not null references outlet.produk_ekstra on delete cascade,
  nomor integer not null check (nomor > 0),
  nama text not null check (btrim(nama) <> ''),
  wajib boolean not null default false,
  beberapa boolean not null default false,
  jual_semua boolean not null default true,
  outlet_ids text[] not null default '{}',
  dibuat_oleh uuid references auth.users,
  dibuat_pada timestamptz not null default now(),
  unique (ekstra_id, nomor),
  check (jual_semua or cardinality(outlet_ids) >= 1)
);

create table outlet.produk_ekstra_pilihan (
  id uuid primary key default gen_random_uuid(),
  versi_id uuid not null references outlet.produk_ekstra_versi on delete cascade,
  kunci uuid not null default gen_random_uuid(),
  urutan integer not null check (urutan > 0),
  nama text not null check (btrim(nama) <> ''),
  tipe text not null default 'baru' check (tipe in ('baru', 'inventori')),
  harga_kasir numeric check (harga_kasir is null or harga_kasir >= 0),
  harga_grabfood numeric check (harga_grabfood is null or harga_grabfood >= 0),
  harga_gofood numeric check (harga_gofood is null or harga_gofood >= 0),
  harga_shopeefood numeric check (harga_shopeefood is null or harga_shopeefood >= 0),
  harga_qpon numeric check (harga_qpon is null or harga_qpon >= 0),
  harga_tiktok numeric check (harga_tiktok is null or harga_tiktok >= 0),
  unique (versi_id, urutan)
);

-- ============================================================
-- 4. Produk Utama (tanpa varian)
-- ============================================================
create table outlet.produk_utama (
  id uuid primary key default gen_random_uuid(),
  tampil boolean not null default false,
  terjual boolean not null default false,
  sku_berlaku text not null check (btrim(sku_berlaku) <> ''),
  nama_berlaku text not null check (btrim(nama_berlaku) <> ''),
  berlaku_versi_id uuid,
  draf_versi_id uuid,
  jadwal_waktu timestamp,
  jadwal_versi_id uuid,
  jadwal_gagal text,
  dihapus_pada timestamptz,
  dibuat_oleh uuid references auth.users,
  dibuat_pada timestamptz not null default now(),
  diubah_pada timestamptz not null default now()
);
create unique index outlet_produk_utama_sku_aktif on outlet.produk_utama (lower(btrim(sku_berlaku))) where dihapus_pada is null;
create unique index outlet_produk_utama_nama_aktif on outlet.produk_utama (lower(btrim(nama_berlaku))) where dihapus_pada is null;

create table outlet.produk_utama_versi (
  id uuid primary key default gen_random_uuid(),
  produk_id uuid not null references outlet.produk_utama on delete cascade,
  nomor integer not null check (nomor > 0),
  sku text not null check (btrim(sku) <> ''),
  nama text not null check (btrim(nama) <> ''),
  deskripsi text not null default '',
  foto_path text,
  kategori_id uuid references outlet.kategori_produk on delete restrict,
  satuan_id uuid references outlet.satuan_produk on delete restrict,
  harga_kasir numeric check (harga_kasir is null or harga_kasir >= 0),
  harga_grabfood numeric check (harga_grabfood is null or harga_grabfood >= 0),
  harga_gofood numeric check (harga_gofood is null or harga_gofood >= 0),
  harga_shopeefood numeric check (harga_shopeefood is null or harga_shopeefood >= 0),
  harga_qpon numeric check (harga_qpon is null or harga_qpon >= 0),
  harga_tiktok numeric check (harga_tiktok is null or harga_tiktok >= 0),
  favorit boolean not null default false,
  jual_semua boolean not null default true,
  outlet_ids text[] not null default '{}',
  ekstra_ids uuid[] not null default '{}',
  dibuat_oleh uuid references auth.users,
  dibuat_pada timestamptz not null default now(),
  unique (produk_id, nomor),
  check (jual_semua or cardinality(outlet_ids) >= 1)
);

-- ============================================================
-- 5. Produk Paket
-- ============================================================
create table outlet.produk_paket (
  id uuid primary key default gen_random_uuid(),
  tampil boolean not null default false,
  terjual boolean not null default false,
  sku_berlaku text not null check (btrim(sku_berlaku) <> ''),
  nama_berlaku text not null check (btrim(nama_berlaku) <> ''),
  berlaku_versi_id uuid,
  draf_versi_id uuid,
  jadwal_waktu timestamp,
  jadwal_versi_id uuid,
  jadwal_gagal text,
  dihapus_pada timestamptz,
  dibuat_oleh uuid references auth.users,
  dibuat_pada timestamptz not null default now(),
  diubah_pada timestamptz not null default now()
);
create unique index outlet_produk_paket_sku_aktif on outlet.produk_paket (lower(btrim(sku_berlaku))) where dihapus_pada is null;
create unique index outlet_produk_paket_nama_aktif on outlet.produk_paket (lower(btrim(nama_berlaku))) where dihapus_pada is null;

create table outlet.produk_paket_versi (
  id uuid primary key default gen_random_uuid(),
  paket_id uuid not null references outlet.produk_paket on delete cascade,
  nomor integer not null check (nomor > 0),
  sku text not null check (btrim(sku) <> ''),
  nama text not null check (btrim(nama) <> ''),
  deskripsi text not null default '',
  foto_path text,
  kategori_id uuid references outlet.kategori_produk on delete restrict,
  harga_kasir numeric check (harga_kasir is null or harga_kasir >= 0),
  harga_grabfood numeric check (harga_grabfood is null or harga_grabfood >= 0),
  harga_gofood numeric check (harga_gofood is null or harga_gofood >= 0),
  harga_shopeefood numeric check (harga_shopeefood is null or harga_shopeefood >= 0),
  harga_qpon numeric check (harga_qpon is null or harga_qpon >= 0),
  harga_tiktok numeric check (harga_tiktok is null or harga_tiktok >= 0),
  favorit boolean not null default false,
  jual_semua boolean not null default true,
  outlet_ids text[] not null default '{}',
  dibuat_oleh uuid references auth.users,
  dibuat_pada timestamptz not null default now(),
  unique (paket_id, nomor),
  check (jual_semua or cardinality(outlet_ids) >= 1)
);

create table outlet.produk_paket_isi (
  id uuid primary key default gen_random_uuid(),
  versi_id uuid not null references outlet.produk_paket_versi on delete cascade,
  urutan integer not null check (urutan > 0),
  produk_utama_id uuid not null references outlet.produk_utama on delete restrict,
  jumlah integer not null check (jumlah >= 1),
  unique (versi_id, urutan),
  unique (versi_id, produk_utama_id)
);

-- ============================================================
-- 6. Baris Resep bersama (siap disambung FK ke outlet.bahan & outlet.bahan_satuan pasca 1b)
-- ============================================================
create table outlet.resep_baris (
  id uuid primary key default gen_random_uuid(),
  pemilik_tipe text not null check (pemilik_tipe in ('master_resep', 'produk_utama', 'ekstra_pilihan')),
  pemilik_versi_id uuid not null,
  pilihan_id uuid references outlet.produk_ekstra_pilihan on delete cascade,
  urutan integer not null check (urutan > 0),
  ref_tipe text not null check (ref_tipe in ('master_resep', 'bahan')),
  master_resep_id uuid references outlet.master_resep on delete restrict,
  bahan_id uuid,
  bahan_satuan_id uuid,
  jumlah numeric not null check (jumlah > 0),
  catatan text,
  check (not (pemilik_tipe = 'master_resep' and ref_tipe = 'master_resep')),
  check (
    (ref_tipe = 'master_resep' and master_resep_id is not null and bahan_id is null)
    or (ref_tipe = 'bahan' and bahan_id is not null and master_resep_id is null)
  ),
  check (
    (pemilik_tipe = 'ekstra_pilihan' and pilihan_id is not null)
    or (pemilik_tipe <> 'ekstra_pilihan' and pilihan_id is null)
  )
);
create index outlet_resep_baris_pemilik on outlet.resep_baris (pemilik_tipe, pemilik_versi_id, urutan);
create index outlet_resep_baris_master on outlet.resep_baris (master_resep_id) where master_resep_id is not null;
create index outlet_resep_baris_bahan on outlet.resep_baris (bahan_id) where bahan_id is not null;

-- ============================================================
-- 7. Riwayat perubahan hanya-tambah (append-only)
-- ============================================================
create table outlet.produk_riwayat (
  id bigserial primary key,
  entitas_tipe text not null check (entitas_tipe in ('master_resep', 'ekstra', 'utama', 'paket', 'kategori', 'satuan')),
  entitas_id uuid not null,
  waktu timestamptz not null default now(),
  pelaku_id uuid,
  pelaku text not null,
  pelaku_peran text,
  aksi text not null,
  perubahan jsonb not null default '[]'::jsonb
);
create index outlet_produk_riwayat_entitas on outlet.produk_riwayat (entitas_tipe, entitas_id, id desc);

create function outlet.tolak_ubah_riwayat_produk() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'RIWAYAT_PRODUK_HANYA_TAMBAH';
end $$;

create trigger produk_riwayat_tolak_ubah
before update or delete on outlet.produk_riwayat
for each row execute function outlet.tolak_ubah_riwayat_produk();

create trigger produk_riwayat_tolak_truncate
before truncate on outlet.produk_riwayat
for each statement execute function outlet.tolak_ubah_riwayat_produk();

-- ============================================================
-- 8. RLS dan pencabutan hak langsung untuk seluruh tabel outlet produk
-- ============================================================
do $$
declare
  t text;
begin
  foreach t in array array[
    'kategori_produk',
    'satuan_produk',
    'master_resep',
    'master_resep_versi',
    'produk_ekstra',
    'produk_ekstra_versi',
    'produk_ekstra_pilihan',
    'produk_utama',
    'produk_utama_versi',
    'produk_paket',
    'produk_paket_versi',
    'produk_paket_isi',
    'resep_baris',
    'produk_riwayat'
  ] loop
    execute format('alter table outlet.%I enable row level security', t);
    execute format('revoke all on table outlet.%I from public, anon, authenticated', t);
  end loop;
end $$;

-- ============================================================
-- 9. Bucket foto produk privat
-- ============================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('outlet-produk', 'outlet-produk', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy outlet_produk_foto_baca on storage.objects for select to authenticated
using (
  bucket_id = 'outlet-produk'
  and public.peran_saya() in ('owner', 'manager', 'purchasing')
);

create policy outlet_produk_foto_unggah on storage.objects for insert to authenticated
with check (
  bucket_id = 'outlet-produk'
  and public.peran_saya() in ('owner', 'manager')
  and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$'
  and split_part(name, '/', 1) = auth.uid()::text
);

create policy outlet_produk_foto_hapus on storage.objects for delete to authenticated
using (
  bucket_id = 'outlet-produk'
  and public.peran_saya() in ('owner', 'manager')
  and split_part(name, '/', 1) = auth.uid()::text
);

-- ============================================================
-- 10. Helper privat (hak akses, outlet layak, riwayat, harga, kode otomatis)
-- ============================================================
create function outlet.bahan_terhubung() returns boolean
language sql stable set search_path = '' as $$
  select pg_catalog.to_regclass('outlet.bahan') is not null
     and pg_catalog.to_regclass('outlet.bahan_outlet') is not null
$$;

create function outlet.periksa_baca_produk() returns void
language plpgsql stable set search_path = '' as $$
begin
  perform hrd.periksa(array['owner', 'manager', 'purchasing']::public.peran[]);
end $$;

create function outlet.periksa_tulis_produk() returns void
language plpgsql stable set search_path = '' as $$
begin
  perform hrd.periksa(array['owner', 'manager']::public.peran[]);
end $$;

create function outlet.nama_pelaku_produk() returns text
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select nullif(btrim(k.nama_lengkap), '') from hrd.karyawan k where k.akun_id = (select auth.uid()) limit 1),
    case public.peran_saya()
      when 'owner' then 'Owner'
      when 'manager' then 'Manager'
      when 'purchasing' then 'Purchasing'
      else 'Sistem'
    end
  )
$$;

create function outlet.catat_riwayat_produk(
  p_tipe text,
  p_id uuid,
  p_aksi text,
  p_perubahan jsonb,
  p_sistem boolean default false
) returns void
language sql security definer set search_path = '' as $$
  insert into outlet.produk_riwayat (entitas_tipe, entitas_id, pelaku_id, pelaku, pelaku_peran, aksi, perubahan)
  values (
    p_tipe,
    p_id,
    case when p_sistem then null else (select auth.uid()) end,
    case when p_sistem then 'Sistem (jadwal)' else outlet.nama_pelaku_produk() end,
    case when p_sistem then 'sistem' else public.peran_saya()::text end,
    p_aksi,
    coalesce(p_perubahan, '[]'::jsonb)
  )
$$;

create function outlet.produk_outlet_layak() returns table(id text, nama text, status text)
language sql stable security definer set search_path = '' as $$
  select o.id, o.nama, (hrd.outlet_snapshot(o)->>'status')::text as status
  from hrd.outlet o
  where o.id not in ('00', 'HO')
    and (hrd.outlet_snapshot(o)->>'status') in ('Buka', 'Belum lengkap')
  order by o.id
$$;

create function outlet.sekarang_wib() returns timestamp
language sql stable set search_path = '' as $$
  select (now() at time zone 'Asia/Jakarta')::timestamp
$$;

create function outlet.format_waktu_wib(p_waktu timestamp) returns text
language sql immutable set search_path = '' as $$
  select case
    when p_waktu is null then '—'
    else extract(day from p_waktu)::int::text || ' ' ||
      (array['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'])[extract(month from p_waktu)::int] || ' ' ||
      extract(year from p_waktu)::int::text || ', ' ||
      to_char(p_waktu, 'HH24.MI') || ' WIB'
  end
$$;

create function outlet.parse_harga(p_val jsonb) returns numeric
language plpgsql immutable set search_path = '' as $$
declare
  v_txt text;
  v_num numeric;
begin
  if p_val is null or jsonb_typeof(p_val) = 'null' then
    return null;
  end if;
  v_txt := btrim(p_val #>> '{}');
  if v_txt = '' then
    return null;
  end if;
  v_num := v_txt::numeric;
  if v_num < 0 then
    raise exception 'Harga tidak boleh negatif.';
  end if;
  return v_num;
exception when invalid_text_representation then
  raise exception 'Format harga tidak valid.';
end $$;

create function outlet.teks_outlet(p_semua boolean, p_ids text[]) returns text
language sql stable set search_path = '' as $$
  select case
    when p_semua then 'Semua'
    when coalesce(cardinality(p_ids), 0) = 0 then 'Belum ada outlet'
    else coalesce((
      select string_agg(x.id, ', ' order by x.id)
      from unnest(p_ids) as x(id)
    ), 'Belum ada outlet')
  end
$$;

create function outlet.kode_berikutnya(p_awalan text, p_tipe text) returns text
language plpgsql stable set search_path = '' as $$
declare
  v_n integer := 1;
  v_kode text;
  v_terpakai boolean;
begin
  loop
    v_kode := p_awalan || '-' || lpad(v_n::text, 3, '0');
    if p_tipe = 'master_resep' then
      select exists (
        select 1 from outlet.master_resep r
        left join outlet.master_resep_versi v on v.master_resep_id = r.id
          and v.id in (r.berlaku_versi_id, r.draf_versi_id, r.jadwal_versi_id)
        where r.dihapus_pada is null and lower(btrim(coalesce(v.kode, r.kode_berlaku))) = lower(v_kode)
      ) into v_terpakai;
    elsif p_tipe = 'utama' then
      select exists (
        select 1 from outlet.produk_utama p
        left join outlet.produk_utama_versi v on v.produk_id = p.id
          and v.id in (p.berlaku_versi_id, p.draf_versi_id, p.jadwal_versi_id)
        where p.dihapus_pada is null and lower(btrim(coalesce(v.sku, p.sku_berlaku))) = lower(v_kode)
      ) or exists (
        select 1 from outlet.produk_paket pk
        left join outlet.produk_paket_versi pv on pv.paket_id = pk.id
          and pv.id in (pk.berlaku_versi_id, pk.draf_versi_id, pk.jadwal_versi_id)
        where pk.dihapus_pada is null and lower(btrim(coalesce(pv.sku, pk.sku_berlaku))) = lower(v_kode)
      ) into v_terpakai;
    else
      select exists (
        select 1 from outlet.produk_paket pk
        left join outlet.produk_paket_versi pv on pv.paket_id = pk.id
          and pv.id in (pk.berlaku_versi_id, pk.draf_versi_id, pk.jadwal_versi_id)
        where pk.dihapus_pada is null and lower(btrim(coalesce(pv.sku, pk.sku_berlaku))) = lower(v_kode)
      ) or exists (
        select 1 from outlet.produk_utama p
        left join outlet.produk_utama_versi v on v.produk_id = p.id
          and v.id in (p.berlaku_versi_id, p.draf_versi_id, p.jadwal_versi_id)
        where p.dihapus_pada is null and lower(btrim(coalesce(v.sku, p.sku_berlaku))) = lower(v_kode)
      ) into v_terpakai;
    end if;
    exit when not v_terpakai;
    v_n := v_n + 1;
  end loop;
  return v_kode;
end $$;

-- ============================================================
-- 11. Validasi US-9 (Pilih Outlet, Ekstra wajib, isi Paket, dan cek bahan saat 1b tersambung)
-- ============================================================
create function outlet.validasi_daftar_outlet(p_semua boolean, p_ids text[]) returns text[]
language plpgsql stable security definer set search_path = '' as $$
declare
  v_bersih text[];
begin
  if p_semua then
    return '{}'::text[];
  end if;
  select coalesce(array_agg(distinct btrim(x) order by btrim(x)), '{}'::text[])
  into v_bersih
  from unnest(coalesce(p_ids, '{}'::text[])) as x
  where exists (select 1 from outlet.produk_outlet_layak() o where o.id = btrim(x));

  if cardinality(v_bersih) = 0 then
    raise exception 'Pilih minimal satu outlet.';
  end if;

  return v_bersih;
end $$;

create function outlet.cakupan_kurang(
  p_pemakai_semua boolean,
  p_pemakai_ids text[],
  p_penyedia_semua boolean,
  p_penyedia_ids text[]
) returns text
language plpgsql stable security definer set search_path = '' as $$
declare
  v_kurang text;
begin
  if p_penyedia_semua then
    return null;
  end if;
  if p_pemakai_semua then
    return 'diatur Semua Outlet (termasuk outlet baru)';
  end if;
  select string_agg(x.id, ', ' order by x.id) into v_kurang
  from outlet.produk_outlet_layak() x
  where x.id = any(p_pemakai_ids)
    and not (x.id = any(coalesce(p_penyedia_ids, '{}'::text[])));
  return v_kurang;
end $$;

create function outlet.validasi_outlet_pemakai_paket(p_produk_id uuid, p_semua boolean, p_ids text[]) returns void
language plpgsql stable security definer set search_path = '' as $$
declare
  v_masalah text;
begin
  select string_agg(distinct label, ', ' order by label) into v_masalah
  from (
    select format('%s (%s)', pv.nama, kurang.outlet) as label
    from outlet.produk_paket pk
    join outlet.produk_paket_versi pv on pv.paket_id = pk.id
      and pv.id in (pk.berlaku_versi_id, pk.draf_versi_id, pk.jadwal_versi_id)
    join outlet.produk_paket_isi pi on pi.versi_id = pv.id and pi.produk_utama_id = p_produk_id
    cross join lateral (select outlet.cakupan_kurang(pv.jual_semua, pv.outlet_ids, p_semua, p_ids) as outlet) kurang
    where pk.dihapus_pada is null and kurang.outlet is not null
  ) pemakai;

  if v_masalah is not null then
    raise exception 'Outlet masih dipakai paket: %. Bereskan dulu di Produk Paket.', v_masalah;
  end if;
end $$;

create function outlet.validasi_us9_utama_versi(p_produk_id uuid, p_versi_id uuid, p_wajib_resep boolean default false) returns void
language plpgsql stable security definer set search_path = '' as $$
declare
  v outlet.produk_utama_versi;
  r_ekstra record;
  v_kurang text;
  v_jml_resep integer;
  v_daftar_masalah text;
begin
  select * into v from outlet.produk_utama_versi where id = p_versi_id;
  if v.id is null then
    raise exception 'Versi produk utama tidak ditemukan.';
  end if;

  perform outlet.validasi_daftar_outlet(v.jual_semua, v.outlet_ids);

  -- Saat sambungan bahan 1b aktif, produk yang ditampilkan wajib punya resep dasar.
  if p_wajib_resep and outlet.bahan_terhubung() then
    select count(*) into v_jml_resep
    from outlet.resep_baris b
    where b.pemilik_tipe = 'produk_utama' and b.pemilik_versi_id = v.id;
    if v_jml_resep = 0 then
      raise exception 'Tambahkan bahan atau master resep sebelum menampilkan produk di menu.';
    end if;
  end if;

  -- Cek ekstra wajib yang dipasang: wajib mencakup seluruh outlet produk (termasuk Semua).
  v_daftar_masalah := '';
  for r_ekstra in
    select e.id, ev.nama, ev.wajib, ev.jual_semua, ev.outlet_ids
    from outlet.produk_ekstra e
    join outlet.produk_ekstra_versi ev on ev.id = coalesce(e.berlaku_versi_id, e.draf_versi_id, e.jadwal_versi_id)
    where e.dihapus_pada is null and e.id = any(coalesce(v.ekstra_ids, '{}'::uuid[])) and ev.wajib
      and (e.status = 'aktif' or e.jadwal_versi_id is not null)
  loop
    v_kurang := outlet.cakupan_kurang(v.jual_semua, v.outlet_ids, r_ekstra.jual_semua, r_ekstra.outlet_ids);
    if v_kurang is not null then
      v_daftar_masalah := v_daftar_masalah || case when v_daftar_masalah = '' then '' else '; ' end ||
        format('Ekstra wajib %s tidak dijual di %s', r_ekstra.nama, v_kurang);
    end if;
  end loop;
  if v_daftar_masalah <> '' then
    raise exception '%', v_daftar_masalah || '.';
  end if;

  perform outlet.validasi_outlet_pemakai_paket(p_produk_id, v.jual_semua, v.outlet_ids);
end $$;

create function outlet.validasi_us9_ekstra_versi(p_ekstra_id uuid, p_versi_id uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
declare
  v outlet.produk_ekstra_versi;
  r_menu record;
  v_kurang text;
  v_daftar_masalah text := '';
begin
  select * into v from outlet.produk_ekstra_versi where id = p_versi_id;
  if v.id is null then
    raise exception 'Versi kelompok ekstra tidak ditemukan.';
  end if;
  perform outlet.validasi_daftar_outlet(v.jual_semua, v.outlet_ids);

  if not v.wajib then
    return;
  end if;

  for r_menu in
    select distinct p.id, mv.nama, mv.jual_semua, mv.outlet_ids
    from outlet.produk_utama p
    join outlet.produk_utama_versi mv on mv.produk_id = p.id
      and mv.id in (p.berlaku_versi_id, p.draf_versi_id, p.jadwal_versi_id)
    where p.dihapus_pada is null and p_ekstra_id = any(mv.ekstra_ids)
  loop
    v_kurang := outlet.cakupan_kurang(r_menu.jual_semua, r_menu.outlet_ids, v.jual_semua, v.outlet_ids);
    if v_kurang is not null then
      v_daftar_masalah := v_daftar_masalah || case when v_daftar_masalah = '' then '' else '; ' end ||
        format('%s (%s)', r_menu.nama, v_kurang);
    end if;
  end loop;
  if v_daftar_masalah <> '' then
    raise exception 'Ekstra wajib masih dipasang di produk: %. Bereskan dulu di Produk Utama.', v_daftar_masalah;
  end if;
end $$;

create function outlet.validasi_us9_paket_versi(p_versi_id uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
declare
  v outlet.produk_paket_versi;
  r_isi record;
  v_kurang text;
  v_daftar_masalah text := '';
begin
  select * into v from outlet.produk_paket_versi where id = p_versi_id;
  if v.id is null then
    raise exception 'Versi produk paket tidak ditemukan.';
  end if;
  perform outlet.validasi_daftar_outlet(v.jual_semua, v.outlet_ids);

  for r_isi in
    select pi.produk_utama_id, mv.nama, mv.jual_semua, mv.outlet_ids
    from outlet.produk_paket_isi pi
    join outlet.produk_utama p on p.id = pi.produk_utama_id and p.dihapus_pada is null
    join outlet.produk_utama_versi mv on mv.id = coalesce(p.berlaku_versi_id, p.draf_versi_id, p.jadwal_versi_id)
    where pi.versi_id = v.id
  loop
    v_kurang := outlet.cakupan_kurang(v.jual_semua, v.outlet_ids, r_isi.jual_semua, r_isi.outlet_ids);
    if v_kurang is not null then
      v_daftar_masalah := v_daftar_masalah || case when v_daftar_masalah = '' then '' else '; ' end ||
        format('%s tidak dijual di %s', r_isi.nama, v_kurang);
    end if;
  end loop;
  if v_daftar_masalah <> '' then
    raise exception 'Paket hanya bisa dijual di outlet yang menjual seluruh isinya: %.', v_daftar_masalah;
  end if;
end $$;

-- ============================================================
-- 12. Evaluasi jadwal jatuh tempo WIB (dipanggil saat baca/tulis)
-- ============================================================
create function outlet.evaluasi_jadwal_produk() returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_kini timestamp := outlet.sekarang_wib();
  r record;
  v_err text;
  v_nama text;
  v_kode text;
begin
  perform pg_advisory_xact_lock(hashtext('outlet.produk'));
  -- Urutan: master_resep -> ekstra -> utama -> paket agar dependensi ikut mutakhir.
  for r in
    select id, jadwal_waktu, jadwal_versi_id, berlaku_versi_id
    from outlet.master_resep
    where dihapus_pada is null and jadwal_waktu is not null and jadwal_versi_id is not null
      and jadwal_gagal is null and jadwal_waktu <= v_kini
    order by jadwal_waktu, id
  loop
    begin
      perform outlet.validasi_us9_master_versi(r.id, r.jadwal_versi_id);
      select kode, nama into v_kode, v_nama from outlet.master_resep_versi where id = r.jadwal_versi_id;
      update outlet.master_resep
      set status = 'aktif',
          kode_berlaku = v_kode,
          nama_berlaku = v_nama,
          berlaku_versi_id = r.jadwal_versi_id,
          draf_versi_id = null,
          jadwal_waktu = null,
          jadwal_versi_id = null,
          jadwal_gagal = null,
          diubah_pada = now()
      where id = r.id;
      perform outlet.catat_riwayat_produk('master_resep', r.id, 'jadwal_jalan',
        jsonb_build_array(jsonb_build_object('perubahan', 'Jadwal diterapkan', 'lama', outlet.format_waktu_wib(r.jadwal_waktu), 'baru', 'Diterapkan')),
        true);
    exception when others then
      get stacked diagnostics v_err = message_text;
      update outlet.master_resep set jadwal_gagal = v_err, diubah_pada = now() where id = r.id;
      perform outlet.catat_riwayat_produk('master_resep', r.id, 'jadwal_gagal',
        jsonb_build_array(jsonb_build_object('perubahan', 'Jadwal gagal', 'lama', outlet.format_waktu_wib(r.jadwal_waktu), 'baru', v_err)),
        true);
    end;
  end loop;

  for r in
    select id, jadwal_waktu, jadwal_versi_id
    from outlet.produk_ekstra
    where dihapus_pada is null and jadwal_waktu is not null and jadwal_versi_id is not null
      and jadwal_gagal is null and jadwal_waktu <= v_kini
    order by jadwal_waktu, id
  loop
    begin
      perform outlet.validasi_us9_ekstra_versi(r.id, r.jadwal_versi_id);
      update outlet.produk_ekstra_versi
      set outlet_ids = outlet.validasi_daftar_outlet(jual_semua, outlet_ids)
      where id = r.jadwal_versi_id and not jual_semua;
      select nama into v_nama from outlet.produk_ekstra_versi where id = r.jadwal_versi_id;
      update outlet.produk_ekstra
      set status = 'aktif',
          nama_berlaku = v_nama,
          berlaku_versi_id = r.jadwal_versi_id,
          draf_versi_id = null,
          jadwal_waktu = null,
          jadwal_versi_id = null,
          jadwal_gagal = null,
          diubah_pada = now()
      where id = r.id;
      perform outlet.catat_riwayat_produk('ekstra', r.id, 'jadwal_jalan',
        jsonb_build_array(jsonb_build_object('perubahan', 'Jadwal ditampilkan', 'lama', outlet.format_waktu_wib(r.jadwal_waktu), 'baru', 'Tampil')),
        true);
    exception when others then
      get stacked diagnostics v_err = message_text;
      update outlet.produk_ekstra set jadwal_gagal = v_err, diubah_pada = now() where id = r.id;
      perform outlet.catat_riwayat_produk('ekstra', r.id, 'jadwal_gagal',
        jsonb_build_array(jsonb_build_object('perubahan', 'Jadwal gagal', 'lama', outlet.format_waktu_wib(r.jadwal_waktu), 'baru', v_err)),
        true);
    end;
  end loop;

  for r in
    select id, jadwal_waktu, jadwal_versi_id
    from outlet.produk_utama
    where dihapus_pada is null and jadwal_waktu is not null and jadwal_versi_id is not null
      and jadwal_gagal is null and jadwal_waktu <= v_kini
    order by jadwal_waktu, id
  loop
    begin
      perform outlet.validasi_us9_utama_versi(r.id, r.jadwal_versi_id, true);
      update outlet.produk_utama_versi
      set outlet_ids = outlet.validasi_daftar_outlet(jual_semua, outlet_ids)
      where id = r.jadwal_versi_id and not jual_semua;
      select sku, nama into v_kode, v_nama from outlet.produk_utama_versi where id = r.jadwal_versi_id;
      update outlet.produk_utama
      set tampil = true,
          sku_berlaku = v_kode,
          nama_berlaku = v_nama,
          berlaku_versi_id = r.jadwal_versi_id,
          draf_versi_id = null,
          jadwal_waktu = null,
          jadwal_versi_id = null,
          jadwal_gagal = null,
          diubah_pada = now()
      where id = r.id;
      perform outlet.catat_riwayat_produk('utama', r.id, 'jadwal_jalan',
        jsonb_build_array(jsonb_build_object('perubahan', 'Jadwal ditampilkan', 'lama', outlet.format_waktu_wib(r.jadwal_waktu), 'baru', 'Tampil')),
        true);
    exception when others then
      get stacked diagnostics v_err = message_text;
      update outlet.produk_utama set jadwal_gagal = v_err, diubah_pada = now() where id = r.id;
      perform outlet.catat_riwayat_produk('utama', r.id, 'jadwal_gagal',
        jsonb_build_array(jsonb_build_object('perubahan', 'Jadwal gagal', 'lama', outlet.format_waktu_wib(r.jadwal_waktu), 'baru', v_err)),
        true);
    end;
  end loop;

  for r in
    select id, jadwal_waktu, jadwal_versi_id
    from outlet.produk_paket
    where dihapus_pada is null and jadwal_waktu is not null and jadwal_versi_id is not null
      and jadwal_gagal is null and jadwal_waktu <= v_kini
    order by jadwal_waktu, id
  loop
    begin
      perform outlet.validasi_us9_paket_versi(r.jadwal_versi_id);
      update outlet.produk_paket_versi
      set outlet_ids = outlet.validasi_daftar_outlet(jual_semua, outlet_ids)
      where id = r.jadwal_versi_id and not jual_semua;
      select sku, nama into v_kode, v_nama from outlet.produk_paket_versi where id = r.jadwal_versi_id;
      update outlet.produk_paket
      set tampil = true,
          sku_berlaku = v_kode,
          nama_berlaku = v_nama,
          berlaku_versi_id = r.jadwal_versi_id,
          draf_versi_id = null,
          jadwal_waktu = null,
          jadwal_versi_id = null,
          jadwal_gagal = null,
          diubah_pada = now()
      where id = r.id;
      perform outlet.catat_riwayat_produk('paket', r.id, 'jadwal_jalan',
        jsonb_build_array(jsonb_build_object('perubahan', 'Jadwal ditampilkan', 'lama', outlet.format_waktu_wib(r.jadwal_waktu), 'baru', 'Tampil')),
        true);
    exception when others then
      get stacked diagnostics v_err = message_text;
      update outlet.produk_paket set jadwal_gagal = v_err, diubah_pada = now() where id = r.id;
      perform outlet.catat_riwayat_produk('paket', r.id, 'jadwal_gagal',
        jsonb_build_array(jsonb_build_object('perubahan', 'Jadwal gagal', 'lama', outlet.format_waktu_wib(r.jadwal_waktu), 'baru', v_err)),
        true);
    end;
  end loop;
end $$;

-- ============================================================
-- 13. Helper pembentuk JSON resep & versi
-- ============================================================
create function outlet.json_resep(p_tipe text, p_versi_id uuid, p_pilihan_id uuid default null) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'master', coalesce((
      select jsonb_agg(jsonb_build_object('id', b.master_resep_id, 'jumlah', b.jumlah) order by b.urutan)
      from outlet.resep_baris b
      where b.pemilik_tipe = p_tipe
        and b.pemilik_versi_id = p_versi_id
        and ((p_pilihan_id is null and b.pilihan_id is null) or b.pilihan_id = p_pilihan_id)
        and b.ref_tipe = 'master_resep'
    ), '[]'::jsonb),
    'bahan', coalesce((
      select jsonb_agg(jsonb_build_object('bahan_id', b.bahan_id, 'bahan_satuan_id', b.bahan_satuan_id, 'jumlah', b.jumlah) order by b.urutan)
      from outlet.resep_baris b
      where b.pemilik_tipe = p_tipe
        and b.pemilik_versi_id = p_versi_id
        and ((p_pilihan_id is null and b.pilihan_id is null) or b.pilihan_id = p_pilihan_id)
        and b.ref_tipe = 'bahan'
    ), '[]'::jsonb)
  )
$$;

create function outlet.simpan_resep_baris(
  p_tipe text,
  p_versi_id uuid,
  p_pilihan_id uuid,
  p_resep jsonb
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_item jsonb;
  v_urut integer := 0;
  v_id uuid;
  v_jumlah numeric;
  v_satuan uuid;
begin
  if p_resep is null then
    return;
  end if;

  for v_item in select * from jsonb_array_elements(coalesce(p_resep->'master', '[]'::jsonb))
  loop
    if p_tipe = 'master_resep' then
      raise exception 'Master Resep tidak boleh berisi Master Resep lain.';
    end if;
    v_urut := v_urut + 1;
    v_id := (v_item->>'id')::uuid;
    v_jumlah := (v_item->>'jumlah')::numeric;
    if v_jumlah is null or v_jumlah <= 0 then
      raise exception 'Takaran Master Resep harus lebih dari 0.';
    end if;
    if not exists (select 1 from outlet.master_resep where id = v_id and dihapus_pada is null) then
      raise exception 'Master Resep tidak ditemukan.';
    end if;
    insert into outlet.resep_baris(pemilik_tipe, pemilik_versi_id, pilihan_id, urutan, ref_tipe, master_resep_id, jumlah)
    values (p_tipe, p_versi_id, p_pilihan_id, v_urut, 'master_resep', v_id, v_jumlah);
  end loop;

  for v_item in select * from jsonb_array_elements(coalesce(p_resep->'bahan', '[]'::jsonb))
  loop
    v_urut := v_urut + 1;
    v_id := nullif(btrim(coalesce(v_item->>'bahan_id', '')), '')::uuid;
    v_satuan := nullif(btrim(coalesce(v_item->>'bahan_satuan_id', '')), '')::uuid;
    v_jumlah := (v_item->>'jumlah')::numeric;
    if v_id is null or v_jumlah is null or v_jumlah <= 0 then
      raise exception 'Takaran bahan harus lebih dari 0.';
    end if;
    insert into outlet.resep_baris(pemilik_tipe, pemilik_versi_id, pilihan_id, urutan, ref_tipe, bahan_id, bahan_satuan_id, jumlah)
    values (p_tipe, p_versi_id, p_pilihan_id, v_urut, 'bahan', v_id, v_satuan, v_jumlah);
  end loop;
end $$;

create function outlet.json_versi_master(p_versi_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'kode', v.kode,
    'nama', v.nama,
    'hasil_jumlah', v.hasil_jumlah,
    'satuan_id', v.satuan_id,
    'satuan_nama', coalesce(s.nama, ''),
    'resep', outlet.json_resep('master_resep', v.id, null)
  )
  from outlet.master_resep_versi v
  left join outlet.satuan_produk s on s.id = v.satuan_id
  where v.id = p_versi_id
$$;

create function outlet.json_versi_ekstra(p_versi_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'nama', v.nama,
    'wajib', v.wajib,
    'beberapa', v.beberapa,
    'jual_semua', v.jual_semua,
    'outlet_ids', to_jsonb(v.outlet_ids),
    'pilihan', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.kunci,
        'nama', p.nama,
        'tipe', p.tipe,
        'harga', jsonb_build_object(
          'kasir', p.harga_kasir,
          'grabfood', p.harga_grabfood,
          'gofood', p.harga_gofood,
          'shopeefood', p.harga_shopeefood,
          'qpon', p.harga_qpon,
          'tiktok', p.harga_tiktok
        ),
        'resep', outlet.json_resep('ekstra_pilihan', v.id, p.id)
      ) order by p.urutan)
      from outlet.produk_ekstra_pilihan p
      where p.versi_id = v.id
    ), '[]'::jsonb)
  )
  from outlet.produk_ekstra_versi v
  where v.id = p_versi_id
$$;

create function outlet.json_versi_utama(p_versi_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'sku', v.sku,
    'nama', v.nama,
    'deskripsi', v.deskripsi,
    'foto_path', v.foto_path,
    'kategori_id', v.kategori_id,
    'kategori_nama', coalesce(k.nama, ''),
    'satuan_id', v.satuan_id,
    'satuan_nama', coalesce(s.nama, ''),
    'harga', jsonb_build_object(
      'kasir', v.harga_kasir,
      'grabfood', v.harga_grabfood,
      'gofood', v.harga_gofood,
      'shopeefood', v.harga_shopeefood,
      'qpon', v.harga_qpon,
      'tiktok', v.harga_tiktok
    ),
    'favorit', v.favorit,
    'jual_semua', v.jual_semua,
    'outlet_ids', to_jsonb(v.outlet_ids),
    'ekstra_ids', to_jsonb(v.ekstra_ids),
    'resep', outlet.json_resep('produk_utama', v.id, null)
  )
  from outlet.produk_utama_versi v
  left join outlet.kategori_produk k on k.id = v.kategori_id
  left join outlet.satuan_produk s on s.id = v.satuan_id
  where v.id = p_versi_id
$$;

create function outlet.json_versi_paket(p_versi_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'sku', v.sku,
    'nama', v.nama,
    'deskripsi', v.deskripsi,
    'foto_path', v.foto_path,
    'kategori_id', v.kategori_id,
    'kategori_nama', coalesce(k.nama, ''),
    'harga', jsonb_build_object(
      'kasir', v.harga_kasir,
      'grabfood', v.harga_grabfood,
      'gofood', v.harga_gofood,
      'shopeefood', v.harga_shopeefood,
      'qpon', v.harga_qpon,
      'tiktok', v.harga_tiktok
    ),
    'favorit', v.favorit,
    'jual_semua', v.jual_semua,
    'outlet_ids', to_jsonb(v.outlet_ids),
    'isi', coalesce((
      select jsonb_agg(jsonb_build_object(
        'produk_utama_id', pi.produk_utama_id,
        'jumlah', pi.jumlah
      ) order by pi.urutan)
      from outlet.produk_paket_isi pi
      where pi.versi_id = v.id
    ), '[]'::jsonb)
  )
  from outlet.produk_paket_versi v
  left join outlet.kategori_produk k on k.id = v.kategori_id
  where v.id = p_versi_id
$$;

create function outlet.json_riwayat(p_tipe text, p_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', r.id,
      'waktu', to_char(r.waktu at time zone 'Asia/Jakarta', 'YYYY-MM-DD"T"HH24:MI'),
      'pelaku', r.pelaku,
      'pelaku_peran', r.pelaku_peran,
      'aksi', r.aksi,
      'perubahan', r.perubahan
    ) order by r.id desc)
    from outlet.produk_riwayat r
    where r.entitas_tipe = p_tipe and r.entitas_id = p_id
  ), '[]'::jsonb)
$$;

-- ============================================================
-- 14. RPC Kategori dan Satuan (khusus Outlet Produk/Master Resep)
-- ============================================================
create function public.outlet_kategori_simpan(data jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := nullif(btrim(coalesce(data->>'id', '')), '')::uuid;
  v_nama text := btrim(coalesce(data->>'nama', ''));
  v_lama text;
  v_hasil outlet.kategori_produk;
begin
  perform outlet.periksa_tulis_produk();
  perform pg_advisory_xact_lock(hashtext('outlet.produk'));

  if v_nama = '' or length(v_nama) > 30 then
    raise exception 'Nama kategori harus 1 sampai 30 karakter.';
  end if;
  if exists (
    select 1 from outlet.kategori_produk
    where lower(btrim(nama)) = lower(v_nama) and (v_id is null or id <> v_id)
  ) then
    raise exception 'Nama kategori ini sudah dipakai.';
  end if;

  if v_id is null then
    insert into outlet.kategori_produk(nama, dibuat_oleh)
    values (v_nama, (select auth.uid()))
    returning * into v_hasil;
    perform outlet.catat_riwayat_produk('kategori', v_hasil.id, 'tambah',
      jsonb_build_array(jsonb_build_object('perubahan', 'Nama kategori', 'lama', '—', 'baru', v_nama)));
  else
    select nama into v_lama from outlet.kategori_produk where id = v_id for update;
    if v_lama is null then
      raise exception 'Kategori tidak ditemukan.';
    end if;
    update outlet.kategori_produk set nama = v_nama, diubah_pada = now() where id = v_id returning * into v_hasil;
    if v_lama is distinct from v_nama then
      perform outlet.catat_riwayat_produk('kategori', v_hasil.id, 'ubah',
        jsonb_build_array(jsonb_build_object('perubahan', 'Nama kategori', 'lama', v_lama, 'baru', v_nama)));
    end if;
  end if;

  return jsonb_build_object('id', v_hasil.id, 'nama', v_hasil.nama);
end $$;

create function public.outlet_kategori_hapus(data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := nullif(btrim(coalesce(data->>'id', '')), '')::uuid;
  v_nama text;
  v_dipakai integer;
begin
  perform outlet.periksa_tulis_produk();
  perform pg_advisory_xact_lock(hashtext('outlet.produk'));

  select nama into v_nama from outlet.kategori_produk where id = v_id for update;
  if v_nama is null then
    raise exception 'Kategori tidak ditemukan.';
  end if;

  select (
    (select count(*) from outlet.produk_utama p
      join outlet.produk_utama_versi v on v.produk_id = p.id
        and v.id in (p.berlaku_versi_id, p.draf_versi_id, p.jadwal_versi_id)
      where p.dihapus_pada is null and v.kategori_id = v_id)
    +
    (select count(*) from outlet.produk_paket pk
      join outlet.produk_paket_versi pv on pv.paket_id = pk.id
        and pv.id in (pk.berlaku_versi_id, pk.draf_versi_id, pk.jadwal_versi_id)
      where pk.dihapus_pada is null and pv.kategori_id = v_id)
  ) into v_dipakai;

  if v_dipakai > 0 then
    raise exception 'Kategori masih dipakai. Pindahkan dulu produknya ke kategori lain.';
  end if;

  -- Bersihkan referensi versi lama/arsip/produk terhapus agar FK restrict tetap bisa dihapus.
  update outlet.produk_utama_versi set kategori_id = null where kategori_id = v_id;
  update outlet.produk_paket_versi set kategori_id = null where kategori_id = v_id;
  delete from outlet.kategori_produk where id = v_id;
  perform outlet.catat_riwayat_produk('kategori', v_id, 'hapus',
    jsonb_build_array(jsonb_build_object('perubahan', 'Nama kategori', 'lama', v_nama, 'baru', 'Dihapus')));
end $$;

create function public.outlet_satuan_simpan(data jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := nullif(btrim(coalesce(data->>'id', '')), '')::uuid;
  v_nama text := btrim(coalesce(data->>'nama', ''));
  v_lama text;
  v_hasil outlet.satuan_produk;
begin
  perform outlet.periksa_tulis_produk();
  perform pg_advisory_xact_lock(hashtext('outlet.produk'));

  if v_nama = '' or length(v_nama) > 30 then
    raise exception 'Nama satuan harus 1 sampai 30 karakter.';
  end if;
  if exists (
    select 1 from outlet.satuan_produk
    where lower(btrim(nama)) = lower(v_nama) and (v_id is null or id <> v_id)
  ) then
    raise exception 'Nama satuan ini sudah dipakai.';
  end if;

  if v_id is null then
    insert into outlet.satuan_produk(nama, dibuat_oleh)
    values (v_nama, (select auth.uid()))
    returning * into v_hasil;
    perform outlet.catat_riwayat_produk('satuan', v_hasil.id, 'tambah',
      jsonb_build_array(jsonb_build_object('perubahan', 'Nama satuan', 'lama', '—', 'baru', v_nama)));
  else
    select nama into v_lama from outlet.satuan_produk where id = v_id for update;
    if v_lama is null then
      raise exception 'Satuan tidak ditemukan.';
    end if;
    update outlet.satuan_produk set nama = v_nama, diubah_pada = now() where id = v_id returning * into v_hasil;
    if v_lama is distinct from v_nama then
      perform outlet.catat_riwayat_produk('satuan', v_hasil.id, 'ubah',
        jsonb_build_array(jsonb_build_object('perubahan', 'Nama satuan', 'lama', v_lama, 'baru', v_nama)));
    end if;
  end if;

  return jsonb_build_object('id', v_hasil.id, 'nama', v_hasil.nama);
end $$;

create function public.outlet_satuan_hapus(data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := nullif(btrim(coalesce(data->>'id', '')), '')::uuid;
  v_nama text;
  v_dipakai integer;
begin
  perform outlet.periksa_tulis_produk();
  perform pg_advisory_xact_lock(hashtext('outlet.produk'));

  select nama into v_nama from outlet.satuan_produk where id = v_id for update;
  if v_nama is null then
    raise exception 'Satuan tidak ditemukan.';
  end if;

  select (
    (select count(*) from outlet.master_resep r
      join outlet.master_resep_versi v on v.master_resep_id = r.id
        and v.id in (r.berlaku_versi_id, r.draf_versi_id, r.jadwal_versi_id)
      where r.dihapus_pada is null and v.satuan_id = v_id)
    +
    (select count(*) from outlet.produk_utama p
      join outlet.produk_utama_versi v on v.produk_id = p.id
        and v.id in (p.berlaku_versi_id, p.draf_versi_id, p.jadwal_versi_id)
      where p.dihapus_pada is null and v.satuan_id = v_id)
  ) into v_dipakai;

  if v_dipakai > 0 then
    raise exception 'Satuan masih dipakai. Ganti dulu satuannya.';
  end if;

  update outlet.master_resep_versi set satuan_id = null where satuan_id = v_id;
  update outlet.produk_utama_versi set satuan_id = null where satuan_id = v_id;
  delete from outlet.satuan_produk where id = v_id;
  perform outlet.catat_riwayat_produk('satuan', v_id, 'hapus',
    jsonb_build_array(jsonb_build_object('perubahan', 'Nama satuan', 'lama', v_nama, 'baru', 'Dihapus')));
end $$;

-- ============================================================
-- 15. RPC Baca Utama dan Detail
-- ============================================================
create function public.outlet_produk_muat() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform outlet.periksa_baca_produk();
  perform outlet.evaluasi_jadwal_produk();

  return jsonb_build_object(
    'terhubung_bahan', outlet.bahan_terhubung(),
    'sekarang_wib', to_char(outlet.sekarang_wib(), 'YYYY-MM-DD"T"HH24:MI'),
    'outlets', coalesce((
      select jsonb_agg(jsonb_build_object('id', o.id, 'nama', o.nama, 'status', o.status) order by o.id)
      from outlet.produk_outlet_layak() o
    ), '[]'::jsonb),
    'kategori', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', k.id,
        'nama', k.nama,
        'dipakai', (
          (select count(distinct p.id) from outlet.produk_utama p
            join outlet.produk_utama_versi v on v.produk_id = p.id
              and v.id in (p.berlaku_versi_id, p.draf_versi_id, p.jadwal_versi_id)
            where p.dihapus_pada is null and v.kategori_id = k.id)
          +
          (select count(distinct pk.id) from outlet.produk_paket pk
            join outlet.produk_paket_versi pv on pv.paket_id = pk.id
              and pv.id in (pk.berlaku_versi_id, pk.draf_versi_id, pk.jadwal_versi_id)
            where pk.dihapus_pada is null and pv.kategori_id = k.id)
        )
      ) order by lower(k.nama))
      from outlet.kategori_produk k
    ), '[]'::jsonb),
    'satuan', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id,
        'nama', s.nama,
        'dipakai', (
          (select count(distinct r.id) from outlet.master_resep r
            join outlet.master_resep_versi v on v.master_resep_id = r.id
              and v.id in (r.berlaku_versi_id, r.draf_versi_id, r.jadwal_versi_id)
            where r.dihapus_pada is null and v.satuan_id = s.id)
          +
          (select count(distinct p.id) from outlet.produk_utama p
            join outlet.produk_utama_versi v on v.produk_id = p.id
              and v.id in (p.berlaku_versi_id, p.draf_versi_id, p.jadwal_versi_id)
            where p.dihapus_pada is null and v.satuan_id = s.id)
        )
      ) order by lower(s.nama))
      from outlet.satuan_produk s
    ), '[]'::jsonb),
    'master_resep', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', r.id,
        'status', r.status,
        'berlaku', outlet.json_versi_master(r.berlaku_versi_id),
        'draf', case when r.draf_versi_id is not null then outlet.json_versi_master(r.draf_versi_id) else null end,
        'jadwal', case when r.jadwal_waktu is not null and r.jadwal_versi_id is not null then jsonb_build_object(
          'waktu', to_char(r.jadwal_waktu, 'YYYY-MM-DD"T"HH24:MI'),
          'gagal', r.jadwal_gagal,
          'versi', outlet.json_versi_master(r.jadwal_versi_id)
        ) else null end,
        'riwayat', outlet.json_riwayat('master_resep', r.id)
      ) order by r.dibuat_pada desc, r.id)
      from outlet.master_resep r
      where r.dihapus_pada is null
    ), '[]'::jsonb),
    'ekstra', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', e.id,
        'status', e.status,
        'berlaku', outlet.json_versi_ekstra(e.berlaku_versi_id),
        'draf', case when e.draf_versi_id is not null then outlet.json_versi_ekstra(e.draf_versi_id) else null end,
        'jadwal', case when e.jadwal_waktu is not null and e.jadwal_versi_id is not null then jsonb_build_object(
          'waktu', to_char(e.jadwal_waktu, 'YYYY-MM-DD"T"HH24:MI'),
          'gagal', e.jadwal_gagal,
          'versi', outlet.json_versi_ekstra(e.jadwal_versi_id)
        ) else null end,
        'riwayat', outlet.json_riwayat('ekstra', e.id)
      ) order by e.dibuat_pada desc, e.id)
      from outlet.produk_ekstra e
      where e.dihapus_pada is null
    ), '[]'::jsonb),
    'utama', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id,
        'tampil', p.tampil,
        'terjual', p.terjual,
        'berlaku', outlet.json_versi_utama(p.berlaku_versi_id),
        'draf', case when p.draf_versi_id is not null then outlet.json_versi_utama(p.draf_versi_id) else null end,
        'jadwal', case when p.jadwal_waktu is not null and p.jadwal_versi_id is not null then jsonb_build_object(
          'waktu', to_char(p.jadwal_waktu, 'YYYY-MM-DD"T"HH24:MI'),
          'gagal', p.jadwal_gagal,
          'versi', outlet.json_versi_utama(p.jadwal_versi_id)
        ) else null end,
        'riwayat', outlet.json_riwayat('utama', p.id)
      ) order by p.dibuat_pada desc, p.id)
      from outlet.produk_utama p
      where p.dihapus_pada is null
    ), '[]'::jsonb),
    'paket', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', pk.id,
        'tampil', pk.tampil,
        'terjual', pk.terjual,
        'berlaku', outlet.json_versi_paket(pk.berlaku_versi_id),
        'draf', case when pk.draf_versi_id is not null then outlet.json_versi_paket(pk.draf_versi_id) else null end,
        'jadwal', case when pk.jadwal_waktu is not null and pk.jadwal_versi_id is not null then jsonb_build_object(
          'waktu', to_char(pk.jadwal_waktu, 'YYYY-MM-DD"T"HH24:MI'),
          'gagal', pk.jadwal_gagal,
          'versi', outlet.json_versi_paket(pk.jadwal_versi_id)
        ) else null end,
        'riwayat', outlet.json_riwayat('paket', pk.id)
      ) order by pk.dibuat_pada desc, pk.id)
      from outlet.produk_paket pk
      where pk.dihapus_pada is null
    ), '[]'::jsonb)
  );
end $$;

-- ============================================================
-- 16. RPC Simpan Utama, Ekstra, Paket, Master Resep (mode: sekarang | simpan | jadwal | tetap | mati)
-- ============================================================
create function public.outlet_produk_simpan(data jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_tipe text := btrim(coalesce(data->>'tipe', ''));
  v_mode text := btrim(coalesce(data->>'mode', 'simpan'));
  v_id uuid := nullif(btrim(coalesce(data->>'id', '')), '')::uuid;
  v_versi jsonb := coalesce(data->'versi', '{}'::jsonb);
  v_waktu_teks text := nullif(btrim(coalesce(data->>'waktu', '')), '');
  v_waktu timestamp;
  v_kini timestamp := outlet.sekarang_wib();
  v_nomor integer;
  v_versi_id uuid;
  v_nama text;
  v_kode text;
  v_jual_semua boolean;
  v_outlet_ids text[];
  v_harga jsonb;
  v_pilihan jsonb;
  v_urut integer;
  v_pil_id uuid;
  v_kunci uuid;
  v_ekstra_ids uuid[];
  v_isi jsonb;
  v_lama_mr outlet.master_resep;
  v_lama_ek outlet.produk_ekstra;
  v_lama_ut outlet.produk_utama;
  v_lama_pk outlet.produk_paket;
  v_sudah_tayang boolean := false;
  v_perubahan jsonb := '[]'::jsonb;
  v_penghalang text;
begin
  perform outlet.periksa_tulis_produk();
  perform pg_advisory_xact_lock(hashtext('outlet.produk'));
  perform outlet.evaluasi_jadwal_produk();

  if v_tipe not in ('master_resep', 'ekstra', 'utama', 'paket') then
    raise exception 'Tipe produk tidak dikenal.';
  end if;
  if v_mode not in ('sekarang', 'simpan', 'jadwal', 'tetap', 'mati') then
    raise exception 'Mode simpan tidak dikenal.';
  end if;

  if v_mode = 'jadwal' then
    if v_waktu_teks is null or v_waktu_teks !~ '^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$' then
      raise exception 'Isi tanggal dan jam WIB yang sah.';
    end if;
    v_waktu := v_waktu_teks::timestamp;
    if v_waktu <= v_kini then
      raise exception 'Waktu itu sudah lewat. Pilih tanggal dan jam WIB yang belum lewat.';
    end if;
  end if;

  v_nama := btrim(coalesce(v_versi->>'nama', ''));
  if v_nama = '' then
    raise exception 'Isi nama terlebih dahulu.';
  end if;

  -- ======================== MASTER RESEP ========================
  if v_tipe = 'master_resep' then
    if v_id is not null then
      select * into v_lama_mr from outlet.master_resep where id = v_id and dihapus_pada is null for update;
      if v_lama_mr.id is null then raise exception 'Master Resep tidak ditemukan.'; end if;
      v_sudah_tayang := v_lama_mr.status = 'aktif';
    end if;

    v_kode := nullif(btrim(coalesce(v_versi->>'kode', '')), '');
    if v_kode is null then
      v_kode := case when v_lama_mr.id is not null then v_lama_mr.kode_berlaku else outlet.kode_berikutnya('RS', 'master_resep') end;
    end if;

    if exists (
      select 1 from outlet.master_resep r
      left join outlet.master_resep_versi v on v.master_resep_id = r.id
        and v.id in (r.berlaku_versi_id, r.draf_versi_id, r.jadwal_versi_id)
      where r.dihapus_pada is null and (v_id is null or r.id <> v_id)
        and lower(btrim(coalesce(v.nama, r.nama_berlaku))) = lower(v_nama)
    ) then
      raise exception 'Nama Master Resep ini sudah dipakai.';
    end if;
    if exists (
      select 1 from outlet.master_resep r
      left join outlet.master_resep_versi v on v.master_resep_id = r.id
        and v.id in (r.berlaku_versi_id, r.draf_versi_id, r.jadwal_versi_id)
      where r.dihapus_pada is null and (v_id is null or r.id <> v_id)
        and lower(btrim(coalesce(v.kode, r.kode_berlaku))) = lower(v_kode)
    ) then
      raise exception 'Kode Master Resep ini sudah dipakai.';
    end if;

    if v_mode in ('sekarang', 'jadwal', 'tetap') then
      if coalesce((v_versi->>'hasil_jumlah')::numeric, 0) <= 0 then
        raise exception 'Hasil resep harus lebih dari 0.';
      end if;
      if nullif(btrim(coalesce(v_versi->>'satuan_id', '')), '') is null then
        raise exception 'Pilih satuan hasil resep.';
      end if;
      if outlet.bahan_terhubung() and jsonb_array_length(coalesce(v_versi->'resep'->'bahan', '[]'::jsonb)) = 0 then
        raise exception 'Tambahkan minimal satu bahan sebelum menerapkan resep.';
      end if;
    end if;

    if v_id is null then
      insert into outlet.master_resep(status, kode_berlaku, nama_berlaku, dibuat_oleh)
      values (case when v_mode = 'sekarang' then 'aktif' else 'nonaktif' end, v_kode, v_nama, (select auth.uid()))
      returning * into v_lama_mr;
      v_id := v_lama_mr.id;
    end if;

    select coalesce(max(nomor), 0) + 1 into v_nomor from outlet.master_resep_versi where master_resep_id = v_id;
    insert into outlet.master_resep_versi(master_resep_id, nomor, kode, nama, hasil_jumlah, satuan_id, dibuat_oleh)
    values (
      v_id, v_nomor, v_kode, v_nama,
      greatest(coalesce(nullif(btrim(coalesce(v_versi->>'hasil_jumlah', '')), '')::numeric, 1), 0.000001),
      nullif(btrim(coalesce(v_versi->>'satuan_id', '')), '')::uuid,
      (select auth.uid())
    )
    returning id into v_versi_id;

    perform outlet.simpan_resep_baris('master_resep', v_versi_id, null, v_versi->'resep');

    if v_mode <> 'simpan' or not v_sudah_tayang then
      perform outlet.validasi_us9_master_versi(v_id, v_versi_id);
    end if;

    if v_mode = 'sekarang' then
      update outlet.master_resep
      set status = 'aktif', kode_berlaku = v_kode, nama_berlaku = v_nama,
          berlaku_versi_id = v_versi_id, draf_versi_id = null,
          jadwal_waktu = null, jadwal_versi_id = null, jadwal_gagal = null, diubah_pada = now()
      where id = v_id;
      v_perubahan := jsonb_build_array(jsonb_build_object('perubahan', 'Diterapkan', 'lama', case when v_sudah_tayang then v_lama_mr.nama_berlaku else '—' end, 'baru', v_nama));
    elsif v_mode = 'jadwal' then
      if v_lama_mr.berlaku_versi_id is null then
        update outlet.master_resep
        set status = 'nonaktif', kode_berlaku = v_kode, nama_berlaku = v_nama,
            berlaku_versi_id = v_versi_id, draf_versi_id = null,
            jadwal_waktu = v_waktu, jadwal_versi_id = v_versi_id, jadwal_gagal = null, diubah_pada = now()
        where id = v_id;
      else
        update outlet.master_resep
        set draf_versi_id = null, jadwal_waktu = v_waktu, jadwal_versi_id = v_versi_id, jadwal_gagal = null, diubah_pada = now()
        where id = v_id;
      end if;
      v_perubahan := jsonb_build_array(jsonb_build_object('perubahan', 'Jadwal diterapkan', 'lama', outlet.format_waktu_wib(v_lama_mr.jadwal_waktu), 'baru', outlet.format_waktu_wib(v_waktu)));
    elsif v_mode = 'tetap' then
      if v_lama_mr.jadwal_waktu is null then raise exception 'Belum ada jadwal aktif.'; end if;
      update outlet.master_resep
      set draf_versi_id = null, jadwal_versi_id = v_versi_id, jadwal_gagal = null, diubah_pada = now()
      where id = v_id;
      v_perubahan := jsonb_build_array(jsonb_build_object('perubahan', 'Isi jadwal diubah', 'lama', outlet.format_waktu_wib(v_lama_mr.jadwal_waktu), 'baru', 'Tetap ' || outlet.format_waktu_wib(v_lama_mr.jadwal_waktu)));
    elsif v_mode = 'mati' then
      update outlet.master_resep
      set status = 'nonaktif', kode_berlaku = v_kode, nama_berlaku = v_nama,
          berlaku_versi_id = v_versi_id, draf_versi_id = null,
          jadwal_waktu = null, jadwal_versi_id = null, jadwal_gagal = null, diubah_pada = now()
      where id = v_id;
      v_perubahan := jsonb_build_array(jsonb_build_object('perubahan', 'Status', 'lama', 'Diterapkan', 'baru', 'Belum diterapkan'));
    else
      if not v_sudah_tayang then
        update outlet.master_resep
        set status = 'nonaktif', kode_berlaku = v_kode, nama_berlaku = v_nama,
            berlaku_versi_id = v_versi_id, draf_versi_id = null, diubah_pada = now()
        where id = v_id;
      else
        update outlet.master_resep set draf_versi_id = v_versi_id, diubah_pada = now() where id = v_id;
      end if;
      v_perubahan := jsonb_build_array(jsonb_build_object('perubahan', 'Disimpan tanpa diterapkan', 'lama', case when v_sudah_tayang then 'Versi berlaku tetap' else '—' end, 'baru', v_nama));
    end if;

    perform outlet.catat_riwayat_produk('master_resep', v_id, v_mode, v_perubahan);
    return jsonb_build_object('id', v_id, 'kode', v_kode);
  end if;

  -- ======================== PRODUK EKSTRA ========================
  if v_tipe = 'ekstra' then
    if v_id is not null then
      select * into v_lama_ek from outlet.produk_ekstra where id = v_id and dihapus_pada is null for update;
      if v_lama_ek.id is null then raise exception 'Kelompok ekstra tidak ditemukan.'; end if;
      v_sudah_tayang := v_lama_ek.status = 'aktif';
    end if;

    if exists (
      select 1 from outlet.produk_ekstra e
      left join outlet.produk_ekstra_versi v on v.ekstra_id = e.id
        and v.id in (e.berlaku_versi_id, e.draf_versi_id, e.jadwal_versi_id)
      where e.dihapus_pada is null and (v_id is null or e.id <> v_id)
        and lower(btrim(coalesce(v.nama, e.nama_berlaku))) = lower(v_nama)
    ) then
      raise exception 'Nama kelompok ekstra ini sudah dipakai.';
    end if;

    v_jual_semua := coalesce((v_versi->>'jual_semua')::boolean, true);
    v_outlet_ids := outlet.validasi_daftar_outlet(
      v_jual_semua,
      array(select jsonb_array_elements_text(coalesce(v_versi->'outlet_ids', '[]'::jsonb)))
    );

    if v_mode = 'mati' and v_lama_ek.id is not null then
      select string_agg(mv.nama, ', ' order by mv.nama) into v_penghalang
      from outlet.produk_utama p
      join outlet.produk_utama_versi mv on mv.produk_id = p.id
        and mv.id in (p.berlaku_versi_id, p.draf_versi_id, p.jadwal_versi_id)
      where p.dihapus_pada is null
        and (p.tampil or p.jadwal_versi_id is not null)
        and v_id = any(mv.ekstra_ids)
        and coalesce((select ev.wajib from outlet.produk_ekstra_versi ev where ev.id = coalesce(v_lama_ek.berlaku_versi_id, v_lama_ek.jadwal_versi_id)), false);
      if v_penghalang is not null then
        raise exception 'Kelompok wajib masih dipakai produk yang tampil: %. Lepas dulu dari produk tersebut.', v_penghalang;
      end if;
    end if;

    if v_id is null then
      insert into outlet.produk_ekstra(status, nama_berlaku, dibuat_oleh)
      values (case when v_mode = 'sekarang' then 'aktif' else 'nonaktif' end, v_nama, (select auth.uid()))
      returning * into v_lama_ek;
      v_id := v_lama_ek.id;
    end if;

    select coalesce(max(nomor), 0) + 1 into v_nomor from outlet.produk_ekstra_versi where ekstra_id = v_id;
    insert into outlet.produk_ekstra_versi(ekstra_id, nomor, nama, wajib, beberapa, jual_semua, outlet_ids, dibuat_oleh)
    values (
      v_id, v_nomor, v_nama,
      coalesce((v_versi->>'wajib')::boolean, false),
      coalesce((v_versi->>'beberapa')::boolean, false),
      v_jual_semua, v_outlet_ids, (select auth.uid())
    )
    returning id into v_versi_id;

    v_urut := 0;
    for v_pilihan in select * from jsonb_array_elements(coalesce(v_versi->'pilihan', '[]'::jsonb))
    loop
      v_urut := v_urut + 1;
      if btrim(coalesce(v_pilihan->>'nama', '')) = '' then
        raise exception 'Isi nama untuk setiap pilihan ekstra.';
      end if;
      v_harga := coalesce(v_pilihan->'harga', '{}'::jsonb);
      if v_mode in ('sekarang', 'jadwal', 'tetap') and outlet.parse_harga(v_harga->'kasir') is null then
        raise exception 'Isi harga Kasir untuk setiap pilihan ekstra.';
      end if;
      v_kunci := coalesce(nullif(btrim(coalesce(v_pilihan->>'id', '')), '')::uuid, gen_random_uuid());
      insert into outlet.produk_ekstra_pilihan(
        versi_id, kunci, urutan, nama, tipe,
        harga_kasir, harga_grabfood, harga_gofood, harga_shopeefood, harga_qpon, harga_tiktok
      ) values (
        v_versi_id, v_kunci, v_urut, btrim(v_pilihan->>'nama'),
        case when v_pilihan->>'tipe' = 'inventori' then 'inventori' else 'baru' end,
        outlet.parse_harga(v_harga->'kasir'),
        outlet.parse_harga(v_harga->'grabfood'),
        outlet.parse_harga(v_harga->'gofood'),
        outlet.parse_harga(v_harga->'shopeefood'),
        outlet.parse_harga(v_harga->'qpon'),
        outlet.parse_harga(v_harga->'tiktok')
      ) returning id into v_pil_id;

      if v_pilihan->>'tipe' = 'inventori' then
        perform outlet.simpan_resep_baris('ekstra_pilihan', v_versi_id, v_pil_id, v_pilihan->'resep');
      end if;
    end loop;

    if v_mode in ('sekarang', 'jadwal', 'tetap') then
      if v_urut = 0 then
        raise exception 'Tambahkan minimal satu pilihan ekstra.';
      end if;
      perform outlet.validasi_us9_ekstra_versi(v_id, v_versi_id);
    end if;

    if v_mode = 'sekarang' then
      update outlet.produk_ekstra
      set status = 'aktif', nama_berlaku = v_nama, berlaku_versi_id = v_versi_id, draf_versi_id = null,
          jadwal_waktu = null, jadwal_versi_id = null, jadwal_gagal = null, diubah_pada = now()
      where id = v_id;
      v_perubahan := jsonb_build_array(jsonb_build_object('perubahan', 'Tampil di kasir', 'lama', case when v_sudah_tayang then 'Tampil' else 'Tidak tampil' end, 'baru', 'Tampil'));
    elsif v_mode = 'jadwal' then
      if v_lama_ek.berlaku_versi_id is null then
        update outlet.produk_ekstra
        set status = 'nonaktif', nama_berlaku = v_nama, berlaku_versi_id = v_versi_id, draf_versi_id = null,
            jadwal_waktu = v_waktu, jadwal_versi_id = v_versi_id, jadwal_gagal = null, diubah_pada = now()
        where id = v_id;
      else
        update outlet.produk_ekstra
        set draf_versi_id = null, jadwal_waktu = v_waktu, jadwal_versi_id = v_versi_id, jadwal_gagal = null, diubah_pada = now()
        where id = v_id;
      end if;
      v_perubahan := jsonb_build_array(jsonb_build_object('perubahan', 'Jadwal tampil', 'lama', outlet.format_waktu_wib(v_lama_ek.jadwal_waktu), 'baru', outlet.format_waktu_wib(v_waktu)));
    elsif v_mode = 'tetap' then
      if v_lama_ek.jadwal_waktu is null then raise exception 'Belum ada jadwal aktif.'; end if;
      update outlet.produk_ekstra
      set draf_versi_id = null, jadwal_versi_id = v_versi_id, jadwal_gagal = null, diubah_pada = now()
      where id = v_id;
      v_perubahan := jsonb_build_array(jsonb_build_object('perubahan', 'Isi jadwal diubah', 'lama', outlet.format_waktu_wib(v_lama_ek.jadwal_waktu), 'baru', 'Tetap ' || outlet.format_waktu_wib(v_lama_ek.jadwal_waktu)));
    elsif v_mode = 'mati' then
      update outlet.produk_ekstra
      set status = 'nonaktif', nama_berlaku = v_nama, berlaku_versi_id = v_versi_id, draf_versi_id = null,
          jadwal_waktu = null, jadwal_versi_id = null, jadwal_gagal = null, diubah_pada = now()
      where id = v_id;
      v_perubahan := jsonb_build_array(jsonb_build_object('perubahan', 'Tampil di kasir', 'lama', case when v_sudah_tayang then 'Ya' else 'Tidak' end, 'baru', 'Tidak'));
    else
      if not v_sudah_tayang then
        update outlet.produk_ekstra
        set status = 'nonaktif', nama_berlaku = v_nama, berlaku_versi_id = v_versi_id, draf_versi_id = null, diubah_pada = now()
        where id = v_id;
      else
        update outlet.produk_ekstra set draf_versi_id = v_versi_id, diubah_pada = now() where id = v_id;
      end if;
      v_perubahan := jsonb_build_array(jsonb_build_object('perubahan', 'Disimpan tanpa ditampilkan', 'lama', case when v_sudah_tayang then 'Versi berlaku tetap' else '—' end, 'baru', v_nama));
    end if;

    perform outlet.catat_riwayat_produk('ekstra', v_id, v_mode, v_perubahan);
    return jsonb_build_object('id', v_id);
  end if;

  -- ======================== PRODUK UTAMA ========================
  if v_tipe = 'utama' then
    if v_id is not null then
      select * into v_lama_ut from outlet.produk_utama where id = v_id and dihapus_pada is null for update;
      if v_lama_ut.id is null then raise exception 'Produk utama tidak ditemukan.'; end if;
      v_sudah_tayang := v_lama_ut.tampil;
    end if;

    v_kode := nullif(btrim(coalesce(v_versi->>'sku', '')), '');
    if v_kode is null then
      v_kode := case when v_lama_ut.id is not null then v_lama_ut.sku_berlaku else outlet.kode_berikutnya('PU', 'utama') end;
    end if;

    if exists (
      select 1 from outlet.produk_utama p
      left join outlet.produk_utama_versi v on v.produk_id = p.id
        and v.id in (p.berlaku_versi_id, p.draf_versi_id, p.jadwal_versi_id)
      where p.dihapus_pada is null and (v_id is null or p.id <> v_id)
        and lower(btrim(coalesce(v.nama, p.nama_berlaku))) = lower(v_nama)
    ) or exists (
      select 1 from outlet.produk_paket pk
      left join outlet.produk_paket_versi pv on pv.paket_id = pk.id
        and pv.id in (pk.berlaku_versi_id, pk.draf_versi_id, pk.jadwal_versi_id)
      where pk.dihapus_pada is null and lower(btrim(coalesce(pv.nama, pk.nama_berlaku))) = lower(v_nama)
    ) then
      raise exception 'Nama produk ini sudah dipakai.';
    end if;

    if exists (
      select 1 from outlet.produk_utama p
      left join outlet.produk_utama_versi v on v.produk_id = p.id
        and v.id in (p.berlaku_versi_id, p.draf_versi_id, p.jadwal_versi_id)
      where p.dihapus_pada is null and (v_id is null or p.id <> v_id)
        and lower(btrim(coalesce(v.sku, p.sku_berlaku))) = lower(v_kode)
    ) or exists (
      select 1 from outlet.produk_paket pk
      left join outlet.produk_paket_versi pv on pv.paket_id = pk.id
        and pv.id in (pk.berlaku_versi_id, pk.draf_versi_id, pk.jadwal_versi_id)
      where pk.dihapus_pada is null and lower(btrim(coalesce(pv.sku, pk.sku_berlaku))) = lower(v_kode)
    ) then
      raise exception 'SKU ini sudah dipakai.';
    end if;

    v_jual_semua := coalesce((v_versi->>'jual_semua')::boolean, true);
    v_outlet_ids := outlet.validasi_daftar_outlet(
      v_jual_semua,
      array(select jsonb_array_elements_text(coalesce(v_versi->'outlet_ids', '[]'::jsonb)))
    );
    v_harga := coalesce(v_versi->'harga', '{}'::jsonb);
    select coalesce(array_agg(distinct x::uuid), '{}'::uuid[]) into v_ekstra_ids
    from jsonb_array_elements_text(coalesce(v_versi->'ekstra_ids', '[]'::jsonb)) as x;

    if v_mode = 'mati' and v_sudah_tayang then
      select string_agg(distinct pv.nama, ', ' order by pv.nama) into v_penghalang
      from outlet.produk_paket pk
      join outlet.produk_paket_versi pv on pv.paket_id = pk.id
        and pv.id in (pk.berlaku_versi_id, pk.draf_versi_id, pk.jadwal_versi_id)
      join outlet.produk_paket_isi pi on pi.versi_id = pv.id and pi.produk_utama_id = v_id
      where pk.dihapus_pada is null and (pk.tampil or pk.jadwal_versi_id is not null);
      if v_penghalang is not null then
        raise exception 'Produk masih menjadi isi paket yang tampil: %. Matikan Tampil di kasir pada paket tersebut dulu.', v_penghalang;
      end if;
    end if;

    if v_mode in ('sekarang', 'jadwal', 'tetap') then
      if nullif(btrim(coalesce(v_versi->>'kategori_id', '')), '') is null then
        raise exception 'Pilih kategori produk.';
      end if;
      if nullif(btrim(coalesce(v_versi->>'satuan_id', '')), '') is null then
        raise exception 'Pilih satuan produk.';
      end if;
      if outlet.parse_harga(v_harga->'kasir') is null then
        raise exception 'Isi harga Kasir.';
      end if;
    end if;

    if v_id is null then
      insert into outlet.produk_utama(tampil, sku_berlaku, nama_berlaku, dibuat_oleh)
      values (v_mode = 'sekarang', v_kode, v_nama, (select auth.uid()))
      returning * into v_lama_ut;
      v_id := v_lama_ut.id;
    end if;

    select coalesce(max(nomor), 0) + 1 into v_nomor from outlet.produk_utama_versi where produk_id = v_id;
    insert into outlet.produk_utama_versi(
      produk_id, nomor, sku, nama, deskripsi, foto_path, kategori_id, satuan_id,
      harga_kasir, harga_grabfood, harga_gofood, harga_shopeefood, harga_qpon, harga_tiktok,
      favorit, jual_semua, outlet_ids, ekstra_ids, dibuat_oleh
    ) values (
      v_id, v_nomor, v_kode, v_nama,
      coalesce(v_versi->>'deskripsi', ''),
      nullif(btrim(coalesce(v_versi->>'foto_path', '')), ''),
      nullif(btrim(coalesce(v_versi->>'kategori_id', '')), '')::uuid,
      nullif(btrim(coalesce(v_versi->>'satuan_id', '')), '')::uuid,
      outlet.parse_harga(v_harga->'kasir'),
      outlet.parse_harga(v_harga->'grabfood'),
      outlet.parse_harga(v_harga->'gofood'),
      outlet.parse_harga(v_harga->'shopeefood'),
      outlet.parse_harga(v_harga->'qpon'),
      outlet.parse_harga(v_harga->'tiktok'),
      coalesce((v_versi->>'favorit')::boolean, false),
      v_jual_semua, v_outlet_ids, v_ekstra_ids, (select auth.uid())
    ) returning id into v_versi_id;

    perform outlet.simpan_resep_baris('produk_utama', v_versi_id, null, v_versi->'resep');

    if v_mode in ('sekarang', 'jadwal', 'tetap') then
      perform outlet.validasi_us9_utama_versi(v_id, v_versi_id, true);
    elsif v_mode = 'mati' or (v_mode = 'simpan' and not v_sudah_tayang) then
      perform outlet.validasi_outlet_pemakai_paket(v_id, v_jual_semua, v_outlet_ids);
    end if;

    if v_mode = 'sekarang' then
      update outlet.produk_utama
      set tampil = true, sku_berlaku = v_kode, nama_berlaku = v_nama,
          berlaku_versi_id = v_versi_id, draf_versi_id = null,
          jadwal_waktu = null, jadwal_versi_id = null, jadwal_gagal = null, diubah_pada = now()
      where id = v_id;
      v_perubahan := jsonb_build_array(jsonb_build_object('perubahan', 'Tampil di kasir', 'lama', case when v_sudah_tayang then 'Tampil' else 'Tidak tampil' end, 'baru', 'Tampil'));
    elsif v_mode = 'jadwal' then
      if v_lama_ut.berlaku_versi_id is null then
        update outlet.produk_utama
        set tampil = false, sku_berlaku = v_kode, nama_berlaku = v_nama,
            berlaku_versi_id = v_versi_id, draf_versi_id = null,
            jadwal_waktu = v_waktu, jadwal_versi_id = v_versi_id, jadwal_gagal = null, diubah_pada = now()
        where id = v_id;
      else
        update outlet.produk_utama
        set draf_versi_id = null, jadwal_waktu = v_waktu, jadwal_versi_id = v_versi_id, jadwal_gagal = null, diubah_pada = now()
        where id = v_id;
      end if;
      v_perubahan := jsonb_build_array(jsonb_build_object('perubahan', 'Jadwal tampil', 'lama', outlet.format_waktu_wib(v_lama_ut.jadwal_waktu), 'baru', outlet.format_waktu_wib(v_waktu)));
    elsif v_mode = 'tetap' then
      if v_lama_ut.jadwal_waktu is null then raise exception 'Belum ada jadwal aktif.'; end if;
      update outlet.produk_utama
      set draf_versi_id = null, jadwal_versi_id = v_versi_id, jadwal_gagal = null, diubah_pada = now()
      where id = v_id;
      v_perubahan := jsonb_build_array(jsonb_build_object('perubahan', 'Isi jadwal diubah', 'lama', outlet.format_waktu_wib(v_lama_ut.jadwal_waktu), 'baru', 'Tetap ' || outlet.format_waktu_wib(v_lama_ut.jadwal_waktu)));
    elsif v_mode = 'mati' then
      update outlet.produk_utama
      set tampil = false, sku_berlaku = v_kode, nama_berlaku = v_nama,
          berlaku_versi_id = v_versi_id, draf_versi_id = null,
          jadwal_waktu = null, jadwal_versi_id = null, jadwal_gagal = null, diubah_pada = now()
      where id = v_id;
      v_perubahan := jsonb_build_array(jsonb_build_object('perubahan', 'Tampil di kasir', 'lama', case when v_sudah_tayang then 'Ya' else 'Tidak' end, 'baru', 'Tidak'));
    else
      if not v_sudah_tayang then
        update outlet.produk_utama
        set tampil = false, sku_berlaku = v_kode, nama_berlaku = v_nama,
            berlaku_versi_id = v_versi_id, draf_versi_id = null, diubah_pada = now()
        where id = v_id;
      else
        update outlet.produk_utama set draf_versi_id = v_versi_id, diubah_pada = now() where id = v_id;
      end if;
      v_perubahan := jsonb_build_array(jsonb_build_object('perubahan', 'Disimpan tanpa ditampilkan', 'lama', case when v_sudah_tayang then 'Versi berlaku tetap' else '—' end, 'baru', v_nama));
    end if;

    perform outlet.catat_riwayat_produk('utama', v_id, v_mode, v_perubahan);
    return jsonb_build_object('id', v_id, 'sku', v_kode);
  end if;

  -- ======================== PRODUK PAKET ========================
  if v_id is not null then
    select * into v_lama_pk from outlet.produk_paket where id = v_id and dihapus_pada is null for update;
    if v_lama_pk.id is null then raise exception 'Produk paket tidak ditemukan.'; end if;
    v_sudah_tayang := v_lama_pk.tampil;
  end if;

  v_kode := nullif(btrim(coalesce(v_versi->>'sku', '')), '');
  if v_kode is null then
    v_kode := case when v_lama_pk.id is not null then v_lama_pk.sku_berlaku else outlet.kode_berikutnya('PP', 'paket') end;
  end if;

  if exists (
    select 1 from outlet.produk_paket pk
    left join outlet.produk_paket_versi pv on pv.paket_id = pk.id
      and pv.id in (pk.berlaku_versi_id, pk.draf_versi_id, pk.jadwal_versi_id)
    where pk.dihapus_pada is null and (v_id is null or pk.id <> v_id)
      and lower(btrim(coalesce(pv.nama, pk.nama_berlaku))) = lower(v_nama)
  ) or exists (
    select 1 from outlet.produk_utama p
    left join outlet.produk_utama_versi v on v.produk_id = p.id
      and v.id in (p.berlaku_versi_id, p.draf_versi_id, p.jadwal_versi_id)
    where p.dihapus_pada is null and lower(btrim(coalesce(v.nama, p.nama_berlaku))) = lower(v_nama)
  ) then
    raise exception 'Nama produk ini sudah dipakai.';
  end if;

  if exists (
    select 1 from outlet.produk_paket pk
    left join outlet.produk_paket_versi pv on pv.paket_id = pk.id
      and pv.id in (pk.berlaku_versi_id, pk.draf_versi_id, pk.jadwal_versi_id)
    where pk.dihapus_pada is null and (v_id is null or pk.id <> v_id)
      and lower(btrim(coalesce(pv.sku, pk.sku_berlaku))) = lower(v_kode)
  ) or exists (
    select 1 from outlet.produk_utama p
    left join outlet.produk_utama_versi v on v.produk_id = p.id
      and v.id in (p.berlaku_versi_id, p.draf_versi_id, p.jadwal_versi_id)
    where p.dihapus_pada is null and lower(btrim(coalesce(v.sku, p.sku_berlaku))) = lower(v_kode)
  ) then
    raise exception 'Kode/SKU ini sudah dipakai.';
  end if;

  v_jual_semua := coalesce((v_versi->>'jual_semua')::boolean, true);
  v_outlet_ids := outlet.validasi_daftar_outlet(
    v_jual_semua,
    array(select jsonb_array_elements_text(coalesce(v_versi->'outlet_ids', '[]'::jsonb)))
  );
  v_harga := coalesce(v_versi->'harga', '{}'::jsonb);

  if v_mode in ('sekarang', 'jadwal', 'tetap') then
    if nullif(btrim(coalesce(v_versi->>'kategori_id', '')), '') is null then
      raise exception 'Pilih kategori paket.';
    end if;
    if outlet.parse_harga(v_harga->'kasir') is null then
      raise exception 'Isi harga Kasir.';
    end if;
    if jsonb_array_length(coalesce(v_versi->'isi', '[]'::jsonb)) = 0 then
      raise exception 'Tambahkan minimal satu produk ke dalam paket.';
    end if;
  end if;

  if v_id is null then
    insert into outlet.produk_paket(tampil, sku_berlaku, nama_berlaku, dibuat_oleh)
    values (v_mode = 'sekarang', v_kode, v_nama, (select auth.uid()))
    returning * into v_lama_pk;
    v_id := v_lama_pk.id;
  end if;

  select coalesce(max(nomor), 0) + 1 into v_nomor from outlet.produk_paket_versi where paket_id = v_id;
  insert into outlet.produk_paket_versi(
    paket_id, nomor, sku, nama, deskripsi, foto_path, kategori_id,
    harga_kasir, harga_grabfood, harga_gofood, harga_shopeefood, harga_qpon, harga_tiktok,
    favorit, jual_semua, outlet_ids, dibuat_oleh
  ) values (
    v_id, v_nomor, v_kode, v_nama,
    coalesce(v_versi->>'deskripsi', ''),
    nullif(btrim(coalesce(v_versi->>'foto_path', '')), ''),
    nullif(btrim(coalesce(v_versi->>'kategori_id', '')), '')::uuid,
    outlet.parse_harga(v_harga->'kasir'),
    outlet.parse_harga(v_harga->'grabfood'),
    outlet.parse_harga(v_harga->'gofood'),
    outlet.parse_harga(v_harga->'shopeefood'),
    outlet.parse_harga(v_harga->'qpon'),
    outlet.parse_harga(v_harga->'tiktok'),
    coalesce((v_versi->>'favorit')::boolean, false),
    v_jual_semua, v_outlet_ids, (select auth.uid())
  ) returning id into v_versi_id;

  v_urut := 0;
  for v_isi in select * from jsonb_array_elements(coalesce(v_versi->'isi', '[]'::jsonb))
  loop
    v_urut := v_urut + 1;
    if coalesce((v_isi->>'jumlah')::integer, 0) < 1 then
      raise exception 'Jumlah isi paket minimal 1.';
    end if;
    if not exists (select 1 from outlet.produk_utama where id = (v_isi->>'produk_utama_id')::uuid and dihapus_pada is null) then
      raise exception 'Produk utama isi paket tidak ditemukan.';
    end if;
    insert into outlet.produk_paket_isi(versi_id, urutan, produk_utama_id, jumlah)
    values (v_versi_id, v_urut, (v_isi->>'produk_utama_id')::uuid, (v_isi->>'jumlah')::integer);
  end loop;

  if v_mode in ('sekarang', 'jadwal', 'tetap') then
    perform outlet.validasi_us9_paket_versi(v_versi_id);
  end if;

  if v_mode = 'sekarang' then
    update outlet.produk_paket
    set tampil = true, sku_berlaku = v_kode, nama_berlaku = v_nama,
        berlaku_versi_id = v_versi_id, draf_versi_id = null,
        jadwal_waktu = null, jadwal_versi_id = null, jadwal_gagal = null, diubah_pada = now()
    where id = v_id;
    v_perubahan := jsonb_build_array(jsonb_build_object('perubahan', 'Tampil di kasir', 'lama', case when v_sudah_tayang then 'Tampil' else 'Tidak tampil' end, 'baru', 'Tampil'));
  elsif v_mode = 'jadwal' then
    if v_lama_pk.berlaku_versi_id is null then
      update outlet.produk_paket
      set tampil = false, sku_berlaku = v_kode, nama_berlaku = v_nama,
          berlaku_versi_id = v_versi_id, draf_versi_id = null,
          jadwal_waktu = v_waktu, jadwal_versi_id = v_versi_id, jadwal_gagal = null, diubah_pada = now()
      where id = v_id;
    else
      update outlet.produk_paket
      set draf_versi_id = null, jadwal_waktu = v_waktu, jadwal_versi_id = v_versi_id, jadwal_gagal = null, diubah_pada = now()
      where id = v_id;
    end if;
    v_perubahan := jsonb_build_array(jsonb_build_object('perubahan', 'Jadwal tampil', 'lama', outlet.format_waktu_wib(v_lama_pk.jadwal_waktu), 'baru', outlet.format_waktu_wib(v_waktu)));
  elsif v_mode = 'tetap' then
    if v_lama_pk.jadwal_waktu is null then raise exception 'Belum ada jadwal aktif.'; end if;
    update outlet.produk_paket
    set draf_versi_id = null, jadwal_versi_id = v_versi_id, jadwal_gagal = null, diubah_pada = now()
    where id = v_id;
    v_perubahan := jsonb_build_array(jsonb_build_object('perubahan', 'Isi jadwal diubah', 'lama', outlet.format_waktu_wib(v_lama_pk.jadwal_waktu), 'baru', 'Tetap ' || outlet.format_waktu_wib(v_lama_pk.jadwal_waktu)));
  elsif v_mode = 'mati' then
    update outlet.produk_paket
    set tampil = false, sku_berlaku = v_kode, nama_berlaku = v_nama,
        berlaku_versi_id = v_versi_id, draf_versi_id = null,
        jadwal_waktu = null, jadwal_versi_id = null, jadwal_gagal = null, diubah_pada = now()
    where id = v_id;
    v_perubahan := jsonb_build_array(jsonb_build_object('perubahan', 'Tampil di kasir', 'lama', case when v_sudah_tayang then 'Ya' else 'Tidak' end, 'baru', 'Tidak'));
  else
    if not v_sudah_tayang then
      update outlet.produk_paket
      set tampil = false, sku_berlaku = v_kode, nama_berlaku = v_nama,
          berlaku_versi_id = v_versi_id, draf_versi_id = null, diubah_pada = now()
      where id = v_id;
    else
      update outlet.produk_paket set draf_versi_id = v_versi_id, diubah_pada = now() where id = v_id;
    end if;
    v_perubahan := jsonb_build_array(jsonb_build_object('perubahan', 'Disimpan tanpa ditampilkan', 'lama', case when v_sudah_tayang then 'Versi berlaku tetap' else '—' end, 'baru', v_nama));
  end if;

  perform outlet.catat_riwayat_produk('paket', v_id, v_mode, v_perubahan);
  return jsonb_build_object('id', v_id, 'sku', v_kode);
end $$;

-- ============================================================
-- 17. RPC Salin Kelompok Ekstra, Batal/Ubah Jadwal, dan Hapus
-- ============================================================
create function public.outlet_produk_ekstra_salin(data jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_sumber_id uuid := nullif(btrim(coalesce(data->>'id', '')), '')::uuid;
  v_sumber outlet.produk_ekstra;
  v_versi_sumber outlet.produk_ekstra_versi;
  v_nama_baru text;
  v_n integer := 2;
  v_ekstra_baru uuid;
  v_versi_baru uuid;
  r_pil record;
  v_pil_baru uuid;
begin
  perform outlet.periksa_tulis_produk();
  perform pg_advisory_xact_lock(hashtext('outlet.produk'));
  perform outlet.evaluasi_jadwal_produk();

  select * into v_sumber from outlet.produk_ekstra where id = v_sumber_id and dihapus_pada is null;
  if v_sumber.id is null then
    raise exception 'Kelompok ekstra tidak ditemukan.';
  end if;
  select * into v_versi_sumber
  from outlet.produk_ekstra_versi
  where id = coalesce(
    case when v_sumber.jadwal_gagal is null then v_sumber.jadwal_versi_id end,
    v_sumber.draf_versi_id, v_sumber.berlaku_versi_id
  );

  v_nama_baru := v_versi_sumber.nama || ' (salinan)';
  while exists (
    select 1 from outlet.produk_ekstra e
    left join outlet.produk_ekstra_versi ev on ev.ekstra_id = e.id
      and ev.id in (e.berlaku_versi_id, e.draf_versi_id, e.jadwal_versi_id)
    where e.dihapus_pada is null and lower(btrim(coalesce(ev.nama, e.nama_berlaku))) = lower(btrim(v_nama_baru))
  ) loop
    v_nama_baru := v_versi_sumber.nama || ' (salinan ' || v_n::text || ')';
    v_n := v_n + 1;
  end loop;

  insert into outlet.produk_ekstra(status, nama_berlaku, dibuat_oleh)
  values ('nonaktif', v_nama_baru, (select auth.uid()))
  returning id into v_ekstra_baru;

  insert into outlet.produk_ekstra_versi(ekstra_id, nomor, nama, wajib, beberapa, jual_semua, outlet_ids, dibuat_oleh)
  values (v_ekstra_baru, 1, v_nama_baru, v_versi_sumber.wajib, v_versi_sumber.beberapa, v_versi_sumber.jual_semua, v_versi_sumber.outlet_ids, (select auth.uid()))
  returning id into v_versi_baru;

  for r_pil in
    select * from outlet.produk_ekstra_pilihan where versi_id = v_versi_sumber.id order by urutan
  loop
    insert into outlet.produk_ekstra_pilihan(
      versi_id, urutan, nama, tipe,
      harga_kasir, harga_grabfood, harga_gofood, harga_shopeefood, harga_qpon, harga_tiktok
    ) values (
      v_versi_baru, r_pil.urutan, r_pil.nama, r_pil.tipe,
      r_pil.harga_kasir, r_pil.harga_grabfood, r_pil.harga_gofood, r_pil.harga_shopeefood, r_pil.harga_qpon, r_pil.harga_tiktok
    ) returning id into v_pil_baru;

    insert into outlet.resep_baris(pemilik_tipe, pemilik_versi_id, pilihan_id, urutan, ref_tipe, master_resep_id, bahan_id, bahan_satuan_id, jumlah, catatan)
    select 'ekstra_pilihan', v_versi_baru, v_pil_baru, urutan, ref_tipe, master_resep_id, bahan_id, bahan_satuan_id, jumlah, catatan
    from outlet.resep_baris
    where pemilik_tipe = 'ekstra_pilihan' and pemilik_versi_id = v_versi_sumber.id and pilihan_id = r_pil.id
    order by urutan;
  end loop;

  update outlet.produk_ekstra set berlaku_versi_id = v_versi_baru where id = v_ekstra_baru;
  perform outlet.catat_riwayat_produk('ekstra', v_ekstra_baru, 'salin',
    jsonb_build_array(jsonb_build_object('perubahan', 'Disalin dari', 'lama', v_versi_sumber.nama, 'baru', v_nama_baru)));
  return jsonb_build_object('id', v_ekstra_baru, 'nama', v_nama_baru);
end $$;

create function public.outlet_produk_jadwal_batal(data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_tipe text := btrim(coalesce(data->>'tipe', ''));
  v_id uuid := nullif(btrim(coalesce(data->>'id', '')), '')::uuid;
  v_waktu timestamp;
  v_versi uuid;
  v_tayang boolean;
begin
  perform outlet.periksa_tulis_produk();
  perform pg_advisory_xact_lock(hashtext('outlet.produk'));
  perform outlet.evaluasi_jadwal_produk();

  if v_tipe = 'master_resep' then
    select jadwal_waktu, jadwal_versi_id, (status = 'aktif') into v_waktu, v_versi, v_tayang
    from outlet.master_resep where id = v_id and dihapus_pada is null for update;
    if v_waktu is null then raise exception 'Tidak ada jadwal aktif.'; end if;
    update outlet.master_resep
    set draf_versi_id = case when v_tayang then coalesce(
          case when jadwal_gagal is not null then draf_versi_id end, v_versi
        ) end,
        berlaku_versi_id = case when v_tayang or jadwal_gagal is not null then berlaku_versi_id else v_versi end,
        jadwal_waktu = null, jadwal_versi_id = null, jadwal_gagal = null, diubah_pada = now()
    where id = v_id;
  elsif v_tipe = 'ekstra' then
    select jadwal_waktu, jadwal_versi_id, (status = 'aktif') into v_waktu, v_versi, v_tayang
    from outlet.produk_ekstra where id = v_id and dihapus_pada is null for update;
    if v_waktu is null then raise exception 'Tidak ada jadwal aktif.'; end if;
    update outlet.produk_ekstra
    set draf_versi_id = case when v_tayang then coalesce(
          case when jadwal_gagal is not null then draf_versi_id end, v_versi
        ) end,
        berlaku_versi_id = case when v_tayang or jadwal_gagal is not null then berlaku_versi_id else v_versi end,
        jadwal_waktu = null, jadwal_versi_id = null, jadwal_gagal = null, diubah_pada = now()
    where id = v_id;
  elsif v_tipe = 'utama' then
    select jadwal_waktu, jadwal_versi_id, tampil into v_waktu, v_versi, v_tayang
    from outlet.produk_utama where id = v_id and dihapus_pada is null for update;
    if v_waktu is null then raise exception 'Tidak ada jadwal aktif.'; end if;
    update outlet.produk_utama
    set draf_versi_id = case when v_tayang then coalesce(
          case when jadwal_gagal is not null then draf_versi_id end, v_versi
        ) end,
        berlaku_versi_id = case when v_tayang or jadwal_gagal is not null then berlaku_versi_id else v_versi end,
        jadwal_waktu = null, jadwal_versi_id = null, jadwal_gagal = null, diubah_pada = now()
    where id = v_id;
  elsif v_tipe = 'paket' then
    select jadwal_waktu, jadwal_versi_id, tampil into v_waktu, v_versi, v_tayang
    from outlet.produk_paket where id = v_id and dihapus_pada is null for update;
    if v_waktu is null then raise exception 'Tidak ada jadwal aktif.'; end if;
    update outlet.produk_paket
    set draf_versi_id = case when v_tayang then coalesce(
          case when jadwal_gagal is not null then draf_versi_id end, v_versi
        ) end,
        berlaku_versi_id = case when v_tayang or jadwal_gagal is not null then berlaku_versi_id else v_versi end,
        jadwal_waktu = null, jadwal_versi_id = null, jadwal_gagal = null, diubah_pada = now()
    where id = v_id;
  else
    raise exception 'Tipe produk tidak dikenal.';
  end if;

  perform outlet.catat_riwayat_produk(v_tipe, v_id, 'jadwal_batal',
    jsonb_build_array(jsonb_build_object('perubahan', 'Jadwal dibatalkan', 'lama', outlet.format_waktu_wib(v_waktu), 'baru', 'Dibatalkan')));
end $$;

create function public.outlet_produk_jadwal_ubah(data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_tipe text := btrim(coalesce(data->>'tipe', ''));
  v_id uuid := nullif(btrim(coalesce(data->>'id', '')), '')::uuid;
  v_waktu_teks text := nullif(btrim(coalesce(data->>'waktu', '')), '');
  v_waktu_baru timestamp;
  v_waktu_lama timestamp;
begin
  perform outlet.periksa_tulis_produk();
  perform pg_advisory_xact_lock(hashtext('outlet.produk'));
  perform outlet.evaluasi_jadwal_produk();

  if v_waktu_teks is null or v_waktu_teks !~ '^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$' then
    raise exception 'Isi tanggal dan jam WIB yang sah.';
  end if;
  v_waktu_baru := v_waktu_teks::timestamp;
  if v_waktu_baru <= outlet.sekarang_wib() then
    raise exception 'Waktu itu sudah lewat. Pilih tanggal dan jam WIB yang belum lewat.';
  end if;

  if v_tipe = 'master_resep' then
    select jadwal_waktu into v_waktu_lama from outlet.master_resep where id = v_id and dihapus_pada is null for update;
    if v_waktu_lama is null then raise exception 'Tidak ada jadwal aktif.'; end if;
    update outlet.master_resep set jadwal_waktu = v_waktu_baru, jadwal_gagal = null, diubah_pada = now() where id = v_id;
  elsif v_tipe = 'ekstra' then
    select jadwal_waktu into v_waktu_lama from outlet.produk_ekstra where id = v_id and dihapus_pada is null for update;
    if v_waktu_lama is null then raise exception 'Tidak ada jadwal aktif.'; end if;
    update outlet.produk_ekstra set jadwal_waktu = v_waktu_baru, jadwal_gagal = null, diubah_pada = now() where id = v_id;
  elsif v_tipe = 'utama' then
    select jadwal_waktu into v_waktu_lama from outlet.produk_utama where id = v_id and dihapus_pada is null for update;
    if v_waktu_lama is null then raise exception 'Tidak ada jadwal aktif.'; end if;
    update outlet.produk_utama set jadwal_waktu = v_waktu_baru, jadwal_gagal = null, diubah_pada = now() where id = v_id;
  elsif v_tipe = 'paket' then
    select jadwal_waktu into v_waktu_lama from outlet.produk_paket where id = v_id and dihapus_pada is null for update;
    if v_waktu_lama is null then raise exception 'Tidak ada jadwal aktif.'; end if;
    update outlet.produk_paket set jadwal_waktu = v_waktu_baru, jadwal_gagal = null, diubah_pada = now() where id = v_id;
  else
    raise exception 'Tipe produk tidak dikenal.';
  end if;

  perform outlet.catat_riwayat_produk(v_tipe, v_id, 'jadwal_ubah',
    jsonb_build_array(jsonb_build_object('perubahan', 'Jadwal diubah', 'lama', outlet.format_waktu_wib(v_waktu_lama), 'baru', outlet.format_waktu_wib(v_waktu_baru))));
end $$;

create function public.outlet_produk_hapus(data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_tipe text := btrim(coalesce(data->>'tipe', ''));
  v_id uuid := nullif(btrim(coalesce(data->>'id', '')), '')::uuid;
  v_nama text;
  v_terjual boolean;
  v_pakai text;
begin
  perform outlet.periksa_tulis_produk();
  perform pg_advisory_xact_lock(hashtext('outlet.produk'));
  perform outlet.evaluasi_jadwal_produk();

  if v_tipe = 'master_resep' then
    select nama_berlaku into v_nama from outlet.master_resep where id = v_id and dihapus_pada is null for update;
    if v_nama is null then raise exception 'Master Resep tidak ditemukan.'; end if;

    select string_agg(distinct nm, ', ' order by nm) into v_pakai from (
      select mv.nama as nm
      from outlet.produk_utama p
      join outlet.produk_utama_versi mv on mv.produk_id = p.id
        and mv.id in (p.berlaku_versi_id, p.draf_versi_id, p.jadwal_versi_id)
      join outlet.resep_baris b on b.pemilik_tipe = 'produk_utama' and b.pemilik_versi_id = mv.id and b.master_resep_id = v_id
      where p.dihapus_pada is null
      union
      select ev.nama || ' · ' || ep.nama as nm
      from outlet.produk_ekstra e
      join outlet.produk_ekstra_versi ev on ev.ekstra_id = e.id
        and ev.id in (e.berlaku_versi_id, e.draf_versi_id, e.jadwal_versi_id)
      join outlet.produk_ekstra_pilihan ep on ep.versi_id = ev.id
      join outlet.resep_baris b on b.pemilik_tipe = 'ekstra_pilihan' and b.pemilik_versi_id = ev.id and b.pilihan_id = ep.id and b.master_resep_id = v_id
      where e.dihapus_pada is null
    ) s;
    if v_pakai is not null then
      raise exception 'Master Resep masih dipakai di: %.', v_pakai;
    end if;
    update outlet.master_resep set dihapus_pada = now(), jadwal_waktu = null, jadwal_versi_id = null, diubah_pada = now() where id = v_id;

  elsif v_tipe = 'ekstra' then
    select nama_berlaku into v_nama from outlet.produk_ekstra where id = v_id and dihapus_pada is null for update;
    if v_nama is null then raise exception 'Kelompok ekstra tidak ditemukan.'; end if;
    select string_agg(distinct mv.nama, ', ' order by mv.nama) into v_pakai
    from outlet.produk_utama p
    join outlet.produk_utama_versi mv on mv.produk_id = p.id
      and mv.id in (p.berlaku_versi_id, p.draf_versi_id, p.jadwal_versi_id)
    where p.dihapus_pada is null and v_id = any(mv.ekstra_ids);
    if v_pakai is not null then
      raise exception 'Kelompok ekstra masih dipasang di produk: %.', v_pakai;
    end if;
    update outlet.produk_ekstra set dihapus_pada = now(), jadwal_waktu = null, jadwal_versi_id = null, diubah_pada = now() where id = v_id;

  elsif v_tipe = 'utama' then
    select nama_berlaku, terjual into v_nama, v_terjual from outlet.produk_utama where id = v_id and dihapus_pada is null for update;
    if v_nama is null then raise exception 'Produk utama tidak ditemukan.'; end if;
    if v_terjual then
      raise exception 'Produk pernah terjual sehingga tidak bisa dihapus. Matikan Tampil di kasir untuk menyembunyikannya.';
    end if;
    select string_agg(distinct pv.nama, ', ' order by pv.nama) into v_pakai
    from outlet.produk_paket pk
    join outlet.produk_paket_versi pv on pv.paket_id = pk.id
      and pv.id in (pk.berlaku_versi_id, pk.draf_versi_id, pk.jadwal_versi_id)
    join outlet.produk_paket_isi pi on pi.versi_id = pv.id and pi.produk_utama_id = v_id
    where pk.dihapus_pada is null;
    if v_pakai is not null then
      raise exception 'Produk masih dipakai dalam paket: %.', v_pakai;
    end if;
    update outlet.produk_utama set dihapus_pada = now(), tampil = false, jadwal_waktu = null, jadwal_versi_id = null, diubah_pada = now() where id = v_id;

  elsif v_tipe = 'paket' then
    select nama_berlaku, terjual into v_nama, v_terjual from outlet.produk_paket where id = v_id and dihapus_pada is null for update;
    if v_nama is null then raise exception 'Produk paket tidak ditemukan.'; end if;
    if v_terjual then
      raise exception 'Paket pernah terjual sehingga tidak bisa dihapus. Matikan Tampil di kasir untuk menyembunyikannya.';
    end if;
    update outlet.produk_paket set dihapus_pada = now(), tampil = false, jadwal_waktu = null, jadwal_versi_id = null, diubah_pada = now() where id = v_id;
  else
    raise exception 'Tipe produk tidak dikenal.';
  end if;

  perform outlet.catat_riwayat_produk(v_tipe, v_id, 'hapus',
    jsonb_build_array(jsonb_build_object('perubahan', 'Status', 'lama', v_nama, 'baru', 'Dihapus')));
end $$;

-- ============================================================
-- 18. Cabut hak publik/anon pada semua helper dan RPC; izinkan authenticated hanya pada RPC publik
-- ============================================================
revoke all on function
  outlet.tolak_ubah_riwayat_produk(),
  outlet.bahan_terhubung(),
  outlet.periksa_baca_produk(),
  outlet.periksa_tulis_produk(),
  outlet.nama_pelaku_produk(),
  outlet.catat_riwayat_produk(text, uuid, text, jsonb, boolean),
  outlet.produk_outlet_layak(),
  outlet.sekarang_wib(),
  outlet.format_waktu_wib(timestamp),
  outlet.parse_harga(jsonb),
  outlet.teks_outlet(boolean, text[]),
  outlet.kode_berikutnya(text, text),
  outlet.validasi_daftar_outlet(boolean, text[]),
  outlet.cakupan_kurang(boolean, text[], boolean, text[]),
  outlet.validasi_outlet_pemakai_paket(uuid, boolean, text[]),
  outlet.validasi_us9_utama_versi(uuid, uuid, boolean),
  outlet.validasi_us9_ekstra_versi(uuid, uuid),
  outlet.validasi_us9_paket_versi(uuid),
  outlet.evaluasi_jadwal_produk(),
  outlet.json_resep(text, uuid, uuid),
  outlet.simpan_resep_baris(text, uuid, uuid, jsonb),
  outlet.json_versi_master(uuid),
  outlet.json_versi_ekstra(uuid),
  outlet.json_versi_utama(uuid),
  outlet.json_versi_paket(uuid),
  outlet.json_riwayat(text, uuid)
from public, anon, authenticated;

revoke all on function
  public.outlet_kategori_simpan(jsonb),
  public.outlet_kategori_hapus(jsonb),
  public.outlet_satuan_simpan(jsonb),
  public.outlet_satuan_hapus(jsonb),
  public.outlet_produk_muat(),
  public.outlet_produk_simpan(jsonb),
  public.outlet_produk_ekstra_salin(jsonb),
  public.outlet_produk_jadwal_batal(jsonb),
  public.outlet_produk_jadwal_ubah(jsonb),
  public.outlet_produk_hapus(jsonb)
from public, anon, authenticated;

grant execute on function
  public.outlet_kategori_simpan(jsonb),
  public.outlet_kategori_hapus(jsonb),
  public.outlet_satuan_simpan(jsonb),
  public.outlet_satuan_hapus(jsonb),
  public.outlet_produk_muat(),
  public.outlet_produk_simpan(jsonb),
  public.outlet_produk_ekstra_salin(jsonb),
  public.outlet_produk_jadwal_batal(jsonb),
  public.outlet_produk_jadwal_ubah(jsonb),
  public.outlet_produk_hapus(jsonb)
to authenticated;

