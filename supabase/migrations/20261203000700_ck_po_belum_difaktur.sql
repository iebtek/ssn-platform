create function public.ck_po_belum_difaktur(p_tanggal date default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare hari date:=coalesce(p_tanggal,(now() at time zone 'Asia/Jakarta')::date);
begin
  perform ck.periksa_akses();
  return (
    with po as materialized (
      select id,nomor,tanggal,supplier_id,status from ck.purchase_order
      where status in ('Menunggu','Diproses') and tanggal<=hari
    ), jendela as (
      select * from po where tanggal>=hari-9
    ), baris as (
      select p.id,p.nomor,p.tanggal,s.nama supplier,p.status,hari-p.tanggal umur,
        barang.diterima barang_diterima,barang.total barang_total,draf.id draf_faktur_id
      from jendela p
      left join ck.supplier s on s.id=p.supplier_id
      left join lateral (
        select f.id from ck.faktur f where f.po_id=p.id and f.status='Draf'
        order by f.dibuat_pada desc,f.nomor desc limit 1
      ) draf on true
      cross join lateral (
        select count(*) total,count(*) filter (where b.qty_dasar<=(
          select coalesce(sum(fb.qty_dasar),0) from ck.faktur_baris fb
          join ck.faktur f on f.id=fb.faktur_id
          where fb.po_baris_id=b.id and f.status='Diterima'
        )) diterima
        from ck.purchase_order_baris b where b.po_id=p.id
      ) barang
    )
    select jsonb_build_object('tanggal',hari,
      'baris',coalesce((select jsonb_agg(to_jsonb(b) order by b.tanggal,b.nomor) from baris b),'[]'::jsonb),
      'lebih_lama',(select count(*) from po where tanggal<hari-9))
  );
end $$;

revoke all on function public.ck_po_belum_difaktur(date) from public,anon;
grant execute on function public.ck_po_belum_difaktur(date) to authenticated;
