create table ck.harga_jual (
  jenis_item ck.jenis_item not null, item_id uuid not null,
  harga ck.uang, diubah_oleh uuid not null references auth.users, diubah_pada timestamptz not null,
  primary key(jenis_item,item_id)
);

create table ck.riwayat_harga_jual (
  id bigint generated always as identity primary key,
  jenis_item ck.jenis_item not null, item_id uuid not null,
  harga_lama ck.uang, harga_baru ck.uang, oleh uuid not null references auth.users,
  waktu timestamptz not null,
  foreign key(jenis_item,item_id) references ck.harga_jual
);
create index riwayat_harga_jual_item on ck.riwayat_harga_jual(jenis_item,item_id,id);
create function ck.catat_harga_jual() returns trigger language plpgsql set search_path='' as $$
begin
  if new.harga is distinct from old.harga then
    insert into ck.riwayat_harga_jual(jenis_item,item_id,harga_lama,harga_baru,oleh,waktu)
    values(new.jenis_item,new.item_id,old.harga,new.harga,new.diubah_oleh,new.diubah_pada);
  end if;
  return null;
end $$;
create trigger catat_harga_jual after insert or update on ck.harga_jual
  for each row execute function ck.catat_harga_jual();
create function ck.tolak_ubah_riwayat_harga_jual() returns trigger language plpgsql set search_path='' as $$
begin
  raise exception 'RIWAYAT_HARGA_JUAL_HANYA_TAMBAH';
end $$;
create trigger jaga_riwayat_harga_jual before update or delete or truncate on ck.riwayat_harga_jual
  for each statement execute function ck.tolak_ubah_riwayat_harga_jual();

create table ck.penjualan (
  id uuid primary key default gen_random_uuid(), nomor ck.teks not null unique, tanggal date not null,
  pembeli_id uuid not null references ck.pembeli on delete restrict,
  pembeli_nama ck.teks, pembeli_telepon text,
  status text not null check(status in ('Draf','Final','Void')), total ck.uang not null default 0, catatan text,
  dibuat_oleh uuid not null references auth.users, dibuat_pada timestamptz not null default now(),
  diubah_oleh uuid references auth.users, diubah_pada timestamptz,
  final_oleh uuid references auth.users, final_pada timestamptz,
  void_oleh uuid references auth.users, void_pada timestamptz, alasan_void ck.teks
);
create index penjualan_daftar on ck.penjualan(tanggal desc,nomor);
create index penjualan_pembeli on ck.penjualan(pembeli_id);

create table ck.penjualan_baris (
  penjualan_id uuid not null references ck.penjualan on delete cascade,
  urutan integer not null check(urutan>0), jenis_item ck.jenis_item not null, item_id uuid not null,
  nama_barang ck.teks not null, satuan ck.teks not null, konversi ck.positif not null,
  qty ck.jumlah check(qty>=0), qty_dasar ck.jumlah,
  harga_jual_master ck.uang, harga ck.uang, subtotal ck.uang not null,
  harga_diubah boolean not null, harga_diubah_oleh uuid references auth.users,
  primary key(penjualan_id,urutan), unique(penjualan_id,jenis_item,item_id),
  check(harga_diubah=(harga_diubah_oleh is not null))
);
create index penjualan_baris_barang on ck.penjualan_baris(jenis_item,item_id);

alter table ck.harga_jual enable row level security;
alter table ck.riwayat_harga_jual enable row level security;
alter table ck.penjualan enable row level security;
alter table ck.penjualan_baris enable row level security;
revoke all on ck.harga_jual,ck.riwayat_harga_jual,ck.penjualan,ck.penjualan_baris from public,anon,authenticated;
revoke all on sequence ck.riwayat_harga_jual_id_seq from public,anon,authenticated;

-- Satuan jual adalah satuan dasar bahan atau satu kemasan (satuan dasar varian).
create view ck.katalog_penjualan as
select 'produk'::ck.jenis_item jenis_item,p.id item_id,p.kode sku,p.nama,
  coalesce(a.nama,p.kemasan,nullif(btrim(substr(p.nama,length(i.nama)+1)),''),p.nama) nama_varian,
  p.satuan_hasil satuan,i.id kelompok_id,i.nama kelompok_nama,i.kategori_id,k.nama kategori
from ck.produk p join ck.produk i on i.id=p.produk_induk_id
left join ck.acuan_packing a on a.id=p.acuan_packing_id
left join ck.kategori k on k.id=i.kategori_id
where p.jenis_produk='Varian' and p.status='aktif' and p.dihapus_pada is null
  and i.jenis_produk='Produk' and i.status='aktif' and i.dihapus_pada is null
union all
select 'bahan',b.id,b.sku,b.nama,b.nama,s.satuan,null,'Bahan Baku',b.kategori_id,k.nama
from ck.bahan b join ck.bahan_satuan s on s.bahan_id=b.id and s.urutan=1 and s.status='aktif'
left join ck.kategori k on k.id=b.kategori_id
where b.bisa_dijual and b.status='aktif' and b.dihapus_pada is null;
revoke all on ck.katalog_penjualan from public,anon,authenticated;
