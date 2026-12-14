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



create function pg_temp.isi_atribut(p_bonus integer,p_jumlah integer) returns jsonb language sql immutable as $$
  select jsonb_build_object('id','P58-A','outlet_id','01','mode','Outlet',
    'tanggalTf1',null,'tanggalTf2',pg_temp.bulan(),
    'hasil',jsonb_build_object(
    'skema','normal','labelTunjangan',null,'komponen',jsonb_build_object(
      'hadir',10,'jamReguler',80,'hariLembur',0,'menitLemburCK',0,'gajiBruto',300000,
      'kejadianTelat',1,'dendaTelat',5000,'kejadianAtribut',p_jumlah,'dendaAtribut',p_jumlah*5000,
      'totalDenda',5000+p_jumlah*5000,'gajiPokokBersih',295000-p_jumlah*5000,
      'fraksiTf1',1,'tf1',295000-p_jumlah*5000,'berhakTunjangan',1,
      'transport',0,'makan',0,'tunjanganJabatan',0,'tunjanganLembur',0,'setorTunai',0,
      'rewardCheckpoint',0,'loyalitas',0,'bonus',p_bonus,'sisaGajiPokok',0,
      'selisihStok',0,'potonganLain',0,'tf2',40000+p_bonus,'total',335000+p_bonus-p_jumlah*5000)))
$$;
update hrd.p54_slip_resmi set isi=pg_temp.isi_atribut(0,2)
where (bulan,karyawan_id,versi)=(pg_temp.bulan(),'P58-A',2);
select throws_ok($$select hrd_p54_tutup(pg_temp.bulan(),pg_temp.uid('owner'),hrd.p57_tanda_gaji(pg_temp.bulan()),
  jsonb_build_object('bulan',pg_temp.bulan(),'orang','[]'::jsonb,'tidakTampil','[]'::jsonb,'temuan','{}'::jsonb))$$,
  'P0001','Penutupan menunggu pembaruan layanan gaji. Coba lagi.','Payload Edge lama tidak mengarsipkan slip beratribut');
select is((hrd_p58_revisi(pg_temp.bulan(),hrd.p57_tanda_gaji(pg_temp.bulan()),
  jsonb_build_object('P58-A',pg_temp.isi_atribut(0,0)))#>>'{P58-A,versi}')::int,2,
  'Payload Edge lama tanpa pembanding tidak memicu revisi atribut');
select is((hrd_p58_revisi(pg_temp.bulan(),hrd.p57_tanda_gaji(pg_temp.bulan()),
  jsonb_build_object('P58-A',pg_temp.isi_atribut(1500,0)))#>>'{P58-A,versi}')::int,2,
  'Edge lama menunda pemeriksaan perubahan sah pada slip beratribut');
select is((hrd_p58_revisi(pg_temp.bulan(),hrd.p57_tanda_gaji(pg_temp.bulan()),
  jsonb_build_object('P58-A',pg_temp.isi_atribut(0,0)||jsonb_build_object('pembandingAtributLama',pg_temp.isi_atribut(0,2))))#>>'{P58-A,versi}')::int,2,
  'Penonaktifan atribut saja tidak menerbitkan revisi slip');
select is((select count(*) from hrd.p54_slip_resmi where karyawan_id='P58-A'),2::bigint,
  'Penonaktifan atribut tidak menambah versi slip');
select is((select count(*) from hrd.pemberitahuan where penerima=pg_temp.uid('crew')
  and judul='Payslip November 2014 · Revisi 1 sudah terbit'),1::bigint,
  'Penonaktifan atribut tidak mengirim lonceng baru');
select is((hrd_p58_revisi(pg_temp.bulan(),hrd.p57_tanda_gaji(pg_temp.bulan()),
  jsonb_build_object('P58-A',pg_temp.isi_atribut(1500,0)||jsonb_build_object('pembandingAtributLama',pg_temp.isi_atribut(1500,2))))#>>'{P58-A,versi}')::int,3,
  'Perubahan lain bersamaan tetap menerbitkan revisi sah');
select is((select count(*) from hrd.pemberitahuan where penerima=pg_temp.uid('crew')
  and judul='Payslip November 2014 · Revisi 2 sudah terbit'),1::bigint,
  'Revisi sah tetap mengirim satu lonceng');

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
set local role hrd_p58_pembaca;
select is((select array_agg(versi order by versi) from hrd.p54_slip_resmi
  where (bulan,karyawan_id)=(pg_temp.bulan(),'P58-A')),array[3],
  'RLS kembali membuka versi terbaru slip milik karyawan setelah undangan aktif');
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


-- Tanggal resmi berubah melalui operasi P57 biasa, termasuk setelah tutup.
insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,wajib_absen,tanggal_tercatat,bank)
values ('P58-TANGGAL','01','Crew Uji Tanggal P58','Staff',true,true,pg_temp.bulan()-40,'Bank Contoh');
insert into hrd.karyawan_rahasia(karyawan_id,nomor_rekening) values('P58-TANGGAL',repeat('7',8));
insert into storage.objects(bucket_id,name)
select 'hrd-bukti-transfer',pg_temp.uid('finance')||'/'||nama
from unnest(array['tanggal-awal.pdf','tanggal-bukti.pdf','tanggal-ganti.pdf','tanggal-ulang.pdf']) nama;

create function pg_temp.bayar_tanggal(kode text,tanggal date,bukti text) returns jsonb language sql stable as $$
  select pg_temp.bayar()||jsonb_build_object('id',pg_temp.uid(kode),'karyawan_id','P58-TANGGAL',
    'tanggal',tanggal,'bukti',pg_temp.uid('finance')||'/'||bukti)
$$;
create function pg_temp.slip_tanggal() returns hrd.p54_slip_resmi language sql stable as $$
  select s from hrd.p54_slip_resmi s where (s.bulan,s.karyawan_id)=(pg_temp.bulan(),'P58-TANGGAL')
  order by s.versi desc limit 1
$$;
select is(hrd_p58_bayar_tf2(pg_temp.bayar_tanggal('tanggal-awal',pg_temp.bulan(),'tanggal-awal.pdf'),
  pg_temp.isi('P58-TANGGAL',40000)),pg_temp.uid('tanggal-awal'),'TF 2 awal menerbitkan slip untuk uji koreksi tanggal');

-- Simulasikan slip lama yang terbit sebelum penjagaan tanggal dipasang.
update hrd.p54_slip_resmi set isi=jsonb_set(isi,'{tanggalTf2}',to_jsonb(pg_temp.bulan()-1))
where karyawan_id='P58-TANGGAL';
select is((hrd_p58_revisi(pg_temp.bulan(),hrd.p57_tanda_gaji(pg_temp.bulan()),
  jsonb_build_object('P58-TANGGAL',pg_temp.isi('P58-TANGGAL',40000)))#>>'{P58-TANGGAL,versi}')::int,
  2,'Perbandingan slip menerbitkan revisi saat hanya tanggal TF 2 yang berubah');
select is((pg_temp.slip_tanggal()).isi->>'tanggalTf2',pg_temp.bulan()::text,'Revisi mencatat tanggal TF 2 resmi');

create temp table slip_tanggal_asal as select (pg_temp.slip_tanggal()).isi as isi;
create function pg_temp.isi_probation(bonus integer, denda integer) returns jsonb language sql immutable as $$
  with hitung as (
    select 295001-denda as bersih, round((295001-denda)*0.7)::integer as tf1
  ), komponen as (
    select bersih, tf1, bersih-tf1 as sisa, 40000+bonus+bersih-tf1 as tf2 from hitung
  )
  select jsonb_build_object('id','P58-TANGGAL','outlet_id','01','mode','Outlet','tanggalTf1',null,'tanggalTf2',pg_temp.bulan(),
    'hasil',jsonb_build_object('skema','probation','labelTunjangan',null,'komponen',
      (pg_temp.isi_atribut(bonus,0)#>'{hasil,komponen}')||jsonb_build_object(
        'gajiBruto',300001,'gajiPokokBersih',bersih,'tf1',tf1,'tf2',tf2,'total',tf1+tf2,
        'sisaGajiPokok',sisa,'fraksiTf1',0.7,'dendaAtribut',denda,
        'kejadianAtribut',case when denda>0 then 2 else 0 end,'totalDenda',5000+denda)),
    'nominalTercatat',jsonb_build_object('tf1',199501,'tf2',tf2,'total',199501+tf2))
  from komponen
$$;
create function pg_temp.revisi_probation(p_bonus integer) returns jsonb language sql stable as $$
  -- Angka pembanding dengan tarif kini sengaja berbeda dari Rp10.000 pada slip.
  select jsonb_build_object('P58-TANGGAL',pg_temp.isi_probation(p_bonus,0)||
    jsonb_build_object('pembandingAtributLama',pg_temp.isi_probation(p_bonus,18000)))
$$;
insert into hrd.p54_tf1_beku(bulan,karyawan_id,nominal)
values(pg_temp.bulan(),'P58-TANGGAL',199501);
update hrd.p54_slip_resmi set isi=pg_temp.isi_probation(0,10000)
where karyawan_id='P58-TANGGAL' and versi=2;
select is((hrd_p58_revisi(pg_temp.bulan(),hrd.p57_tanda_gaji(pg_temp.bulan()),pg_temp.revisi_probation(0))
  #>>'{P58-TANGGAL,versi}')::int,2,'Perbedaan tarif atribut kini saja tidak menerbitkan revisi');
select is((hrd_p58_revisi(pg_temp.bulan(),hrd.p57_tanda_gaji(pg_temp.bulan()),pg_temp.revisi_probation(1500))
  #>>'{P58-TANGGAL,versi}')::int,3,'TF 2 telah dibayar dan bonus sah menerbitkan revisi');
select is((pg_temp.slip_tanggal()).isi#>>'{hasil,komponen,dendaAtribut}','10000','Denda historis persis dari slip, walau tarif berbeda');
select is((pg_temp.slip_tanggal()).isi->>'atributHistorisTf2','3000','Bagian TF 2 berasal dari skema dan pembulatan historis');
select is((pg_temp.slip_tanggal()).isi#>>'{nominalTercatat,tf1}','199501','Nominal TF 1 beku tetap sama');
select is((pg_temp.slip_tanggal()).isi#>>'{rincianTf1Beku,gajiPokokBersih}','285001','Rincian TF 1 dari slip sebelumnya tetap sama');
select is(((pg_temp.slip_tanggal()).isi#>>'{nominalTercatat,tf2}')::bigint
  -(pg_temp.isi_probation(0,10000)#>>'{nominalTercatat,tf2}')::bigint,1500::bigint,'Selisih TF 2 hanya bonus');
select is((hrd_p58_revisi(pg_temp.bulan(),hrd.p57_tanda_gaji(pg_temp.bulan()),pg_temp.revisi_probation(1500))
  #>>'{P58-TANGGAL,versi}')::int,3,'Percobaan ulang tidak menggandakan revisi atau pengembalian');
select is((hrd_p58_revisi(pg_temp.bulan(),hrd.p57_tanda_gaji(pg_temp.bulan()),pg_temp.revisi_probation(11500))
  #>>'{P58-TANGGAL,versi}')::int,4,'Pengembalian melalui Penyesuaian masuk sebagai revisi baru');
select is(((pg_temp.slip_tanggal()).isi#>>'{nominalTercatat,tf2}')::bigint
  -(pg_temp.isi_probation(1500,10000)#>>'{nominalTercatat,tf2}')::bigint,10000::bigint,'Pengembalian masuk tepat satu kali');
select is((hrd_p58_revisi(pg_temp.bulan(),hrd.p57_tanda_gaji(pg_temp.bulan()),pg_temp.revisi_probation(12000))
  #>>'{P58-TANGGAL,versi}')::int,5,'Revisi berikut tetap memakai dampak dari slip awal');
select is(((pg_temp.slip_tanggal()).isi#>>'{nominalTercatat,tf2}')::bigint
  -(pg_temp.isi_probation(11500,10000)#>>'{nominalTercatat,tf2}')::bigint,500::bigint,'Revisi berikut hanya mencatat selisih sah');
select is((select nominal from hrd.p54_transfer_resmi
  where bulan=pg_temp.bulan() and karyawan_id='P58-TANGGAL' and tahap=2),40000::bigint,
  'Tidak ada penggantian atau penyesuaian transaksi otomatis');
select throws_ok($$select hrd_p54_tutup(pg_temp.bulan(),pg_temp.uid('owner'),hrd.p57_tanda_gaji(pg_temp.bulan()),
  jsonb_build_object('revisiSlip',jsonb_build_object('P58-TANGGAL',pg_temp.isi_probation(12500,0))))$$,
  'P0001','Penutupan menunggu pembaruan layanan gaji. Coba lagi.',
  'Tutup dengan calon revisi tanpa pembanding tidak boleh kehilangan perubahan sah');
select is((pg_temp.slip_tanggal()).versi,5,'Tutup dengan pembanding belum lengkap tidak menambah versi');
-- Slip pra-P88: Banding mengenai hari beratribut dan tarif pembanding telah berubah.
update hrd.p54_slip_resmi set isi=pg_temp.isi_probation(0,10000)||jsonb_build_object(
  'koreksiTf2',6900,'nominalTercatat',jsonb_build_object('tf1',199501,'tf2',132400,'total',331901))
where karyawan_id='P58-TANGGAL' and versi=5;
create function pg_temp.revisi_banding(p_bonus integer, p_koreksi_historis integer) returns jsonb language sql stable as $$
  select jsonb_build_object('P58-TANGGAL',pg_temp.isi_probation(p_bonus,0)||jsonb_build_object(
    'koreksiTf2',14000,'nominalTercatat',jsonb_build_object('tf1',199501,'tf2',142500+p_bonus,'total',342001+p_bonus),
    'pembandingAtributLama',pg_temp.isi_probation(p_bonus,18000)||jsonb_build_object('koreksiTf2',4200),
    'bandingSaatTerbit',jsonb_build_object('versi',5,'denganAtribut',p_koreksi_historis,'tanpaAtribut',14000)))
$$;
select is((hrd_p58_revisi(pg_temp.bulan(),hrd.p57_tanda_gaji(pg_temp.bulan()),pg_temp.revisi_banding(0,6900))
  #>>'{P58-TANGGAL,versi}')::int,5,'Tarif atribut berubah tanpa melepas bagian historis pada koreksi Banding');
select is((hrd_p58_revisi(pg_temp.bulan(),hrd.p57_tanda_gaji(pg_temp.bulan()),pg_temp.revisi_banding(1500,6900))
  #>>'{P58-TANGGAL,isi,nominalTercatat,tf2}')::bigint,133900::bigint,'Bonus sah menambah hanya nominal bonus pada TF 2 yang memuat koreksi Banding');

select is((hrd_p58_revisi(pg_temp.bulan(),hrd.p57_tanda_gaji(pg_temp.bulan()),pg_temp.revisi_banding(2000,19000))
  #>>'{P58-TANGGAL,isi,nominalTercatat,tf2}')::bigint,134400::bigint,
  'Setelah dasar tersimpan perubahan sah berikutnya mempertahankan selisih Banding historis');
update hrd.p54_slip_resmi set isi=pg_temp.isi_probation(2000,10000)||jsonb_build_object(
  'koreksiTf2',6900,'nominalTercatat',jsonb_build_object('tf1',199501,'tf2',134400,'total',333901))
where karyawan_id='P58-TANGGAL' and versi=7;
select is((hrd_p58_revisi(pg_temp.bulan(),hrd.p57_tanda_gaji(pg_temp.bulan()),pg_temp.revisi_banding(3000,null))
  #>>'{P58-TANGGAL,versi}')::int,7,'Slip lama yang dasar Banding-nya belum dapat dibuktikan tetap utuh');
select throws_ok($$select hrd_p54_tutup(pg_temp.bulan(),pg_temp.uid('owner'),hrd.p57_tanda_gaji(pg_temp.bulan()),
  jsonb_build_object('revisiSlip',pg_temp.revisi_banding(3000,null)))$$,
  'P0001','Koreksi Banding TF 2 pada slip historis karyawan P58-TANGGAL belum bisa diverifikasi.',
  'Tutup menunggu verifikasi bila dasar Banding historis tidak lengkap');

delete from hrd.p54_slip_resmi where karyawan_id='P58-TANGGAL' and versi>2;
update hrd.p54_slip_resmi set isi=(select isi from pg_temp.slip_tanggal_asal)
where karyawan_id='P58-TANGGAL' and versi=2;

select throws_ok($$select hrd_p54_tutup(pg_temp.bulan(),pg_temp.uid('owner'),hrd.p57_tanda_gaji(pg_temp.bulan()),
  jsonb_build_object('revisiSlip',jsonb_build_object('P58-A',pg_temp.isi_atribut(2500,0))))$$,
  'P0001','Hitungan gaji belum lengkap.','Gagal menutup setelah menyiapkan revisi membatalkan transaksi');
select is((select max(versi) from hrd.p54_slip_resmi where karyawan_id='P58-A'),3,
  'Penutupan gagal tidak menyimpan revisi di luar transaksi');

insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,wajib_absen,tanggal_tercatat,bank)
values ('P58-GANTI','01','Crew Uji Pengganti','Staff',true,true,pg_temp.bulan()-40,'Bank Contoh');
insert into hrd.karyawan_rahasia(karyawan_id,nomor_rekening) values('P58-GANTI',repeat('7',8));
insert into hrd.p54_tf1_beku(bulan,karyawan_id,nominal) values(pg_temp.bulan(),'P58-GANTI',199501);
insert into storage.objects(bucket_id,name)
select 'hrd-bukti-transfer',pg_temp.uid('finance')||'/'||nama
from unnest(array['ganti-awal.pdf','ganti-sama.pdf','ganti-beda.pdf']) nama;
create function pg_temp.bayar_ganti(kode text,tanggal date,bukti text,nominal bigint,denda integer) returns uuid
language sql as $$
  select hrd_p58_bayar_tf2(pg_temp.bayar_tanggal(kode,tanggal,bukti)||jsonb_build_object(
    'karyawan_id','P58-GANTI','nominal_tampil',nominal,'nominal',nominal),
    pg_temp.isi_probation(0,denda)||jsonb_build_object('id','P58-GANTI'))
$$;
create function pg_temp.slip_ganti() returns hrd.p54_slip_resmi language sql stable as $$
  select s from hrd.p54_slip_resmi s where (s.bulan,s.karyawan_id)=(pg_temp.bulan(),'P58-GANTI')
  order by s.versi desc limit 1
$$;
select pg_temp.sebagai('finance');
select is(pg_temp.bayar_ganti('ganti-a',pg_temp.bulan(),'ganti-awal.pdf',125500,10000),pg_temp.uid('ganti-a'),'Slip awal atribut terbit');
select pg_temp.sebagai('owner');
select is(fin_wallet_p44_tindakan(jsonb_build_object('jenis','karyawan','id',pg_temp.uid('ganti-a'),
  'aksi','batal','alasan','Uji pengganti P58')),1,'Pembayaran lama dibatalkan');
select pg_temp.sebagai('finance');
select is(pg_temp.bayar_ganti('ganti-b',pg_temp.bulan(),'ganti-sama.pdf',128500,0),pg_temp.uid('ganti-b'),'Pembayaran pengganti pada tanggal yang sama');
select is((pg_temp.slip_ganti()).versi,2,'Tanggal sama menerbitkan tepat satu versi pengganti');
select is((pg_temp.slip_ganti()).isi#>>'{nominalTercatat,tf2}','128500','Slip pengganti bersumber dari hitungan baru');
select is((pg_temp.slip_ganti()).isi#>>'{hasil,komponen,dendaAtribut}','0','TF 2 pengganti tanpa atribut');
select is((pg_temp.slip_ganti()).isi#>>'{rincianTf1Beku,dendaAtribut}','10000','Rincian TF 1 beku membawa denda lama');
select is(pg_temp.bayar_ganti('ganti-b',pg_temp.bulan(),'ganti-sama.pdf',128500,0),pg_temp.uid('ganti-b'),'Percobaan ulang RPC tetap idempoten');
select is((pg_temp.slip_ganti()).versi,2,'Percobaan ulang pembayaran tidak menambah versi');
select pg_temp.sebagai('owner');
select is(fin_wallet_p44_tindakan(jsonb_build_object('jenis','karyawan','id',pg_temp.uid('ganti-b'),
  'aksi','batal','alasan','Uji pengganti kedua')),1,'Pembayaran kedua dibatalkan');
select pg_temp.sebagai('finance');
select is(pg_temp.bayar_ganti('ganti-c',pg_temp.bulan()+1,'ganti-beda.pdf',128500,0),pg_temp.uid('ganti-c'),'Pembayaran pengganti pada tanggal berbeda');
select is((pg_temp.slip_ganti()).versi,3,'Tanggal berbeda menyimpan tepat satu versi dari pembayaran pengganti');
select is((pg_temp.slip_ganti()).isi->>'tanggalTf2',(pg_temp.bulan()+1)::text,'Pengganti membawa tanggal resmi baru');
select is((select isi#>>'{hasil,komponen,dendaAtribut}' from hrd.p54_slip_resmi
  where karyawan_id='P58-GANTI' and versi=1),'10000','Versi awal yang dibatalkan tetap tersedia');

select is((hrd_p58_revisi(pg_temp.bulan(),hrd.p57_tanda_gaji(pg_temp.bulan()),jsonb_build_object(
  'P58-GANTI',pg_temp.isi_probation(0,0)||jsonb_build_object('id','P58-GANTI')))
  #>>'{P58-GANTI,versi}')::int,3,'Pekerja berikutnya mempertahankan slip pengganti');

insert into hrd.p54_periode_tutup(bulan,ditutup_oleh,tanda_sumber,snapshot,sumber)
values(pg_temp.bulan(),pg_temp.uid('owner'),'uji','{"orang":[]}','{}');
select pg_temp.sebagai('finance');
select lives_ok($$select hrd_p57_ganti_bukti(jsonb_build_object('id',pg_temp.uid('tanggal-awal'),
  'tanggal',pg_temp.bulan(),'biaya_admin',2500,'versi_bukti',pg_temp.uid('finance')||'/tanggal-awal.pdf',
  'bukti',pg_temp.uid('finance')||'/tanggal-bukti.pdf'))$$,'Ganti berkas bukti saja tetap berhasil');
select is((pg_temp.slip_tanggal()).versi,2,'Ganti berkas dengan tanggal yang sama tidak menambah versi');
select lives_ok($$select hrd_p57_ganti_bukti(jsonb_build_object('id',pg_temp.uid('tanggal-awal'),
  'tanggal',pg_temp.bulan()+1,'biaya_admin',2500,'versi_bukti',pg_temp.uid('finance')||'/tanggal-bukti.pdf',
  'bukti',pg_temp.uid('finance')||'/tanggal-ganti.pdf'))$$,'Ganti tanggal TF 2 tetap berhasil setelah tutup');
select is((pg_temp.slip_tanggal()).versi,3,'Ganti tanggal dengan nominal sama menambah versi');
select is((pg_temp.slip_tanggal()).isi->>'tanggalTf2',(pg_temp.bulan()+1)::text,'Tanggal terbaru tampil di versi ketiga');
select pg_temp.sebagai('owner');
select is(fin_wallet_p44_tindakan(jsonb_build_object('jenis','karyawan','id',pg_temp.uid('tanggal-awal'),
  'aksi','batal','alasan','Uji bayar ulang P58')),1,'Pembatalan lewat jalur P57 tetap berhasil');
select is((pg_temp.slip_tanggal()).versi,3,'Pembatalan mempertahankan versi dan tanggal sebelumnya');
select is(hrd_p58_bayar_tf2(pg_temp.bayar_tanggal('tanggal-ulang',pg_temp.bulan()+2,'tanggal-ulang.pdf'),
  pg_temp.isi('P58-TANGGAL',40000)),pg_temp.uid('tanggal-ulang'),'Pembayaran ulang TF 2 dengan nominal sama berhasil');
select is((pg_temp.slip_tanggal()).versi,4,'Pembayaran ulang dengan tanggal baru menambah satu versi');
select is((pg_temp.slip_tanggal()).isi->>'tanggalTf2',(pg_temp.bulan()+2)::text,'Slip memuat tanggal pembayaran ulang');
select is((pg_temp.slip_tanggal()).isi-'tanggalTf2',(select isi-'tanggalTf2'
  from hrd.p54_slip_resmi where karyawan_id='P58-TANGGAL' and versi=3),
  'Revisi tanggal mempertahankan seluruh isi slip sebelumnya');

-- Verifikasi perbedaan antara dasar historis dan Banding baru saat Tutup.
create function pg_temp.bulan_banding() returns date language sql immutable as $$select date '2014-12-01'$$;
insert into hrd.p54_tf1_beku(bulan,karyawan_id,nominal)
values(pg_temp.bulan_banding(),'P58-TANGGAL',199501);
insert into hrd.p54_transfer_resmi(bulan,karyawan_id,tahap,status,pada,nominal)
values(pg_temp.bulan_banding(),'P58-TANGGAL',2,'dibayar',pg_temp.bulan_banding()+interval '11 hours',132400);
insert into hrd.p54_slip_resmi(bulan,karyawan_id,versi,terbit_pada,isi)
values (pg_temp.bulan_banding(),'P58-TANGGAL',1,pg_temp.bulan_banding()+interval '11 hours',
  pg_temp.isi_probation(0,10000)||jsonb_build_object('tanggalTf2',pg_temp.bulan_banding(),
    'koreksiTf2',6900,'nominalTercatat',jsonb_build_object('tf1',199501,'tf2',132400,'total',331901)));
insert into hrd.p54_slip_resmi(bulan,karyawan_id,versi,terbit_pada,isi)
values (pg_temp.bulan_banding(),'P58-B',1,now(),pg_temp.isi('P58-B',40000));
create function pg_temp.tutup_banding(p_versi integer, p_tanda text default hrd.p57_tanda_gaji(pg_temp.bulan_banding()))
returns timestamptz language sql as $$
  select hrd_p54_tutup(pg_temp.bulan_banding(),pg_temp.uid('owner'),p_tanda,
    jsonb_build_object('bulan',pg_temp.bulan_banding(),'orang','[]'::jsonb,'tidakTampil','[]'::jsonb,'temuan','{}'::jsonb,
      'revisiSlip',jsonb_build_object('P58-B',pg_temp.isi('P58-B',41500),
        'P58-TANGGAL',pg_temp.isi_probation(0,0)||jsonb_build_object(
        'koreksiTf2',20000,'nominalTercatat',jsonb_build_object('tf1',199501,'tf2',148500,'total',348001),
        'pembandingAtributLama',pg_temp.isi_probation(0,10000)||jsonb_build_object('koreksiTf2',13800),
        'pembandingKoreksiHistorisTf2',13800,
        'bandingSaatTerbit',jsonb_build_object('versi',p_versi,'denganAtribut',6900,'tanpaAtribut',14000)))))
$$;
select throws_ok($$select pg_temp.tutup_banding(1,'usang')$$,'P0001',
  'Sumber periode berubah. Buka ulang peringatan sebelum menutup.',
  'Tanda usang tetap menahan penutupan dengan revisi yang valid');
select throws_ok($$select pg_temp.tutup_banding(0)$$,'P0001',
  'Koreksi Banding TF 2 pada slip historis karyawan P58-TANGGAL belum bisa diverifikasi.',
  'Bukti dari versi lain menyebut karyawan yang menahan Tutup');
select is((select max(versi) from hrd.p54_slip_resmi
  where bulan=pg_temp.bulan_banding() and karyawan_id='P58-B'),1,'Gagal Tutup membatalkan revisi slip karyawan lain');
select is((select count(*) from hrd.p54_periode_tutup where bulan=pg_temp.bulan_banding()),0::bigint,
  'Gagal Tutup tidak menyimpan arsip');
select is((select count(*) from hrd.pemberitahuan
  where penerima=pg_temp.uid('spv') and judul='Payslip Desember 2014 · Revisi 1 sudah terbit'),0::bigint,
  'Gagal Tutup tidak meninggalkan lonceng revisi');
set local track_functions='all';
select hrd.p57_tanda_gaji(pg_temp.bulan_banding()) as tanda_banding \gset
select coalesce((select calls from pg_stat_xact_user_functions
  where schemaname='hrd' and funcname='p54_masukan'),0) as baca_awal \gset
select lives_ok(format('select pg_temp.tutup_banding(1,%L)',:'tanda_banding'),
  'Tutup berhasil setelah Banding baru dan dasar yang sesuai dengan versi historis');
select is((select calls from pg_stat_xact_user_functions where schemaname='hrd' and funcname='p54_masukan')
  -:baca_awal,1::bigint,'Penutupan dengan revisi slip menghitung sumber sekali');
reset track_functions;
select is((select max(versi) from hrd.p54_slip_resmi
  where bulan=pg_temp.bulan_banding() and karyawan_id='P58-B'),2,'Tutup berhasil menerbitkan revisi karyawan lain sekali');
select is((select isi#>>'{nominalTercatat,tf2}' from hrd.p54_slip_resmi
  where bulan=pg_temp.bulan_banding() and karyawan_id='P58-TANGGAL' and versi=2),'138400',
  'Selisih Banding yang sah masuk satu kali, tanpa pengembalian atribut');
select is((select isi#>>'{hasil,komponen,dendaAtribut}' from hrd.p54_slip_resmi
  where bulan=pg_temp.bulan_banding() and karyawan_id='P58-TANGGAL' and versi=2),'10000',
  'Arsip menyimpan slip revisi dengan denda atribut historis');
select ok((select not (snapshot ? 'revisiSlip') from hrd.p54_periode_tutup
  where bulan=pg_temp.bulan_banding()),'Snapshot arsip tidak menyimpan payload revisi');
select ok((select nominal=199501 from hrd.p54_tf1_beku
  where (bulan,karyawan_id)=(pg_temp.bulan_banding(),'P58-TANGGAL'))
  and (select nominal=132400 from hrd.p54_transfer_resmi
    where (bulan,karyawan_id,tahap)=(pg_temp.bulan_banding(),'P58-TANGGAL',2)),
  'Tutup mempertahankan nominal TF 1 beku dan transfer resmi TF 2');
select is((select count(*) from hrd.pemberitahuan
  where penerima=pg_temp.uid('spv') and judul='Payslip Desember 2014 · Revisi 1 sudah terbit'),1::bigint,
  'Revisi karyawan lain menerbitkan satu lonceng setelah Tutup berhasil');
select lives_ok($$select pg_temp.tutup_banding(1)$$,'Tutup ulang aman');
select is((select max(versi) from hrd.p54_slip_resmi
  where bulan=pg_temp.bulan_banding() and karyawan_id='P58-TANGGAL'),2,'Tutup ulang tidak menggandakan revisi');

-- Data yang sudah lengkap saat slip terbit harus cocok dengan sumber P54.
insert into hrd.absen_kejadian(id,jenis,pelaku_id,subjek_id,outlet_id,tanggal,waktu,diterima_pada,offline,lokasi,perlu_dicek,foto)
select gen_random_uuid(),jenis,'P58-B','P58-B','01',date '2014-10-02',
  (date '2014-10-02'+pukul) at time zone 'Asia/Jakarta',timestamptz '2014-10-02 22:00+07',
  false,'dalam_radius',false,pg_temp.uid('spv')||'/rekonstruksi-'||jenis||'.jpg'
from (values ('masuk',time '10:05'),('pulang',time '21:45')) a(jenis,pukul);

insert into hrd.p48_putusan(jenis,sumber,subjek,tanggal,putusan,atribut,bukti,akun,dibuat)
select 'foto','crew','P58-B',date '2014-10-02','ok',array['Topi','Apron'],array_agg(id),
  pg_temp.uid('hrd'),timestamptz '2014-10-02 22:10+07'
from hrd.absen_kejadian where subjek_id='P58-B' and tanggal='2014-10-02';
insert into hrd.p48_putusan(jenis,sumber,subjek,tanggal,putusan,alasan,akun,dibuat)
values ('hari','crew','P58-B','2014-10-02','tolak','Uji verifikasi P58',pg_temp.uid('hrd'),'2014-10-02 22:20+07');

insert into hrd.p54_tf1_beku(bulan,karyawan_id,nominal,dibekukan_pada)
values ('2014-10-01','P58-B',200000,'2014-10-03 10:00+07');
insert into hrd.pengajuan(nomor,jenis,rincian,pengaju,outlet_id,tanggal,kelompok,alasan,status,dibuat,diperiksa,banding_tf2,banding_ditolak_pada)
values ('P58-VERIFIKASI','banding','penolakan_absen','P58-B','01','2014-10-02',gen_random_uuid(),
  'Uji Banding TF 2','Disetujui','2014-10-03 11:00+07','2014-10-03 12:00+07',true,'2014-10-02 22:20+07'),
  ('P58-VERIFIKASI-TELAT','banding','telat','P58-B','01','2014-10-02',gen_random_uuid(),
  'Uji Banding telat','Disetujui','2014-10-03 11:00+07','2014-10-03 12:00+07',false,null);

-- Proyeksikan nilai hari yang dipakai kalkulator, tanpa metadata tampilan.
create function pg_temp.hari_gaji(p_hari jsonb) returns jsonb language sql immutable as $$
  select jsonb_agg(jsonb_build_object(
    'tanggal',h->'tanggal','masuk',(h->>'masuk')::time,'pulang',(h->>'pulang')::time,'durasi',h->'durasi',
    'jam',(h->'jam')-array['nominal_lembur','diubah_oleh','diubah_pada'],
    'perlu_dicek',h->'perlu_dicek','penolakan',h->'penolakan','atribut_lama',h->'atribut_lama',
    'izin_sebagian',h->'izin_sebagian','lembur',h->'lembur','koreksi_tf2',h->'koreksi_tf2',
    'banding',array(select distinct b->>'rincian' from jsonb_array_elements(h->'banding') b
      where b->>'status'='Disetujui' and b->>'rincian' in ('lupa_absen','telat') order by 1)
  ) order by h->>'tanggal') from jsonb_array_elements(p_hari) h
$$;
create function pg_temp.hari_p54() returns jsonb language sql stable as $$
  select o->'hari' from jsonb_array_elements(hrd.p54_masukan('2014-10-01')->'orang') o where o->>'id'='P58-B'
$$;
select is(pg_temp.hari_p54()#>>'{0,koreksi_tf2}','true','Sumber P54 punya hari dalam koreksi Banding TF 2');
select is(pg_temp.hari_gaji(hrd.p58_hari_saat_terbit('P58-B','01','2014-10-01','2014-10-04 12:00+07','2014-10-03 10:00+07')),
  pg_temp.hari_gaji(pg_temp.hari_p54()),'Sumber historis sama dengan masukan hitung P54 bila data belum berubah');

select ok(not has_function_privilege(peran, fungsi, 'EXECUTE'), format('%s ditolak pada %s', peran, fungsi))
from (values ('anon'),('authenticated')) peran_uji(peran)
cross join (values ('hrd.p58_hari_saat_terbit(text,text,date,timestamptz,timestamptz)'),
  ('public.hrd_p58_hari_historis(date)')) fungsi_uji(fungsi);

select * from finish();
rollback;
