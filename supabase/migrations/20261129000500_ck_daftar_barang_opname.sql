-- NULL menempati baris dengan master yang tidak aktif agar jumlah baris historis tetap dapat dihitung.
create or replace view public.ck_stok_opname with (security_barrier = true) as
select id, nomor, tanggal, status, catatan, dibuat_oleh, dibuat_pada,
       diubah_oleh, diubah_pada, void_oleh, void_pada, alasan_void,
       array(
         select coalesce(b.nama, p.nama)::text
         from ck.stok_opname_baris r
         left join ck.bahan b on r.jenis_item = 'bahan' and b.id = r.item_id and b.status = 'aktif' and b.dihapus_pada is null
         left join ck.produk p on r.jenis_item = 'produk' and p.id = r.item_id and p.status = 'aktif'
         where r.opname_id = stok_opname.id
         order by r.urutan
       ) as barang
from ck.stok_opname where public.boleh_buka_ck();

create or replace view public.ck_stok_terbuang with (security_barrier = true) as
select id, nomor, tanggal, status, otomatis_qc, log_rujukan_id, catatan, dibuat_oleh,
       dibuat_pada, diubah_oleh, diubah_pada, void_oleh, void_pada, alasan_void, otomatis_sistem,
       array(
         select coalesce(b.nama, p.nama)::text
         from ck.stok_terbuang_baris r
         left join ck.bahan b on r.jenis_item = 'bahan' and b.id = r.item_id and b.status = 'aktif' and b.dihapus_pada is null
         left join ck.produk p on r.jenis_item = 'produk' and p.id = r.item_id and p.status = 'aktif'
         where r.terbuang_id = stok_terbuang.id
         order by r.urutan
       ) as barang
from ck.stok_terbuang where public.boleh_buka_ck();
