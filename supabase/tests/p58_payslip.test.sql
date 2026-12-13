begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();
grant usage on schema extensions to hrd_p58_pembaca;

create function pg_temp.uid(p text) returns uuid language sql immutable as $$
  select md5('p58-'||p||chr(64)||'example.test')::uuid
$$;
create function pg_temp.sebagai(p text) returns text language sql as $$
  select set_config('request.jwt.claim.sub',pg_temp.uid(p)::text,true)
$$;
create function pg_temp.bulan() returns date language sql immutable as $$select date '2014-11-01'$$;
create function pg_temp.isi(id text,nominal bigint) returns jsonb language sql immutable as $$
  select jsonb_build_object('id',id,'outlet_id','01','hasil',jsonb_build_object(
    'komponen',jsonb_build_object('tf1',30000,'tf2',nominal)),
    'nominalTercatat',jsonb_build_object('tf1',30000,'tf2',nominal,'total',30000+nominal))
$$;
create function pg_temp.bayar() returns jsonb language sql stable as $$
  select jsonb_build_object('id',pg_temp.uid('bayar'),'jenis','tf2','bulan',pg_temp.bulan(),
    'karyawan_id','P58-A','tanggal',pg_temp.bulan(),'nominal_tampil',40000,'nominal',40000,'biaya_admin',2500,
    'bukti',pg_temp.uid('finance')||'/tf2.pdf','aktor',pg_temp.uid('finance'),'tanda',hrd.p57_tanda_gaji(pg_temp.bulan()))
$$;

with akun as (
  insert into public.undangan(alamat,peran)
  select 'p58-'||kode||chr(64)||'example.test',peran::public.peran
  from (values ('crew','crew'),('spv','crew'),('wakil','crew'),('owner','owner'),('manager','manager'),
    ('hrd','hrd'),('finance','finance')) a(kode,peran) returning alamat
)
insert into auth.users(id,email,raw_app_meta_data)
select md5(alamat)::uuid,alamat,'{"provider":"google"}' from akun;

insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web,wajib_absen,tanggal_tercatat,bank,telepon)
values ('P58-A',pg_temp.uid('crew'),'01','Crew Uji P58','Staff',true,true,pg_temp.bulan()-40,'Bank Contoh','0'||repeat('8',10)),
       ('P58-B',pg_temp.uid('spv'),'01','Penyelia Uji P58','SPV',true,true,pg_temp.bulan()-40,null,null),
       ('P58-C',pg_temp.uid('wakil'),'01','Wakil Uji P58','Wakil SPV',true,true,pg_temp.bulan()-40,null,null);
insert into hrd.karyawan_rahasia(karyawan_id,nomor_rekening) values('P58-A',repeat('7',8));
insert into storage.objects(bucket_id,name) values('hrd-bukti-transfer',pg_temp.uid('finance')||'/tf2.pdf');

set local role authenticated;
select pg_temp.sebagai('crew');
select is(hrd_p58_slip_saya(),'[]'::jsonb,'Draf belum terlihat di Payslip saya');
select throws_ok($$select count(*) from hrd.p54_slip_resmi$$,'42501',null,'Akun tidak punya akses tabel hrd langsung');
select throws_ok($$select hrd_p58_bayar_tf2('{}','{}')$$,'42501',null,'Klien tidak punya hak menerbitkan slip');
reset role;

select is(hrd_p58_bayar_tf2(pg_temp.bayar(),pg_temp.isi('P58-A',40000)),pg_temp.uid('bayar'),'TF 2 terbit walau TF 1 belum dibayar');
select is((select isi->>'tanggalTf1' from hrd.p54_slip_resmi where karyawan_id='P58-A'),null,'Tanggal TF 1 kosong');
select is((select isi->>'tanggalTf2' from hrd.p54_slip_resmi where karyawan_id='P58-A'),pg_temp.bulan()::text,'Tanggal TF 2 memakai hari resmi WIB');
select is((select array_agg(c.jumlah::bigint order by c.admin) from fin.wallet_catatan c join fin.wallet_bayar b on b.id=c.bayar
  where b.transfer_karyawan=pg_temp.uid('bayar')),array[40000,2500]::bigint[],'P57 mencatat pokok dan admin sekali di antrean Wallet');
select is(hrd_p58_bayar_tf2(pg_temp.bayar(),pg_temp.isi('P58-A',40000)),pg_temp.uid('bayar'),'Percobaan ulang mengembalikan pembayaran resmi');
select is((select count(*) from hrd.p54_slip_resmi where karyawan_id='P58-A'),1::bigint,'Percobaan ulang tidak menggandakan slip');
select is((select count(*) from hrd.pemberitahuan where penerima=pg_temp.uid('crew') and judul='Payslip November 2014 sudah terbit'),
  1::bigint,'Lonceng awal tepat satu kali ke akun Crew');

select is(hrd_p58_revisi(pg_temp.bulan(),'sumber-lama',jsonb_build_object('P58-A',pg_temp.isi('P58-A',41500))),
  null,'Hasil hitung dari sumber lama ditolak');
select is((hrd_p58_revisi(pg_temp.bulan(),hrd.p57_tanda_gaji(pg_temp.bulan()),
  jsonb_build_object('P58-A',pg_temp.isi('P58-A',40000)))#>>'{P58-A,versi}')::int,1,'Angka sama tidak menerbitkan revisi');
select pg_temp.sebagai('hrd');
select lives_ok($$select hrd_p55_simpan(pg_temp.bulan(), '{"P58-A":{"revisi":0,"bonus":1500,"catatan":"Penyesuaian P58"}}')$$,
  'P55 dapat menyimpan penyesuaian sah sesudah terbit');
select is((select perlu_revisi_slip from hrd.p55_riwayat_penyesuaian
  where (bulan,karyawan_id)=(pg_temp.bulan(),'P58-A')),true,'P55 menandai slip yang sudah terbit');
select is((select (o#>>'{penyesuaian,bonus}')::int from
  jsonb_array_elements(hrd_p58_sumber_revisi(pg_temp.bulan())#>'{sumber,orang}') o where o->>'id'='P58-A'),
  1500,'Sumber revisi server membawa nominal bonus baru');
select is((hrd_p58_revisi(pg_temp.bulan(),hrd.p57_tanda_gaji(pg_temp.bulan()),
  jsonb_build_object('P58-A',pg_temp.isi('P58-A',41500)))#>>'{P58-A,versi}')::int,2,'Angka berubah menerbitkan revisi berikutnya');
select is((select (isi#>>'{hasil,komponen,tf2}')::bigint from hrd.p54_slip_resmi where karyawan_id='P58-A' and versi=1),
  40000::bigint,'Angka slip lama tetap beku');
select is((select count(*) from hrd.pemberitahuan where penerima=pg_temp.uid('crew') and judul='Payslip November 2014 · Revisi 1 sudah terbit'),
  1::bigint,'Revisi memicu lonceng sekali');
-- Pembayaran lama bisa sudah tercatat sebelum P58 terpasang dan belum punya slip.
update hrd.karyawan set telepon='0'||repeat('1',10) where id='P58-B';
insert into hrd.p54_transfer_resmi(bulan,karyawan_id,tahap,status,pada,nominal)
values (pg_temp.bulan(),'P58-B',2,'dibayar',statement_timestamp(),10000);
set local role authenticated;
select pg_temp.sebagai('finance');
select is(hrd_p58_wa_tersedia(pg_temp.bulan()),'["P58-A"]'::jsonb,
  'Tombol WA hanya tersedia bila TF 2 dibayar dan slip sudah terbit');
select is(hrd_p58_wa(pg_temp.bulan(),'P58-B'),null,'Kontak dan pesan tidak terbuka untuk TF 2 yang belum punya slip');
select ok((hrd_p58_wa(pg_temp.bulan(),'P58-A')->>'templat') like '%{tautan}%', 'Templat WA disediakan ke Finance');
reset role;
select pg_temp.sebagai('owner');
select is(fin_wallet_p44_tindakan(jsonb_build_object('jenis','karyawan','id',pg_temp.uid('bayar'),'aksi','batal','alasan','Uji P58')),
  1,'Pembatalan transfer tetap lewat jalur P57');
select is((select count(*) from hrd.p54_slip_resmi where karyawan_id='P58-A'),2::bigint,'Pembatalan tidak menghapus versi slip');

set local role authenticated;
select pg_temp.sebagai('crew');
select is((hrd_p58_slip_saya()#>>'{0,versi}')::int,2,'Karyawan mendapat versi terbaru');
set local role hrd_p58_pembaca;
select is((select count(*) from hrd.p54_slip_resmi where karyawan_id='P58-A'),1::bigint,'RLS tidak membuka versi lama kepada Crew');
select pg_temp.sebagai('spv');
select is((select count(*) from hrd.p54_slip_resmi where karyawan_id='P58-A'),0::bigint,'SPV satu Outlet tidak bisa membaca slip Crew');
set local role authenticated;
select pg_temp.sebagai('wakil');
select is(hrd_p58_slip_saya(),'[]'::jsonb,'Wakil SPV hanya bisa membaca slip sendiri');
select throws_ok($$select hrd_p58_wa_tersedia(pg_temp.bulan())$$,'42501','AKSES_DITOLAK','Kontak penerima tidak dibuka ke Crew');
select pg_temp.sebagai('finance');
set local role hrd_p58_pembaca;
select is((select count(*) from hrd.p54_slip_resmi where karyawan_id='P58-A'),1::bigint,'Finance bisa membaca versi terkini');
set local role authenticated;
select is(hrd_p58_wa(pg_temp.bulan(),'P58-A'),null,'WA tidak tersedia sesudah batal TF 2');
select pg_temp.sebagai('hrd');
select is(jsonb_array_length(hrd_p58_riwayat(pg_temp.bulan(),'P58-A')),2,'HRD dapat membaca versi lama');
select pg_temp.sebagai('manager');
select is(jsonb_array_length(hrd_p58_riwayat(pg_temp.bulan(),'P58-A')),2,'Manager dapat membaca versi lama');
select pg_temp.sebagai('owner');
select is(jsonb_array_length(hrd_p58_riwayat(pg_temp.bulan(),'P58-A')),2,'Owner dapat membaca versi lama');
reset role;


-- Simulasikan data lama: undangan nonaktif masih tertaut ke karyawan.
-- Alur admin saat ini mewajibkan Resign untuk akun tertaut.
alter table public.undangan disable trigger jaga_undangan;
update public.undangan u set aktif=false from public.profil p
  where p.id=pg_temp.uid('crew') and u.id=p.undangan_id;
alter table public.undangan enable trigger jaga_undangan;
set local role authenticated;
select pg_temp.sebagai('crew');
select is(public.peran_saya(),null,'Undangan nonaktif mencabut peran lama');
select is(hrd_p58_slip_saya(),'[]'::jsonb,'Akun nonaktif tidak dapat membaca slip dengan sesi lama');
set local role hrd_p58_pembaca;
select is((select count(*) from hrd.p54_slip_resmi where karyawan_id='P58-A'),0::bigint,
  'RLS menutup jalur milik sendiri untuk undangan nonaktif');
reset role;

update public.undangan u set aktif=true from public.profil p
  where p.id=pg_temp.uid('crew') and u.id=p.undangan_id;
set local role authenticated;
select is(public.peran_saya(),'crew'::public.peran,'Akun aktif kembali punya peran sebelum resign');
reset role;
update hrd.karyawan set tanggal_keluar=(now() at time zone 'Asia/Jakarta')::date-1,
  jenis_resign='baik-baik' where id='P58-A';
set local role authenticated;
select is(public.peran_saya(),null,'Tanggal keluar yang lewat mencabut peran lama');
select is(hrd_p58_slip_saya(),'[]'::jsonb,'Akun resign tidak dapat membaca slip dengan sesi lama');
set local role hrd_p58_pembaca;
select is((select count(*) from hrd.p54_slip_resmi where karyawan_id='P58-A'),0::bigint,
  'RLS menutup jalur milik sendiri setelah resign');
reset role;

select * from finish();
rollback;
