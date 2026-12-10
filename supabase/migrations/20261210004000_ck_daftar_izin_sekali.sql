-- Evaluasi izin per kueri, dengan kontrak baris dan harga yang sama.
create or replace view public.ck_purchase_order with (security_barrier=true) as
select id, nomor, tanggal, status, supplier_id,
  case when (select public.boleh_lihat_harga()) then total end as total,
  catatan, dibuat_oleh, dibuat_pada, diubah_oleh, diubah_pada, void_oleh, void_pada, alasan_void,
  array(
    select b.nama::text
    from ck.purchase_order_baris l
    join ck.bahan b on b.id = l.bahan_id
    where l.po_id = p.id
    order by l.urutan
  ) as barang, p.peran_pembuat
from ck.purchase_order p
where (select public.boleh_buka_ck());

create or replace view public.ck_daftar_stok with (security_barrier=true) as
select s.jenis_item,s.item_id,b.nama,b.kategori_id,u.satuan,b.min_stok,s.saldo,s.status_stok,s.terakhir_opname,
  case when (select public.boleh_lihat_harga()) then s.harga_modal end harga_modal,
  null::text jenis_produk,null::uuid produk_induk_id,null::text nama_varian,null::numeric isi_per_varian
from ck.stok_saldo s join ck.bahan b on s.jenis_item='bahan' and s.item_id=b.id
left join ck.bahan_satuan u on u.bahan_id=b.id and u.urutan=1
where (select public.boleh_buka_ck()) and b.dihapus_pada is null
union all
select 'produk',p.id,p.nama,p.kategori_id,p.satuan_hasil,null::ck.jumlah,coalesce(s.saldo,0)::ck.jumlah,coalesce(s.status_stok,'Normal'),s.terakhir_opname,
  case when (select public.boleh_lihat_harga()) then s.harga_modal end,
  p.jenis_produk,p.produk_induk_id,
  case when p.jenis_produk='Varian' then coalesce(a.nama,p.kemasan,
    nullif(btrim(substr(p.nama,length(i.nama)+1)),''),p.nama) end,
  coalesce(r.isi,p.konversi_per_kemasan)::numeric
from ck.produk p left join ck.stok_saldo s on s.jenis_item='produk' and s.item_id=p.id
left join ck.produk i on i.id=p.produk_induk_id
left join ck.acuan_packing a on a.id=p.acuan_packing_id
left join lateral (
  select k.isi from ck.resep_kemasan k join ck.resep_versi v on v.id=k.versi_id
  where p.jenis_produk='Varian' and k.varian_id=p.id and v.status in ('Aktif','Diganti')
  order by (v.status='Aktif') desc,v.nomor desc limit 1
) r on true
where (select public.boleh_buka_ck()) and p.dihapus_pada is null;

-- BUG-13 sudah mengoptimalkan harga dan rincian cek; samakan juga bentuk cek akses CK.
create or replace view public.ck_faktur with (security_barrier=true) as
select id, nomor, tanggal, status, supplier_id, po_id, sumber,
  case when (select public.boleh_lihat_harga()) then total end as total,
  catatan, dibuat_oleh, dibuat_pada, diubah_oleh, diubah_pada, void_oleh, void_pada, alasan_void,
  nomor_supplier,
  array(
    select b.nama::text
    from ck.faktur_baris l
    join ck.bahan b on b.id = l.bahan_id
    where l.faktur_id = f.id
    order by l.urutan
  ) as barang, f.peran_pembuat,
  f.status_bayar,
  f.foto_nota, f.nota_lama,
  f.alasan_bayar,
  case when (select public.peran_saya() in ('owner','manager','purchasing')) then f.ringkasan_cek end as ringkasan_cek,
  case when (select public.peran_saya() in ('owner','manager','purchasing')) then f.selisih_cek end as selisih_cek,
  f.alasan_tanpa_nota,
  (f.status='Diterima' and f.status_bayar='menunggu_baca' and exists (
    select from ck.faktur_baca_nota b
    where b.faktur_id=f.id and b.dibuat_pada=f.mulai_baca_nota and b.selesai_pada is null
  )) is true as sedang_baca_nota, f.jatuh_tempo
from ck.faktur f
where (select public.boleh_buka_ck());
