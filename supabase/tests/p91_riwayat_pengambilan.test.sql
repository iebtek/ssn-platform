begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();
create function pg_temp.uid(n text) returns uuid language sql immutable as $$ select md5('p91-riwayat-'||n)::uuid $$;
create function pg_temp.alamat(n text) returns text language sql immutable as $$ select 'p91-riwayat-'||n||chr(64)||'example.test' $$;
create function pg_temp.sebagai(n text) returns void language sql as $$
  select set_config('request.jwt.claim.sub',pg_temp.uid(n)::text,true)
$$;
insert into public.undangan(alamat,peran)
select pg_temp.alamat(n),p::public.peran from (values
  ('pembuat','purchasing'),('lain','purchasing'),('owner','owner')) r(n,p);
insert into auth.users(id,email,raw_app_meta_data)
select pg_temp.uid(n),pg_temp.alamat(n),'{"provider":"google"}' from unnest(array['pembuat','lain','owner']) n;
insert into ck.purchase_order(id,nomor,tanggal,status,dibuat_oleh)
values(pg_temp.uid('po'),'P91-PO-AUDIT',current_date,'Menunggu',pg_temp.uid('pembuat'));
insert into ck.faktur(id,nomor,tanggal,status,sumber,dibuat_oleh)
values(pg_temp.uid('faktur'),'P91-FP-AUDIT',current_date,'Diterima','Tanpa PO',pg_temp.uid('pembuat')),
  (pg_temp.uid('lama'),'P91-FP-AUDIT-LAMA',current_date,'Diterima','Tanpa PO',pg_temp.uid('pembuat'));
insert into hrd.ambil_barang(po_id,faktur_id,tanggal,outlet_id,status,dilaporkan_pada,perlu_atur_ulang,keputusan,diputuskan_pada)
values (pg_temp.uid('po'),null,current_date,'00','Menunggu konfirmasi',now(),false,null,null),
  (null,pg_temp.uid('faktur'),date '2026-01-01','00','Menunggu',null,true,null,null),
  (null,pg_temp.uid('lama'),date '2026-01-01','00','Dikecualikan',null,false,'Terima',now()-interval '4 days');
insert into hrd.rute_pengecualian(tanggal,jenis,outlet,tiba)
values ('2099-03-15','Tambah rute',array['05'],array['22:00']::time[]);

create function pg_temp.riwayat(n text) returns jsonb language sql as $$
  select (case when n='po' then hrd_pengambilan_po(jsonb_build_object('id',pg_temp.uid(n)))
    else hrd_pengambilan_faktur(jsonb_build_object('id',pg_temp.uid(n))) end)#>'{pengambilan,riwayat}'
$$;
set local role authenticated;
select pg_temp.sebagai('lain');
select throws_ok($$select hrd_konfirmasi_ambil(jsonb_build_object('id',pg_temp.uid('po'),'dari_po',true,'keputusan','Batal'))$$,
  'P0001','Pilih Terima atau Tolak.','Purchasing lain lolos cek akses konfirmasi dan tetap divalidasi input keputusannya');
select throws_ok($$select hrd_jadwalkan_ulang_ambil(jsonb_build_object('id',pg_temp.uid('faktur'),'tanggal','2099-03-15'))$$,
  '42501','AKSES_DITOLAK','Purchasing lain tidak boleh menjadwal ulang');
select pg_temp.sebagai('pembuat');
select is(pg_temp.riwayat('po'),'[]'::jsonb,'Penolakan akses tidak menulis audit');
select is(pg_temp.riwayat('lama'),'[]'::jsonb,'Keputusan lama tidak diberi pelaku rekaan');
select is(hrd_konfirmasi_ambil(jsonb_build_object('id',pg_temp.uid('po'),'dari_po',true,
  'keputusan','Tolak','pelaku',pg_temp.uid('lain'))),'Tidak terambil','Keputusan pembuat PO tersimpan');
select is(pg_temp.riwayat('po')#>>'{0,pelaku}',pg_temp.uid('pembuat')::text,'Audit konfirmasi memakai auth.uid');
select is(pg_temp.riwayat('po')#>>'{0,keputusan}','Tolak','Audit menyimpan pilihan konfirmasi');
select ok((pg_temp.riwayat('po')#>>'{0,waktu}')::timestamptz >= transaction_timestamp(),'Waktu keputusan berasal dari server');
select throws_ok($$select hrd_konfirmasi_ambil(jsonb_build_object('id',pg_temp.uid('po'),'dari_po',true,'keputusan','Terima'))$$,
  'P0001','Laporan sudah tidak menunggu konfirmasi.','Keputusan ulang ditolak');
select is(jsonb_array_length(pg_temp.riwayat('po')),1,'Keputusan ulang tidak menambah audit');
select pg_temp.sebagai('owner');
select lives_ok($$select hrd_jadwalkan_ulang_ambil(jsonb_build_object('id',pg_temp.uid('faktur'),
  'tanggal','2099-03-15','pelaku',pg_temp.uid('lain')))$$,'Penjadwalan ulang Faktur lama tersimpan');
select is(pg_temp.riwayat('faktur')#>>'{0,pelaku}',pg_temp.uid('owner')::text,'Audit jadwal memakai auth.uid');
select is(pg_temp.riwayat('faktur')#>>'{0,tanggal_lama}','2026-01-01','Riwayat menyimpan tanggal lama dari baris terkunci');
select is(pg_temp.riwayat('faktur')#>>'{0,tanggal_baru}','2099-03-15','Riwayat menyimpan tanggal baru');
select throws_ok($$select hrd_jadwalkan_ulang_ambil(jsonb_build_object('id',pg_temp.uid('faktur'),'tanggal','2099-03-15'))$$,
  'P0001','Pengambilan sudah tidak perlu diatur ulang.','Ulang tanpa kebutuhan ditolak');
select is(jsonb_array_length(pg_temp.riwayat('faktur')),1,'Jadwal ditolak tidak menambah audit');
select pg_temp.sebagai('lain');
select is(pg_temp.riwayat('po'),null,'Ringkasan PO tidak memuat audit privat');
select is(pg_temp.riwayat('faktur'),null,'Ringkasan Faktur tidak memuat audit privat');
select has_table('hrd','ambil_barang_riwayat','Audit berada di skema internal');
reset role;
select ok(not coalesce(has_table_privilege('authenticated',to_regclass('hrd.ambil_barang_riwayat'),'SELECT,INSERT,UPDATE,DELETE'),false),
  'Akun aplikasi tidak dapat membaca atau memalsukan tabel audit langsung');
select * from finish();
rollback;
