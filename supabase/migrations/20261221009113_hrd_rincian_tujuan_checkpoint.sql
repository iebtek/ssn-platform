-- Detail mengikuti hak foto Checkpoint. Logistik lain hanya menerima fakta kedatangan.
create function public.hrd_detail_checkpoint(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare c hrd.log_checkpoint;
begin
  perform hrd.periksa(array['owner','manager','logistik']::public.peran[]);
  select * into c from hrd.log_checkpoint l where l.id=(data->>'id')::uuid and l.jenis='Tiba';
  if not found then raise exception 'Catatan tiba tidak ditemukan.'; end if;
  return jsonb_build_object('waktu',c.waktu,'batas',c.batas,'status',hrd.status_checkpoint(c),'offline',c.offline)
    || case when public.peran_saya() in ('owner','manager') or c.pelaku=auth.uid() then
      jsonb_build_object('foto',c.foto,'alasan_lokasi',c.alasan_lokasi,'penyebab_telat',c.penyebab_telat,'keterangan',c.keterangan)
      else '{}'::jsonb end;
end $$;
revoke all on function public.hrd_detail_checkpoint(jsonb) from public,anon,authenticated;
grant execute on function public.hrd_detail_checkpoint(jsonb) to authenticated;
