-- Default applies to new rows inserted by ck.dokumen, while historical rows stay null.
alter table ck.purchase_order add column peran_pembuat public.peran;
alter table ck.faktur add column peran_pembuat public.peran;
alter table ck.purchase_order alter column peran_pembuat set default public.peran_saya();
alter table ck.faktur alter column peran_pembuat set default public.peran_saya();

create or replace view public.ck_purchase_order with (security_barrier=true) as
select id, nomor, tanggal, status, supplier_id,
  case when public.boleh_lihat_harga() then total end as total,
  catatan, dibuat_oleh, dibuat_pada, diubah_oleh, diubah_pada, void_oleh, void_pada, alasan_void,
  array(
    select b.nama::text
    from ck.purchase_order_baris l
    join ck.bahan b on b.id = l.bahan_id
    where l.po_id = p.id
    order by l.urutan
  ) as barang, p.peran_pembuat
from ck.purchase_order p
where public.boleh_buka_ck();

create or replace view public.ck_faktur with (security_barrier=true) as
select id, nomor, tanggal, status, supplier_id, po_id, sumber,
  case when public.boleh_lihat_harga() then total end as total,
  catatan, dibuat_oleh, dibuat_pada, diubah_oleh, diubah_pada, void_oleh, void_pada, alasan_void,
  nomor_supplier,
  array(
    select b.nama::text
    from ck.faktur_baris l
    join ck.bahan b on b.id = l.bahan_id
    where l.faktur_id = f.id
    order by l.urutan
  ) as barang, f.peran_pembuat
from ck.faktur f
where public.boleh_buka_ck();
