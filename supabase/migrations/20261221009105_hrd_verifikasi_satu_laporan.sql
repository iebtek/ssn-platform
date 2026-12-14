create or replace function public.hrd_verifikasi_maintenance(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  p public.peran := public.peran_saya();
  ids uuid[];
  diproses integer;
  bulan_final date;
  pilihan text := data->>'verifikasi';
  alasan text := nullif(btrim(data->>'alasan'),'');
begin
  if p is null or p not in ('owner','manager') then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
  if not coalesce(pilihan in ('Sesuai','Belum sesuai'),false) or
    (pilihan='Belum sesuai' and alasan is null) or length(alasan)>1000 then
    raise exception 'Periksa keputusan dan alasan verifikasi.';
  end if;
  select array_agg(distinct nilai::uuid) into ids from jsonb_array_elements_text(data->'ids') nilai;
  if coalesce(cardinality(ids),0)=0 then raise exception 'Pilih laporan.'; end if;
  if jsonb_array_length(data->'ids')<>1 then raise exception 'Verifikasi satu laporan setiap kali.'; end if;
  perform 1 from hrd.kerusakan where id=any(ids) order by id for update;
  select b.bulan into bulan_final from hrd.kerusakan r join hrd.maintenance_bulan b
    on b.bulan=date_trunc('month',r.jatuh_tempo at time zone 'Asia/Jakarta')::date
    where r.id=any(ids) order by b.bulan limit 1;
  if found then raise exception 'Bulan % sudah dikunci.', to_char(bulan_final,'YYYY-MM'); end if;
  with ubah as (
    update hrd.kerusakan r set verifikasi=pilihan,alasan_verifikasi=alasan,diverifikasi=statement_timestamp(),
      revisi=revisi+1 where r.id=any(ids) and hrd.status_maintenance(r)='Perlu verifikasi'
    returning id
  )
  insert into hrd.kerusakan_riwayat(laporan,pelaku,aksi,catatan)
    select id,auth.uid(),pilihan,alasan from ubah;
  get diagnostics diproses=row_count;
  if diproses<>cardinality(ids) then raise exception 'Pilihan berisi laporan yang tidak perlu verifikasi.'; end if;
end $$;
