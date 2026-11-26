create schema ck;
revoke all on schema ck from public, anon, authenticated;
alter default privileges in schema ck revoke execute on functions from public;
create domain ck.jumlah as numeric check (value = round(value,3) and abs(value) < 1e15);
create domain ck.positif as numeric check (value > 0 and value < 'Infinity');
create domain ck.uang as numeric check (value >= 0 and value < 'Infinity');
create domain ck.teks as text check (btrim(value) <> '');
create type ck.jenis_item as enum ('bahan','produk');
create type ck.status_induk as enum ('aktif','nonaktif');
create sequence ck.kode_bahan maxvalue 9999;
create table ck.kategori (
  id uuid primary key default gen_random_uuid(), nama ck.teks not null, jenis ck.jenis_item not null
);
create unique index kategori_nama on ck.kategori(lower(btrim(nama)));
create table ck.bahan (
  id uuid primary key default gen_random_uuid(),
  kode text unique not null default ('BHN-' || lpad(nextval('ck.kode_bahan')::text,4,'0')),
  sku ck.teks not null, nama ck.teks not null, kategori_id uuid references ck.kategori,
  monitor boolean not null default false, min_stok ck.jumlah not null default 0 check(min_stok >= 0),
  frekuensi_opname jsonb, status ck.status_induk not null default 'aktif', dihapus_pada timestamptz,
  harga_modal_awal ck.uang
);
create table ck.bahan_satuan (
  id uuid primary key default gen_random_uuid(), bahan_id uuid not null references ck.bahan,
  urutan smallint not null check(urutan between 1 and 3), satuan ck.teks not null,
  konversi_ke_dasar ck.positif not null check(urutan <> 1 or konversi_ke_dasar = 1),
  harga_beli ck.uang, sku ck.teks not null, status ck.status_induk not null default 'aktif',
  unique(bahan_id,urutan), unique(bahan_id,satuan)
);
create table ck.sku (
  sku text primary key, bahan_id uuid not null references ck.bahan, satuan_id uuid references ck.bahan_satuan
);
create table ck.produk (
  id uuid primary key default gen_random_uuid(), kode ck.teks unique not null, nama ck.teks not null,
  kategori_id uuid references ck.kategori, status ck.status_induk not null default 'aktif',
  jenis_produk text check(jenis_produk in ('Produksi','Dagang','Kemasan_Ulang')),
  produk_induk_id uuid references ck.produk, satuan_hasil ck.teks not null, kemasan text,
  konversi_per_kemasan ck.positif, disimpan_sebagai_stok boolean not null default false
);
create table ck.supplier (
  id uuid primary key default gen_random_uuid(), nama ck.teks not null, telepon text, alamat text,
  kota text, keterangan text, status ck.status_induk not null default 'aktif', dihapus_pada timestamptz
);
create unique index supplier_nama on ck.supplier(lower(btrim(nama)));
create table ck.nomor_dokumen (
  awalan text not null, tanggal date not null, terakhir integer not null check(terakhir between 1 and 999),
  primary key(awalan,tanggal)
);

create table ck.purchase_order (
  id uuid primary key default gen_random_uuid(), nomor ck.teks not null unique, tanggal date not null,
  status text not null check(status in ('Draf','Menunggu','Diproses','Diterima','Void')), supplier_id uuid references ck.supplier, total ck.uang, catatan text,
  dibuat_oleh uuid not null references auth.users, dibuat_pada timestamptz not null default now(),
  diubah_oleh uuid references auth.users, diubah_pada timestamptz, void_oleh uuid references auth.users,
  void_pada timestamptz, alasan_void ck.teks
);
create index purchase_order_daftar on ck.purchase_order(tanggal desc,nomor);
create table ck.purchase_order_baris (
  id uuid primary key default gen_random_uuid(), po_id uuid not null references ck.purchase_order,
  urutan integer not null check(urutan > 0), unique(po_id,urutan),
  bahan_id uuid not null references ck.bahan, satuan ck.teks not null, konversi ck.positif not null, qty ck.jumlah check(qty >= 0), qty_dasar ck.jumlah, harga_satuan ck.uang, subtotal ck.uang, catatan text
);

create table ck.faktur (
  id uuid primary key default gen_random_uuid(), nomor ck.teks not null unique, tanggal date not null,
  status text not null check(status in ('Draf','Diterima','Void')), supplier_id uuid references ck.supplier, po_id uuid references ck.purchase_order, sumber text not null check(sumber in ('PO','Tanpa PO') and ((sumber='PO')=(po_id is not null))), total ck.uang, catatan text,
  dibuat_oleh uuid not null references auth.users, dibuat_pada timestamptz not null default now(),
  diubah_oleh uuid references auth.users, diubah_pada timestamptz, void_oleh uuid references auth.users,
  void_pada timestamptz, alasan_void ck.teks
);
create index faktur_daftar on ck.faktur(tanggal desc,nomor);
create table ck.faktur_baris (
  id uuid primary key default gen_random_uuid(), faktur_id uuid not null references ck.faktur,
  urutan integer not null check(urutan > 0), unique(faktur_id,urutan),
  po_baris_id uuid references ck.purchase_order_baris, bahan_id uuid not null references ck.bahan, satuan ck.teks not null, konversi ck.positif not null, qty_dipesan ck.jumlah, qty_diterima ck.jumlah check(qty_diterima >= 0), qty_dasar ck.jumlah, harga_satuan ck.uang, harga_per_dasar ck.uang, subtotal ck.uang, catatan text
);

create table ck.stok_opname (
  id uuid primary key default gen_random_uuid(), nomor ck.teks not null unique, tanggal date not null,
  status text not null check(status in ('Draf','Tersimpan','Void')),  catatan text,
  dibuat_oleh uuid not null references auth.users, dibuat_pada timestamptz not null default now(),
  diubah_oleh uuid references auth.users, diubah_pada timestamptz, void_oleh uuid references auth.users,
  void_pada timestamptz, alasan_void ck.teks
);
create index stok_opname_daftar on ck.stok_opname(tanggal desc,nomor);
create table ck.stok_opname_baris (
  id uuid primary key default gen_random_uuid(), opname_id uuid not null references ck.stok_opname,
  urutan integer not null check(urutan > 0), unique(opname_id,urutan),
  jenis_item ck.jenis_item not null, item_id uuid not null, stok_sistem ck.jumlah, rincian_satuan jsonb not null, stok_fisik ck.jumlah check(stok_fisik >= 0), selisih ck.jumlah, catatan text
);

create table ck.stok_terbuang (
  id uuid primary key default gen_random_uuid(), nomor ck.teks not null unique, tanggal date not null,
  status text not null check(status in ('Draf','Tersimpan','Void')), otomatis_qc boolean not null default false, log_rujukan_id uuid, catatan text,
  dibuat_oleh uuid not null references auth.users, dibuat_pada timestamptz not null default now(),
  diubah_oleh uuid references auth.users, diubah_pada timestamptz, void_oleh uuid references auth.users,
  void_pada timestamptz, alasan_void ck.teks
);
create index stok_terbuang_daftar on ck.stok_terbuang(tanggal desc,nomor);
create table ck.stok_terbuang_baris (
  id uuid primary key default gen_random_uuid(), terbuang_id uuid not null references ck.stok_terbuang,
  urutan integer not null check(urutan > 0), unique(terbuang_id,urutan),
  jenis_item ck.jenis_item not null, item_id uuid not null, satuan ck.teks not null, konversi ck.positif not null, qty ck.jumlah check(qty >= 0), qty_dasar ck.jumlah, alasan text check(alasan in ('Kedaluwarsa','Rusak','Gagal QC','Lainnya')), catatan text
);

create table ck.riwayat_status (
  id bigint generated always as identity primary key, jenis_dokumen text not null, dokumen_id uuid not null,
  waktu timestamptz not null default now(), status text not null, oleh uuid not null references auth.users, catatan text
);
create index riwayat_status_dokumen on ck.riwayat_status(jenis_dokumen,dokumen_id,id);
create table ck.stok_saldo (
  jenis_item ck.jenis_item not null, item_id uuid not null, primary key(jenis_item,item_id),
  saldo ck.jumlah not null default 0, harga_modal ck.uang, status_stok text not null default 'Normal'
    check(status_stok in ('Normal','Di bawah Min','Minus')), terakhir_opname date, diperbarui_pada timestamptz
);
create table ck.kartu_stok (
  urutan_simpan bigint generated always as identity primary key, jenis_item ck.jenis_item not null, item_id uuid not null,
  foreign key(jenis_item,item_id) references ck.stok_saldo, tanggal date not null, jenis_mutasi text not null,
  kolom_daftar text not null check(kolom_daftar in ('Awal','Faktur','Terbuang','Selisih Hitung','Telat Input')),
  perubahan ck.jumlah not null, stok_setelah ck.jumlah not null, jenis_dokumen text not null, dokumen_id uuid not null,
  posisi_id uuid not null, catatan text, dibuat_oleh uuid not null references auth.users, dibuat_pada timestamptz not null default now()
);
create index kartu_stok_periode on ck.kartu_stok(jenis_item,item_id,tanggal,urutan_simpan);
create function ck.tolak_ubah_kartu() returns trigger language plpgsql set search_path='' as $$
begin
  raise exception 'KARTU_HANYA_TAMBAH';
end $$;
create trigger jaga_kartu before update or delete or truncate on ck.kartu_stok
for each statement execute function ck.tolak_ubah_kartu();
create table ck.riwayat_harga_bahan (
  id bigint generated always as identity primary key, bahan_id uuid not null references ck.bahan,
  tanggal date not null, faktur_id uuid not null references ck.faktur, harga_faktur_per_dasar ck.uang not null,
  harga_modal_sebelum ck.uang, harga_modal_sesudah ck.uang not null, selisih numeric, persen_naik numeric,
  void boolean not null default false, unique(bahan_id,faktur_id)
);
revoke all on all tables in schema ck from public, anon, authenticated;
revoke all on all sequences in schema ck from public, anon, authenticated;
do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname='ck' loop
    execute format('alter table ck.%I enable row level security', t.tablename);
  end loop;
end $$;

create index bahan_nama on ck.bahan(lower(nama));
create index faktur_po on ck.faktur(po_id,status);
create index faktur_baris_po on ck.faktur_baris(po_baris_id);
