begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(12);

insert into public.undangan(alamat,peran)
select nama || chr(64) || 'example.test',peran::public.peran
from (values ('p13e-inventory','inventory'),('p13e-hrd','hrd')) u(nama,peran);
insert into auth.users(id,email,raw_app_meta_data)
select md5(nama)::uuid,nama || chr(64) || 'example.test','{"provider":"google"}'
from (values ('p13e-inventory'),('p13e-hrd')) u(nama);

insert into ck.supplier(id,nama) values (md5('p13e-supplier')::uuid,'Pemasok P13e');
insert into ck.bahan(id,kode,sku,nama)
values (md5('p13e-bahan')::uuid,'P13E-B','P13E-B','Bahan P13e');
insert into ck.purchase_order(id,nomor,tanggal,status,supplier_id,dibuat_oleh)
select md5(nomor)::uuid,nomor,date '2026-12-03'-umur,status,md5('p13e-supplier')::uuid,md5('p13e-inventory')::uuid
from (values ('P13E-10',9,'Menunggu'),('P13E-11',10,'Diproses'),('P13E-DP',8,'Diproses'),
  ('P13E-TODAY',0,'Menunggu'),('P13E-FUTURE',-1,'Menunggu'),('P13E-VOID',2,'Void'),
  ('P13E-DRAF',3,'Draf'),('P13E-TERIMA',4,'Diterima'),('P13E-VOID-LAMA',12,'Void')) p(nomor,umur,status);
insert into ck.purchase_order_baris(id,po_id,urutan,bahan_id,satuan,konversi,qty,qty_dasar)
select md5('p13e-baris-' || n)::uuid,md5('P13E-DP')::uuid,n,md5('p13e-bahan')::uuid,
  'g',1,10,10 from generate_series(1,2) n;
insert into ck.faktur(id,nomor,tanggal,status,po_id,sumber,dibuat_oleh,dibuat_pada)
select md5(nomor)::uuid,nomor,date '2026-12-03',status,md5('P13E-DP')::uuid,'PO',md5('p13e-inventory')::uuid,t::timestamptz
from (values ('P13E-FINAL1','Diterima','2026-12-03T08:00Z'),('P13E-FINAL2','Diterima','2026-12-03T09:00Z'),
  ('P13E-FVOID','Void','2026-12-03T10:00Z'),('P13E-FDRAF1','Draf','2026-12-03T11:00Z'),
  ('P13E-FDRAF2','Draf','2026-12-03T12:00Z')) f(nomor,status,t);
insert into ck.faktur_baris(faktur_id,urutan,po_baris_id,bahan_id,satuan,konversi,qty_dipesan,qty_diterima,qty_dasar)
select md5(nomor)::uuid,n,md5('p13e-baris-' || n)::uuid,md5('p13e-bahan')::uuid,'g',1,10,qty,qty
from (values ('P13E-FINAL1',1,6),('P13E-FINAL2',1,4),('P13E-FINAL2',2,5),
  ('P13E-FVOID',2,5),('P13E-FDRAF2',2,5)) f(nomor,n,qty);

set local role authenticated;
select set_config('request.jwt.claim.sub',md5('p13e-inventory')::uuid::text,true);
create temp table hasil_p13e as select ck_po_belum_difaktur('2026-12-03') data;
create temp view po_p13e as select b from hasil_p13e, jsonb_array_elements(data->'baris') b
where b->>'nomor' like 'P13E-%';
select is((select data->>'tanggal' from hasil_p13e),'2026-12-03','tanggal permintaan');
select is(ck_po_belum_difaktur()->>'tanggal',((now() at time zone 'Asia/Jakarta')::date)::text,'bawaan tanggal Jakarta');
select results_eq($$select b->>'nomor' from po_p13e$$,
  $$values ('P13E-10'::text),('P13E-DP'),('P13E-TODAY')$$,'hari ke-10 masuk; status lain dan masa depan keluar; terlama dahulu');
select is((select (data->>'lebih_lama')::int from hasil_p13e),1,'hari ke-11 masuk hitungan terpisah, Void lama diabaikan');
select is((select b->>'umur' from po_p13e where b->>'nomor'='P13E-10'),'9','umur hari ke-10');
select is((select b->>'umur' from po_p13e where b->>'nomor'='P13E-TODAY'),'0','umur hari ini');
select is((select b->>'supplier' from po_p13e where b->>'nomor'='P13E-DP'),'Pemasok P13e','nama pemasok');
select is((select b->>'barang_total' from po_p13e where b->>'nomor'='P13E-DP'),'2','jumlah baris PO');
select is((select b->>'barang_diterima' from po_p13e where b->>'nomor'='P13E-DP'),'1',
  'hanya baris yang terpenuhi oleh gabungan Faktur Diterima, abaikan Draf dan Void');
select is((select b->>'draf_faktur_id' from po_p13e where b->>'nomor'='P13E-DP'),md5('P13E-FDRAF2')::uuid::text,'ambil Draf terbaru');
select is((select b->'draf_faktur_id' from po_p13e where b->>'nomor'='P13E-TODAY'),'null'::jsonb,'tanpa Draf');
select set_config('request.jwt.claim.sub',md5('p13e-hrd')::uuid::text,true);
select throws_ok($$select ck_po_belum_difaktur(null::date)$$,'42501','AKSES_DITOLAK','akun luar CK ditolak');

select * from finish();
rollback;
