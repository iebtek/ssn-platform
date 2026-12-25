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
