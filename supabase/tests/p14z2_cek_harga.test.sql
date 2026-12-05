begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();
update ck.faktur_baca_nota set penyebab=null where penyebab='berhasil';

create function pg_temp.p14z2_uid(peran text) returns uuid language sql immutable as $$
  select md5('p14z2-'||peran)::uuid
$$;
insert into public.undangan(alamat,peran)
select 'p14z2-'||r||chr(64)||'example.test',r::public.peran
from unnest(array['owner','manager','purchasing','inventory']) r;
insert into auth.users(id,email,raw_app_meta_data)
select pg_temp.p14z2_uid(r),'p14z2-'||r||chr(64)||'example.test','{"provider":"google"}'
from unnest(array['owner','manager','purchasing','inventory']) r;
create function pg_temp.pakai(peran text) returns void language sql as $$
  select set_config('request.jwt.claim.sub',pg_temp.p14z2_uid(peran)::text,true)
$$;
create function pg_temp.foto() returns text language plpgsql security definer set search_path='' as $$
declare jalur text:=auth.uid()::text||'/'||gen_random_uuid()||'.jpg';
begin
  insert into storage.objects(bucket_id,name) values('ck-nota',jalur);
  return jalur;
end $$;
create function pg_temp.bahan(nama text) returns uuid language sql as $$
  select ck_simpan_bahan(jsonb_build_object('nama',nama,'sku',nama,'satuan',
    jsonb_build_array(jsonb_build_object('satuan','kg','konversi_ke_dasar',1))))::uuid
$$;
create temp table uji (supplier uuid, utama uuid, jahe uuid, kunyit uuid, serai uuid, po uuid,
  faktur uuid, upaya uuid, jahe_baris uuid, serai_baris uuid);
grant select,insert,update on uji to authenticated;

set local role authenticated;
select pg_temp.pakai('owner');
insert into uji select ck_simpan_supplier('{"nama":"Pemasok Uji P14z2","telepon":"uji"}')::uuid,
  pg_temp.bahan('Kencur Uji P14z2'),pg_temp.bahan('Jahe Uji P14z2'),pg_temp.bahan('Kunyit Uji P14z2'),pg_temp.bahan('Serai Uji P14z2');
create function pg_temp.po(supplier uuid,bahan uuid) returns uuid language sql as $$
  select (ck_simpan_po(jsonb_build_object('tanggal','2026-12-06','supplier_id',supplier,'baris',
    jsonb_build_array(jsonb_build_object('bahan_id',bahan,'satuan','kg','qty',5,'harga_satuan',40000))))->>'id')::uuid
$$;
update uji set po=pg_temp.po(supplier,utama);
select pg_temp.po(supplier,kunyit) from uji;
select pg_temp.pakai('inventory');
update uji set faktur=(ck_simpan_faktur(jsonb_build_object('tanggal','2026-12-06','supplier_id',supplier,
  'po_id',po,'foto_nota',array[pg_temp.foto()],'baris',jsonb_build_array(jsonb_build_object(
    'bahan_id',utama,'po_baris_id',(select id from ck_purchase_order_baris where po_id=uji.po),'satuan','kg','qty',2))))->>'id')::uuid;
select is((ck_progres_baca_nota(jsonb_build_object('id',faktur))->>'rataPerFoto')::numeric,10::numeric,
  'Rata-rata bawaan bila belum ada pembacaan yang berhasil') from uji;
select is((select sedang_baca_nota from public.ck_faktur where id=faktur),false,
  'Faktur yang baru mengantre belum dianggap sedang dibaca') from uji;
reset role;
update uji set upaya=(nota_mulai(jsonb_build_object('id',faktur,'pelaku',pg_temp.p14z2_uid('inventory')))->>'upaya')::uuid;
select is((select sedang_baca_nota from public.ck_faktur where id=faktur),true,
  'Upaya pembacaan aktif mengunci aksi detail Faktur') from uji;
select is(nota_mulai(jsonb_build_object('id',faktur,'pelaku',pg_temp.p14z2_uid('inventory'))),null::jsonb,
  'Panggilan biasa tidak memulai pembacaan kedua') from uji;
update ck.faktur set mulai_baca_nota=clock_timestamp()-interval '45 seconds' where id=(select faktur from uji);
create temp table upaya_lama as select upaya from uji;
update uji set upaya=(nota_mulai(jsonb_build_object('id',faktur,'ulang',true,'pelaku',pg_temp.p14z2_uid('inventory')))->>'upaya')::uuid;
select isnt(uji.upaya,upaya_lama.upaya,'Inventory dapat mengulang baca yang melebihi dua kali perkiraan') from uji,upaya_lama;
select is(nota_selesai(jsonb_build_object('upaya',upaya,'penyebab','berhasil')),false,'Hasil upaya lama diabaikan') from upaya_lama;
select throws_ok($$select nota_selesai(jsonb_build_object('upaya',upaya,'penyebab','berhasil','hasil',
  jsonb_build_object('baris',jsonb_build_array(jsonb_build_object('faktur_baris_id',gen_random_uuid()))))) from uji$$,
  'P0001','ID baris nota tidak sesuai Faktur.','ID baris palsu dari hasil AI ditolak server');
select ok(nota_selesai(jsonb_build_object('upaya',upaya,'penyebab','berhasil','alasan','Jumlah beda','hasil',
  '{"total":159000,"baris":[{"nama":"Kencur Uji P14z2","satuan":"kg","jumlah":3,"harga":40000},{"nama":"Jahe Uji P14z2","satuan":"kg","jumlah":1,"harga":10000},{"nama":"Kunyit Uji P14z2","satuan":"kg","jumlah":1,"harga":15000},{"nama":"Serai Uji P14z2","satuan":"kg","jumlah":1,"harga":14000}]}'::jsonb,
  'kecocokan',jsonb_build_array(jsonb_build_object('id',(select id from ck.faktur_baris where faktur_id=uji.faktur),
  'jumlahNota',3,'hargaNota',40000,'jumlahBeda',true)))), 'Hasil nota dan tanda jumlah tersimpan') from uji;
update ck.faktur_baca_nota set dibuat_pada=selesai_pada-interval '12 seconds' where id=(select upaya from uji);
select is(ck.rata_baca_per_foto(),12::numeric,'Estimasi memakai durasi tiap pembacaan berhasil per foto');

create function pg_temp.tambah(indeks integer,bahan uuid,alasan text) returns uuid language sql as $$
  select ck_tambah_barang_luar_po(jsonb_build_object('id',faktur,'upaya',upaya,'indeks',indeks,'bahan_id',bahan,'alasan',alasan)) from uji
$$;
create function pg_temp.keputusan(baris uuid,terima boolean) returns void language sql as $$
  select ck_putuskan_barang_luar_po(jsonb_build_object('id',faktur,'baris',baris,'terima',terima,'jumlah',2)) from uji
$$;
create function pg_temp.pakai_po(alasan text) returns void language sql as $$
  select ck_putuskan_harga_nota(jsonb_build_object('id',faktur,'upaya',upaya,'keputusan','setujui','alasan',alasan)) from uji
$$;
set local role authenticated;
select pg_temp.pakai('inventory');
select throws_ok($$select pg_temp.tambah(1,jahe,'Uji') from uji$$,'42501',null,'Inventory tidak boleh menambah');
select pg_temp.pakai('purchasing');
select throws_ok($$select pg_temp.tambah(1,jahe,'') from uji$$,'P0001','Isi alasan menambahkan barang di luar PO.','Alasan tambah wajib');
select throws_like($$select pg_temp.tambah(2,kunyit,'Uji') from uji$$,'Barang ada di PO-%','Barang dari PO supplier yang masih terbuka ditolak');
select throws_like($$select pg_temp.tambah(2,jahe,'Uji') from uji$$,'Barang ada di PO-%','Nama nota di PO lain ditolak meski dipetakan ke bahan lain');
update uji set jahe_baris=pg_temp.tambah(1,jahe,'Tambahan uji');
select pg_temp.pakai('manager');
update uji set serai_baris=pg_temp.tambah(3,serai,'Tambahan uji');
select pg_temp.pakai('purchasing');
select is((select total::numeric from ck_faktur where id=faktur),80000::numeric,'Barang menunggu tidak masuk total bayar') from uji;
select throws_ok($$select pg_temp.pakai_po(null)$$,'P0001','Isi alasan jika jumlah atau satuan nota berbeda.','Selisih jumlah memerlukan alasan saat Pakai Harga PO');
select lives_ok($$select pg_temp.pakai_po('Jumlah nota berbeda')$$,'Purchasing dapat menyimpan harga sementara');
select is((select status_bayar from ck_faktur where id=faktur),'perlu_cek','Harga sudah disimpan dan status tertahan') from uji;
select throws_ok($$select pg_temp.keputusan(jahe_baris,true) from uji$$,'42501',null,'Purchasing tidak boleh mengonfirmasi');
select pg_temp.pakai('inventory');
select lives_ok($$select pg_temp.keputusan(jahe_baris,true) from uji$$,'Inventory mengonfirmasi barang nyata');
select is((select saldo::numeric from ck_stok_saldo where item_id=jahe),2::numeric,'Hanya jumlah yang dikonfirmasi masuk stok') from uji;
select is((select harga_modal::numeric from ck_stok_saldo where item_id=jahe),10000::numeric,'Konfirmasi menghitung harga modal') from uji;
select is((select status_bayar from ck_faktur where id=faktur),'perlu_cek','Ada barang lain menunggu') from uji;
select lives_ok($$select pg_temp.keputusan(serai_baris,false) from uji$$,'Inventory dapat menolak barang');
select is((select status_bayar from ck_faktur where id=faktur),'siap_bayar','Sesudah semua dikonfirmasi atau ditolak, harga tersimpan berlaku') from uji;
select is((select total::numeric from ck_faktur where id=faktur),100000::numeric,'Total hanya mencakup barang yang diterima') from uji;
select is((select count(*) from ck_faktur_baris where bahan_id=serai),0::bigint,'Barang ditolak tidak masuk Faktur') from uji;
reset role;
select is((select diputuskan_oleh from ck.faktur_luar_po where id=jahe_baris),pg_temp.p14z2_uid('inventory'),'Audit merekam pemeriksa') from uji;

select * from finish();
rollback;
