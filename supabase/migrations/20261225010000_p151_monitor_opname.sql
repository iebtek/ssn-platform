-- P151: bahan hanya ditagih opname bila dimonitor. Hak akses fungsi ikut definisi lama.
create or replace function public.ck_opname_hari_ini(p_tanggal date default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare hari date:=coalesce(p_tanggal,(now() at time zone 'Asia/Jakarta')::date);
begin
  perform ck.periksa_akses();
  return (
    with barang as (
      select 'bahan'::ck.jenis_item jenis_item,b.id item_id,b.nama,b.kategori_id,b.frekuensi_opname jadwal
      from ck.bahan b where b.status='aktif' and b.dihapus_pada is null and b.monitor
        and jsonb_typeof(b.frekuensi_opname)='object'
      union all
      select 'produk',p.id,p.nama,p.kategori_id,p.frekuensi_opname
      from ck.produk p where p.status='aktif' and p.dihapus_pada is null and p.jenis_produk='Produk'
        and jsonb_typeof(p.frekuensi_opname)='object'
    ), draf_hari as (
      select id,nomor,dibuat_pada from ck.stok_opname where tanggal=hari and status='Draf'
    ), terakhir as (
      select r.jenis_item,r.item_id,max(o.tanggal) tanggal
      from barang b join ck.stok_opname_baris r using (jenis_item,item_id)
      join ck.stok_opname o on o.id=r.opname_id
      where r.stok_fisik is not null and o.tanggal<=hari and o.status='Tersimpan'
      group by r.jenis_item,r.item_id
    ), draf_barang as (
      select distinct on (r.jenis_item,r.item_id) r.jenis_item,r.item_id,d.nomor
      from draf_hari d join ck.stok_opname_baris r on r.opname_id=d.id
      order by r.jenis_item,r.item_id,d.dibuat_pada desc,d.nomor desc
    )
    select jsonb_build_object('tanggal',hari,'baris',coalesce((
      select jsonb_agg(jsonb_build_object('jenis_item',b.jenis_item,'item_id',b.item_id,'nama',b.nama,
        'kategori',k.nama,'jadwal',b.jadwal,'terakhir',t.tanggal,'draf_nomor',d.nomor) order by b.nama,b.item_id)
      from barang b
      left join ck.kategori k on k.id=b.kategori_id
      left join terakhir t using (jenis_item,item_id)
      left join draf_barang d using (jenis_item,item_id)
    ),'[]'::jsonb),'draf',(
      select jsonb_build_object('id',id,'nomor',nomor) from draf_hari order by dibuat_pada desc,nomor desc limit 1
    ))
  );
end $$;
