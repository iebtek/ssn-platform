-- Katalog Acuan membaca saldo berhalaman. Periksa hak harga sekali per kueri.
create or replace view public.ck_stok_saldo with (security_barrier=true) as
select s.jenis_item,s.item_id,s.saldo,
  case when (select public.boleh_lihat_harga()) then s.harga_modal end as harga_modal,
  s.status_stok,s.terakhir_opname,s.diperbarui_pada
from ck.stok_saldo s
where (select public.boleh_buka_ck());
