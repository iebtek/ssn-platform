-- P151: bahan hanya ditagih opname bila dimonitor. Tambal definisi hidup agar hak baca Finance tetap.
do $$
declare
  asli text:=pg_get_functiondef('public.ck_opname_hari_ini(date)'::regprocedure);
  definisi text:=replace(asli,'from ck.bahan b where b.status=''aktif'' and b.dihapus_pada is null',
    'from ck.bahan b where b.status=''aktif'' and b.dihapus_pada is null and b.monitor');
begin
  if definisi=asli then raise exception 'Daftar bahan opname tidak ditemukan'; end if;
  execute definisi;
end $$;

-- Beranda tidak mengirim minimum untuk bahan yang tidak dimonitor.
do $$
declare
  asli text:=pg_get_functiondef('ck.ck_beranda(jsonb)'::regprocedure);
  definisi text:=replace(asli,'b.min_stok as minimum','case when b.monitor then b.min_stok end as minimum');
begin
  if definisi=asli then raise exception 'Minimum Beranda tidak ditemukan'; end if;
  execute definisi;
end $$;

-- P151 (208 A): sekali saja, bahan yang sudah berjadwal ikut dimonitor.
with diubah as (
  update ck.bahan set monitor=true
  where dihapus_pada is null and not monitor and jsonb_typeof(frekuensi_opname)='object'
  returning id,min_stok
)
update ck.stok_saldo s set status_stok=case when s.saldo<0 then 'Minus' else ck.status_min(s.saldo,d.min_stok) end
from diubah d where s.jenis_item='bahan' and s.item_id=d.id;
