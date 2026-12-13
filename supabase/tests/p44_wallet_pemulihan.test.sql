begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

insert into public.undangan(alamat,peran)
select 'p44-aksi-'||p||chr(64)||'example.test',p::public.peran
from unnest(array['owner','manager','finance','inventory']) p;
insert into auth.users(id,email,raw_app_meta_data)
select md5(split_part(alamat,chr(64),1))::uuid,alamat,'{"provider":"google"}' from public.undangan where alamat like 'p44-aksi-%';
select set_config('request.jwt.claim.sub',md5('p44-aksi-owner')::uuid::text,true);
insert into fin.wallet_akun_diizinkan(id_akun,nama,diizinkan) values ('p44-kasir','Kasir uji',true),('p44-b','Akun B uji',true);
insert into fin.wallet_kategori(id,nama) values ('p44-a','Bahan Pasar dan Bahan'),('p44-b','Bumbu Uji');
select public.fin_simpan_pengaturan_wallet(jsonb_build_object('aksi','simpan','akun',jsonb_build_array('p44-kasir','p44-b'),
  'token',concat('wallet','-uji')));
update fin.pengaturan_wallet set generasi_daftar=generasi,ambil_daftar_pada=now()+interval '1 hour' where tunggal;

create temp table uji_p44 (nama text primary key, id uuid, hasil jsonb);
grant select,update on uji_p44 to authenticated;
grant select,update on uji_p44 to service_role;
insert into uji_p44(nama,id) values ('supplier',ck_simpan_supplier('{"nama":"Supplier P44 pemulihan","telepon":"uji"}')),
  ('faktur',md5('p44-faktur')::uuid),('pembayaran',null),('klaim',null),('baru',null);
insert into ck.faktur(id,nomor,tanggal,status,supplier_id,sumber,dibuat_oleh,status_bayar,total)
values (md5('p44-faktur')::uuid,'FP-UJI-P44',current_date,'Diterima',(select id from uji_p44 where nama='supplier'),
  'Tanpa PO',auth.uid(),'siap_bayar',20000);
insert into storage.objects(bucket_id,name,metadata)
select 'fin-bukti-bayar',auth.uid()::text||'/'||md5(x)::uuid::text||'.pdf','{"mimetype":"application/pdf","size":100}'
from unnest(array['p44-bukti','p44-bukti-baru','p44-bukti-ketiga']) x;

create function pg_temp.bayar_p44(bukti text,biaya int) returns jsonb language sql as $$
  select public.fin_bayar_faktur(jsonb_build_object('tanggal',(now() at time zone 'Asia/Jakarta')::date,'metode','transfer',
    'akun_wallet','p44-kasir','bukti',auth.uid()::text||'/'||md5(bukti)::uuid::text||'.pdf','total',20000,
    'faktur',jsonb_build_array(md5('p44-faktur')::uuid),'biaya_admin',biaya))
$$;
create function pg_temp.aksi_p44(aksi text, nama text, lain jsonb default '{}') returns integer language sql as $$
  select public.fin_wallet_p44_tindakan(jsonb_build_object('aksi',aksi,'id',(select id from uji_p44 where uji_p44.nama=$2))||lain)
$$;
create function pg_temp.selesai_p44(data jsonb) returns void language sql as $$
  select public.fin_wallet_p44_selesai((select hasil from uji_p44 where nama='klaim')||data)
$$;

set local role authenticated;
update uji_p44 set id=(pg_temp.bayar_p44('p44-bukti',2500)->>'id')::uuid where nama='pembayaran';
reset role;
set local role service_role;
update uji_p44 set hasil=fin_wallet_p44_ambil('{}')-'token' where nama='klaim';
select is(hasil->'bayar'->>'total','20000','Catatan utama memakai total faktur') from uji_p44 where nama='klaim';
select is(fin_wallet_p44_ambil('{}'),null,'Pekerja kedua tidak dapat mengambil kiriman yang sedang berjalan');
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub',md5('p44-aksi-inventory')::uuid::text,true);
select throws_ok($$select pg_temp.aksi_p44('batal','pembayaran')$$,'42501','AKSES_DITOLAK','Inventory ditolak');
select set_config('request.jwt.claim.sub',md5('p44-aksi-finance')::uuid::text,true);
select throws_ok($$select pg_temp.aksi_p44('batal','pembayaran')$$,'42501','AKSES_DITOLAK','Finance tidak membatalkan');
select set_config('request.jwt.claim.sub',md5('p44-aksi-manager')::uuid::text,true);
select throws_ok($$select pg_temp.aksi_p44('batal','pembayaran')$$,'P0001','Isi alasan pembatalan (maksimal 500 karakter).','Alasan wajib');
select is(pg_temp.aksi_p44('batal','pembayaran','{"alasan":"Salah bukti uji"}'),1,'Manager membatalkan saat POST masih berjalan');
select throws_ok($$select pg_temp.aksi_p44('batal','pembayaran','{"alasan":"Klik ganda"}')$$,
  'P0001','Pembayaran ini sudah dibatalkan atau tidak ditemukan.','Klik ganda tidak membuat pembatalan baru');
select is(fin_info_bayar(jsonb_build_object('faktur',md5('p44-faktur')::uuid)),null,'Rincian faktur tidak lagi memakai pembayaran yang batal');
reset role;
select is((select status_bayar from ck.faktur where id=md5('p44-faktur')::uuid),'siap_bayar','Faktur kembali Siap dibayar');
select is((select count(*) from fin.wallet_bayar where batal_oleh=md5('p44-aksi-manager')::uuid
  and batal_pada is not null and alasan_batal='Salah bukti uji'),1::bigint,'Jejak pelaku, waktu, alasan tersimpan sekali');
set local role service_role;
select pg_temp.selesai_p44('{"hasil":"tercatat","id_wallet":"p44-record-lama"}');
update uji_p44 set hasil=fin_wallet_p44_ambil('{}')-'token' where nama='klaim';
select is(hasil->>'hapus_id','p44-record-lama','Respons POST terlambat tetap menghasilkan klaim DELETE ID yang sama')
from uji_p44 where nama='klaim';
select pg_temp.selesai_p44('{"hasil":"dihapus"}');
reset role;
select is((select count(*) from fin.wallet_catatan c join fin.wallet_bayar b on b.id=c.bayar where b.batal_pada is not null
  and c.status='selesai'),2::bigint,'Biaya admin yang belum dikirim dibatalkan tanpa POST');
select set_config('request.jwt.claim.sub',md5('p44-aksi-owner')::uuid::text,true);
set local role authenticated;
update uji_p44 set id=(pg_temp.bayar_p44('p44-bukti-baru',2500)->>'id')::uuid where nama='baru';
reset role;
select is((select count(*) from fin.pembayaran_faktur where faktur_id=md5('p44-faktur')::uuid),2::bigint,
  'Bayar ulang mempertahankan relasi pembayaran lama');
set local role service_role;
update uji_p44 set hasil=fin_wallet_p44_ambil('{}')-'token' where nama='klaim';
select pg_temp.selesai_p44('{"hasil":"tercatat","id_wallet":"p44-record-baru"}');
update uji_p44 set hasil=fin_wallet_p44_ambil('{}')-'token' where nama='klaim';
select is(hasil->'bayar'->>'total','2500','Biaya admin punya klaim dan nominal sendiri') from uji_p44 where nama='klaim';
select pg_temp.selesai_p44('{"hasil":"gagal","kode":"kategori_hilang"}');
reset role;
set local role authenticated;
select throws_ok($$select pg_temp.aksi_p44('ulang','baru','{"akun":"p44-b"}')$$,'P0001',
  'Gunakan akun dan kategori catatan yang sudah tercatat di Wallet.','Akun admin tidak boleh berbeda dari catatan utama yang sudah tercatat');
select throws_ok($$select pg_temp.aksi_p44('ulang','baru','{"kategori":"p44-b"}')$$,'P0001',
  'Gunakan akun dan kategori catatan yang sudah tercatat di Wallet.','Kategori admin tetap mengikuti catatan utama');
select is(pg_temp.aksi_p44('ulang','baru'),1,'Pemulihan dengan akun dan kategori yang sama diterima');
reset role;
set local role service_role;
update uji_p44 set hasil=fin_wallet_p44_ambil('{}')-'token' where nama='klaim';
select ok((hasil->'bayar'->>'admin')::boolean and hasil->'bayar'->>'akun'='p44-kasir'
  and hasil->'bayar'->>'kategori'='p44-a','Coba lagi hanya mengirim admin yang gagal ke akun dan kategori semula')
from uji_p44 where nama='klaim';
select pg_temp.selesai_p44('{"hasil":"ulang","cocokkan":true}');
reset role;
set local role authenticated;
select is(pg_temp.aksi_p44('batal','baru','{"alasan":"Respons hilang"}'),1,'Bayar dengan respons hilang dapat dibatalkan');
reset role;
set local role service_role;
update uji_p44 set hasil=fin_wallet_p44_ambil('{}')-'token' where nama='klaim';
select is(hasil->>'hapus_id','p44-record-baru','Pembatalan mengenali akun lama dari catatan utama') from uji_p44 where nama='klaim';
select pg_temp.selesai_p44('{"hasil":"dihapus"}');
update uji_p44 set hasil=fin_wallet_p44_ambil('{}')-'token' where nama='klaim';
select ok((hasil->'bayar'->>'hapus')::boolean and not (hasil->'bayar'->>'boleh_post')::boolean,
  'Admin tak pasti hanya direkonsiliasi untuk dihapus, tanpa POST baru') from uji_p44 where nama='klaim';
select pg_temp.selesai_p44('{"hasil":"ulang","cocokkan":true}');
reset role;
update fin.wallet_catatan set mulai=now()-interval '25 hours' where status='hapus';
set local role service_role;
select is(fin_wallet_p44_ambil('{}'),null,'Setelah tenggat penghapusan tidak diklaim ulang');
reset role;
select is((select count(*) from fin.wallet_catatan where status='gagal_hapus'),1::bigint,'Penghapusan gagal sesudah tenggat');
set local role authenticated;
select is(pg_temp.aksi_p44('hapus_manual','baru'),1,'Owner dapat mengonfirmasi penghapusan manual');
reset role;

insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan)
values ('p44-spv','01','Penyelia Uji P44','SPV'),('p44-staff','01','Karyawan Uji P44','Staff');
insert into fin.wallet_akun_diizinkan(id_akun,nama,diizinkan) values ('p44-outlet','Akun Outlet Uji',false);
insert into hrd.wallet_outlet(outlet_id,akun) values ('01','p44-outlet');
-- Kompensasi lama masih boleh memakai pencarian induk di sisi Wallet.
insert into fin.wallet_kategori(id,nama) values ('p44-induk','Beban Karyawan'),('p44-anak','Beban Karyawan');
insert into hrd.pengajuan(id,nomor,jenis,rincian,pengaju,outlet_id,tanggal,kelompok,alasan,status)
values(md5('p44-kp')::uuid,'PJ-UJI-P44','kompensasi','tidak_hadir','p44-spv','01',current_date,
  gen_random_uuid(),'Uji','Disetujui');
insert into hrd.pengajuan_kompensasi(id,absen,penerima,nominal)
values(md5('p44-kp')::uuid,'p44-staff','p44-spv',40000);
insert into uji_p44(nama,id) values ('kompensasi',md5('p44-kp')::uuid);
insert into storage.objects(bucket_id,name)
values ('hrd-bukti-pengajuan','transfer/'||md5('p44-aksi-finance')::uuid::text||'/uji.jpg');
set local role authenticated;
select set_config('request.jwt.claim.sub',md5('p44-aksi-finance')::uuid::text,true);
select lives_ok($$select hrd_m2_transfer(jsonb_build_object('id',md5('p44-kp')::uuid,
  'bukti','transfer/'||auth.uid()::text||'/uji.jpg','biaya_admin',2500))$$,'Kompensasi bisa ditandai dibayar beserta admin');
reset role;
set local role service_role;
update uji_p44 set hasil=fin_wallet_p44_ambil('{}')-'token' where nama='klaim';
select ok((hasil->'bayar'->>'kompensasi')::boolean and hasil->'bayar'->>'akun'='p44-outlet'
  and hasil->'bayar'->>'catatan'='Kompensasi HRD · PJ-UJI-P44','Klaim Kompensasi memakai akun Outlet dan nomor transfer')
from uji_p44 where nama='klaim';
select is(hasil->'bayar'->>'kategori_ambigu','false','Kompensasi masih menyelesaikan kategori induk lewat Wallet')
from uji_p44 where nama='klaim';
select pg_temp.selesai_p44('{"hasil":"gagal","kode":"ditolak"}');
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub',md5('p44-aksi-owner')::uuid::text,true);
select is(pg_temp.aksi_p44('manual','kompensasi','{"jenis":"kompensasi"}'),1,'Owner menandai Kompensasi manual');
select is(pg_temp.aksi_p44('batal','kompensasi','{"jenis":"kompensasi","alasan":"Perlu transfer ulang"}'),1,
  'Owner membatalkan Kompensasi manual');
select is(hrd_m2_wallet_status('{}')->md5('p44-kp')::uuid::text->>'wallet_status','hapus_manual',
  'Kompensasi manual tidak diantrikan untuk DELETE');
reset role;
select is((select status from hrd.pengajuan where id=md5('p44-kp')::uuid),'Disetujui','Kompensasi kembali Disetujui');
set local role authenticated;
select set_config('request.jwt.claim.sub',md5('p44-aksi-finance')::uuid::text,true);
select lives_ok($$select hrd_m2_transfer(jsonb_build_object('id',md5('p44-kp')::uuid,
  'bukti','transfer/'||auth.uid()::text||'/uji.jpg'))$$,'Kompensasi dapat dibayar ulang');
reset role;
select is((select nomor from fin.wallet_bayar where kompensasi=md5('p44-kp')::uuid and batal_pada is null),
  'PJ-UJI-P44.2','Pembayaran ulang memakai nomor Wallet unik dan tetap punya riwayat');
insert into hrd.pengajuan(id,nomor,jenis,rincian,pengaju,outlet_id,tanggal,kelompok,alasan,status)
values(md5('p44-kp-lama')::uuid,'PJ-LAMA-P44','kompensasi','tidak_hadir','p44-spv','01',current_date,
  gen_random_uuid(),'Transfer lama','Ditransfer');
insert into hrd.pengajuan_kompensasi(id,absen,penerima,nominal,ditransfer,biaya_admin)
values(md5('p44-kp-lama')::uuid,'p44-staff','p44-spv',40000,now()-interval '1 year',1500);
-- Kiriman ulang baru dapat diklaim setelah petugas mengonfirmasi penghapusan.
insert into uji_p44(nama,id)
select 'kompensasi_batal',id from fin.wallet_bayar where kompensasi=md5('p44-kp')::uuid and batal_pada is not null;
set local role service_role;
select is(fin_wallet_p44_ambil('{}'),null,'Pekerja menunggu penghapusan catatan Kompensasi lama');
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub',md5('p44-aksi-owner')::uuid::text,true);
select is(pg_temp.aksi_p44('hapus_manual','kompensasi',jsonb_build_object('jenis','kompensasi',
  'wallet_bayar',(select id from uji_p44 where nama='kompensasi_batal'))),1,'Owner mengonfirmasi penghapusan catatan lama');
reset role;
set local role service_role;
update uji_p44 set hasil=fin_wallet_p44_ambil('{}')-'token' where nama='klaim';
select is(hasil->'bayar'->>'catatan','Kompensasi HRD · PJ-UJI-P44.2','Pekerja hanya mengambil Kompensasi yang punya antrean')
from uji_p44 where nama='klaim';
select pg_temp.selesai_p44('{"hasil":"tercatat","id_wallet":"p44-kp-baru"}');
select is(fin_wallet_p44_ambil('{}'),null,'Transfer lama dan adminnya tidak pernah diklaim');
reset role;
select is((select count(*) from fin.wallet_catatan c join fin.wallet_bayar b on b.id=c.bayar
  where b.kompensasi=md5('p44-kp-lama')::uuid and c.status='manual'),2::bigint,'Transfer lama dan adminnya ditandai manual');

set local role authenticated;
select set_config('request.jwt.claim.sub',md5('p44-aksi-owner')::uuid::text,true);
update uji_p44 set id=(pg_temp.bayar_p44('p44-bukti-ketiga',0)->>'id')::uuid where nama='pembayaran';
reset role;
select fin.wallet_salin_bayar(p) from fin.pembayaran p where p.id=(select id from uji_p44 where nama='pembayaran');
update fin.wallet_bayar set kategori_id=null,kategori_nama='Kategori uji ganda'
where pembayaran=(select id from uji_p44 where nama='pembayaran');
insert into fin.wallet_kategori(id,nama) values ('p44-ganda-1','Kategori uji ganda'),('p44-ganda-2','Kategori uji ganda');
set local role service_role;
update uji_p44 set hasil=fin_wallet_p44_ambil('{}')-'token' where nama='klaim';
select ok((hasil->'bayar'->>'kategori_ambigu')::boolean and hasil->'bayar'->>'kategori' is null,
  'Dua kategori bernama sama dilaporkan sebagai kategori ganda') from uji_p44 where nama='klaim';
select pg_temp.selesai_p44('{"hasil":"gagal","kode":"kategori_ambigu"}');
reset role;
select is((select wallet_pesan from fin.pembayaran where id=(select id from uji_p44 where nama='pembayaran')),
  'Nama kategori ganda di Wallet. Pilih kategori yang tepat.','Laporan membedakan kategori ganda dari kategori hilang');

create function pg_temp.galat_p44(kode text, sebelum text) returns text language plpgsql as $$
declare
  id_uji uuid:=(select b.id from fin.wallet_bayar b join uji_p44 u on u.id=b.pembayaran where u.nama='pembayaran');
  klaim jsonb;
begin
  update fin.wallet_catatan set status=sebelum,coba_pada=statement_timestamp() where bayar=id_uji;
  klaim:=fin_wallet_p44_ambil('{}')-'token';
  perform fin_wallet_p44_selesai(klaim||jsonb_build_object('hasil','gagal','kode',kode));
  return (select galat from fin.wallet_catatan where bayar=id_uji);
end $$;

select is(pg_temp.galat_p44('jumlah_nol','menunggu'),'Nominal transaksi Wallet harus lebih dari nol.',
  'Nominal nol punya alasan sendiri');
select is(pg_temp.galat_p44('hierarki_kategori','menunggu'),'Wallet tidak memberi informasi induk kategori Beban Karyawan.',
  'Hierarki kategori tidak diketahui punya alasan sendiri');
select is(pg_temp.galat_p44('id_hapus_tidak_valid','hapus'),'ID catatan Wallet tidak valid untuk penghapusan.',
  'ID hapus tidak valid punya alasan sendiri');

update fin.wallet_bayar set kategori_id='p44-a' where pembayaran=(select id from uji_p44 where nama='pembayaran');
update fin.wallet_catatan c set status='gagal'
from fin.wallet_bayar b where b.id=c.bayar and b.pembayaran=(select id from uji_p44 where nama='pembayaran');
insert into fin.wallet_catatan(bayar,admin,jumlah,catatan,status,wallet_id,akun_kirim)
select id,true,100,'Admin uji','tercatat','p44-admin-tercatat','p44-kasir'
from fin.wallet_bayar where pembayaran=(select id from uji_p44 where nama='pembayaran');
set local role authenticated;
select throws_ok($$select pg_temp.aksi_p44('ulang','pembayaran','{"akun":"p44-b"}')$$,'P0001',
  'Gunakan akun dan kategori catatan yang sudah tercatat di Wallet.','Akun catatan utama tidak boleh berbeda dari admin yang sudah tercatat');
select is(pg_temp.aksi_p44('ulang','pembayaran'),1,'Catatan utama dapat dicoba ulang dengan akun semula');
reset role;
set local role service_role;
update uji_p44 set hasil=fin_wallet_p44_ambil('{}')-'token' where nama='klaim';
select ok(not (hasil->'bayar'->>'admin')::boolean and hasil->'bayar'->>'akun'='p44-kasir'
  and hasil->'bayar'->>'kategori'='p44-a','Pekerja hanya mengklaim catatan utama untuk akun dan kategori yang sama')
from uji_p44 where nama='klaim';
select pg_temp.selesai_p44('{"hasil":"gagal","kode":"ditolak"}');
reset role;

-- Pembayaran di luar sesi tersedia di dua bentuk, sebelum dan sesudah disalin.
insert into fin.pembayaran(nomor,supplier_id,tanggal,total,metode,akun_wallet,kategori_wallet,catatan,bukti,dibuat_oleh)
values ('BYR-LAMA-P44',(select id from uji_p44 where nama='supplier'),current_date,20000,'transfer','p44-kasir',
  'Bahan Pasar dan Bahan','Pembayaran lama','bukti-p44-lama',auth.uid());
update fin.wallet_catatan c set status='menunggu',coba_pada=now()
from fin.wallet_bayar b where b.id=c.bayar and b.pembayaran=(select id from uji_p44 where nama='pembayaran');
update fin.wallet_catatan c set status='menunggu',mulai=now()-interval '25 hours',coba_pada=now()
from fin.wallet_bayar b where b.id=c.bayar and b.kompensasi=md5('p44-kp')::uuid and b.batal_pada is null;
update fin.wallet_akun_diizinkan set tersedia=false where lower(btrim(nama))='kasir' and id_akun<>'p44-kasir';
update fin.wallet_akun_diizinkan set nama='Kasir' where id_akun='p44-kasir';
select is(fin.akun_kasir_tes(),'p44-kasir','Sesi tes memiliki satu akun Kasir yang tersedia');
insert into fin.wallet_tes_staging(pembayaran_tes) select id from uji_p44 where nama='baru';
select is(fin_ringkasan_wallet()->>'menunggu','0','Sesi tes tidak menghitung antrean lama di ringkasan');
select ok(not fin.wallet_perlu_bangun(w),'Cron tidak terpicu karena kiriman di luar sesi tes')
from fin.pengaturan_wallet w where tunggal;
set local role service_role;
select is(fin_wallet_p44_ambil('{}'),null,'Mode tes Staging memblokir kiriman pada akun Kompensasi');
reset role;
update fin.wallet_catatan c set status='hapus',mulai=now(),coba_pada=now(),akun_kirim='p44-kasir'
from fin.wallet_bayar b where b.id=c.bayar and b.pembayaran=(select id from uji_p44 where nama='baru') and not c.admin;
select is(fin_ringkasan_wallet()->>'menunggu','1','Penghapusan pembayaran tes masuk hitungan');
select ok(fin.wallet_perlu_bangun(w),'Cron tetap bangun untuk penghapusan pada pembayaran tes')
from fin.pengaturan_wallet w where tunggal;
select * from finish();
rollback;
