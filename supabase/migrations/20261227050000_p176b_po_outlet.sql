-- P176-B · dokumen pesanan Outlet dan riwayatnya.
create table outlet.purchase_order (
  id uuid primary key default gen_random_uuid(),
  outlet_id text not null references hrd.outlet(id) on delete restrict check (outlet_id not in ('00','HO')),
  nomor text not null unique,
  tanggal date not null,
  sumber text not null check (sumber in ('CK','supplier_luar')),
  supplier_id uuid references ck.supplier(id) on delete restrict,
  supplier_nama text not null,
  status text not null check (status in ('Draf','Menunggu','Diproses','Diterima','Void')),
  catatan text not null default '',
  total numeric not null default 0,
  pengambilan jsonb,
  revisi integer not null default 1,
  dibuat_oleh uuid references auth.users(id) on delete set null default auth.uid(),
  dibuat_pada timestamptz not null default statement_timestamp(),
  diubah_oleh uuid references auth.users(id) on delete set null,
  diubah_pada timestamptz,
  final_oleh uuid references auth.users(id) on delete set null,
  final_pada timestamptz,
  void_oleh uuid references auth.users(id) on delete set null,
  void_pada timestamptz,
  alasan_void text,
  check ((sumber = 'supplier_luar') = (supplier_id is not null)),
  check (sumber = 'supplier_luar' or pengambilan is null)
);
create index purchase_order_outlet_tanggal on outlet.purchase_order (outlet_id, tanggal desc, nomor desc);
create index purchase_order_supplier_draf on outlet.purchase_order (supplier_id) where status='Draf';

create table outlet.purchase_order_baris (
  id uuid primary key default gen_random_uuid(),
  po_id uuid not null references outlet.purchase_order(id) on delete cascade,
  bahan_id uuid not null references outlet.bahan(id) on delete restrict,
  urutan integer not null,
  nama text not null,
  satuan text not null,
  konversi numeric not null,
  qty numeric,
  qty_dasar numeric,
  harga_satuan numeric,
  subtotal numeric,
  alasan_harga text,
  unique (po_id,bahan_id)
);
create index purchase_order_baris_bahan on outlet.purchase_order_baris (bahan_id);

create table outlet.purchase_order_riwayat (
  id bigint generated always as identity primary key,
  po_id uuid not null references outlet.purchase_order(id) on delete cascade,
  status text not null,
  pelaku uuid references auth.users(id) on delete set null default auth.uid(),
  waktu timestamptz not null default statement_timestamp(),
  alasan text
);
create index purchase_order_riwayat_po on outlet.purchase_order_riwayat (po_id,id);

create table outlet.nomor_purchase_order (
  outlet_id text not null,
  bulan date not null,
  urut integer not null,
  primary key (outlet_id,bulan)
);

create table outlet.simpan_purchase_order (
  pelaku uuid not null references auth.users(id) on delete cascade,
  permintaan uuid not null,
  po_id uuid not null references outlet.purchase_order(id) on delete cascade,
  hasil jsonb not null,
  primary key (pelaku,permintaan)
);

alter table outlet.purchase_order enable row level security;
alter table outlet.purchase_order_baris enable row level security;
alter table outlet.purchase_order_riwayat enable row level security;
alter table outlet.nomor_purchase_order enable row level security;
alter table outlet.simpan_purchase_order enable row level security;
revoke all on outlet.purchase_order, outlet.purchase_order_baris, outlet.purchase_order_riwayat,
  outlet.nomor_purchase_order, outlet.simpan_purchase_order from public, anon, authenticated;

create function outlet.nomor_po(tujuan text, tanggal date) returns text
language plpgsql set search_path='' as $$
declare
  bulan_dokumen date := date_trunc('month',tanggal::timestamp)::date;
  urut_baru integer;
begin
  insert into outlet.nomor_purchase_order as n(outlet_id,bulan,urut)
  values(tujuan,bulan_dokumen,1)
  on conflict (outlet_id,bulan) do update set urut=n.urut+1
  returning urut into urut_baru;
  return 'PO-'||tujuan||'-'||to_char(bulan_dokumen,'YYMM')||'-'||lpad(urut_baru::text,greatest(3,length(urut_baru::text)),'0');
end $$;
