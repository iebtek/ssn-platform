-- P180 / BUG-86: filter riwayat PO Outlet tetap menawarkan pemasok terhapus lunak yang masih dirujuk PO lama.
create or replace function public.outlet_opsi_po(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform outlet.periksa_baca_bahan();
  return jsonb_build_object(
    'supplier', (
      select jsonb_agg(to_jsonb(s) order by (s.id='CK') desc,s.nama,s.id)
      from (
        select id::text,nama::text,status::text from public.ck_supplier
        union all select 'CK','Central Kitchen','aktif'
      ) s
    ),
    'supplier_filter', (
      select jsonb_agg(to_jsonb(s) order by (s.id='CK') desc,s.nama,s.id)
      from (
        select s.id::text,s.nama::text,
          case when s.dihapus_pada is null then s.status::text else 'nonaktif' end as status
        from ck.supplier s
        where s.dihapus_pada is null
          or exists (select 1 from outlet.purchase_order p where p.supplier_id = s.id)
        union all select 'CK','Central Kitchen','aktif'
      ) s
    ),
    'bahan', coalesce((
      select jsonb_agg(jsonb_build_object('id',b.id,'nama',b.nama,'sku',b.sku,'satuan',u.satuan)
        order by b.nama,b.id)
      from outlet.bahan_outlet bo
      join outlet.bahan b on b.id=bo.bahan_id
      cross join lateral (
        select jsonb_agg(jsonb_build_object('id',s.id,'nama',s.satuan,'sku',s.sku,'faktor',s.konversi_ke_dasar,
          'harga_luar',s.harga_beli,'harga_ck',h.harga,'alasan_harga',h.alasan) order by s.urutan) satuan
        from outlet.bahan_satuan s cross join lateral outlet.harga_po_ck(b,s.konversi_ke_dasar) h
        where s.bahan_id=b.id and s.status='aktif'
      ) u
      where bo.outlet_id=data->>'outlet_id' and bo.berlaku and b.status='aktif' and b.dihapus_pada is null
        and u.satuan is not null
    ), '[]'::jsonb)
  );
end $$;
