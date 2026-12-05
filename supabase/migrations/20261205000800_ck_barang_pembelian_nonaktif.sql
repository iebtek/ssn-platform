-- Pertahankan akses dan penyamaran harga pada view PO; nama lama masih diperlukan untuk menghapus baris.
create or replace view public.ck_purchase_order_baris with (security_barrier=true) as
select p.id,p.po_id,p.urutan,p.bahan_id,p.satuan,p.konversi,p.qty,p.qty_dasar,
  case when public.boleh_lihat_harga() then p.harga_satuan end as harga_satuan,
  case when public.boleh_lihat_harga() then p.subtotal end as subtotal,p.catatan,
  b.nama as nama_bahan, (b.status='aktif' and b.dihapus_pada is null) as bahan_aktif
from ck.purchase_order_baris p join ck.bahan b on b.id=p.bahan_id
where public.boleh_buka_ck();

-- Tambahkan rincian pada penolakan lama tanpa menyalin ulang aturan dokumen dan buku stok.
do $$
declare
  definisi text := pg_get_functiondef('ck.dokumen(text,jsonb,boolean,boolean)'::regprocedure);
  lama text := $lama$if not found or (j='produk' and pref in ('PO','FP')) then raise exception 'BARANG_TIDAK_AKTIF'; end if;$lama$;
  baru text := $baru$if not found or (j='produk' and pref in ('PO','FP')) then
       if pref in ('PO','FP') then
         raise exception 'BARANG_TIDAK_AKTIF' using detail=jsonb_build_object('nama',
           case when j='bahan' then (select nama from ck.bahan where id=k)
                else (select nama from ck.produk where id=k) end)::text;
       end if;
       raise exception 'BARANG_TIDAK_AKTIF';
     end if;$baru$;
begin
  if strpos(definisi,lama)=0 then
    raise exception 'Validasi barang ck.dokumen tidak ditemukan.';
  end if;
  execute replace(definisi,lama,baru);
end $$;
