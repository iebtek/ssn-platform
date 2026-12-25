begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(16);

create function pg_temp.kunci(nama text) returns uuid language sql immutable as $$ select md5('p98-tersedia-'||nama)::uuid $$;
create function pg_temp.wib() returns date language sql stable as $$ select (statement_timestamp() at time zone 'Asia/Jakarta')::date $$;
create function pg_temp.otomatis(kini timestamptz) returns date language plpgsql stable as $$
begin
  if to_regprocedure('hrd.tanggal_otomatis_ambil(timestamptz)') is null then
    return hrd.rute_ambil_berikutnya((kini at time zone 'Asia/Jakarta')::date);
  end if;
  return hrd.tanggal_otomatis_ambil(kini);
end $$;

delete from hrd.rute_pengecualian;
delete from hrd.rute_param;
insert into hrd.rute_param(hari,outlet,tiba) values(2,array['01'],array['15:00']::time[]);
insert into hrd.rute_pengecualian(tanggal,jenis,outlet,tiba)
values ('2026-12-22','Tambah rute',array['02'],array['17:00']::time[]);
select is(pg_temp.otomatis('2026-12-22 16:00:00+07'),date '2026-12-22','Tambah rute memperpanjang batas terakhir');
select is(pg_temp.otomatis('2026-12-22 17:00:00+07'),date '2026-12-22','Batas tiba terakhir masih termasuk rute hari ini');
select is(pg_temp.otomatis('2026-12-22 17:00:01+07'),date '2026-12-29','Setelah batas efektif terakhir otomatis memilih Selasa depan');

insert into public.undangan(alamat,peran)
select 'p98-tersedia-'||nama||chr(64)||'example.test',nama::public.peran from unnest(array['owner','logistik']) nama;
insert into auth.users(id,email,raw_app_meta_data)
select pg_temp.kunci(nama),'p98-tersedia-'||nama||chr(64)||'example.test','{"provider":"google"}'
from unnest(array['owner','logistik']) nama;
insert into ck.purchase_order(id,nomor,tanggal,status,dibuat_oleh)
select pg_temp.kunci(nama),'P98-TERSEDIA-'||i,pg_temp.wib()-14,'Menunggu',pg_temp.kunci('owner')
from unnest(array['hasil','ubah','tunggu','koreksi','void']) with ordinality u(nama,i);
insert into hrd.ambil_barang(po_id,tanggal,outlet_id,perlu_atur_ulang,status,hasil,dilaporkan_pada,keputusan)
values (pg_temp.kunci('hasil'),pg_temp.wib()-14,'00',false,'Menunggu konfirmasi','Tidak bisa diambil',statement_timestamp(),null),
  (pg_temp.kunci('ubah'),pg_temp.wib()-14,'00',true,'Menunggu',null,null,null),
  (pg_temp.kunci('tunggu'),pg_temp.wib()-14,'00',false,'Menunggu konfirmasi','Tidak bisa diambil',statement_timestamp(),null),
  (pg_temp.kunci('koreksi'),pg_temp.wib()-14,'00',false,'Menunggu',null,null,null),
  (pg_temp.kunci('void'),pg_temp.wib()-14,'00',false,'Menunggu',null,null,null);
update ck.purchase_order set status='Void' where id=pg_temp.kunci('void');
insert into storage.objects(bucket_id,name)
select 'hrd-logistik',pg_temp.kunci('logistik')||'/'||pg_temp.kunci('foto-'||nama)||'.jpg'
from unnest(array['hasil','ubah','tunggu','koreksi','void','bukti-gagal']) nama;
update hrd.ambil_barang set foto=pg_temp.kunci('logistik')||'/'||pg_temp.kunci('foto-bukti-gagal')||'.jpg'
where po_id=pg_temp.kunci('hasil');

create function pg_temp.lapor(nama text, konfirmasi boolean) returns text language sql as $$
  select hrd_lapor_ambil(jsonb_build_object('id',pg_temp.kunci(nama),'dari_po',true,'hasil','Sudah diambil',
    'foto_id',pg_temp.kunci('foto-'||nama),'konfirmasi_tanggal',konfirmasi,'lintang',0,'bujur',0))
$$;
create function pg_temp.tugas(nama text) returns jsonb language sql as $$
  select r from jsonb_array_elements(hrd_daftar_ambil()->'daftar') r where r->>'id'=pg_temp.kunci(nama)::text
$$;

set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.kunci('owner')::text,true);
select is(hrd_konfirmasi_ambil(jsonb_build_object('id',pg_temp.kunci('hasil'),'dari_po',true,'keputusan','Terima')),
  'Dikecualikan','Terima dari Owner menyelesaikan laporan gagal');
select is(hrd_koreksi_ambil(jsonb_build_object('id',pg_temp.kunci('koreksi'),'dari_po',true,
  'koreksi','Dibatalkan','alasan','Koreksi uji')),'Dibatalkan','Koreksi tugas tidak mem-void dokumen PO');
select set_config('request.jwt.claim.sub',pg_temp.kunci('logistik')::text,true);
select is(pg_temp.tugas('hasil')->>'status','Dikecualikan','PO tetap ada di hasil daftar setelah Terima');
select is(pg_temp.tugas('void')->>'boleh_lapor','false','PO yang sudah di-Void tidak bisa dilaporkan');
select is(pg_temp.tugas('koreksi')->>'boleh_lapor','true','Koreksi Dibatalkan tidak menutup pencatatan pengambilan aktual');
select ok(hrd_boleh_baca_foto_logistik(pg_temp.kunci('logistik')||'/'||pg_temp.kunci('foto-bukti-gagal')||'.jpg'),
  'Bukti gagal masih dapat dibuka sebelum catat sukses');
select is((select r->>'boleh_lapor' from jsonb_array_elements(hrd_daftar_ambil()->'daftar') r where r->>'id'=pg_temp.kunci('hasil')::text),
  'true','PO diterima laporannya tetap menawarkan catat sukses');
select throws_ok($$select pg_temp.lapor('hasil',false)$$,'P0001',
  'Konfirmasi pengambilan di luar tanggal yang dijadwalkan.','Tanggal lampau tetap memerlukan konfirmasi');
select is((select pg_temp.lapor('hasil',true) where exists(
  select from jsonb_array_elements(hrd_daftar_ambil()->'daftar') r
    where r->>'id'=pg_temp.kunci('hasil')::text and r->>'boleh_lapor'='true')),
  'Dalam perjalanan','Logistik dapat mengambil PO setelah laporan gagal diterima');
select is((select pg_temp.lapor('ubah',true) where exists(
  select from jsonb_array_elements(hrd_daftar_ambil()->'daftar') r
    where r->>'id'=pg_temp.kunci('ubah')::text and r->>'boleh_lapor'='true')),
  'Dalam perjalanan','Jadwal lampau yang perlu diatur ulang dapat dicatat bila barang sudah diambil');
select is((select pg_temp.lapor('tunggu',true) where exists(
  select from jsonb_array_elements(hrd_daftar_ambil()->'daftar') r
    where r->>'id'=pg_temp.kunci('tunggu')::text and r->>'boleh_lapor'='true')),
  'Dalam perjalanan','Pengambilan aktual boleh dicatat ketika laporan gagal masih menunggu');
select ok(hrd_boleh_baca_foto_logistik(pg_temp.kunci('logistik')||'/'||pg_temp.kunci('foto-bukti-gagal')||'.jpg'),
  'Bukti gagal masih dapat dibuka setelah catat sukses');
reset role;
select is((select count(*) from hrd.ambil_barang_riwayat where ambil_id=pg_temp.kunci('hasil') and laporan_lama->>'keputusan'='Terima'),
  1::bigint,'Laporan gagal dan keputusan lama tetap tersimpan');
select * from finish();
rollback;
