begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

create function pg_temp.uid(kode text) returns uuid language sql immutable as $$
  select md5('p57-'||kode||chr(64)||'example.test')::uuid
$$;
create function pg_temp.sebagai(kode text) returns text language sql as $$
  select set_config('request.jwt.claim.sub',pg_temp.uid(kode)::text,true)
$$;
create function pg_temp.bulan() returns date language sql stable as $$
  select date_trunc('month',statement_timestamp() at time zone 'Asia/Jakarta')::date-interval '12 years'
$$;
create function pg_temp.bukti(kode text) returns text language sql immutable as $$
  select pg_temp.uid('finance')||'/'||kode||'.pdf'
$$;
create function pg_temp.tagihan(kode text) returns jsonb language sql as $$
  select jsonb_build_object('jenis','seblak_berkah','bulan',pg_temp.bulan(),
    'id',pg_temp.uid(kode),'voucher_id',5700057,'karyawan_id','P57-UJI',
    'tanggal',pg_temp.bulan(),'nominal_tampil',20000,'biaya_admin',2500,'bukti',pg_temp.bukti(kode))
$$;
create function pg_temp.aksi(kode text,tindakan text,alasan text default null) returns jsonb language sql as $$
  select jsonb_build_object('jenis','karyawan','id',pg_temp.uid(kode),'aksi',tindakan,'alasan',alasan)
$$;

create function pg_temp.ulang_identik(nama text,data jsonb,jenis text) returns setof text language plpgsql as $$
declare
  ubah jsonb;
begin
  return next lives_ok(format('select %I(%L::jsonb)',nama,data),jenis||' menerima kiriman ulang identik');
  foreach ubah in array array[
    jsonb_build_object('tanggal',(data->>'tanggal')::date+1),
    jsonb_build_object('biaya_admin',coalesce((data->>'biaya_admin')::bigint,0)+1),
    jsonb_build_object('bukti',pg_temp.bukti('berbeda')),
    jsonb_build_object('nominal_tampil',(data->>'nominal_tampil')::bigint+1)
  ] loop
    return next throws_ok(format('select %I(%L::jsonb)',nama,data||ubah),
      'P0001','Pembayaran sudah tersimpan dengan isian berbeda. Buka Ganti bukti untuk mengubahnya.',
      jenis||' menolak perubahan '||(select jsonb_object_keys(ubah)));
  end loop;
end $$;

with u as (
  insert into public.undangan(alamat,peran)
  select 'p57-'||r||chr(64)||'example.test',r::public.peran
  from unnest(array['owner','manager','finance','hrd','crew']) r returning alamat
)
insert into auth.users(id,email,raw_app_meta_data)
select md5(alamat)::uuid,alamat,'{"provider":"google"}' from u;

insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web,wajib_absen,tanggal_tercatat,bank)
values ('P57-UJI',pg_temp.uid('crew'),'01','Karyawan Uji P57','Staff',true,true,pg_temp.bulan()-60,'Bank Contoh'),
       ('P57-KOSONG',null,'01','Karyawan Uji Tanpa Tujuan','Staff',true,true,pg_temp.bulan()-60,null);
insert into hrd.karyawan_rahasia(karyawan_id,nomor_rekening,ovo) values('P57-UJI',repeat('7',8),repeat('6',8));
insert into hrd.berkah_bulan(bulan) values(pg_temp.bulan());
insert into hrd.berkah_voucher(bulan,voucher,tanggal,mulai,nominal)
  values(pg_temp.bulan(),1,pg_temp.bulan()+5,pg_temp.bulan(),20000);
insert into hrd.berkah_hasil(id,bulan,voucher,karyawan_id,outlet_id,nama,dompet,dasar,status,kejadian)
  overriding system value values
  (5700057,pg_temp.bulan(),1,'P57-UJI','01','Karyawan Uji P57','OVO','layak','layak','[]'),
  (5700058,pg_temp.bulan(),1,'P57-KOSONG','01','Karyawan Uji Tanpa Tujuan','OVO','layak','layak','[]');
insert into storage.objects(bucket_id,name)
  select 'hrd-bukti-transfer',pg_temp.bukti(kode) from unnest(array['awal','ulang','ganti','gaji1','gaji2']) kode;
update fin.wallet_akun_diizinkan set tersedia=false where lower(btrim(nama))='kasir';
insert into fin.wallet_akun_diizinkan(id_akun,nama,tersedia) values('p57-kasir','Kasir',true);
insert into hrd.wallet_outlet(outlet_id,akun) values('01','p57-kasir') on conflict(outlet_id) do update set akun=excluded.akun;
delete from fin.wallet_tes_staging;
insert into fin.wallet_tes_staging(tunggal) values(true);

set local role authenticated;
select pg_temp.sebagai('crew');
select throws_ok($$select hrd_p57_bayar_voucher(pg_temp.tagihan('awal'))$$,'42501','AKSES_DITOLAK','Crew tidak dapat membayar');
select pg_temp.sebagai('hrd');
select throws_ok($$select hrd_p57_bayar_voucher(pg_temp.tagihan('awal'))$$,'42501','AKSES_DITOLAK','HRD tidak dapat membayar');
select pg_temp.sebagai('manager');
select throws_ok($$select hrd_p57_bayar_voucher(pg_temp.tagihan('awal'))$$,'42501','AKSES_DITOLAK','Manager tidak dapat membayar');
select throws_ok($$select hrd_p57_salin_rekening('{"karyawan_id":"P57-UJI"}')$$,'42501','AKSES_DITOLAK','Manager tidak dapat membuka rekening');
select pg_temp.sebagai('finance');
select throws_ok($$select hrd_p57_tanda_gaji(jsonb_build_object('aktor',pg_temp.uid('finance'),'bulan',pg_temp.bulan()))$$,
  '42501','permission denied for function hrd_p57_tanda_gaji','Tanda gaji hanya dibaca server');
select throws_ok($$select hrd_p57_bayar_gaji(pg_temp.tagihan('awal'))$$,
  '42501','permission denied for function hrd_p57_bayar_gaji','Nominal gaji tidak dapat dikirim oleh klien');
select is((select v->>'akhir' from jsonb_array_elements(hrd_p57_baca(jsonb_build_object('bulan',pg_temp.bulan()))->'voucher') v
  where v->>'karyawan_id'='P57-UJI'),repeat('6',4),'Daftar mengembalikan empat digit akhir');
select is((select (v->>'lengkap')::boolean from jsonb_array_elements(hrd_p57_baca(jsonb_build_object('bulan',pg_temp.bulan()))->'voucher') v
  where v->>'karyawan_id'='P57-KOSONG'),false,'Voucher dengan rekening kosong muncul tanpa tujuan');
select throws_ok($$select hrd_p57_bayar_voucher(pg_temp.tagihan('awal')||'{"nominal_tampil":100}'::jsonb)$$,
  'P0001','Nominal tagihan sudah berubah. Muat ulang sebelum membayar.','Nominal tidak dapat diubah');
select is(hrd_p57_bayar_voucher(pg_temp.tagihan('awal')),pg_temp.uid('awal'),'Finance membayar voucher');
select * from pg_temp.ulang_identik('hrd_p57_bayar_voucher',pg_temp.tagihan('awal'),'Simpan voucher');
select is(hrd_p57_bayar_voucher(pg_temp.tagihan('awal')),pg_temp.uid('awal'),'Ulang identik voucher mengembalikan UUID yang sama');
select throws_ok($$select hrd_p57_bayar_voucher(pg_temp.tagihan('ulang'))$$,
  'P0001','Pembayaran sudah tersimpan dengan isian berbeda. Buka Ganti bukti untuk mengubahnya.','Permintaan berbeda tidak membayar voucher yang sama');
select throws_ok($$select fin_wallet_p44_tindakan(pg_temp.aksi('awal','batal','Uji P57'))$$,
  '42501','AKSES_DITOLAK','Finance tidak dapat membatalkan');
select throws_ok($$select count(*) from hrd.p57_transfer$$,
  '42501','permission denied for schema hrd','Tabel pembayaran privat');
reset role;

select is((select count(*) from fin.wallet_bayar where transfer_karyawan=pg_temp.uid('awal')),1::bigint,'Satu induk Wallet setelah klik ganda');
select is((select array_agg(c.jumlah order by c.admin) from fin.wallet_bayar b join fin.wallet_catatan c on c.bayar=b.id
  where b.transfer_karyawan=pg_temp.uid('awal')),array[20000,2500]::numeric[],'Nominal utama dan biaya admin terpisah');
select ok(not (select fin.wallet_boleh_akun(b,b.akun) from fin.wallet_bayar b where b.transfer_karyawan=pg_temp.uid('awal')),
  'Sesi tes menahan transfer yang belum ditunjuk');
update fin.wallet_tes_staging set transfer_karyawan_tes=pg_temp.uid('awal');
select ok((select fin.wallet_boleh_akun(b,b.akun) from fin.wallet_bayar b where b.transfer_karyawan=pg_temp.uid('awal')),
  'Sesi tes hanya mengizinkan transfer terpilih pada Kasir');
select ok(not (select fin.wallet_boleh_akun(b,'akun-lain') from fin.wallet_bayar b where b.transfer_karyawan=pg_temp.uid('awal')),
  'Transfer yang ditunjuk tidak boleh memakai akun lain');
select ok((select dibayar_pada is not null from hrd.berkah_hasil where id=5700057),'Status pembayaran terbaca oleh P56');

-- Selesaikan kiriman awal melalui callback pekerja P44 yang sama.
create function pg_temp.tugas(pembayaran text,admin bool) returns jsonb language plpgsql as $$
declare id_klaim uuid:=gen_random_uuid(); generasi uuid;
begin
  update fin.pengaturan_wallet set pekerja=id_klaim,pekerja_sampai=now()+interval '1 min',protokol_p44=true where tunggal
    returning fin.pengaturan_wallet.generasi into generasi;
  update fin.wallet_catatan c set klaim=id_klaim,perlu_cocok=true,akun_kirim=b.akun
    from fin.wallet_bayar b where b.id=c.bayar and b.transfer_karyawan=pg_temp.uid(tugas.pembayaran) and c.admin=tugas.admin;
  return jsonb_build_object('klaim',id_klaim,'generasi',generasi);
end $$;

select fin_wallet_p44_selesai(pg_temp.tugas('awal',false)||'{"hasil":"tercatat","id_wallet":"p57-utama"}');
select fin_wallet_p44_selesai(pg_temp.tugas('awal',true)||'{"hasil":"tercatat","id_wallet":"p57-admin"}');
set local role authenticated;
select lives_ok($$select hrd_p57_ganti_bukti(jsonb_build_object('id',pg_temp.uid('awal'),'tanggal',pg_temp.bulan(),
  'bukti',pg_temp.bukti('ganti'),'versi_bukti',pg_temp.bukti('awal'),'biaya_admin',3000))$$,'Finance mengganti bukti dan biaya admin');
select * from pg_temp.ulang_identik('hrd_p57_ganti_bukti',jsonb_build_object('id',pg_temp.uid('awal'),'tanggal',pg_temp.bulan(),
  'bukti',pg_temp.bukti('ganti'),'versi_bukti',pg_temp.bukti('awal'),'biaya_admin',3000,'nominal_tampil',20000),'Ganti voucher');
reset role;
select is((select c.status from fin.wallet_catatan c join fin.wallet_bayar b on b.id=c.bayar
  where b.transfer_karyawan=pg_temp.uid('awal') and c.admin),'hapus','Admin lama masuk antrean hapus sebelum pengganti');
select fin_wallet_p44_selesai(pg_temp.tugas('awal',true)||'{"hasil":"dihapus"}');
select is((select array_agg(c.jumlah order by c.admin) from fin.wallet_bayar b join fin.wallet_catatan c on c.bayar=b.id
  where b.transfer_karyawan=pg_temp.uid('awal')),array[20000,3000]::numeric[],'Penggantian menjaga nominal induk');
select is((select c.status from fin.wallet_catatan c join fin.wallet_bayar b on b.id=c.bayar
  where b.transfer_karyawan=pg_temp.uid('awal') and c.admin),'menunggu','Admin pengganti baru dikirim setelah hapus pasti');

select set_config('p57.klaim',pg_temp.tugas('awal',true)::text,true);
set local role authenticated;
select pg_temp.sebagai('manager');
select throws_ok($$select fin_wallet_p44_tindakan(pg_temp.aksi('awal','batal'))$$,
  'P0001','Isi alasan pembatalan (maksimal 500 karakter).','Pembatalan meminta alasan');
select is(fin_wallet_p44_tindakan(pg_temp.aksi('awal','batal','Uji P57')),1,'Manager membatalkan saat pekerja memegang klaim');
reset role;
select fin_wallet_p44_selesai(current_setting('p57.klaim')::jsonb||'{"hasil":"tercatat","id_wallet":"p57-admin-baru"}');
select is((select c.status from fin.wallet_catatan c join fin.wallet_bayar b on b.id=c.bayar
  where b.transfer_karyawan=pg_temp.uid('awal') and c.admin),'hapus','Respons POST terlambat masuk antrean hapus');
select ok((select dibayar_pada is null from hrd.berkah_hasil where id=5700057),'Voucher kembali belum dibayar');
set local role authenticated;
select pg_temp.sebagai('finance');
select is(hrd_p57_bayar_voucher(pg_temp.tagihan('ulang')),pg_temp.uid('ulang'),'Voucher dapat dibayar ulang');
reset role;
select is((select count(distinct nomor) from fin.wallet_bayar where transfer_karyawan in
  (pg_temp.uid('awal'),pg_temp.uid('ulang'))),2::bigint,'Bayar ulang memakai nomor pencocokan tersendiri');
select is((select count(*) from hrd.p57_transfer where voucher_id=5700057 and batal_pada is null),
  1::bigint,'Satu pembayaran aktif meski riwayat lama masih dihapus');

delete from fin.wallet_tes_staging;
select ok(not (select fin.wallet_boleh_akun(b,b.akun) from fin.wallet_bayar b where b.transfer_karyawan=pg_temp.uid('ulang')),
  'Wallet menahan pembayaran ulang agar tidak menduplikasi pengeluaran lama');
select fin_wallet_p44_selesai(pg_temp.tugas('awal',true)||'{"hasil":"dihapus"}');
select fin_wallet_p44_selesai(pg_temp.tugas('awal',false)||'{"hasil":"dihapus"}');
select ok((select fin.wallet_boleh_akun(b,b.akun) from fin.wallet_bayar b where b.transfer_karyawan=pg_temp.uid('ulang')),
  'Setelah kedua catatan dihapus, pembayaran ulang boleh dikirim');

-- Catatan Kompensasi tetap memakai ID dan riwayat M2/P44.
insert into hrd.pengajuan(id,nomor,jenis,rincian,pengaju,outlet_id,tanggal,kelompok,alasan,status)
values(pg_temp.uid('kompensasi'),'KP-UJI-P57','kompensasi','tidak_hadir','P57-UJI','01',pg_temp.bulan(),
  pg_temp.uid('kelompok'),'Kompensasi uji','Disetujui');
insert into hrd.pengajuan_kompensasi(id,absen,penerima,nominal) values(pg_temp.uid('kompensasi'),'P57-KOSONG','P57-UJI',40000);

-- Respons Rekap gaji memakai tabel resmi P54. Bukti dan nominal sumber
-- disimpan dalam satu transaksi pada jalur server.
insert into hrd.p54_periode_tutup(bulan,ditutup_oleh,tanda_sumber,snapshot,sumber)
  values(pg_temp.bulan(),pg_temp.uid('owner'),'uji','{"orang":[]}','{}');
select pg_temp.sebagai('finance');
select is(hrd_p57_bayar_gaji(jsonb_build_object('id',pg_temp.uid('gaji1'),'jenis','tf1','bulan',pg_temp.bulan(),
  'karyawan_id','P57-UJI','tanggal',pg_temp.bulan(),'nominal_tampil',50000,'nominal',50000,
  'bukti',pg_temp.bukti('gaji1'),'aktor',pg_temp.uid('finance'),'tanda',hrd.p57_tanda_gaji(pg_temp.bulan()))),
  pg_temp.uid('gaji1'),'TF 1 dapat dibayar setelah periode ditutup');
select is((select nominal from hrd.p54_tf1_beku where bulan=pg_temp.bulan() and karyawan_id='P57-UJI'),
  50000::bigint,'TF 1 membekukan nominal');
select is(hrd_p57_bayar_gaji(jsonb_build_object('id',pg_temp.uid('gaji2'),'jenis','tf2','bulan',pg_temp.bulan(),
  'karyawan_id','P57-UJI','tanggal',pg_temp.bulan(),'nominal_tampil',40000,'nominal',40000,
  'bukti',pg_temp.bukti('gaji2'),'aktor',pg_temp.uid('finance'),'tanda',hrd.p57_tanda_gaji(pg_temp.bulan()))),
  pg_temp.uid('gaji2'),'TF 2 dibayar melalui kontrak P54 yang sama');
select is((select array_agg(nominal order by tahap) from hrd.p54_transfer_resmi where bulan=pg_temp.bulan()
  and karyawan_id='P57-UJI' and status='dibayar'),array[50000,40000]::bigint[],'Rekap melihat nominal resmi kedua tahap');
create function pg_temp.ulang_gaji() returns jsonb language sql stable as $$
  select jsonb_build_object('id',pg_temp.uid('gaji1'),'jenis','tf1','bulan',pg_temp.bulan(),
    'karyawan_id','P57-UJI','tanggal',pg_temp.bulan(),'nominal_tampil',50000,'nominal',50000,
    'bukti',pg_temp.bukti('gaji1'),'aktor',pg_temp.uid('finance'),'tanda','tanda-sumber-lama')
$$;
select * from pg_temp.ulang_identik('hrd_p57_bayar_gaji',pg_temp.ulang_gaji(),'Simpan gaji');
select is(hrd_p57_ulang_gaji(pg_temp.ulang_gaji()),pg_temp.uid('gaji1'),'Pemeriksaan Edge mengenali gaji tersimpan walau tanda sumber berbeda');

-- Satu orang bekerja dua shift di Outlet berbeda dan masing-masing harus
-- menyimpan nominal serta akun menurut shift.
insert into hrd.freelance(id,nama,outlet_daftar_id,pelaku_daftar_id,nomor_whatsapp,bank,nomor_rekening,atas_nama)
values(pg_temp.uid('freelance'),'Freelance Uji P57','01','P57-UJI','08'||repeat('8',9),
  'Bank Contoh',repeat('8',8),'Freelance Uji');
insert into hrd.freelance_shift(id,freelance_id,outlet_id,masuk,pulang,keputusan,diputus_pada,nominal_disetujui)
values (pg_temp.uid('shift1'),pg_temp.uid('freelance'),'01',pg_temp.bulan()+interval '8 hours',
  pg_temp.bulan()+interval '15 hours','disetujui',now(),38500),
 (pg_temp.uid('shift2'),pg_temp.uid('freelance'),'02',pg_temp.bulan()+interval '1 day 8 hours',
  pg_temp.bulan()+interval '1 day 14 hours','disetujui',now(),33000);
insert into fin.wallet_akun_diizinkan(id_akun,nama,tersedia) values('p57-outlet02','Akun Contoh 02',true);
insert into hrd.wallet_outlet(outlet_id,akun) values('02','p57-outlet02') on conflict(outlet_id) do update set akun=excluded.akun;
insert into storage.objects(bucket_id,name) select 'hrd-bukti-transfer',pg_temp.bukti(kode) from unnest(array['shift1','shift2']) kode;

create function pg_temp.bayar_shift(kode text,nominal int) returns jsonb language sql as $$
  select jsonb_build_object('id',pg_temp.uid('bayar-'||kode),'jenis','freelance','shift_id',pg_temp.uid(kode),
    'bulan',pg_temp.bulan(),'tanggal',pg_temp.bulan(),'bukti',pg_temp.bukti(kode),'nominal_tampil',nominal)
$$;
set local role authenticated;
select pg_temp.sebagai('finance');
select is(hrd_p57_bayar_freelance(pg_temp.bayar_shift('shift1',38500)),pg_temp.uid('bayar-shift1'),'Finance bayar shift pertama');
select is(hrd_p57_bayar_freelance(pg_temp.bayar_shift('shift2',33000)),pg_temp.uid('bayar-shift2'),'Orang yang sama dapat dibayar untuk shift kedua');
select * from pg_temp.ulang_identik('hrd_p57_bayar_freelance',pg_temp.bayar_shift('shift2',33000),'Simpan Freelance');
reset role;
select is((select array_agg(b.akun order by t.nominal desc) from fin.wallet_bayar b
  join hrd.p57_transfer t on t.id=b.transfer_karyawan where t.shift_id in (pg_temp.uid('shift1'),pg_temp.uid('shift2'))),
  array['p57-kasir','p57-outlet02'],'Akun mengikuti Outlet tiap shift');
select is((select count(*) from hrd.freelance_shift where id in (pg_temp.uid('shift1'),pg_temp.uid('shift2')) and dibayar_pada is not null),
  2::bigint,'P51 melihat kedua shift sudah dibayar');
set local role authenticated;
select pg_temp.sebagai('owner');
select is(fin_wallet_p44_tindakan(pg_temp.aksi('bayar-shift1','batal','Batal satu shift')),1,'Owner membatalkan satu shift');
reset role;
select is((select count(*) from hrd.freelance_siap_bayar where id in (pg_temp.uid('shift1'),pg_temp.uid('shift2'))),1::bigint,
  'Hanya shift yang dibatalkan kembali menunggu pembayaran');

create function pg_temp.bukti_kompensasi(kode text) returns text language sql immutable as $$
  select 'transfer/'||pg_temp.uid('owner')||'/'||pg_temp.uid(kode)||'.pdf'
$$;
insert into storage.objects(bucket_id,name) values
  ('hrd-bukti-pengajuan',pg_temp.bukti_kompensasi('komp-lama')),
  ('hrd-bukti-pengajuan',pg_temp.bukti_kompensasi('komp-baru'));
create function pg_temp.komp_id() returns jsonb language sql as $$
  select jsonb_build_object('id',pg_temp.uid('kompensasi'))
$$;
set local role authenticated;
select pg_temp.sebagai('owner');
select is(hrd_p57_kompensasi(pg_temp.komp_id()),'[]'::jsonb,'Lookup ID belum memuat Kompensasi sebelum TF');
select lives_ok($$select hrd_m2_transfer(jsonb_build_object('id',pg_temp.uid('kompensasi'),
  'bukti',pg_temp.bukti_kompensasi('komp-lama'),'tanggal',pg_temp.bulan(),'nominal_tampil',40000,
  'biaya_admin',2500))$$,'Owner dapat unggah PDF dan membayar Kompensasi');
select * from pg_temp.ulang_identik('hrd_m2_transfer',jsonb_build_object('id',pg_temp.uid('kompensasi'),
  'bukti',pg_temp.bukti_kompensasi('komp-lama'),'tanggal',pg_temp.bulan(),'nominal_tampil',40000,
  'biaya_admin',2500),'Simpan Kompensasi');
select is((select k->>'status_wallet' from jsonb_array_elements(hrd_p57_kompensasi(jsonb_build_object('bulan',pg_temp.bulan()))) k
  where k->>'nomor'='KP-UJI-P57'),'belum_tercatat','Tab Kompensasi membaca antrean P44');
select is((select k from jsonb_array_elements(hrd_p57_kompensasi(
  jsonb_build_object('bulan',pg_temp.bulan()+interval '1 month'))) k where k->>'nomor'='KP-UJI-P57'),
  null::jsonb,'Kompensasi tidak muncul pada bulan lain');
select pg_temp.sebagai('crew');
select throws_ok($$select hrd_p57_kompensasi(pg_temp.komp_id())$$,'42501','AKSES_DITOLAK','Crew ditolak saat membaca transaksi lewat ID');
select pg_temp.sebagai('hrd');
select throws_ok($$select hrd_p57_kompensasi(pg_temp.komp_id())$$,'42501','AKSES_DITOLAK','HRD ditolak saat membaca transaksi lewat ID');
select pg_temp.sebagai('owner');
reset role;
update fin.wallet_catatan c set status='manual' from fin.wallet_bayar b
  where c.bayar=b.id and b.kompensasi=pg_temp.uid('kompensasi') and c.admin;
set local role authenticated;
select lives_ok($$select hrd_p57_ganti_bukti_kompensasi(jsonb_build_object('id',pg_temp.uid('kompensasi'),
  'bukti',pg_temp.bukti_kompensasi('komp-baru'),'versi_bukti',pg_temp.bukti_kompensasi('komp-lama'),
  'tanggal',(pg_temp.bulan()+interval '2 months')::date,'biaya_admin',3000))$$,'Owner dapat ganti bukti Kompensasi');
select * from pg_temp.ulang_identik('hrd_p57_ganti_bukti_kompensasi',jsonb_build_object('id',pg_temp.uid('kompensasi'),
  'bukti',pg_temp.bukti_kompensasi('komp-baru'),'versi_bukti',pg_temp.bukti_kompensasi('komp-lama'),
  'tanggal',(pg_temp.bulan()+interval '2 months')::date,'biaya_admin',3000,'nominal_tampil',40000),'Ganti Kompensasi');
select pg_temp.sebagai('finance');
select is((select k from jsonb_array_elements(hrd_p57_kompensasi(
  jsonb_build_object('bulan',pg_temp.bulan()+interval '1 month'))) k where k->>'nomor'='KP-UJI-P57'),
  null::jsonb,'Bulan tampilan berbeda dari bulan pengajuan dan TF');
select is(hrd_p57_kompensasi(pg_temp.komp_id())->0->>'bukti',pg_temp.bukti_kompensasi('komp-baru'),
  'Finance membuka bukti aktif lewat ID meski pengajuan dan TF di luar bulan');
select is((hrd_p57_kompensasi(pg_temp.komp_id())->0->>'biaya_admin')::numeric,3000::numeric,
  'Lookup ID mengembalikan biaya admin yang tersimpan');
select pg_temp.sebagai('manager');
select is(hrd_p57_kompensasi(pg_temp.komp_id())->0->>'nomor','KP-UJI-P57','Manager bisa membaca transaksi aktif lewat ID');
select ok((select (k->>'bank') is null and (k->>'akhir') is null and (k->>'bukti') is null
  from jsonb_array_elements(hrd_p57_kompensasi(pg_temp.komp_id())) k),'Lookup Manager tetap menyembunyikan rekening dan bukti');
reset role;
select is((select k.nominal from hrd.pengajuan_kompensasi k where id=pg_temp.uid('kompensasi')),
  40000::bigint,'Nominal Kompensasi lama utuh');
select is((select count(*) from hrd.p57_kompensasi_bukti r join fin.wallet_bayar b on b.id=r.wallet_bayar
  where b.kompensasi=pg_temp.uid('kompensasi')),2::bigint,'Bukti lama dan baru masuk riwayat');
set local role authenticated;
select pg_temp.sebagai('manager');
select is(fin_wallet_p44_tindakan(jsonb_build_object('jenis','kompensasi','id',pg_temp.uid('kompensasi'),
  'aksi','batal','alasan','Pembatalan uji')),1,'Manager membatalkan lewat P44');
select is(hrd_p57_kompensasi(pg_temp.komp_id()),'[]'::jsonb,'Lookup ID tidak membuka transaksi yang sudah dibatalkan');
reset role;
select is((select status from hrd.pengajuan where id=pg_temp.uid('kompensasi')),'Disetujui','Pembatalan mengembalikan status M2');

-- Aturan yang sama berlaku pada pembayaran ulang Kompensasi dengan bukti P57.
select is((select fin.wallet_status_bayar(b) from fin.wallet_bayar b
  where b.kompensasi=pg_temp.uid('kompensasi') and b.batal_pada is not null),
  'hapus_manual','Batal mempertahankan hapus manual yang dimulai saat ganti bukti');
insert into storage.objects(bucket_id,name)
  values ('hrd-bukti-pengajuan','transfer/'||pg_temp.uid('finance')||'/'||pg_temp.uid('komp-ulang')||'.pdf');
set local role authenticated;
select pg_temp.sebagai('finance');
select lives_ok($$select hrd_m2_transfer(jsonb_build_object('id',pg_temp.uid('kompensasi'),
  'bukti','transfer/'||auth.uid()||'/'||pg_temp.uid('komp-ulang')||'.pdf'))$$,
  'Pemanggil M2 lama dapat membayar ulang di aplikasi');
reset role;
select ok(not (select fin.wallet_boleh_akun(b,b.akun) from fin.wallet_bayar b
  where b.kompensasi=pg_temp.uid('kompensasi') and b.batal_pada is null),
  'Wallet menunggu penghapusan Kompensasi dari pembayaran sebelumnya');
select ok(not exists(select from hrd.p57_kompensasi_bukti p join fin.wallet_bayar b on b.id=p.wallet_bayar
  where b.kompensasi=pg_temp.uid('kompensasi') and b.batal_pada is null),'Pembayaran ulang lama tidak memiliki bukti versi P57');
set local role authenticated;
select pg_temp.sebagai('manager');
select is(fin_wallet_p44_tindakan((select jsonb_build_object('jenis','kompensasi','id',pg_temp.uid('kompensasi'),
  'aksi','hapus_manual','wallet_bayar',p->>'wallet_bayar') from jsonb_array_elements(
    hrd_p57_kompensasi(jsonb_build_object('bulan',date_trunc('month',statement_timestamp() at time zone 'Asia/Jakarta')::date))) k
  cross join lateral jsonb_array_elements(k->'pemulihan') p where k->>'nomor'='KP-UJI-P57')),1,
  'Manager mengonfirmasi hapus manual catatan lama');
reset role;
select ok((select fin.wallet_boleh_akun(b,b.akun) from fin.wallet_bayar b
  where b.kompensasi=pg_temp.uid('kompensasi') and b.batal_pada is null),
  'Pembayaran M2 lama boleh dikirim setelah riwayat bersih');

insert into storage.objects(bucket_id,name) select 'hrd-bukti-transfer',pg_temp.bukti(kode)
  from unnest(array['ganti-gaji','ganti-shift']) kode;
set local role authenticated;
select pg_temp.sebagai('finance');
select lives_ok($$select hrd_p57_ganti_bukti(jsonb_build_object('id',pg_temp.uid('gaji1'),
  'tanggal',pg_temp.bulan(),'bukti',pg_temp.bukti('ganti-gaji'),'versi_bukti',pg_temp.bukti('gaji1'),'biaya_admin',3000))$$,
  'Finance mengganti bukti gaji');
select * from pg_temp.ulang_identik('hrd_p57_ganti_bukti',jsonb_build_object('id',pg_temp.uid('gaji1'),
  'tanggal',pg_temp.bulan(),'bukti',pg_temp.bukti('ganti-gaji'),'versi_bukti',pg_temp.bukti('gaji1'),
  'biaya_admin',3000,'nominal_tampil',50000),'Ganti gaji');
select lives_ok($$select hrd_p57_ganti_bukti(jsonb_build_object('id',pg_temp.uid('bayar-shift2'),
  'tanggal',pg_temp.bulan(),'bukti',pg_temp.bukti('ganti-shift'),'versi_bukti',pg_temp.bukti('shift2'),'biaya_admin',3000))$$,
  'Finance mengganti bukti Freelance');
select * from pg_temp.ulang_identik('hrd_p57_ganti_bukti',jsonb_build_object('id',pg_temp.uid('bayar-shift2'),
  'tanggal',pg_temp.bulan(),'bukti',pg_temp.bukti('ganti-shift'),'versi_bukti',pg_temp.bukti('shift2'),
  'biaya_admin',3000,'nominal_tampil',33000),'Ganti Freelance');
reset role;
select is((select count(*) from hrd.p57_bukti where transfer_id in (pg_temp.uid('gaji1'),pg_temp.uid('bayar-shift2'))),
  4::bigint,'Pengulangan ganti bukti tidak menambah riwayat ganda');

select * from finish();
rollback;
