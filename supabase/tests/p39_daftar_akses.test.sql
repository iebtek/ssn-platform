begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

-- Definisi dasar sebelum P39. Kedua versi dibaca oleh peran dan data yang sama.
create temporary view p39_sebelum_purchase_order with (security_barrier=true) as
select id, nomor, tanggal, status, supplier_id,
  case when public.boleh_lihat_harga() then total end as total,
  catatan, dibuat_oleh, dibuat_pada, diubah_oleh, diubah_pada, void_oleh, void_pada, alasan_void,
  array(
    select b.nama::text
    from ck.purchase_order_baris l
    join ck.bahan b on b.id = l.bahan_id
    where l.po_id = p.id
    order by l.urutan
  ) as barang, p.peran_pembuat
from ck.purchase_order p
where public.boleh_buka_ck();

create temporary view p39_sebelum_daftar_stok with (security_barrier=true) as
select s.jenis_item,s.item_id,b.nama,b.kategori_id,u.satuan,b.min_stok,s.saldo,s.status_stok,s.terakhir_opname,
  case when public.boleh_lihat_harga() then s.harga_modal end harga_modal,
  null::text jenis_produk,null::uuid produk_induk_id,null::text nama_varian,null::numeric isi_per_varian
from ck.stok_saldo s join ck.bahan b on s.jenis_item='bahan' and s.item_id=b.id
left join ck.bahan_satuan u on u.bahan_id=b.id and u.urutan=1
where public.boleh_buka_ck() and b.dihapus_pada is null
union all
select 'produk',p.id,p.nama,p.kategori_id,p.satuan_hasil,null::ck.jumlah,coalesce(s.saldo,0)::ck.jumlah,coalesce(s.status_stok,'Normal'),s.terakhir_opname,
  case when public.boleh_lihat_harga() then s.harga_modal end,
  p.jenis_produk,p.produk_induk_id,
  case when p.jenis_produk='Varian' then coalesce(a.nama,p.kemasan,
    nullif(btrim(substr(p.nama,length(i.nama)+1)),''),p.nama) end,
  coalesce(r.isi,p.konversi_per_kemasan)::numeric
from ck.produk p left join ck.stok_saldo s on s.jenis_item='produk' and s.item_id=p.id
left join ck.produk i on i.id=p.produk_induk_id
left join ck.acuan_packing a on a.id=p.acuan_packing_id
left join lateral (
  select k.isi from ck.resep_kemasan k join ck.resep_versi v on v.id=k.versi_id
  where p.jenis_produk='Varian' and k.varian_id=p.id and v.status in ('Aktif','Diganti')
  order by (v.status='Aktif') desc,v.nomor desc limit 1
) r on true
where public.boleh_buka_ck() and p.dihapus_pada is null;

create temporary view p39_sebelum_faktur with (security_barrier=true) as
select id, nomor, tanggal, status, supplier_id, po_id, sumber,
  case when (select public.boleh_lihat_harga()) then total end as total,
  catatan, dibuat_oleh, dibuat_pada, diubah_oleh, diubah_pada, void_oleh, void_pada, alasan_void,
  nomor_supplier,
  array(
    select b.nama::text
    from ck.faktur_baris l
    join ck.bahan b on b.id = l.bahan_id
    where l.faktur_id = f.id
    order by l.urutan
  ) as barang, f.peran_pembuat,
  f.status_bayar,
  f.foto_nota, f.nota_lama,
  f.alasan_bayar,
  case when (select public.peran_saya() in ('owner','manager','purchasing')) then f.ringkasan_cek end as ringkasan_cek,
  case when (select public.peran_saya() in ('owner','manager','purchasing')) then f.selisih_cek end as selisih_cek,
  f.alasan_tanpa_nota,
  (f.status='Diterima' and f.status_bayar='menunggu_baca' and exists (
    select from ck.faktur_baca_nota b
    where b.faktur_id=f.id and b.dibuat_pada=f.mulai_baca_nota and b.selesai_pada is null
  )) is true as sedang_baca_nota, f.jatuh_tempo
from ck.faktur f
where public.boleh_buka_ck();

grant select on p39_sebelum_purchase_order,p39_sebelum_daftar_stok,p39_sebelum_faktur to authenticated;

create function pg_temp.uid(p public.peran) returns uuid language sql immutable as $$
  select md5('p39-'||p::text)::uuid
$$;
insert into public.undangan(alamat,peran)
select 'p39-'||p::text||chr(64)||'example.test',p from unnest(enum_range(null::public.peran)) p;
insert into auth.users(id,email,raw_app_meta_data)
select pg_temp.uid(p),'p39-'||p::text||chr(64)||'example.test','{"provider":"google"}' from unnest(enum_range(null::public.peran)) p;

insert into ck.bahan(id,sku,nama,dihapus_pada) values
 ('00000000-0000-4000-8000-000000000391','P39-G','Bahan uji',null),
 ('00000000-0000-4000-8000-000000000392','P39-H','Bahan lama',now());
insert into ck.bahan_satuan(bahan_id,urutan,satuan,konversi_ke_dasar,sku) values
 ('00000000-0000-4000-8000-000000000391',1,'g',1,'P39-G');
insert into ck.stok_saldo(jenis_item,item_id,saldo,harga_modal) values
 ('bahan','00000000-0000-4000-8000-000000000391',10,25),
 ('bahan','00000000-0000-4000-8000-000000000392',1,50);
insert into ck.produk(id,kode,nama,jenis_produk,satuan_hasil)
values ('00000000-0000-4000-8000-000000000393','P39-P','Produk tanpa mutasi','Sub Produk','g');
insert into ck.purchase_order(id,nomor,tanggal,status,total,dibuat_oleh,peran_pembuat)
values ('00000000-0000-4000-8000-000000000394','PO-P39-UJI',current_date,'Menunggu',1000,pg_temp.uid('owner'),'owner');
insert into ck.purchase_order_baris(po_id,urutan,bahan_id,satuan,konversi,qty,qty_dasar,harga_satuan,subtotal) values
 ('00000000-0000-4000-8000-000000000394',1,'00000000-0000-4000-8000-000000000392','g',1,1,1,800,800),
 ('00000000-0000-4000-8000-000000000394',2,'00000000-0000-4000-8000-000000000391','g',1,1,1,200,200);
insert into ck.faktur(id,nomor,tanggal,status,sumber,total,dibuat_oleh,peran_pembuat,status_bayar,
                      mulai_baca_nota,ringkasan_cek,selisih_cek)
values ('00000000-0000-4000-8000-000000000395','FP-P39-UJI',current_date,'Diterima','Tanpa PO',1500,
        pg_temp.uid('owner'),'inventory','menunggu_baca',now(),'Ringkasan uji',500);
insert into ck.faktur_baca_nota(faktur_id,diminta_oleh,foto,dibuat_pada)
values ('00000000-0000-4000-8000-000000000395',pg_temp.uid('owner'),'{}',now());
insert into ck.faktur_baris(faktur_id,urutan,bahan_id,satuan,konversi,qty_diterima,qty_dasar,harga_satuan,subtotal) values
 ('00000000-0000-4000-8000-000000000395',1,'00000000-0000-4000-8000-000000000392','g',1,1,1,1000,1000),
 ('00000000-0000-4000-8000-000000000395',2,'00000000-0000-4000-8000-000000000391','g',1,1,1,500,500);

select results_eq(
  $$select attname,atttypid,atttypmod from pg_attribute where attrelid='public.ck_faktur'::regclass and attnum>0 order by attnum$$,
  $$select attname,atttypid,atttypmod from pg_attribute where attrelid='p39_sebelum_faktur'::regclass and attnum>0 order by attnum$$,
  'nama, tipe dan urutan kolom Faktur tetap sama');

create function pg_temp.banding() returns setof text language sql as $$
  select results_eq(
    'select to_jsonb(s) from public.ck_daftar_stok s order by jenis_item,item_id',
    'select to_jsonb(s) from p39_sebelum_daftar_stok s order by jenis_item,item_id',
    public.peran_saya()||' stok sama dengan sebelum P39')
  union all
  select results_eq(
    'select to_jsonb(p) from public.ck_purchase_order p order by id',
    'select to_jsonb(p) from p39_sebelum_purchase_order p order by id',
    public.peran_saya()||' PO sama dengan sebelum P39')
  union all
  select results_eq(
    'select to_jsonb(f) from public.ck_faktur f order by id',
    'select to_jsonb(f) from p39_sebelum_faktur f order by id',
    public.peran_saya()||' Faktur sama dengan sebelum P39');
$$;

create function pg_temp.cek(p public.peran) returns setof text language plpgsql as $$
declare
  boleh boolean := p in ('owner','manager','inventory','purchasing','finance');
  boleh_cek boolean := p in ('owner','manager','purchasing');
begin
  perform set_config('request.jwt.claim.sub',pg_temp.uid(p)::text,true);
  return query select * from pg_temp.banding();
  return next is((select count(*) from public.ck_daftar_stok where item_id='00000000-0000-4000-8000-000000000391'),
    (case when boleh then 1 else 0 end)::bigint,p||' jumlah baris stok');
  return next is((select count(*) from public.ck_purchase_order where nomor='PO-P39-UJI'),
    (case when boleh then 1 else 0 end)::bigint,p||' jumlah baris PO');
  return next is((select count(*) from public.ck_faktur where nomor='FP-P39-UJI'),
    (case when boleh then 1 else 0 end)::bigint,p||' jumlah baris Faktur');
  if boleh then
    return next is((select total::numeric from public.ck_faktur where nomor='FP-P39-UJI'),1500::numeric,p||' total Faktur terlihat');
    return next is((select ringkasan_cek from public.ck_faktur where nomor='FP-P39-UJI'),
      (case when boleh_cek then 'Ringkasan uji' end)::text,p||' visibilitas ringkasan cek tetap');
    return next is((select selisih_cek::numeric from public.ck_faktur where nomor='FP-P39-UJI'),
      (case when boleh_cek then 500 end)::numeric,p||' visibilitas selisih cek tetap');
  end if;
end $$;

set local role authenticated;
select pg_temp.cek(p) from unnest(enum_range(null::public.peran)) p;
select set_config('request.jwt.claim.sub',pg_temp.uid('owner')::text,true);
select is((select harga_modal::numeric from public.ck_daftar_stok where item_id='00000000-0000-4000-8000-000000000391'),25::numeric,'harga modal terlihat');
select is((select total::numeric from public.ck_purchase_order where nomor='PO-P39-UJI'),1000::numeric,'total PO terlihat');
select is((select barang from public.ck_purchase_order where nomor='PO-P39-UJI'),array['Bahan lama','Bahan uji'],'PO mempertahankan urutan dan nama bahan lama');
select is((select barang from public.ck_faktur where nomor='FP-P39-UJI'),array['Bahan lama','Bahan uji'],'Faktur mempertahankan urutan dan nama bahan lama');
select ok((select sedang_baca_nota from public.ck_faktur where nomor='FP-P39-UJI'),'Faktur tetap menandai upaya baca aktif');
reset role;

-- Pisahkan penyamaran harga dari penyaringan baris, hanya untuk transaksi tes ini.
create or replace function public.boleh_lihat_harga() returns boolean
language sql stable security definer set search_path='' as $$ select false $$;
set local role authenticated;
select * from pg_temp.banding();
select results_eq(
  $$select saldo::numeric,harga_modal::numeric from public.ck_daftar_stok where item_id='00000000-0000-4000-8000-000000000391'$$,
  $$values (10::numeric,null::numeric)$$,'stok terlihat dan modal tersamarkan');
select results_eq(
  $$select nomor::text,total::numeric from public.ck_purchase_order where nomor='PO-P39-UJI'$$,
  $$values ('PO-P39-UJI'::text,null::numeric)$$,'PO terlihat dan total tersamarkan');
select results_eq(
  $$select nomor::text,total::numeric from public.ck_faktur where nomor='FP-P39-UJI'$$,
  $$values ('FP-P39-UJI'::text,null::numeric)$$,'Faktur terlihat dan total tersamarkan');
select * from finish();
rollback;
