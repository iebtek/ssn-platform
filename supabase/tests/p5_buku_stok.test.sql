begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(1);

-- Jalankan kembali setelah skenario Playwright untuk memeriksa saldo seluruh jalur.
select is_empty($$
  select s.jenis_item, s.item_id, s.saldo, coalesce(sum(k.perubahan), 0) as buku
  from ck.stok_saldo s
  left join ck.kartu_stok k using (jenis_item, item_id)
  group by s.jenis_item, s.item_id, s.saldo
  having s.saldo <> coalesce(sum(k.perubahan), 0)
$$, 'saldo setiap barang cocok dengan jumlah perubahan buku stok');

select * from finish();
rollback;
