-- Hak harga tetap diperiksa di server, sekali untuk setiap kueri katalog.
-- Subkueri tanpa korelasi menjadi InitPlan dan tidak diulang untuk tiap satuan.
create or replace view public.ck_bahan_satuan with (security_barrier=true) as
select s.id,s.bahan_id,s.urutan,s.satuan,s.konversi_ke_dasar,
  case when (select public.boleh_lihat_harga()) then s.harga_beli end as harga_beli,
  s.sku,s.status
from ck.bahan_satuan s
where public.boleh_buka_ck()
  and exists(select from ck.bahan b where b.id=s.bahan_id and b.dihapus_pada is null);
