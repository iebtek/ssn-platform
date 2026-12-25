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

-- Data lama (208 A), sekali: bahan berjadwal tetap ditagih opname.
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
