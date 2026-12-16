begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(22);

create function pg_temp.uid(nama text) returns uuid language sql immutable as $$
  select md5('p98-72-jam-'||nama)::uuid
$$;
create function pg_temp.hari() returns date language sql stable as $$
  select (statement_timestamp() at time zone 'Asia/Jakarta')::date
$$;

delete from hrd.rute_pengecualian;
delete from hrd.rute_param;
insert into hrd.rute_param(hari,outlet,tiba)
values (extract(isodow from pg_temp.hari()+1),array['01'],array['16:00']::time[]);
insert into hrd.rute_pengecualian(tanggal,jenis,outlet,tiba) values
  (pg_temp.hari()+1,'Tidak jalan','{}','{}'),
  (pg_temp.hari()+2,'Tambah rute',array['01'],array['16:00']::time[]);

insert into public.undangan(alamat,peran)
select 'p98-72-jam-'||nama||chr(64)||'example.test',nama::public.peran from unnest(array['purchasing','logistik']) nama;
insert into auth.users(id,email,raw_app_meta_data)
select pg_temp.uid(nama),'p98-72-jam-'||nama||chr(64)||'example.test','{"provider":"google"}'
from unnest(array['purchasing','logistik']) nama;
insert into ck.purchase_order(id,nomor,tanggal,status,dibuat_oleh)
select pg_temp.uid(nama),'P98-72-JAM-'||i,pg_temp.hari()-3,'Menunggu',pg_temp.uid('purchasing')
from unnest(array['manual','otomatis','menunggu','koreksi']) with ordinality po(nama,i);
insert into storage.objects(bucket_id,name)
values ('hrd-logistik',pg_temp.uid('logistik')||'/'||pg_temp.uid('foto')||'.jpg');
insert into hrd.ambil_barang(po_id,tanggal,outlet_id,status,mode_jadwal,hasil,alasan,dilaporkan_pada,dilaporkan_oleh,foto)
select pg_temp.uid(nama),pg_temp.hari()-3,'00','Menunggu konfirmasi',case when nama='otomatis' then nama else 'manual' end,
  'Tidak bisa diambil','Supplier tutup',
  statement_timestamp()-case when nama='menunggu' then interval '71 hours' else interval '72 hours' end,pg_temp.uid('logistik'),
  case when nama='manual' then pg_temp.uid('logistik')||'/'||pg_temp.uid('foto')||'.jpg' end
from unnest(array['manual','otomatis','menunggu','koreksi']) nama;
update hrd.ambil_barang set koreksi='Tidak terambil',alasan_koreksi='Koreksi uji'
where po_id=pg_temp.uid('koreksi');

create function pg_temp.rincian(nama text) returns jsonb
language sql stable security definer set search_path='' as $$
  select hrd.isian_ambil(a,d)
  from hrd.ambil_barang a join hrd.dokumen_ambil d on d.id=a.id and d.dari_po
  where a.po_id=pg_temp.uid(nama)
$$;

select is((select hrd.status_ambil(a,'Diterima',a.dilaporkan_pada+interval '72 hours'-interval '1 microsecond')
  from hrd.ambil_barang a where po_id=pg_temp.uid('manual')),'Menunggu konfirmasi','Menunggu tepat sebelum 72 jam');
select is((select hrd.status_ambil(a,'Diterima',a.dilaporkan_pada+interval '72 hours')
  from hrd.ambil_barang a where po_id=pg_temp.uid('manual')),'Tertunda','Jadwal ulang berlaku tepat 72 jam');

create function pg_temp.tugas(nama text) returns jsonb language sql as $$
  select r from jsonb_array_elements(hrd_daftar_ambil()->'daftar') r where r->>'id'=pg_temp.uid(nama)::text
$$;
create function pg_temp.riwayat(nama text) returns jsonb language sql as $$
  select hrd_percobaan_ambil(jsonb_build_object('id',pg_temp.uid(nama)))
$$;
create function pg_temp.lapor() returns text language sql as $$
  select hrd_lapor_ambil(jsonb_build_object('id',pg_temp.uid('manual'),'dari_po',true,'hasil','Tidak bisa diambil',
    'alasan','Barang belum siap','alasan_lokasi','GPS uji','konfirmasi_tanggal',true))
$$;

set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('logistik')::text,true);
select is(pg_temp.tugas('manual')->>'status','Tertunda','PO Manual tetap tampil sesudah 72 jam');
select is(pg_temp.tugas('otomatis')->>'status','Tertunda','PO Otomatis juga dijadwalkan ulang sesudah 72 jam');
select is(pg_temp.tugas('manual')->>'tanggal',(pg_temp.hari()+2)::text,'Rute efektif melompati Tidak jalan');
select is(pg_temp.tugas('manual')->>'tertunda_dari',(pg_temp.hari()-3)::text,'Label menyimpan tanggal rute asal');
select is(pg_temp.tugas('manual')->>'boleh_lapor_gagal','true','Percobaan berikutnya boleh mencatat kegagalan');
select is(pg_temp.tugas('menunggu')->>'boleh_lapor_gagal','false','Laporan yang belum 72 jam tidak tergantikan oleh gagal baru');
select is(pg_temp.tugas('koreksi')->>'status','Tidak terambil','Koreksi tetap mengalahkan tenggat pada daftar');
select is(pg_temp.tugas('koreksi')->>'status_sistem','Tertunda','Status tanpa koreksi tetap mencerminkan tenggat');
select is(pg_temp.tugas('koreksi'),pg_temp.rincian('koreksi'),'Daftar dan rincian memakai hasil kalender dan izin yang sama');
select is(pg_temp.tugas('manual'),pg_temp.rincian('manual'),'Data laporan kedaluwarsa sama pada daftar dan rincian');
select is(pg_temp.riwayat('manual')#>>'{0,penutup}','72 jam tanpa konfirmasi Purchasing','Riwayat menjelaskan alasan jadwal ulang');
select is(pg_temp.riwayat('manual')#>>'{0,ditolak}','false','Riwayat tidak menisbatkan penolakan kepada Purchasing');
select set_config('request.jwt.claim.sub',pg_temp.uid('purchasing')::text,true);
select is(hrd_pengambilan_po(jsonb_build_object('id',pg_temp.uid('manual')))#>>'{pengambilan,tanggal}',
  (pg_temp.hari()+2)::text,'Rincian Purchasing menunjukkan rute efektif yang sama');
select throws_ok($$select hrd_konfirmasi_ambil(jsonb_build_object('id',pg_temp.uid('manual'),'dari_po',true,'keputusan','Terima'))$$,
  'P0001','Laporan sudah tidak menunggu konfirmasi.','Interaksi lama tidak bisa menerima laporan sesudah 72 jam');
select set_config('request.jwt.claim.sub',pg_temp.uid('logistik')::text,true);
select lives_ok($$select pg_temp.lapor()$$,'Logistik bisa mengirim laporan pada percobaan berikutnya');
select is(pg_temp.tugas('manual')->>'status','Menunggu konfirmasi','Laporan baru mendapat waktu konfirmasi baru');
select is(jsonb_array_length(pg_temp.riwayat('manual')),2,'Kedua percobaan masih tercatat');
select is(pg_temp.riwayat('manual')#>>'{1,penutup}','72 jam tanpa konfirmasi Purchasing','Percobaan lama tetap menyimpan alasan jadwal ulang');
select ok(hrd_boleh_baca_foto_logistik(pg_temp.uid('logistik')||'/'||pg_temp.uid('foto')||'.jpg'),
  'Bukti lama tetap dapat dibaca sesudah laporan baru');
reset role;
delete from hrd.rute_pengecualian where tanggal=pg_temp.hari()+2;
delete from hrd.rute_param;
set local role authenticated;
select is(pg_temp.tugas('otomatis')->'tanggal','null'::jsonb,'Tugas Tertunda tetap tersedia saat rute kosong');
select * from finish();
rollback;
