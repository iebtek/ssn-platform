begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

create function pg_temp.uid(n text) returns uuid language sql immutable as $$ select md5('p149-'||n)::uuid $$;
create function pg_temp.sebagai(n text) returns void language sql as $$
  select set_config('request.jwt.claim.sub',pg_temp.uid(n)::text,true)
$$;
create function pg_temp.hari() returns date language sql stable as $$
  select (statement_timestamp() at time zone 'Asia/Jakarta')::date
$$;
create function pg_temp.isian(n text, tambahan jsonb default '{}') returns jsonb language sql as $$
  select jsonb_build_object('id',pg_temp.uid(n),'asal','lain','asal_alamat','Toko Uji','tujuan','01',
    'barang',jsonb_build_array(jsonb_build_object('nama','Gas Uji','jumlah','2 tabung'),
      jsonb_build_object('nama','Lakban Uji','jumlah','3')))||tambahan
$$;
create function pg_temp.tugas(n text) returns jsonb language sql as $$
  select t from jsonb_array_elements(public.hrd_daftar_ambil('{}')->'daftar') t where t->>'id'=pg_temp.uid(n)::text
$$;
create function pg_temp.lapor(n text, foto text, hasil text default 'Sudah diambil') returns jsonb language sql as $$
  select jsonb_build_object('id',pg_temp.uid(n),'dari_po',false,'hasil',hasil,'foto_id',pg_temp.uid(foto),'lintang',0,'bujur',0)
$$;
create function pg_temp.batal(n text, alasan text default 'Alasan uji') returns jsonb language sql as $$
  select jsonb_build_object('id',pg_temp.uid(n),'alasan',alasan)
$$;
create function pg_temp.foto(akun text, nama text) returns text language sql as $$
  select pg_temp.uid(akun)::text||'/'||pg_temp.uid(nama)::text||'.jpg'
$$;

delete from hrd.rute_param;
insert into hrd.rute_param(hari,outlet,berangkat,tiba)
values (extract(isodow from pg_temp.hari()),array['01'],'00:00',array['23:59']::time[])
on conflict (hari) do update set outlet=excluded.outlet,berangkat=excluded.berangkat,tiba=excluded.tiba;
delete from hrd.rute_pengecualian where tanggal>=pg_temp.hari();

select is(hrd.tanggal_antar('01',(pg_temp.hari()+time '23:59:30') at time zone 'Asia/Jakarta'),pg_temp.hari()+7,
  'Jam tiba sudah lewat: rute berikutnya ke outlet itu');
select is(hrd.tanggal_antar('HO',statement_timestamp()),pg_temp.hari(),'Tujuan bukan outlet: hari ini');

insert into public.undangan(alamat,peran)
select 'p149-'||n||chr(64)||'example.test',p::public.peran from (values
  ('owner','owner'),('manager','manager'),('purchasing-a','purchasing'),
  ('purchasing-b','purchasing'),('logistik','logistik'),('inventory','inventory')) u(n,p);
insert into auth.users(id,email,raw_app_meta_data,raw_user_meta_data)
select pg_temp.uid(n),'p149-'||n||chr(64)||'example.test','{"provider":"google"}',jsonb_build_object('full_name','Akun '||n)
from unnest(array['owner','manager','purchasing-a','purchasing-b','logistik','inventory']) n;

insert into storage.objects(bucket_id,name)
select 'hrd-logistik',pg_temp.uid(p)::text||'/'||pg_temp.uid(f)::text||'.jpg' from (values
  ('logistik','ambil-1'),('logistik','serah-1'),('manager','ambil-ganda'),('logistik','ambil-3'),('purchasing-a','barang'),
  ('manager','bukti'),('manager','tiba'),('logistik','ambil-5'),('logistik','ambil-6')) x(p,f);
insert into hrd.log_checkpoint(id,pelaku,tanggal,jenis,outlet_id,jam_server,waktu,status_waktu,
  jadwal_dikecualikan,foto,radius_meter)
values(pg_temp.uid('cp-1'),pg_temp.uid('manager'),'2038-12-01','Berangkat','00',statement_timestamp(),
  statement_timestamp(),'Tepat',false,pg_temp.foto('manager','tiba'),100);

set local role authenticated;

-- Hanya Owner, Manager, dan Purchasing yang membuat titipan.
select pg_temp.sebagai('logistik');
select throws_ok($$select hrd_buat_titipan(pg_temp.isian('t-logistik'))$$,'42501','AKSES_DITOLAK','Logistik tidak membuat titipan');
select pg_temp.sebagai('inventory');
select throws_ok($$select hrd_buat_titipan(pg_temp.isian('t-inventory'))$$,'42501','AKSES_DITOLAK','Inventory tidak membuat titipan');
select throws_ok($$select hrd_opsi_titipan()$$,'42501','AKSES_DITOLAK','Inventory tidak membaca opsi titipan');

select pg_temp.sebagai('purchasing-a');
select throws_ok($$select hrd_buat_titipan(pg_temp.isian('t-kosong','{"barang":[]}'))$$,
  'P0001','Isi nama dan jumlah setiap barang.','Tanpa barang ditolak');
select throws_ok($$select hrd_buat_titipan(pg_temp.isian('t-lewat',jsonb_build_object('tanggal',pg_temp.hari()-1)))$$,
  'P0001','Ambil kapan sudah lewat.','Tanggal lampau ditolak');
select lives_ok($$select hrd_buat_titipan(pg_temp.isian('t-1',jsonb_build_object('foto_id',pg_temp.uid('barang'))))$$,
  'Purchasing membuat titipan dua baris');
select is(hrd_buat_titipan(pg_temp.isian('t-1'))->>'nomor',pg_temp.tugas('t-1')->>'nomor','Kirim ulang mengembalikan titipan sama');
select is((select count(*) from jsonb_array_elements(hrd_daftar_ambil('{}')->'daftar') t where t->>'id'=pg_temp.uid('t-1')::text),
  1::bigint,'Kirim ulang tidak membuat tugas ganda');
select pg_temp.sebagai('purchasing-b');
select throws_ok($$select hrd_buat_titipan(pg_temp.isian('t-1'))$$,'42501','AKSES_DITOLAK','Akun lain tidak menimpa titipan');
select is(pg_temp.tugas('t-1')->>'boleh_batal','false','Purchasing lain tidak bisa membatalkan');
select throws_ok($$select hrd_batalkan_titipan(jsonb_build_object('id',pg_temp.uid('t-1')))$$,
  '42501','AKSES_DITOLAK','Server menolak batal oleh akun lain');

-- Foto titipan hanya untuk satu pemakaian.
select pg_temp.sebagai('purchasing-a');
select throws_ok($$select hrd_buat_titipan(pg_temp.isian('t-ganda',jsonb_build_object('foto_id',pg_temp.uid('barang'))))$$,
  'P0001','Foto sudah dipakai. Ambil foto baru.','Foto titipan lain ditolak dengan pesan, bukan 23505');
select throws_ok($$select hrd_lapor_ambil(pg_temp.lapor('t-1','barang'))$$,
  'P0001','Foto sudah dipakai pada titipan. Ambil foto baru.','Foto titipan tidak jadi bukti ambil');
reset role;
select throws_ok($$update hrd.ambil_barang set foto_serah=pg_temp.foto('purchasing-a','barang') where id=pg_temp.uid('t-1')$$,
  'P0001','Foto sudah dipakai pada titipan. Ambil foto baru.','Foto titipan tidak jadi bukti serah');
select throws_ok($$update hrd.log_checkpoint set foto=pg_temp.foto('purchasing-a','barang') where id=pg_temp.uid('cp-1')$$,
  'P0001','Foto sudah dipakai pada titipan. Ambil foto baru.','Foto titipan tidak jadi foto Checkpoint');
set local role authenticated;
select pg_temp.sebagai('manager');
select throws_ok($$select hrd_buat_titipan(pg_temp.isian('t-cp',jsonb_build_object('foto_id',pg_temp.uid('tiba'))))$$,
  'P0001','Foto sudah dipakai. Ambil foto baru.','Foto Checkpoint tidak jadi foto titipan');
select lives_ok($$select hrd_buat_titipan(pg_temp.isian('t-bukti','{"tujuan":"HO"}'))$$,'Titipan untuk bukti manager');
select is(hrd_lapor_ambil(pg_temp.lapor('t-bukti','bukti')),'Dalam perjalanan','Manager memakai foto bukti');
select throws_ok($$select hrd_buat_titipan(pg_temp.isian('t-balik',jsonb_build_object('foto_id',pg_temp.uid('bukti'))))$$,
  'P0001','Foto sudah dipakai. Ambil foto baru.','Foto bukti tidak jadi foto titipan');

select pg_temp.sebagai('logistik');
select is(pg_temp.tugas('t-1')->>'jenis','Titipan','Jenis Titipan');
select is(pg_temp.tugas('t-1')->>'supplier','Toko Uji','Ambil di memakai alamat lain');
select is(pg_temp.tugas('t-1')->>'tanggal',pg_temp.hari()::text,'Ambil kapan otomatis: rute hari ini ke outlet 01');
select is(jsonb_array_length(pg_temp.tugas('t-1')->'barang'),2,'Dua baris barang');
select is(pg_temp.tugas('t-1')->'barang'->0->>'jumlah','2 tabung','Jumlah ketik bebas tersimpan');
select ok(public.hrd_boleh_baca_foto_logistik(pg_temp.tugas('t-1')->>'foto_titipan'),'Logistik boleh membuka foto titipan');

select is(hrd_lapor_ambil(pg_temp.lapor('t-1','ambil-1')),'Dalam perjalanan','Titipan diambil');
select pg_temp.sebagai('manager');
select throws_ok($$select hrd_lapor_ambil(pg_temp.lapor('t-1','ambil-ganda'))$$,
  'P0001','Pengambilan sudah berubah. Muat ulang daftar.','Akun kedua tidak menyimpan tugas yang sama');
select pg_temp.sebagai('purchasing-a');
select throws_ok($$select hrd_batalkan_titipan(jsonb_build_object('id',pg_temp.uid('t-1')))$$,
  'P0001','Barang sudah diambil. Titipan tidak bisa dibatalkan.','Batal sesudah diambil ditolak');
select pg_temp.sebagai('logistik');
select is((select d->>'supplier' from jsonb_array_elements(hrd_checkpoint_hari('{}')->'dokumen_jalan') d
  where d->>'id'=pg_temp.uid('t-1')::text),'Toko Uji','Titipan Dalam perjalanan ikut popup Catat tiba');
select is(hrd_serah_ambil(jsonb_build_object('id',pg_temp.uid('t-1'),'dari_po',false,'foto_id',pg_temp.uid('serah-1'),
  'lintang',0,'bujur',0)),'Diserahkan','Titipan diserahkan');

-- Batal sebelum diambil; tujuan bukan outlet tidak terkena aturan rute.
select pg_temp.sebagai('manager');
select lives_ok($$select hrd_buat_titipan(pg_temp.isian('t-2','{"tujuan":"HO","asal":"00"}'))$$,'Tujuan Head Office diterima');
select is(pg_temp.tugas('t-2')->>'antar_ke','Head Office','Antar ke Head Office');
select is(pg_temp.tugas('t-2')->>'supplier','Central Kitchen','Ambil di Central Kitchen');
reset role;
insert into hrd.rute_pengecualian(tanggal,jenis) values (pg_temp.hari(),'Tidak jalan');
set local role authenticated;
select pg_temp.sebagai('manager');
select is(pg_temp.tugas('t-2')->>'status','Menunggu','Hari tanpa rute tidak mengecualikan titipan');
select throws_ok($$select hrd_batalkan_titipan(pg_temp.batal('t-2',' '))$$,
  'P0001','Isi alasan Void, maksimal 500 karakter.','Batal tanpa alasan ditolak');
select lives_ok($$select hrd_batalkan_titipan(pg_temp.batal('t-2'))$$,'Pembuat membatalkan');
select is(pg_temp.tugas('t-2')->>'alasan_batal','Alasan uji','Alasan Void tersimpan');
select is(pg_temp.tugas('t-2')->>'status','Dibatalkan','Status Dibatalkan');
select pg_temp.sebagai('logistik');
select throws_ok($$select hrd_lapor_ambil(pg_temp.lapor('t-2','ambil-3'))$$,
  'P0001','Pengambilan belum tersedia.','Titipan batal tidak bisa diambil');

-- Tidak bisa diambil, ditolak, lalu tetap bisa diambil (aturan PO, P98).
select pg_temp.sebagai('purchasing-a');
select lives_ok($$select hrd_buat_titipan(pg_temp.isian('t-3','{"tujuan":"lain","alamat":"Gudang Uji"}'))$$,'Tujuan alamat lain');
select pg_temp.sebagai('logistik');
select is(hrd_lapor_ambil(pg_temp.lapor('t-3','x','Tidak bisa diambil')-'foto_id'||'{"alasan":"Tempat ambil tutup"}'),
  'Menunggu konfirmasi','Alasan Tempat ambil tutup');
select pg_temp.sebagai('purchasing-b');
select is(hrd_konfirmasi_ambil(jsonb_build_object('id',pg_temp.uid('t-3'),'dari_po',false,'keputusan','Tolak')),
  'Tidak terambil','Laporan ditolak');
select is(pg_temp.tugas('t-3')->>'boleh_lapor','true','Titipan tetap bisa diambil');

-- Lewat tanggal dan 72 jam mengikuti PO.
reset role;
update hrd.ambil_barang set status='Menunggu',hasil=null,keputusan=null,dilaporkan_pada=null,dilaporkan_oleh=null,
  tanggal=pg_temp.hari()-2 where id=pg_temp.uid('t-3');
select is((select hrd.status_ambil(a,'Diterima',statement_timestamp()) from hrd.ambil_barang a where a.id=pg_temp.uid('t-3')),
  'Terlewat','Titipan lewat tanggal jadi Terlewat');
update hrd.ambil_barang set status='Menunggu konfirmasi',hasil='Tidak bisa diambil',
  dilaporkan_pada=statement_timestamp()-interval '73 hours' where id=pg_temp.uid('t-3');
select is((select hrd.status_ambil(a,'Diterima',statement_timestamp()) from hrd.ambil_barang a where a.id=pg_temp.uid('t-3')),
  'Tertunda','72 jam tanpa konfirmasi jadi Tertunda');

-- Koreksi Dibatalkan sama dengan PO (P98): tetap bisa diambil selama titipan belum dibatalkan pembuatnya.
set local role authenticated;
select pg_temp.sebagai('purchasing-a');
select lives_ok($$select hrd_buat_titipan(pg_temp.isian('t-5','{"tujuan":"HO"}'))$$,'Titipan untuk koreksi');
select lives_ok($$select hrd_buat_titipan(pg_temp.isian('t-6','{"tujuan":"HO"}'))$$,'Titipan untuk koreksi lalu batal');
select pg_temp.sebagai('owner');
select is(hrd_koreksi_ambil(jsonb_build_object('id',pg_temp.uid(n),'dari_po',false,'koreksi','Dibatalkan','alasan','Koreksi uji')),
  'Dibatalkan','Koreksi Dibatalkan '||n) from unnest(array['t-5','t-6']) n;
select is(pg_temp.tugas('t-5')->>'boleh_lapor','true','Koreksi Dibatalkan tidak menutup pengambilan');
select is(pg_temp.tugas('t-6')->>'boleh_batal','true','Owner boleh membatalkan titipan akun lain');
select lives_ok($$select hrd_batalkan_titipan(pg_temp.batal('t-6'))$$,'Owner membatalkan titipan akun lain');
select is(pg_temp.tugas('t-6')->>'boleh_lapor','false','Titipan yang dibatalkan tidak bisa diambil');
select lives_ok($$select hrd_buat_titipan(pg_temp.isian('t-owner','{"tujuan":"HO"}'))$$,'Owner membuat titipan');
select pg_temp.sebagai('logistik');
select is(hrd_lapor_ambil(pg_temp.lapor('t-5','ambil-5')),'Dalam perjalanan','Diambil sesudah koreksi Dibatalkan');
select throws_ok($$select hrd_lapor_ambil(pg_temp.lapor('t-6','ambil-6'))$$,
  'P0001','Pengambilan belum tersedia.','Titipan dibatalkan menolak pengambilan');

-- Retensi: foto titipan disimpan 60 hari sejak titipan dibuat.
reset role;
update storage.objects set created_at=statement_timestamp()-interval '61 days'
where bucket_id='hrd-logistik' and name=pg_temp.foto('purchasing-a','barang');
select ok(pg_temp.foto('purchasing-a','barang') not in (select public.hrd_foto_logistik_kedaluwarsa()),
  'Foto titipan baru belum kedaluwarsa');
update hrd.titipan set dibuat_pada=statement_timestamp()-interval '61 days' where id=pg_temp.uid('t-1');
select ok(pg_temp.foto('purchasing-a','barang') in (select public.hrd_foto_logistik_kedaluwarsa()),
  'Sesudah 60 hari foto titipan kedaluwarsa');

select * from finish();
rollback;
