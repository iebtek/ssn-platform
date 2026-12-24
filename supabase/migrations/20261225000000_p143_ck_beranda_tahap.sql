-- P143: tambah hitungan tahap tampilan untuk Beranda CK. Status dokumen dan kunci lama tidak berubah.
-- Syarat siap_kemas sama dengan tahapTampilanLog di packages/domain/src/produksi/log.ts.
create or replace function public.ck_beranda(data jsonb default '{}'::jsonb) returns jsonb
language sql stable security definer set search_path='' as $$
  with dasar as materialized (select ck.ck_beranda(data) as isi),
  log_hari as (
    select l.id, l.rencana_baris_id, l.status,
      l.status='Dimasak' and p.jenis_produk is distinct from 'Sub Produk'
        and l.hasil_real>l.tidak_layak_masak as siap_kemas
    from dasar
    join ck.log_produksi l on l.tanggal=(dasar.isi->>'hari')::date and l.status<>'Void'
    join ck.produk p on p.id=l.produk_id
  )
  select jsonb_set(
      jsonb_set(dasar.isi, '{produksi,hariIni}', (dasar.isi#>'{produksi,hariIni}') || (
        select jsonb_build_object(
          'tahapDipacking', count(*) filter(where siap_kemas),
          'tahapPeriksa', count(*) filter(where status='Dipacking' or (status='Dimasak' and not siap_kemas)))
        from log_hari)),
      '{produksi,rencana}', coalesce((
        select jsonb_agg(r.baris || jsonb_build_object('bisaDikemas', exists(
          select from log_hari l where l.siap_kemas
            and (r.baris->>'id')::uuid in (l.id, l.rencana_baris_id))) order by r.urut)
        from jsonb_array_elements(dasar.isi#>'{produksi,rencana}') with ordinality as r(baris, urut)), '[]'))
    || jsonb_build_object('opname', public.ck_opname_hari_ini((dasar.isi->>'hari')::date))
  from dasar
$$;
