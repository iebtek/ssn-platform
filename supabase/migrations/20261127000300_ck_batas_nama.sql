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
    insert into ck.bahan(kode,sku,nama,kategori_id,monitor,min_stok,frekuensi_opname,status)
      values(kode_baru,sku_bahan,nama_baru,v_kategori,coalesce((data->>'monitor')::boolean,false),
        coalesce((data->>'min_stok')::numeric,0),data->'frekuensi_opname',coalesce(data->>'status','aktif')::ck.status_induk)
      returning id into hasil;
    insert into ck.stok_saldo(jenis_item,item_id) values('bahan',hasil);
  else
    select satuan into dasar from ck.bahan_satuan where bahan_id=hasil and urutan=1;
    if dasar is distinct from btrim(data#>>'{satuan,0,satuan}') then raise exception 'SATUAN_DASAR_TERKUNCI'; end if;
    update ck.bahan set sku=btrim(data->>'sku'),nama=nama_baru,kategori_id=v_kategori,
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
revoke all on function ck.simpan_bahan(jsonb,boolean,boolean) from public, anon, authenticated;

create or replace function ck.simpan_bahan(data jsonb, pakai_kode boolean) returns uuid
language sql set search_path='' as $$
  select ck.simpan_bahan(data,pakai_kode,false)
$$;

create or replace function ck.impor_bahan(r jsonb, impor_awal boolean) returns text language plpgsql set search_path='' as $$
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
    'frekuensi_opname',b.frekuensi_opname,'status',coalesce(b.status,'aktif')),gunakan_kode,impor_awal);
  update ck.bahan set harga_modal_awal=modal where id=target;
  update ck.stok_saldo set harga_modal=modal where jenis_item='bahan' and item_id=target;
  return case when awal then 'dibuat' else 'diperbarui' end;
end $$;
revoke all on function ck.impor_bahan(jsonb,boolean) from public, anon, authenticated;

create or replace function ck.nama_impor_ditolak(data jsonb,bahan_awal boolean,produk_awal boolean)
returns jsonb language plpgsql stable set search_path='' as $$
declare
  bagian text;
  ditolak jsonb;
  nama_ditolak jsonb:='{}';
begin
  foreach bagian in array array['bahan','produk','supplier'] loop
    if jsonb_typeof(data->bagian) is distinct from 'array' then raise exception 'FORMAT_IMPOR'; end if;
    if bagian='supplier' then continue; end if;
    select coalesce(jsonb_agg(value->>'nama' order by ordinality),'[]'::jsonb) into ditolak
    from jsonb_array_elements(data->bagian) with ordinality
    where char_length(btrim(value->>'nama'))>30
      and case when bagian='bahan' then
        not bahan_awal and not exists(select from ck.bahan b
          where b.nama::text=btrim(value->>'nama') and b.dihapus_pada is null)
      else
        not produk_awal and not exists(select from ck.produk p where p.nama::text=btrim(value->>'nama'))
      end;
    nama_ditolak:=jsonb_set(nama_ditolak,array[bagian],ditolak);
  end loop;
  return nama_ditolak;
end $$;
revoke all on function ck.nama_impor_ditolak(jsonb,boolean,boolean) from public, anon, authenticated;

-- Endpoint pratinjau terpisah agar versi lama fungsi impor tidak bisa menulis saat pengecekan.
create or replace function public.ck_periksa_nama_impor(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if public.peran_saya() is distinct from 'owner' then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  return ck.nama_impor_ditolak(data,not exists(select from ck.bahan),not exists(select from ck.produk));
end $$;
revoke all on function public.ck_periksa_nama_impor(jsonb) from public, anon;
grant execute on function public.ck_periksa_nama_impor(jsonb) to authenticated;

create or replace function public.ck_impor_awal(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  hasil jsonb:='{"dibuat":0,"diperbarui":0,"dilewati":0}'; r jsonb; status_baris text;
  bagian text; s ck.supplier; n text;
  bahan_awal boolean;
  produk_awal boolean;
begin
  if public.peran_saya() is distinct from 'owner' then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  -- Cegah dua impor atau penulisan master bersamaan membuat nama ganda.
  lock table ck.bahan,ck.produk,ck.supplier in share row exclusive mode;
  -- Potret tiap tabel sebelum baris pertama ditulis, termasuk barang yang dihapus dari daftar.
  bahan_awal:=not exists(select from ck.bahan);
  produk_awal:=not exists(select from ck.produk);
  if ck.nama_impor_ditolak(data,bahan_awal,produk_awal)<>'{"bahan":[],"produk":[]}'::jsonb then
    raise exception 'Nama lebih dari 30 karakter';
  end if;
  foreach bagian in array array['bahan','produk','supplier'] loop
    for r in select value from jsonb_array_elements(data->bagian) with ordinality
      order by case when bagian='produk' and value->>'jenis_produk'='Kemasan_Ulang' then 1 else 0 end, ordinality loop
      n:=btrim(r->>'nama');
      if coalesce(n,'')='' then raise exception 'NAMA_WAJIB'; end if;
      if bagian='bahan' then status_baris:=ck.impor_bahan(r,bahan_awal);
      elsif bagian='produk' then status_baris:=ck.impor_produk(r);
      else
        select * into s from ck.supplier where lower(btrim(nama))=lower(n);
        if s.id is null then
          insert into ck.supplier(nama,keterangan) values(n,r->>'keterangan');
          status_baris:='dibuat';
        elsif s.dihapus_pada is not null or (s.nama::text,s.keterangan) is not distinct from (n,r->>'keterangan') then
          status_baris:='dilewati';
        else
          update ck.supplier set nama=n,keterangan=r->>'keterangan' where id=s.id;
          status_baris:='diperbarui';
        end if;
      end if;
      hasil:=jsonb_set(hasil,array[status_baris],to_jsonb((hasil->>status_baris)::integer+1));
    end loop;
  end loop;
  return hasil;
end $$;
