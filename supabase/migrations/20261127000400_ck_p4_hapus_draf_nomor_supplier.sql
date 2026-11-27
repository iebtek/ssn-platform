alter table ck.faktur add column nomor_supplier varchar(50);

create or replace view public.ck_faktur with (security_barrier=true) as
select id, nomor, tanggal, status, supplier_id, po_id, sumber,
  case when public.boleh_lihat_harga() then total end as total,
  catatan, dibuat_oleh, dibuat_pada, diubah_oleh, diubah_pada, void_oleh, void_pada, alasan_void,
  nomor_supplier
from ck.faktur
where public.boleh_buka_ck();

create or replace function public.ck_simpan_faktur(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  hasil jsonb;
  nomor_masukan text := nullif(btrim(data->>'nomor_supplier'), '');
begin
  perform ck.periksa_akses();
  if char_length(data->>'nomor_supplier') > 50 then
    raise exception 'NOMOR_SUPPLIER_TERLALU_PANJANG';
  end if;
  hasil := ck.dokumen('FP', data, false);
  if data ? 'nomor_supplier' then
    update ck.faktur set nomor_supplier=nomor_masukan where id=(hasil->>'id')::uuid;
  end if;
  return hasil;
end $$;

create function ck.kunci_dokumen_pembelian(pref text, k uuid) returns text
language plpgsql set search_path='' as $$
declare
  status_dokumen text;
begin
  perform ck.periksa_akses();
  if pref='PO' then
    select status into status_dokumen from ck.purchase_order where id=k for update;
  else
    select status into status_dokumen from ck.faktur where id=k for update;
  end if;
  if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  return status_dokumen;
end $$;

create or replace function public.ck_void_po(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  if ck.kunci_dokumen_pembelian('PO', (data->>'id')::uuid)='Draf' then
    raise exception 'DOKUMEN_TERKUNCI';
  end if;
  return ck.dokumen('PO', data, true);
end $$;

create or replace function public.ck_void_faktur(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  if ck.kunci_dokumen_pembelian('FP', (data->>'id')::uuid)='Draf' then
    raise exception 'DOKUMEN_TERKUNCI';
  end if;
  return ck.dokumen('FP', data, true);
end $$;

create function public.ck_hapus_po_draf(id uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  if ck.kunci_dokumen_pembelian('PO', $1)<>'Draf' then
    raise exception 'DOKUMEN_TERKUNCI';
  end if;
  delete from ck.purchase_order_baris where po_id=$1;
  delete from ck.riwayat_status where jenis_dokumen='PO' and dokumen_id=$1;
  delete from ck.purchase_order d where d.id=$1;
end $$;

create function public.ck_hapus_faktur_draf(id uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  if ck.kunci_dokumen_pembelian('FP', $1)<>'Draf' then
    raise exception 'DOKUMEN_TERKUNCI';
  end if;
  delete from ck.faktur_baris where faktur_id=$1;
  delete from ck.riwayat_status where jenis_dokumen='FP' and dokumen_id=$1;
  delete from ck.faktur d where d.id=$1;
end $$;

revoke all on function ck.kunci_dokumen_pembelian(text,uuid) from public, anon, authenticated;
revoke all on function public.ck_hapus_po_draf(uuid), public.ck_hapus_faktur_draf(uuid) from public, anon;
grant execute on function public.ck_hapus_po_draf(uuid), public.ck_hapus_faktur_draf(uuid) to authenticated;
