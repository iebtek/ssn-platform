begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

create function pg_temp.uid(p text) returns uuid language sql immutable as $$
  select md5('p14c1-'||p)::uuid
$$;
insert into public.undangan(alamat,peran)
select 'p14c1-'||p||chr(64)||'example.test',p::public.peran
from unnest(array['owner','manager','finance','inventory','purchasing','hrd']) p;
insert into auth.users(id,email,raw_app_meta_data)
select pg_temp.uid(p),'p14c1-'||p||chr(64)||'example.test','{"provider":"google"}'
from unnest(array['owner','manager','finance','inventory','purchasing','hrd']) p;
create function pg_temp.pakai(p text) returns void language sql as $$
  select set_config('request.jwt.claim.sub',pg_temp.uid(p)::text,true)
$$;
select pg_temp.pakai('owner');

create temp table uji (id uuid, nama text, hasil jsonb);
grant select,insert,update on uji to authenticated;
insert into uji(id,nama) values
 (ck_simpan_supplier('{"nama":"Pemasok Uji Bayar A","telepon":"uji"}')::uuid,'supplier A'),
 (ck_simpan_supplier('{"nama":"Pemasok Uji Bayar B","telepon":"uji"}')::uuid,'supplier B');
with f as (
  insert into ck.faktur(nomor,tanggal,status,supplier_id,sumber,dibuat_oleh,status_bayar,total)
  select 'FP-UJI-BAYAR-'||n,current_date,'Diterima',u.id,'Tanpa PO',auth.uid(),
    case when n=4 then 'perlu_cek' else 'siap_bayar' end,100*n
  from generate_series(1,5) n join uji u on u.nama=case when n=3 then 'supplier B' else 'supplier A' end
  returning id,nomor
) insert into uji(id,nama) select id, right(nomor,1) from f;

create function pg_temp.bukti(p text) returns text language sql stable as $$
  select pg_temp.uid(p)::text||'/'||pg_temp.uid(p||'-bukti')::text||'.pdf'
$$;
insert into storage.objects(bucket_id,name,metadata)
select 'fin-bukti-bayar',pg_temp.bukti(p),'{"mimetype":"application/pdf","size":100}'::jsonb
from unnest(array['owner','manager','finance']) p;
create function pg_temp.bayar(p text,nama_faktur text[],total numeric,akun text default 'contoh-kasir',biaya numeric default 0) returns jsonb language sql as $$
  select public.fin_bayar_faktur(jsonb_build_object('tanggal',(now() at time zone 'Asia/Jakarta')::date,'metode','tunai',
    'akun_wallet',akun,'bukti',pg_temp.bukti(p),'total',total,'biaya_admin',biaya,
    'faktur',(select jsonb_agg(id) from uji where nama=any(nama_faktur))))
$$;

set local role authenticated;
select pg_temp.pakai('inventory');
select throws_ok($$select public.fin_bayar_faktur('{}')$$,'42501','AKSES_DITOLAK','Inventory ditolak sebelum validasi');
select pg_temp.pakai('purchasing');
select throws_ok($$select public.fin_bayar_faktur('{}')$$,'42501','AKSES_DITOLAK','Purchasing ditolak');
select pg_temp.pakai('hrd');
select throws_ok($$select public.fin_bayar_faktur('{}')$$,'42501','AKSES_DITOLAK','HRD ditolak');
select pg_temp.pakai('finance');
select throws_ok($$select pg_temp.bayar('finance',array['1','3'],400)$$,'P0001','Pilih Faktur dari satu supplier.','Gabungan supplier ditolak');
select throws_ok($$select pg_temp.bayar('finance',array['1','4'],500)$$,'P0001','Hanya Faktur Siap dibayar yang dapat dibayar.','Faktur Perlu cek ditolak');
select throws_ok($$select pg_temp.bayar('finance',array['1','2'],400)$$,'P0001','Total Faktur sudah berubah. Muat ulang sebelum membayar.','Total lama ditolak');
select throws_ok($$select pg_temp.bayar('finance',array['1'],100,'tidak-diizinkan')$$,'P0001','Pilih akun sumber yang diizinkan.','Akun di luar daftar ditolak');
select throws_ok($$select pg_temp.bayar('owner',array['1'],100)$$,'P0001','Unggah bukti bayar terlebih dahulu.','Bukti milik akun lain ditolak');
select throws_ok($$select pg_temp.bayar('finance',array['1','2'],300,'contoh-kasir',-1)$$,
  'P0001','Biaya admin tidak valid.','Biaya admin negatif ditolak');
update uji set hasil=pg_temp.bayar('finance',array['1','2'],300,'contoh-kasir',25) where nama='supplier A';
select is((hasil->>'jumlah')::integer,2,'Finance membayar dua Faktur satu supplier') from uji where nama='supplier A';
select throws_ok($$select pg_temp.bayar('finance',array['1','2'],300)$$,'P0001','Hanya Faktur Siap dibayar yang dapat dibayar.','Pembayaran ganda ditolak');
select pg_temp.pakai('manager');
select lives_ok($$select pg_temp.bayar('manager',array['3'],300)$$,'Manager membayar satu Faktur');
select pg_temp.pakai('owner');
select lives_ok($$select pg_temp.bayar('owner',array['5'],500)$$,'Owner membayar satu Faktur');
select throws_ok($$select ck_void_faktur(jsonb_build_object('id',id,'alasan_void','Uji')) from uji where nama='5'$$,
  'P0001','Faktur Lunas tidak dapat diubah atau di-Void.','Void Faktur Lunas ditolak');
reset role;
select is((select count(*) from ck.faktur where id in (select id from uji where nama in ('1','2','3','5')) and status_bayar='lunas'),
  4::bigint,'Semua Faktur yang dibayar menjadi Lunas');
select is((select sum(nilai) from fin.pembayaran_faktur where pembayaran_id=(select (hasil->>'id')::uuid from uji where nama='supplier A')),
  300::numeric,'Nilai Faktur tercatat utuh');
select results_eq(
  $$select total,biaya_admin from fin.pembayaran where id=(select (hasil->>'id')::uuid from uji where nama='supplier A')$$,
  $$values (300::numeric,25::numeric)$$,'Biaya admin hanya disimpan sekali dan terpisah dari total pembayaran');
select is((select status_wallet from fin.pembayaran where id=(select (hasil->>'id')::uuid from uji where nama='supplier A')),
  'belum_tercatat','Pembayaran menunggu pencatatan Wallet');
set local role authenticated;
select pg_temp.pakai('finance');
select ok(public.boleh_buka_ck() and public.boleh_lihat_harga() and not public.ck_boleh_menulis(),'Finance mendapat baca CK dan harga');
select lives_ok($$select public.ck_beranda('{}')$$,'Finance membaca Beranda CK');
select lives_ok($$select public.ck_rekap_stok(current_date,current_date)$$,'Finance membaca Inventori Stok');
select throws_ok($$select public.ck_simpan_supplier('{}')$$,'42501','AKSES_DITOLAK','Finance tidak menulis Supplier');
select throws_ok($$select public.ck_simpan_po('{}')$$,'42501','AKSES_DITOLAK','Finance tidak menulis PO');
select throws_ok($$select public.ck_simpan_faktur('{}')$$,'42501','AKSES_DITOLAK','Finance tidak menulis Faktur');
select throws_ok($$select public.ck_simpan_opname('{}')$$,'42501','AKSES_DITOLAK','Finance tidak menulis Opname');
select throws_ok($$select public.ck_simpan_rencana('{}')$$,'42501','AKSES_DITOLAK','Finance tidak menulis Rencana');
select throws_ok($$select public.ck_simpan_log_masak('{}')$$,'42501','AKSES_DITOLAK','Finance tidak menulis Log');
select throws_ok($$select public.ck_simpan_penjualan('{}')$$,'42501','AKSES_DITOLAK','Finance tidak menulis Penjualan');
select throws_ok($$insert into storage.objects(bucket_id,name) values('ck-nota',pg_temp.bukti('finance'))$$,
  '42501',null,'Finance tidak mengunggah nota CK');
select is(public.fin_pilihan_bayar(jsonb_build_object('supplier',id))->>'akun_terakhir','contoh-kasir',
  'Pilihan akun terakhir milik Finance') from uji where nama='supplier A';
select ok((public.fin_ringkasan_wallet()->>'menunggu')::integer>=3
  and public.fin_ringkasan_wallet() ? 'terputus_pada'
  and (public.fin_ringkasan_wallet()-'menunggu'-'tersambung'-'terputus_pada') = '{}'::jsonb,
  'Ringkasan Wallet hanya mengembalikan status, waktu putus, dan jumlah');
select pg_temp.pakai('inventory');
select throws_ok('select public.fin_ringkasan_wallet()','42501','AKSES_DITOLAK','Inventory tidak melihat ringkasan Wallet');
select is(public.fin_info_bayar(jsonb_build_object('faktur',id))->>'status_wallet','belum_tercatat',
  'Inventory dapat membaca informasi Faktur Lunas') from uji where nama='1';
select throws_ok($$select public.fin_pilihan_bayar('{}')$$,'42501','AKSES_DITOLAK','Inventory tidak membaca pilihan bayar');
reset role;
select * from finish();
rollback;
