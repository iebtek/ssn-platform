-- Hak bukti mengikuti pembuat sumber tugas, termasuk saat dibaca dari Faktur terkait.
create function hrd.boleh_baca_bukti_ambil(pembuat uuid) returns boolean
language sql stable set search_path='' as $$
  select coalesce(public.peran_saya() in ('owner','manager','logistik')
    or (public.peran_saya()='purchasing' and pembuat=auth.uid()),false)
$$;

create function hrd.isian_ambil_dokumen(a hrd.ambil_barang, d hrd.dokumen_ambil) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object('perlu_dicek',a.alasan_lokasi is not null) ||
    case when hrd.boleh_baca_bukti_ambil(d.dibuat_oleh) then hrd.isian_ambil(a,d)
    else jsonb_build_object('id',a.id,'po_id',a.po_id,'faktur_id',a.faktur_id,
      'tanggal',a.tanggal,'tujuan',coalesce(a.outlet_id,'lain'),'alamat',a.alamat,'catatan',a.catatan,
      'status',hrd.status_ambil(a,d.status,statement_timestamp())) end
$$;

create or replace function public.hrd_boleh_baca_foto_logistik(data text) returns boolean
language sql stable security definer set search_path='' as $$
  select (
    public.peran_saya() in ('owner','manager','logistik') and exists (
      select from hrd.log_checkpoint c where c.foto=data and
        (public.peran_saya() in ('owner','manager') or c.pelaku=auth.uid()))
  ) or exists (
    select from hrd.ambil_barang a join hrd.dokumen_ambil d on d.id=a.id and d.dari_po=(a.po_id is not null)
    where a.foto=data and hrd.boleh_baca_bukti_ambil(d.dibuat_oleh))
$$;

create or replace function public.hrd_pengambilan_po(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  id_po uuid := nullif(data->>'id','')::uuid;
  po ck.purchase_order;
  info jsonb;
  hak boolean;
begin
  perform hrd.periksa(array['owner','manager','purchasing','inventory']::public.peran[]);
  select * into po from ck.purchase_order p where p.id=id_po;
  if id_po is not null and po.status='Draf' and public.peran_saya()='purchasing'
    and po.dibuat_oleh is distinct from auth.uid() then
    return hrd.opsi_ambil(null,false,false);
  end if;
  hak:=public.peran_saya()='owner' or (public.peran_saya()='purchasing' and (id_po is null or po.dibuat_oleh=auth.uid()));
  select hrd.isian_ambil_dokumen(a,d) into info from hrd.ambil_barang a
    join hrd.dokumen_ambil d on d.id=a.po_id and d.dari_po where a.po_id=id_po;
  return hrd.opsi_ambil(coalesce(info,po.pengambilan),coalesce(hak and (id_po is null or po.status='Draf'),false),
    coalesce(hak and po.status not in ('Draf','Void'),false));
end $$;

create or replace function public.hrd_pengambilan_faktur(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  faktur uuid := nullif(data->>'id','')::uuid;
  f ck.faktur;
  id_po uuid := nullif(data->>'po_id','')::uuid;
  info jsonb;
  hak boolean;
begin
  perform hrd.periksa(array['owner','manager','purchasing','inventory']::public.peran[]);
  if faktur is not null then
    select * into f from ck.faktur dok where dok.id=faktur;
    id_po:=f.po_id;
  end if;
  select hrd.isian_ambil_dokumen(a,d) into info from hrd.ambil_barang a
    join hrd.dokumen_ambil d on d.id=a.faktur_id and not d.dari_po
    where a.faktur_id=f.id and (d.status<>'Draf' or public.peran_saya()='owner'
      or (public.peran_saya()='purchasing' and d.dibuat_oleh=auth.uid()));
  hak:=info is not null and f.status='Diterima' and
    (public.peran_saya()='owner' or (public.peran_saya()='purchasing' and f.dibuat_oleh=auth.uid()));
  if info is null and id_po is not null then
    select hrd.isian_ambil_dokumen(a,d) into info from hrd.ambil_barang a
      join hrd.dokumen_ambil d on d.id=a.po_id and d.dari_po
      where a.po_id=id_po and d.status<>'Draf';
  end if;
  return hrd.opsi_ambil(info,false,coalesce(hak,false));
end $$;

revoke all on function hrd.boleh_baca_bukti_ambil(uuid),
  hrd.isian_ambil_dokumen(hrd.ambil_barang,hrd.dokumen_ambil) from public,anon,authenticated;
