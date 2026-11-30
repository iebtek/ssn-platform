alter table ck.bahan add column bisa_dijual boolean not null default false;

create or replace view public.ck_bahan with (security_barrier=true) as
  select id,kode,sku,nama,kategori_id,monitor,min_stok,frekuensi_opname,status,dihapus_pada,
    case when public.boleh_lihat_harga() then harga_modal_awal end as harga_modal_awal,
    bisa_dijual
  from ck.bahan where public.boleh_buka_ck() and dihapus_pada is null;

-- RPC publik tetap mengembalikan UUID; impor memakai fungsi yang sama tanpa menimpa tanda yang sudah ada.
create or replace function ck.simpan_bahan(data jsonb, pakai_kode boolean, impor_awal boolean) returns uuid language plpgsql set search_path='' as $$
declare
  hasil uuid;
  nama_baru text:=btrim(data->>'nama');
  nama_lama text;
  kode_baru text;
  sku_bahan text:=nullif(btrim(data->>'sku'),'');
  dasar text;
  v_kategori uuid;
  unit record;
  satuan_id uuid;
begin
  perform ck.periksa_akses();
  -- Ambil kunci tulis sebelum kunci baris agar urutannya sama dengan impor.
  lock table ck.bahan in row exclusive mode;
  if data->>'id' is not null then
    select id,nama::text into hasil,nama_lama from ck.bahan
      where id=(data->>'id')::uuid and dihapus_pada is null for update;
    if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  end if;
  if not impor_awal and char_length(nama_baru)>30 and nama_baru is distinct from nama_lama then
    raise exception 'Nama lebih dari 30 karakter';
  end if;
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
    insert into ck.bahan(kode,sku,nama,kategori_id,monitor,min_stok,frekuensi_opname,status,bisa_dijual)
      values(kode_baru,sku_bahan,nama_baru,v_kategori,coalesce((data->>'monitor')::boolean,false),
        coalesce((data->>'min_stok')::numeric,0),data->'frekuensi_opname',coalesce(data->>'status','aktif')::ck.status_induk,coalesce((data->>'bisa_dijual')::boolean,false))
      returning id into hasil;
    insert into ck.stok_saldo(jenis_item,item_id) values('bahan',hasil);
  else
    select satuan into dasar from ck.bahan_satuan where bahan_id=hasil and urutan=1;
    if dasar is distinct from btrim(data#>>'{satuan,0,satuan}') then raise exception 'SATUAN_DASAR_TERKUNCI'; end if;
    update ck.bahan set sku=btrim(data->>'sku'),nama=nama_baru,kategori_id=v_kategori,
      monitor=coalesce((data->>'monitor')::boolean,false),min_stok=coalesce((data->>'min_stok')::numeric,0),
      frekuensi_opname=data->'frekuensi_opname',status=coalesce(data->>'status','aktif')::ck.status_induk,
      bisa_dijual=coalesce((data->>'bisa_dijual')::boolean,bisa_dijual,false) where id=hasil;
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
