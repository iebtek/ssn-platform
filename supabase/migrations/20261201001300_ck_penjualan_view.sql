-- Satu baris per barang yang dapat dijual. Kelompok Bahan Baku berada paling akhir.
create view public.ck_harga_produk with (security_barrier=true) as
select k.jenis_item,k.item_id,k.sku,k.nama,k.nama_varian,k.satuan,
  k.kelompok_id,k.kelompok_nama,k.kategori_id,k.kategori,
  count(*) over (partition by k.jenis_item,k.kelompok_id) as jumlah_kelompok,
  coalesce(s.saldo,0) stok_ck,h.harga harga_jual,
  case when public.boleh_lihat_harga() then s.harga_modal end harga_modal,
  case when public.boleh_lihat_harga() then h.harga-s.harga_modal end margin,
  case when public.boleh_lihat_harga() then round((h.harga-s.harga_modal)*100/nullif(h.harga,0),1) end margin_persen,
  h.diubah_oleh,h.diubah_pada
from ck.katalog_penjualan k
left join ck.harga_jual h using(jenis_item,item_id)
left join ck.stok_saldo s using(jenis_item,item_id)
where public.boleh_buka_ck()
order by (k.jenis_item='bahan'),k.kelompok_nama,k.kelompok_id,k.nama_varian,k.item_id;

create view public.ck_penjualan with (security_barrier=true) as
select p.id,p.nomor,p.tanggal,p.pembeli_id,coalesce(p.pembeli_nama,b.nama) pembeli_nama,
  coalesce(p.pembeli_telepon,b.telepon) pembeli_telepon,p.status,p.total,p.catatan,
  p.dibuat_oleh,p.dibuat_pada,p.diubah_oleh,p.diubah_pada,p.final_oleh,p.final_pada,
  p.void_oleh,p.void_pada,p.alasan_void,
  coalesce(r.barang,array[]::text[]) barang,r.total_barang
from ck.penjualan p join ck.pembeli b on b.id=p.pembeli_id
cross join lateral (
  select array_agg(x.nama_barang::text order by x.urutan) barang,count(*)::integer total_barang
  from ck.penjualan_baris x where x.penjualan_id=p.id
) r
where public.boleh_buka_ck();

create view public.ck_penjualan_baris with (security_barrier=true) as
select penjualan_id,urutan,jenis_item,item_id,nama_barang,satuan,konversi,qty,qty_dasar,
  harga_jual_master,harga,subtotal,harga_diubah,harga_diubah_oleh
from ck.penjualan_baris where public.boleh_buka_ck();

revoke all on public.ck_harga_produk,public.ck_penjualan,public.ck_penjualan_baris from public,anon,authenticated;
grant select on public.ck_harga_produk,public.ck_penjualan,public.ck_penjualan_baris to authenticated;
