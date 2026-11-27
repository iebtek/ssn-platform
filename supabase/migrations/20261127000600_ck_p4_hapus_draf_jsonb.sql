drop function public.ck_hapus_po_draf(uuid);
drop function public.ck_hapus_faktur_draf(uuid);

create function public.ck_hapus_po_draf(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  k uuid;
begin
  perform ck.periksa_akses();
  k := nullif(data->>'id', '')::uuid;
  if ck.kunci_dokumen_pembelian('PO', k)<>'Draf' then
    raise exception 'DOKUMEN_TERKUNCI';
  end if;
  delete from ck.purchase_order_baris where po_id=k;
  delete from ck.riwayat_status where jenis_dokumen='PO' and dokumen_id=k;
  delete from ck.purchase_order where id=k;
  return jsonb_build_object('id', k);
end $$;

create function public.ck_hapus_faktur_draf(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  k uuid;
begin
  perform ck.periksa_akses();
  k := nullif(data->>'id', '')::uuid;
  if ck.kunci_dokumen_pembelian('FP', k)<>'Draf' then
    raise exception 'DOKUMEN_TERKUNCI';
  end if;
  delete from ck.faktur_baris where faktur_id=k;
  delete from ck.riwayat_status where jenis_dokumen='FP' and dokumen_id=k;
  delete from ck.faktur where id=k;
  return jsonb_build_object('id', k);
end $$;

revoke all on function public.ck_hapus_po_draf(jsonb), public.ck_hapus_faktur_draf(jsonb) from public, anon;
grant execute on function public.ck_hapus_po_draf(jsonb), public.ck_hapus_faktur_draf(jsonb) to authenticated;
