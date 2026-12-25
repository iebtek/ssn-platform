-- Salinan blok data lama migrasi 20261225000200. Tes menjalankannya pada data uji lalu rollback.
do $$
declare jumlah integer;
begin
  with diubah as (
    update ck.bahan set monitor=true
    where dihapus_pada is null and not monitor and jsonb_typeof(frekuensi_opname)='object'
    returning id,min_stok
  ), status_baru as (
    update ck.stok_saldo s set status_stok=case when s.saldo<0 then 'Minus' when s.saldo<d.min_stok
      then 'Di bawah Min' else 'Normal' end
    from diubah d where s.jenis_item='bahan' and s.item_id=d.id
  )
  select count(*) into jumlah from diubah;
  raise notice 'P144: Monitor dinyalakan untuk % bahan',jumlah;
end $$;
