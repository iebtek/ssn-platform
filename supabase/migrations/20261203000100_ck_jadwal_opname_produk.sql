alter table ck.produk add column frekuensi_opname jsonb,
  add constraint produk_jadwal_opname_induk check (frekuensi_opname is null or jenis_produk='Produk');

create function public.ck_ubah_jadwal_opname_produk(p_produk_id uuid, p_jadwal jsonb)
returns void language plpgsql security definer set search_path='' as $$
declare tanggal_mulai date;
begin
  if public.peran_saya() is distinct from 'owner' and public.peran_saya() is distinct from 'manager' then
    raise exception 'AKSES_DITOLAK' using errcode='42501';
  end if;
  if p_jadwal = 'null'::jsonb then p_jadwal := null; end if;
  if p_jadwal is not null then
    if jsonb_typeof(p_jadwal) is distinct from 'object'
      or jsonb_typeof(p_jadwal->'setiap') is distinct from 'number'
      or jsonb_typeof(p_jadwal->'tanggal') is distinct from 'number'
      or jsonb_typeof(p_jadwal->'hari') is distinct from 'array'
      or not coalesce(p_jadwal->>'periode' in ('hari','minggu','bulan'),false)
      or not coalesce(p_jadwal->>'bulanan' in ('hari','tanggal'),false)
      or not coalesce(p_jadwal->>'urutan' in ('pertama','kedua','ketiga','keempat','kelima','terakhir'),false)
    then raise exception 'JADWAL_OPNAME_TIDAK_SAH' using errcode='22023'; end if;

    if (p_jadwal->>'setiap')::numeric not between 1 and 9007199254740991
      or mod((p_jadwal->>'setiap')::numeric,1) <> 0
      or (p_jadwal->>'tanggal')::numeric not between 1 and 31
      or mod((p_jadwal->>'tanggal')::numeric,1) <> 0
      or exists(select from jsonb_array_elements_text(p_jadwal->'hari') h
        where h is null or h not in ('Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu'))
      or (jsonb_array_length(p_jadwal->'hari')=0 and
        (p_jadwal->>'periode'='minggu' or (p_jadwal->>'periode'='bulan' and p_jadwal->>'bulanan'='hari')))
    then raise exception 'JADWAL_OPNAME_TIDAK_SAH' using errcode='22023'; end if;

    if p_jadwal ? 'mulai' then
      begin
        if not coalesce(p_jadwal->>'mulai' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$',false) then
          raise exception 'JADWAL_OPNAME_TIDAK_SAH' using errcode='22023';
        end if;
        tanggal_mulai := (p_jadwal->>'mulai')::date;
      exception when invalid_datetime_format or datetime_field_overflow then
        raise exception 'JADWAL_OPNAME_TIDAK_SAH' using errcode='22023';
      end;
    end if;
  end if;
  update ck.produk set frekuensi_opname=p_jadwal
    where id=p_produk_id and jenis_produk='Produk' and dihapus_pada is null;
  if not found then raise exception 'PRODUK_JADWAL_TIDAK_SAH' using errcode='22023'; end if;
end $$;

create function public.ck_opname_hari_ini(p_tanggal date default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare hari date:=coalesce(p_tanggal,(now() at time zone 'Asia/Jakarta')::date);
begin
  perform ck.periksa_akses();
  return (
    with barang as (
      select 'bahan'::ck.jenis_item jenis_item,b.id item_id,b.nama,b.kategori_id,b.frekuensi_opname jadwal
      from ck.bahan b where b.status='aktif' and b.dihapus_pada is null and jsonb_typeof(b.frekuensi_opname)='object'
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

revoke all on function public.ck_ubah_jadwal_opname_produk(uuid,jsonb),public.ck_opname_hari_ini(date) from public,anon;
grant execute on function public.ck_ubah_jadwal_opname_produk(uuid,jsonb),public.ck_opname_hari_ini(date) to authenticated;
