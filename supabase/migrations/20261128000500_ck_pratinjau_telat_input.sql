create function public.ck_pratinjau_telat_input(data jsonb)
returns table(tanggal_opname date, jumlah_barang integer)
language plpgsql stable security definer set search_path='' as $$
begin
  perform ck.periksa_akses();
  return query
  select max(patokan.tanggal), count(*)::integer
  from (
    select k.jenis_item, k.item_id, max(k.tanggal) as tanggal
    from ck.kartu_stok k
    join ck.stok_opname o on o.id = k.posisi_id and o.status = 'Tersimpan'
    where k.item_id in (select value::uuid from jsonb_array_elements_text(data->'barang'))
      and k.jenis_mutasi = 'count'
      and k.kolom_daftar = 'Selisih Hitung'
      and k.tanggal >= (data->>'tanggal_dokumen')::date
    group by k.jenis_item, k.item_id
  ) patokan;
end;
$$;

revoke all on function public.ck_pratinjau_telat_input(jsonb) from public, anon;
grant execute on function public.ck_pratinjau_telat_input(jsonb) to authenticated;
