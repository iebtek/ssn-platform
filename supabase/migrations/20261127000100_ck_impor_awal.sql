-- Pertahankan validasi dan perilaku RPC P2b, dengan telepon wajib di pintu manual.
alter function public.ck_simpan_supplier(jsonb) set schema ck;
revoke all on function ck.ck_simpan_supplier(jsonb) from public, anon, authenticated;
create function public.ck_simpan_supplier(data jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
begin
  perform ck.periksa_akses();
  if coalesce(data->>'telepon','') !~ '[^[:space:]]' then raise exception 'TELEPON_WAJIB'; end if;
  return ck.ck_simpan_supplier(data);
end $$;

-- Saat ada konflik, parameter kode ($1) berbeda dari kolom ck.bahan.kode.
create or replace function ck.daftarkan_sku(kode text,bahan uuid,satuan uuid) returns void
language plpgsql set search_path='' as $$
declare pemilik jsonb;
begin
  insert into ck.sku values(lower(btrim($1)),bahan,satuan) on conflict do nothing;
  if not found then
    select jsonb_build_object('bahan',b.nama,'satuan',s.satuan,'sku',$1) into pemilik
      from ck.sku k join ck.bahan b on b.id=k.bahan_id left join ck.bahan_satuan s on s.id=k.satuan_id
      where k.sku=lower(btrim($1));
    raise exception using message='SKU_KEMBAR',detail=pemilik::text;
  end if;
end $$;

create function ck.kategori_impor(n text, tipe ck.jenis_item) returns uuid
language plpgsql set search_path='' as $$
declare k uuid;
begin
  if nullif(btrim(n),'') is null then return null; end if;
  insert into ck.kategori(nama,jenis) values(btrim(n),tipe)
    on conflict(lower(btrim(nama))) do nothing;
  select id into k from ck.kategori where lower(btrim(nama))=lower(btrim(n)) and jenis=tipe;
  if k is null then raise exception 'KATEGORI_TIDAK_VALID'; end if;
  return k;
end $$;

create function ck.impor_bahan(r jsonb) returns text language plpgsql set search_path='' as $$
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
  -- Pakai SKU sementara hanya dalam transaksi ini sampai BHN-nnnn terbit.
  sku:=coalesce(sku,b.sku,'IMP-'||gen_random_uuid());
  k:=ck.kategori_impor(r->>'kategori','bahan');
  if jsonb_typeof(r->'satuan') is distinct from 'array' then raise exception 'SATUAN_TIDAK_VALID'; end if;
  select jsonb_agg(jsonb_build_object('satuan',btrim(u->>'satuan'),
    'konversi_ke_dasar',(u->>'konversi_ke_dasar')::numeric,
    'sku',coalesce(s.sku,'IMP-'||gen_random_uuid()),'harga_beli',s.harga_beli,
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
  target:=public.ck_simpan_bahan(jsonb_build_object('id',b.id,'nama',n,'sku',sku,'kategori_id',k,
    'satuan',units,'monitor',coalesce(b.monitor,false),'min_stok',coalesce(b.min_stok,0),
    'frekuensi_opname',b.frekuensi_opname,'status',coalesce(b.status,'aktif')));
  if gunakan_kode then
    delete from ck.sku where bahan_id=target and satuan_id is null;
    update ck.bahan set sku=kode where id=target returning kode into sku;
    perform ck.daftarkan_sku(sku,target,null);
  end if;
  update ck.bahan set harga_modal_awal=modal where id=target;
  update ck.stok_saldo set harga_modal=modal where jenis_item='bahan' and item_id=target;
  return case when awal then 'dibuat' else 'diperbarui' end;
end $$;

create sequence ck.kode_produk_impor;
create function ck.impor_produk(r jsonb) returns text language plpgsql set search_path='' as $$
declare
  p ck.produk; induk uuid; k uuid; n text:=btrim(r->>'nama');
  dasar text:=btrim(r->>'satuan_hasil'); jenis text:=r->>'jenis_produk'; pack text:=r->>'kemasan';
  faktor numeric:=(r->>'konversi_per_kemasan')::numeric; stok boolean:=(r->>'disimpan_sebagai_stok')::boolean;
begin
  begin
    select * into strict p from ck.produk where lower(btrim(nama))=lower(n);
  exception when too_many_rows then raise exception 'NAMA_PRODUK_KEMBAR';
    when no_data_found then null;
  end;
  k:=ck.kategori_impor(r->>'kategori','produk');
  if jenis='Kemasan_Ulang' then
    select id into strict induk from ck.produk where lower(btrim(nama))=lower(btrim(r->>'produk_induk'))
      and jenis_produk is distinct from 'Kemasan_Ulang' and lower(btrim(nama))<>lower(n);
  elsif r->>'produk_induk' is not null then raise exception 'INDUK_TIDAK_VALID';
  end if;
  if p.id is null then
    insert into ck.produk(kode,nama,kategori_id,jenis_produk,produk_induk_id,satuan_hasil,kemasan,
      konversi_per_kemasan,disimpan_sebagai_stok)
    values('PRD-I-'||nextval('ck.kode_produk_impor'),n,k,jenis,induk,dasar,pack,faktor,stok) returning id into p.id;
    insert into ck.stok_saldo(jenis_item,item_id) values('produk',p.id);
    return 'dibuat';
  end if;
  if (p.nama::text,p.kategori_id,p.jenis_produk,p.produk_induk_id,p.satuan_hasil::text,p.kemasan,
    p.konversi_per_kemasan,p.disimpan_sebagai_stok) is not distinct from (n,k,jenis,induk,dasar,pack,faktor,stok)
    then return 'dilewati'; end if;
  if exists(select from ck.peristiwa where jenis_item='produk' and item_id=p.id) then
    raise exception 'PRODUK_SUDAH_BERTRANSAKSI';
  end if;
  update ck.produk set nama=n,kategori_id=k,jenis_produk=jenis,produk_induk_id=induk,satuan_hasil=dasar,
    kemasan=pack,konversi_per_kemasan=faktor,disimpan_sebagai_stok=stok where id=p.id;
  return 'diperbarui';
end $$;

create function public.ck_impor_awal(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  hasil jsonb:='{"dibuat":0,"diperbarui":0,"dilewati":0}'; r jsonb; status_baris text;
  bagian text; s ck.supplier; n text;
begin
  if public.peran_saya() is distinct from 'owner' then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  -- Cegah dua impor atau penulisan master bersamaan membuat nama ganda.
  lock table ck.bahan,ck.produk,ck.supplier in share row exclusive mode;
  foreach bagian in array array['bahan','produk','supplier'] loop
    if jsonb_typeof(data->bagian) is distinct from 'array' then raise exception 'FORMAT_IMPOR'; end if;
    for r in select value from jsonb_array_elements(data->bagian) with ordinality
      order by case when bagian='produk' and value->>'jenis_produk'='Kemasan_Ulang' then 1 else 0 end, ordinality loop
      n:=btrim(r->>'nama');
      if coalesce(n,'')='' then raise exception 'NAMA_WAJIB'; end if;
      if bagian='bahan' then status_baris:=ck.impor_bahan(r);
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
revoke all on function public.ck_simpan_supplier(jsonb),public.ck_impor_awal(jsonb) from public,anon;
grant execute on function public.ck_simpan_supplier(jsonb),public.ck_impor_awal(jsonb) to authenticated;
