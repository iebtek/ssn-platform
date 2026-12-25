-- P144: Monitor menentukan apakah bahan ditagih stok minimum dan jadwal opname.
-- Definisi terbaru ditambal supaya guard baca dan hak eksekusi tetap sama.
do $$
declare
  fungsi regprocedure;
  asli text;
  definisi text;
begin
  foreach fungsi in array array['public.ck_opname_hari_ini(date)','ck.ck_beranda(jsonb)']::regprocedure[] loop
    asli:=pg_get_functiondef(fungsi);
    definisi:=replace(asli,'jsonb_typeof(b.frekuensi_opname)=''object''',
      'b.monitor and jsonb_typeof(b.frekuensi_opname)=''object''');
    if definisi=asli then raise exception 'Filter jadwal bahan tidak ditemukan pada %',fungsi; end if;
    if fungsi='ck.ck_beranda(jsonb)'::regprocedure then
      asli:=definisi;
      definisi:=replace(asli,'b.min_stok as minimum','case when b.monitor then b.min_stok end as minimum');
      if definisi=asli then raise exception 'Kolom minimum Beranda tidak ditemukan'; end if;
    end if;
    execute definisi;
  end loop;
end $$;
