create function public.boleh_buka_ck() returns boolean language sql stable security definer set search_path='' as $$
  select coalesce(public.peran_saya() in ('owner','manager','inventory'),false)
$$;
revoke all on function public.boleh_buka_ck() from public, anon;
grant execute on function public.boleh_buka_ck() to authenticated;

create function ck.periksa_akses(hapus boolean default false) returns void
language plpgsql stable set search_path='' as $$
begin
  if not public.boleh_buka_ck() or (hapus and public.peran_saya()='inventory') then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
end $$;

-- Daftar kolom dibekukan saat migrasi. Kolom baru memerlukan tinjauan akses.
do $$
declare
  t text;
  kolom text;
  filter text;
begin
  foreach t in array array['kategori','bahan','bahan_satuan','produk','supplier','purchase_order',
    'purchase_order_baris','faktur','faktur_baris','stok_opname','stok_opname_baris','stok_terbuang',
    'stok_terbuang_baris','riwayat_status','kartu_stok','stok_saldo','riwayat_harga_bahan'] loop
    select string_agg(case when column_name in ('harga_beli','harga_modal','harga_modal_awal','total',
        'harga_satuan','harga_per_dasar','subtotal','harga_faktur_per_dasar','harga_modal_sebelum',
        'harga_modal_sesudah','selisih','persen_naik') and t <> 'stok_opname_baris'
      then format('case when public.boleh_lihat_harga() then %I end as %I',column_name,column_name)
      else quote_ident(column_name) end, ', ' order by ordinal_position) into kolom
      from information_schema.columns where table_schema='ck' and table_name=t;
    filter := case when t in ('bahan','supplier') then ' and dihapus_pada is null'
      when t='bahan_satuan' then ' and exists(select from ck.bahan b where b.id=bahan_id and b.dihapus_pada is null)'
      when t='riwayat_harga_bahan' then ' and public.boleh_lihat_harga()' else '' end;
    execute format('create view public.%I with (security_barrier=true) as select %s from ck.%I where public.boleh_buka_ck()%s',
      'ck_'||t,kolom,t,filter);
    execute format('revoke all on public.%I from public, anon, authenticated','ck_'||t);
    execute format('grant select on public.%I to authenticated','ck_'||t);
  end loop;
end $$;

create function public.ck_simpan_supplier(data jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare hasil uuid;
begin
  perform ck.periksa_akses();
  if data->>'id' is null then
    insert into ck.supplier(nama,telepon,alamat,kota,keterangan,status)
    values(btrim(data->>'nama'),data->>'telepon',data->>'alamat',data->>'kota',data->>'keterangan',
      coalesce(data->>'status','aktif')::ck.status_induk) returning id into hasil;
  else
    update ck.supplier set nama=btrim(data->>'nama'),telepon=data->>'telepon',alamat=data->>'alamat',
      kota=data->>'kota',keterangan=data->>'keterangan',status=coalesce(data->>'status',status::text)::ck.status_induk
      where id=(data->>'id')::uuid and dihapus_pada is null returning id into hasil;
    if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  end if;
  return hasil;
exception when unique_violation then raise exception 'SUPPLIER_KEMBAR';
end $$;

create function ck.daftarkan_sku(kode text,bahan uuid,satuan uuid) returns void language plpgsql set search_path='' as $$
declare pemilik jsonb;
begin
  insert into ck.sku values(lower(btrim(kode)),bahan,satuan) on conflict do nothing;
  if not found then
    select jsonb_build_object('bahan',b.nama,'satuan',s.satuan,'sku',kode) into pemilik
      from ck.sku k join ck.bahan b on b.id=k.bahan_id left join ck.bahan_satuan s on s.id=k.satuan_id
      where k.sku=lower(btrim(kode));
    raise exception using message='SKU_KEMBAR',detail=pemilik::text;
  end if;
end $$;

create function public.ck_simpan_bahan(data jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare
  hasil uuid;
  dasar text;
  v_kategori uuid;
  unit record;
  satuan_id uuid;
begin
  perform ck.periksa_akses();
  v_kategori:=nullif(data->>'kategori_id','')::uuid;
  if jsonb_typeof(data->'satuan') is distinct from 'array' or jsonb_array_length(data->'satuan') not between 1 and 3 then
    raise exception 'SATUAN_TIDAK_VALID';
  end if;
  if v_kategori is null and nullif(btrim(data->>'kategori_baru'),'') is not null then
    insert into ck.kategori(nama,jenis) values(btrim(data->>'kategori_baru'),'bahan')
      on conflict(lower(btrim(nama))) do update set nama=ck.kategori.nama returning id into v_kategori;
  end if;
  if v_kategori is not null and not exists(select from ck.kategori where id=v_kategori and jenis='bahan') then
    raise exception 'KATEGORI_TIDAK_VALID';
  end if;
  if data->>'id' is null then
    insert into ck.bahan(sku,nama,kategori_id,monitor,min_stok,frekuensi_opname,status)
      values(btrim(data->>'sku'),btrim(data->>'nama'),v_kategori,coalesce((data->>'monitor')::boolean,false),
        coalesce((data->>'min_stok')::numeric,0),data->'frekuensi_opname',coalesce(data->>'status','aktif')::ck.status_induk)
      returning id into hasil;
    insert into ck.stok_saldo(jenis_item,item_id) values('bahan',hasil);
  else
    select id into hasil from ck.bahan where id=(data->>'id')::uuid and dihapus_pada is null for update;
    if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
    select satuan into dasar from ck.bahan_satuan where bahan_id=hasil and urutan=1;
    if dasar is distinct from btrim(data#>>'{satuan,0,satuan}') then raise exception 'SATUAN_DASAR_TERKUNCI'; end if;
    update ck.bahan set sku=btrim(data->>'sku'),nama=btrim(data->>'nama'),kategori_id=v_kategori,
      monitor=coalesce((data->>'monitor')::boolean,false),min_stok=coalesce((data->>'min_stok')::numeric,0),
      frekuensi_opname=data->'frekuensi_opname',status=coalesce(data->>'status','aktif')::ck.status_induk where id=hasil;
    delete from ck.sku where bahan_id=hasil;
    delete from ck.bahan_satuan where bahan_id=hasil;
  end if;
  perform ck.daftarkan_sku(data->>'sku',hasil,null);
  for unit in select * from jsonb_array_elements(data->'satuan') with ordinality loop
    insert into ck.bahan_satuan(bahan_id,urutan,satuan,konversi_ke_dasar,harga_beli,sku,status)
    values(hasil,unit.ordinality,btrim(unit.value->>'satuan'),(unit.value->>'konversi_ke_dasar')::numeric,
      (unit.value->>'harga_beli')::numeric,btrim(unit.value->>'sku'),coalesce(unit.value->>'status','aktif')::ck.status_induk)
      returning id into satuan_id;
    perform ck.daftarkan_sku(unit.value->>'sku',hasil,satuan_id);
  end loop;
  update ck.stok_saldo s set status_stok=case when saldo<0 then 'Minus' when b.monitor and saldo<b.min_stok
    then 'Di bawah Min' else 'Normal' end from ck.bahan b where b.id=hasil and s.item_id=b.id and s.jenis_item='bahan';
  return hasil;
end $$;
revoke all on function public.ck_simpan_supplier(jsonb),public.ck_simpan_bahan(jsonb) from public,anon;
grant execute on function public.ck_simpan_supplier(jsonb),public.ck_simpan_bahan(jsonb) to authenticated;
