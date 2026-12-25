-- Hanya dipanggil oleh pnpm jalur seed pada kontainer lokal jalur terpilih.
begin;
select pg_advisory_xact_lock(hashtext('p3a-contoh'));
do $$
declare
  alias text := 'qa-contoh-ck' || chr(64) || 'example.test';
  pelaku uuid := md5(alias)::uuid;
  pemasok uuid;
  bahan uuid;
  baris jsonb;
  pesanan jsonb;
  foto text := pelaku::text || '/p3a-contoh.png';
begin
  if exists(select from ck.bahan where sku='P3A-CONTOH') then return; end if;
  insert into public.undangan(alamat,peran) values(alias,'purchasing') on conflict do nothing;
  insert into auth.users(id,email,raw_app_meta_data,raw_user_meta_data)
    values(pelaku,alias,'{"provider":"google"}','{"full_name":"Purchasing Uji"}') on conflict do nothing;
  insert into public.profil(id,undangan_id,nama)
    select pelaku,id,'Purchasing Uji' from public.undangan where alamat=alias on conflict do nothing;
  perform set_config('request.jwt.claim.sub',pelaku::text,true);
  pemasok := public.ck_simpan_supplier(jsonb_build_object('nama','[C#1] Pemasok Contoh','telepon',repeat('0',10)));
  bahan := public.ck_simpan_bahan('{"sku":"P3A-CONTOH","nama":"[C#1] Tepung Contoh","satuan":[
    {"satuan":"gram","konversi_ke_dasar":1,"sku":"P3A-G"},
    {"satuan":"pak","konversi_ke_dasar":500,"sku":"P3A-PAK"},
    {"satuan":"dus","konversi_ke_dasar":5000,"sku":"P3A-DUS"}]}');
  baris := jsonb_build_object('bahan_id',bahan,'qty',2,'satuan','pak','harga_satuan',12000);
  pesanan := public.ck_simpan_po(jsonb_build_object('supplier_id',pemasok,'tanggal',current_date,'baris',jsonb_build_array(baris)));
  select baris || jsonb_build_object('po_baris_id',id) into baris from ck.purchase_order_baris where po_id=(pesanan->>'id')::uuid;
  insert into storage.objects(bucket_id,name) values('ck-nota',foto) on conflict do nothing;
  perform public.ck_simpan_faktur(jsonb_build_object('po_id',pesanan->>'id','supplier_id',pemasok,'tanggal',current_date,'foto_nota',jsonb_build_array(foto),'baris',jsonb_build_array(baris)));
  perform public.ck_simpan_opname(jsonb_build_object('tanggal',current_date,'baris',
    jsonb_build_array(jsonb_build_object('item_id',bahan,'rincian_satuan',jsonb_build_object('gram',990)))));
end $$;
commit;
