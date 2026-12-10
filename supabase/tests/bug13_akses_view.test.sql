begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

create function pg_temp.uid(peran text) returns uuid language sql immutable as $$
  select md5('bug13-view-' || peran)::uuid
$$;

insert into public.undangan(alamat,peran)
select 'bug13-view-' || r::text || chr(64) || 'example.test',r
from unnest(enum_range(null::public.peran)) r;
insert into auth.users(id,email,raw_app_meta_data)
select pg_temp.uid(r::text),'bug13-view-' || r::text || chr(64) || 'example.test','{"provider":"google"}'
from unnest(enum_range(null::public.peran)) r;

with bahan as (
  insert into ck.bahan(id,sku,nama)
  values ('00000000-0000-4000-8000-000000000013','BUG13-VIEW','Bahan Uji View') returning id
)
insert into ck.bahan_satuan(bahan_id,urutan,satuan,konversi_ke_dasar,sku,harga_beli)
select id,1,'g',1,'BUG13-VIEW-G',125 from bahan;

insert into ck.stok_saldo(jenis_item,item_id,saldo,harga_modal)
select 'bahan',id,10,25 from ck.bahan where sku='BUG13-VIEW';

insert into ck.faktur(nomor,tanggal,status,sumber,total,dibuat_oleh,ringkasan_cek,selisih_cek)
values('FP-BUG13-VIEW',current_date,'Draf','Tanpa PO',2500,pg_temp.uid('owner'),'Ringkasan uji',125);

create function pg_temp.cek_view(peran public.peran) returns setof text language plpgsql as $$
declare
  boleh_ck boolean := peran in ('owner','manager','inventory','purchasing','finance');
  boleh_cek boolean := peran in ('owner','manager','purchasing');
begin
  perform set_config('request.jwt.claim.sub',pg_temp.uid(peran::text)::text,true);
  return next is((select count(*) from public.ck_bahan_satuan where sku='BUG13-VIEW-G'),
    case when boleh_ck then 1 else 0 end::bigint,peran || ' jumlah baris satuan');
  return next is((select count(*) from public.ck_faktur where nomor='FP-BUG13-VIEW'),
    case when boleh_ck then 1 else 0 end::bigint,peran || ' jumlah baris Faktur');
  return next is((select count(*) from public.ck_stok_saldo where item_id='00000000-0000-4000-8000-000000000013'),
    case when boleh_ck then 1 else 0 end::bigint,peran || ' jumlah baris saldo');
  if boleh_ck then
    return next is((select harga_modal::numeric from public.ck_stok_saldo
      where item_id='00000000-0000-4000-8000-000000000013'),25::numeric,peran || ' boleh melihat modal saldo');
    return next is((select harga_beli::numeric from public.ck_bahan_satuan where sku='BUG13-VIEW-G'),
      125::numeric,peran || ' boleh melihat harga beli');
    return next is((select total::numeric from public.ck_faktur where nomor='FP-BUG13-VIEW'),
      2500::numeric,peran || ' boleh melihat total');
    return next is((select ringkasan_cek from public.ck_faktur where nomor='FP-BUG13-VIEW'),
      case when boleh_cek then 'Ringkasan uji' end,peran || ' visibilitas ringkasan cek');
    return next is((select selisih_cek from public.ck_faktur where nomor='FP-BUG13-VIEW'),
      case when boleh_cek then 125 end::numeric,peran || ' visibilitas selisih cek');
  end if;
end $$;

set local role authenticated;
select pg_temp.cek_view(r) from unnest(enum_range(null::public.peran)) r;
reset role;

-- Saat ini semua peran CK dapat melihat harga. Uji penyamaran terpisah dari
-- penyaringan baris dengan mematikan izin harga hanya dalam transaksi tes.
create or replace function public.boleh_lihat_harga() returns boolean
language sql stable security definer set search_path='' as $$ select false $$;
set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('owner')::text,true);
select results_eq(
  $$select sku::text,harga_beli::numeric from public.ck_bahan_satuan where sku='BUG13-VIEW-G'$$,
  $$values ('BUG13-VIEW-G'::text,null::numeric)$$,'Satuan tetap terlihat, harga beli disamarkan');
select results_eq(
  $$select nomor::text,total::numeric from public.ck_faktur where nomor='FP-BUG13-VIEW'$$,
  $$values ('FP-BUG13-VIEW'::text,null::numeric)$$,'Faktur tetap terlihat, total disamarkan');
select results_eq(
  $$select saldo::numeric,harga_modal::numeric from public.ck_stok_saldo where item_id='00000000-0000-4000-8000-000000000013'$$,
  $$values (10::numeric,null::numeric)$$,'Saldo tetap terlihat, harga modal disamarkan');
select * from finish();
rollback;
