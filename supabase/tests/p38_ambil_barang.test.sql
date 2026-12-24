begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

create function pg_temp.uid_ambil(r text) returns uuid language sql as $$
  select md5('p38-alur-ambil-'||r)::uuid
$$;
create function pg_temp.peran_ambil(r text) returns void language sql as $$
  select set_config('request.jwt.claim.sub',pg_temp.uid_ambil(r)::text,true)
$$;
insert into public.undangan(alamat,peran)
select 'p38-alur-ambil-'||r||chr(64)||'example.test',r::public.peran
from unnest(array['purchasing','manager','logistik','inventory']) r;
insert into auth.users(id,email,raw_app_meta_data)
select pg_temp.uid_ambil(peran::text),alamat,'{"provider":"google"}'
from public.undangan where alamat like 'p38-alur-ambil-%';
create function pg_temp.ambil_id(i int) returns uuid language sql as $$
  select md5('p38-alur-faktur-'||i)::uuid
$$;
create function pg_temp.hari_ambil() returns date language sql stable as $$
  select (statement_timestamp() at time zone 'Asia/Jakarta')::date
$$;
insert into ck.faktur(id,nomor,tanggal,status,sumber,dibuat_oleh)
select pg_temp.ambil_id(i),'P38-AMBIL-'||i,pg_temp.hari_ambil(),
  case when i=3 then 'Draf' else 'Diterima' end,'Tanpa PO',pg_temp.uid_ambil('purchasing')
from generate_series(1,5) i;
insert into hrd.ambil_barang(faktur_id,tanggal,outlet_id)
select pg_temp.ambil_id(i),pg_temp.hari_ambil()+case i when 1 then -1 when 5 then 1 else 0 end,'00'
from generate_series(1,5) i;

create function pg_temp.lapor_ambil(i int, s text, ekstra jsonb default '{}') returns text language sql as $$
  select hrd_lapor_ambil(jsonb_build_object('id',pg_temp.ambil_id(i),'hasil',s)||ekstra)
$$;
create function pg_temp.status_terlihat(i int) returns text language sql as $$
  select r->>'status' from jsonb_array_elements(hrd_daftar_ambil('{}')->'daftar') r where r->>'id'=pg_temp.ambil_id(i)::text
$$;
insert into storage.objects(bucket_id,name)
select 'hrd-logistik',pg_temp.uid_ambil('logistik')||'/'||pg_temp.ambil_id(i)||'.jpg'
from unnest(array[8,10,11,12]) i;

set local role authenticated;
select pg_temp.peran_ambil('inventory');
select throws_ok($$select hrd_daftar_ambil('{}')$$,'42501','AKSES_DITOLAK','Inventory tidak membaca daftar');
select pg_temp.peran_ambil('logistik');
select is(pg_temp.status_terlihat(1),'Tidak terambil','Menunggu sehari lewat menjadi Tidak terambil');
select is(pg_temp.status_terlihat(3),null::text,'Draf belum tersedia di Logistik');
select throws_ok($$select pg_temp.lapor_ambil(3,'Sudah diambil')$$,'P0001','Pengambilan belum tersedia.','Draf tidak bisa diambil');
select throws_ok($$select pg_temp.lapor_ambil(1,'Tidak bisa diambil')$$,'P0001',
  'Konfirmasi pengambilan di luar tanggal yang dijadwalkan.','Tanggal berbeda wajib dikonfirmasi');
select throws_ok($$select pg_temp.lapor_ambil(2,'Sudah diambil','{"lintang":0,"bujur":0}')$$,'P0001',
  'Tambahkan foto bukti.','Keberhasilan harus punya foto bukti');
select throws_ok($$select pg_temp.lapor_ambil(2,'Tidak bisa diambil','{"lintang":0,"bujur":0}')$$,'P0001',
  'Pilih alasan pengambilan gagal.','Laporan gagal perlu alasan');
select is(pg_temp.lapor_ambil(1,'Tidak bisa diambil','{"lintang":1,"bujur":2,"alasan":"Supplier tutup","konfirmasi_tanggal":true}'),
  'Menunggu konfirmasi','Kegagalan dapat dilaporkan dengan GPS saja di luar hari ambil');
select throws_ok($$select pg_temp.lapor_ambil(4,'Tidak bisa diambil',jsonb_build_object('alasan','Barang belum siap','foto_id',pg_temp.ambil_id(8)))$$,
  'P0001','Isi alasan saat GPS tidak terbaca.','4A: foto tanpa GPS wajib alasan lokasi');
select is(pg_temp.lapor_ambil(4,'Tidak bisa diambil',jsonb_build_object('alasan','Barang belum siap','foto_id',pg_temp.ambil_id(8),'alasan_lokasi','GPS tidak terbaca')),
  'Menunggu konfirmasi','Kegagalan dapat dilaporkan dengan foto dan alasan lokasi');
select throws_ok($$select pg_temp.lapor_ambil(4,'Tidak bisa diambil','{"lintang":0,"bujur":0,"alasan":"Supplier tutup"}')$$,
  'P0001','Pengambilan sudah berubah. Muat ulang daftar.','Laporan ulang tidak menambah pemberitahuan');
select is(hrd_pemberitahuan()->>'belum','0','Pengirim tidak menerima pemberitahuan untuk Purchasing');
select throws_ok($$select pg_temp.lapor_ambil(2,'Sudah diambil',jsonb_build_object('lintang',20,'bujur',30,
  'foto_id',pg_temp.ambil_id(9)))$$,'P0001','Foto bukti belum diunggah.','Bukti harus milik pengirim dan sudah terunggah');
select is(pg_temp.lapor_ambil(2,'Sudah diambil',jsonb_build_object('lintang',20,'bujur',30,'foto_id',pg_temp.ambil_id(10))),
  'Dalam perjalanan','Pengambilan dengan foto dan lokasi masuk Dalam perjalanan');
select throws_ok($$select hrd_koreksi_ambil(jsonb_build_object('id',pg_temp.ambil_id(4),'koreksi','Terambil','alasan','Uji'))$$,
  '42501','AKSES_DITOLAK','Logistik tidak melakukan koreksi');

select pg_temp.peran_ambil('purchasing');
select is(hrd_pemberitahuan()->>'belum','2','Hanya dua laporan gagal yang dikirim ke Purchasing pembuat Faktur');
select is(hrd_pemberitahuan()#>>'{pesan,0,alamat}',
  '/central-kitchen/faktur-pembelian/?id='||pg_temp.ambil_id(4)::text,'Lonceng mengarah ke Faktur yang gagal diambil');
select ok(hrd_boleh_baca_foto_logistik(pg_temp.uid_ambil('logistik')||'/'||pg_temp.ambil_id(8)||'.jpg'),
  'Purchasing pembuat Faktur dapat membuka foto bukti');
select is(hrd_konfirmasi_ambil(jsonb_build_object('id',pg_temp.ambil_id(4),'keputusan','Terima')),
  'Dikecualikan','Terima berarti tidak dihitung gagal');
select pg_temp.peran_ambil('manager');
select is(hrd_koreksi_ambil(jsonb_build_object('id',pg_temp.ambil_id(1),'koreksi','Diserahkan','alasan','Sudah diterima')),
  'Diserahkan','Manager dapat menyimpan koreksi');
select is(pg_temp.status_terlihat(1),'Diserahkan','Koreksi mengalahkan status otomatis');

reset role;
select ok((select di_luar_jadwal and dilaporkan_pada is not null and foto is null from hrd.ambil_barang where faktur_id=pg_temp.ambil_id(1)),
  'Server menyimpan waktu, koordinat, dan penanda luar jadwal');
insert into hrd.rute_pengecualian(tanggal,jenis) values(pg_temp.hari_ambil()+1,'Tidak jalan');
set local role authenticated;
select pg_temp.peran_ambil('logistik');
select is(pg_temp.status_terlihat(5),'Dikecualikan','Rute Tidak jalan mengecualikan pengambilan');
select throws_ok($$select pg_temp.lapor_ambil(5,'Sudah diambil','{"konfirmasi_tanggal":true}')$$,'P0001',
  'Pengambilan sudah berubah. Muat ulang daftar.','Pengambilan yang dikecualikan tidak bisa dilaporkan');
reset role;
-- Keputusan Owner 4A: semua tugas termasuk Faktur lama boleh memakai alasan_lokasi saat GPS tidak terbaca.
insert into ck.faktur(id,nomor,tanggal,status,sumber,dibuat_oleh)
select pg_temp.ambil_id(i),'P38-LEGASI-'||i,pg_temp.hari_ambil(),'Diterima','Tanpa PO',pg_temp.uid_ambil('purchasing')
from generate_series(6,8) i;
insert into hrd.ambil_barang(faktur_id,tanggal,outlet_id)
select pg_temp.ambil_id(i),pg_temp.hari_ambil(),'00' from generate_series(6,8) i;
set local role authenticated;
select pg_temp.peran_ambil('logistik');
select is(pg_temp.lapor_ambil(6,'Sudah diambil',jsonb_build_object(
  'foto_id',pg_temp.ambil_id(11),'alasan_lokasi','GPS tidak terbaca')),
  'Dalam perjalanan','Faktur lama dapat berhasil dengan foto dan alasan GPS');
select is(pg_temp.lapor_ambil(7,'Tidak bisa diambil',
  '{"alasan":"Supplier tutup","alasan_lokasi":"GPS tidak terbaca"}'),
  'Menunggu konfirmasi','Faktur lama yang gagal dapat memakai alasan GPS');
select is(pg_temp.lapor_ambil(8,'Tidak bisa diambil',jsonb_build_object(
  'foto_id',pg_temp.ambil_id(12),'alasan','Supplier tutup','alasan_lokasi','GPS tidak terbaca')),
  'Menunggu konfirmasi','Faktur lama dapat gagal dengan foto dan alasan kegagalan');
reset role;
select is((select alasan_lokasi from hrd.ambil_barang where faktur_id=pg_temp.ambil_id(8)),'GPS tidak terbaca',
  'Alasan GPS disimpan pada tugas Faktur lama');
select * from finish();
rollback;
