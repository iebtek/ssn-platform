alter table ck.bahan_satuan alter column sku drop not null;
delete from ck.sku k using ck.bahan_satuan s
where k.satuan_id=s.id and upper(s.sku) like 'IMP-%';
update ck.bahan_satuan set sku=null where upper(sku) like 'IMP-%';

create function ck.simpan_bahan(data jsonb, pakai_kode boolean) returns uuid language plpgsql set search_path='' as $$
declare
  hasil uuid;
  kode_baru text;
  sku_bahan text:=nullif(btrim(data->>'sku'),'');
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
    kode_baru:='BHN-' || lpad(nextval('ck.kode_bahan')::text,4,'0');
    if pakai_kode then sku_bahan:=kode_baru; end if;
    insert into ck.bahan(kode,sku,nama,kategori_id,monitor,min_stok,frekuensi_opname,status)
      values(kode_baru,sku_bahan,btrim(data->>'nama'),v_kategori,coalesce((data->>'monitor')::boolean,false),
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
  perform ck.daftarkan_sku(sku_bahan,hasil,null);
  for unit in select * from jsonb_array_elements(data->'satuan') with ordinality loop
    insert into ck.bahan_satuan(bahan_id,urutan,satuan,konversi_ke_dasar,harga_beli,sku,status)
    values(hasil,unit.ordinality,btrim(unit.value->>'satuan'),(unit.value->>'konversi_ke_dasar')::numeric,
      (unit.value->>'harga_beli')::numeric,nullif(btrim(unit.value->>'sku'),''),coalesce(unit.value->>'status','aktif')::ck.status_induk)
      returning id into satuan_id;
    if nullif(btrim(unit.value->>'sku'),'') is not null then
      perform ck.daftarkan_sku(unit.value->>'sku',hasil,satuan_id);
    end if;
  end loop;
  update ck.stok_saldo s set status_stok=case when saldo<0 then 'Minus' when b.monitor and saldo<b.min_stok
    then 'Di bawah Min' else 'Normal' end from ck.bahan b where b.id=hasil and s.item_id=b.id and s.jenis_item='bahan';
  return hasil;
end $$;
revoke all on function ck.simpan_bahan(jsonb,boolean) from public, anon, authenticated;

create or replace function public.ck_simpan_bahan(data jsonb) returns uuid
language sql security definer set search_path='' as $$
  select ck.simpan_bahan(data,false)
$$;

create or replace function ck.impor_bahan(r jsonb) returns text language plpgsql set search_path='' as $$
declare
  b ck.bahan; n text:=btrim(r->>'nama'); sku text:=nullif(btrim(r->>'sku'),'');
  k uuid; modal numeric:=(r->>'harga_modal_awal')::numeric;
  units jsonb; existing jsonb; target uuid; gunakan_kode boolean; awal boolean;
begin
  begin
    select * into strict b from ck.bahan where lower(btrim(nama))=lower(n) and dihapus_pada is null;
  exception when too_many_rows then raise exception 'NAMA_BAHAN_KEMBAR';
    when no_data_found then null;
  end;
  awal:=b.id is null;
  gunakan_kode:=awal and sku is null;
  sku:=coalesce(sku,b.sku);
  k:=ck.kategori_impor(r->>'kategori','bahan');
  if jsonb_typeof(r->'satuan') is distinct from 'array' then raise exception 'SATUAN_TIDAK_VALID'; end if;
  select jsonb_agg(jsonb_build_object('satuan',btrim(u->>'satuan'),
    'konversi_ke_dasar',(u->>'konversi_ke_dasar')::numeric,
    'sku',s.sku,'harga_beli',s.harga_beli,
    'status',coalesce(s.status,'aktif')) order by idx) into units
  from jsonb_array_elements(r->'satuan') with ordinality a(u,idx)
  left join ck.bahan_satuan s on s.bahan_id=b.id and s.satuan=btrim(u->>'satuan');
  select jsonb_agg(jsonb_build_object('satuan',satuan,'konversi_ke_dasar',konversi_ke_dasar,
    'sku',s.sku,'harga_beli',harga_beli,'status',status) order by urutan)
    into existing from ck.bahan_satuan s where bahan_id=b.id;
  if not awal and (b.nama::text,b.sku::text,b.kategori_id,b.harga_modal_awal,existing)
    is not distinct from (n,sku,k,modal,units) then return 'dilewati'; end if;
  -- Perubahan dasar harga/konversi setelah transaksi akan mengubah putar ulang stok historis.
  if exists(select from ck.peristiwa where jenis_item='bahan' and item_id=b.id) then
    raise exception 'BAHAN_SUDAH_BERTRANSAKSI';
  end if;
  target:=ck.simpan_bahan(jsonb_build_object('id',b.id,'nama',n,'sku',sku,'kategori_id',k,
    'satuan',units,'monitor',coalesce(b.monitor,false),'min_stok',coalesce(b.min_stok,0),
    'frekuensi_opname',b.frekuensi_opname,'status',coalesce(b.status,'aktif')),gunakan_kode);
  update ck.bahan set harga_modal_awal=modal where id=target;
  update ck.stok_saldo set harga_modal=modal where jenis_item='bahan' and item_id=target;
  return case when awal then 'dibuat' else 'diperbarui' end;
end $$;
