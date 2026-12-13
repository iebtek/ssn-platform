begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

create function pg_temp.uid(kode text) returns uuid language sql immutable as $$
  select md5('qa-p48-'||kode||chr(64)||'example.test')::uuid
$$;
create function pg_temp.hari() returns date language sql stable as $$
  select (statement_timestamp() at time zone 'Asia/Jakarta')::date-1
$$;
create function pg_temp.bukti(kode text) returns uuid language sql immutable as $$
  select md5('p48-bukti-'||kode)::uuid
$$;
create function pg_temp.foto(id text) returns jsonb language sql as $$
  select jsonb_build_object('sumber',f->>'sumber','subjek',f->>'subjek','tanggal',f->>'tanggal',
    'revisi',f->>'revisi','bukti',(select jsonb_agg(b->>'id' order by b->>'jenis') from jsonb_array_elements(f->'bukti') b))
  from jsonb_array_elements(hrd_p48_foto(pg_temp.hari(),pg_temp.hari())) f where f->>'subjek'=id
$$;
create function pg_temp.temuan(id text,sebab text[]) returns jsonb language sql as $$
  select jsonb_build_object('subjek',id,'tanggal',pg_temp.hari(),'sebab',sebab)
$$;

with akun_uji as (
  insert into public.undangan(alamat,peran)
  select 'qa-p48-'||kode||chr(64)||'example.test',peran::public.peran
  from (values ('crew','crew'),('lain','crew'),('hrd','hrd'),('manager','manager'),('finance','finance'),('owner','owner')) a(kode,peran)
  returning alamat
)
insert into auth.users(id,email,raw_app_meta_data)
select md5(alamat)::uuid,alamat,'{"provider":"google"}' from akun_uji;

insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web,wajib_absen,tanggal_tercatat)
select 'P48-'||kode, case when kode in ('crew','lain') then pg_temp.uid(kode) end,'00',
  'Crew Uji '||kode,'Staff',true,true,pg_temp.hari()-30
from (values ('crew'),('lain'),('kedua'),('kosong'),('lembur'),('alpa')) a(kode);

with versi as (
  insert into hrd.jadwal_outlet_versi(outlet_id,berlaku_mulai,alasan,peran_penyimpan)
  values ('00',pg_temp.hari(),'Jadwal uji P48','hrd') returning id
)
insert into hrd.jadwal_outlet_anggota(versi_id,posisi,karyawan_id,nama,jabatan,outlet_asal,tampil,pola)
select id,urutan,'P48-'||kode,'Crew Uji '||kode,'Staff','00',true,pola from versi
cross join (values (1,'crew','0000000'),(2,'lain','1111111'),(3,'kedua','1111111'),
  (4,'kosong','1111111'),(5,'lembur','0000000'),(6,'alpa','1111111')) a(urutan,kode,pola);

insert into hrd.absen_kejadian(id,jenis,pelaku_id,subjek_id,outlet_id,tanggal,waktu,diterima_pada,offline,lokasi,foto,perlu_dicek)
select pg_temp.bukti(kode||jenis),jenis,'P48-'||kode,'P48-'||kode,'00',pg_temp.hari(),
  (pg_temp.hari()+pukul) at time zone 'Asia/Jakarta',statement_timestamp(),false,lokasi,
  pg_temp.uid('crew')||'/'||pg_temp.bukti(kode||jenis)||'.jpg',lokasi<>'dalam_radius'
from (values
  ('crew','masuk',time '20:00','luar_radius'),('crew','pulang',time '22:00','gps_gagal'),
  ('lain','masuk',time '07:00','dalam_radius'),('lain','pulang',time '19:00','dalam_radius'),
  ('kedua','masuk',time '07:00','dalam_radius'),('kedua','pulang',time '19:00:01','dalam_radius'),
  ('kosong','masuk',time '21:00','luar_radius'),
  ('lembur','masuk',time '08:00','dalam_radius'),('lembur','pulang',time '15:00','dalam_radius')
) a(kode,jenis,pukul,lokasi);
insert into storage.objects(bucket_id,name)
select 'hrd-absensi',foto from hrd.absen_kejadian where subjek_id like 'P48-%';

insert into hrd.pengajuan(nomor,jenis,rincian,pengaju,outlet_id,tanggal,kelompok,alasan,status)
values ('P48-LEMBUR','izin','lembur','P48-lembur','00',pg_temp.hari(),gen_random_uuid(),'Lembur uji','Disetujui');

select is(hrd.p48_sebab('P48-crew',pg_temp.hari()),array['di_luar_jadwal','luar_radius','gps_gagal','jam_tidak_wajar'],
  'Satu hari menyimpan seluruh sebab, termasuk ambang masuk 20.00');
select is(hrd.p48_sebab('P48-lain',pg_temp.hari()),'{}'::text[],'Durasi tepat 12 jam masih wajar');
select is(hrd.p48_sebab('P48-kedua',pg_temp.hari()),array['jam_tidak_wajar'],'Durasi lebih dari 12 jam perlu dicek');
select is(hrd.p48_sebab('P48-kosong',pg_temp.hari()),'{}'::text[],'Jam kosong lewat Banding');
select is(hrd.p48_sebab('P48-lembur',pg_temp.hari()),'{}'::text[],'Lembur disetujui mengecualikan temuan Di luar jadwal');

insert into hrd.p48_putusan(jenis,sumber,subjek,tanggal,putusan,atribut,bukti,akun)
values('foto','crew','P48-kedua',pg_temp.hari(),'ok',array['Apron'],
  array[pg_temp.bukti('keduamasuk'),pg_temp.bukti('keduapulang')],pg_temp.uid('hrd'));

set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('crew')::text,true);
select throws_ok($$select hrd_p48_foto(pg_temp.hari(),pg_temp.hari())$$,'42501','AKSES_DITOLAK','Crew tidak membuka antrean foto');
select is((select count(*) from storage.objects where name like pg_temp.uid('crew')||'/%'),2::bigint,'Crew hanya mendapat foto terkait dirinya');
select throws_ok($$select hrd_p48_putus_hari('[]','sah')$$,'42501','AKSES_DITOLAK','Crew tidak memutuskan');
select set_config('request.jwt.claim.sub',pg_temp.uid('finance')::text,true);
select is((select count(*) from storage.objects where name like pg_temp.uid('crew')||'/%'),0::bigint,'Finance tidak membaca foto privat');
select throws_ok($$select hrd_p48_dashboard()$$,'42501','AKSES_DITOLAK','Finance tidak membaca Dashboard HRD');
select set_config('request.jwt.claim.sub',pg_temp.uid('manager')::text,true);
select ok(pg_temp.foto('P48-crew') is not null,'Manager dapat membuka bukti dari antrean');
select throws_ok($$select hrd_p48_putus_foto('[]','ok')$$,'42501','AKSES_DITOLAK','Manager hanya membaca');
select set_config('request.jwt.claim.sub',pg_temp.uid('hrd')::text,true);
select ok(hrd_p48_dashboard() ? 'outlet','Dashboard memuat data Outlet');
select is((select f->>'status' from jsonb_array_elements(hrd_p48_foto(pg_temp.hari(),pg_temp.hari())) f
  where f->>'subjek'='P48-lain'),'belum','Foto tanpa putusan dibaca sebagai Belum');
select throws_ok($$select hrd_p48_putus_foto(jsonb_build_array(pg_temp.foto('P48-crew')),'tolak',' ')$$,
  'P0001','Alasan wajib, 3 sampai 320 karakter.','Tolak foto membutuhkan alasan');
select throws_ok($$select hrd_p48_putus_foto(jsonb_build_array(
  pg_temp.foto('P48-crew'),jsonb_build_object('sumber','crew','subjek','ZZZ','tanggal',pg_temp.hari())),'tolak','Alasan foto uji')$$,
  'P0001','Bukti sudah berubah atau terkunci. Muat ulang daftar.','Satu bukti invalid membatalkan batch');
select is(pg_temp.foto('P48-crew')->>'revisi',null,'Batch gagal tidak menyimpan putusan parsial');
select is(hrd_p48_putus_foto(jsonb_build_array(pg_temp.foto('P48-crew')||'{"atribut":["Topi"]}'),'tolak','Alasan foto uji'),1,
  'HRD dapat menolak pasangan dan mengabaikan payload atribut baru');
select throws_ok($$select hrd_p48_putus_foto(jsonb_build_array(pg_temp.foto('P48-crew')||'{"revisi":null}'),'ok')$$,
  'P0001','Bukti sudah berubah atau terkunci. Muat ulang daftar.','Putusan foto menolak revisi basi');
select ok(hrd_p48_rekap(date_trunc('month',pg_temp.hari()::timestamp)::date) ? 'orang','Rekap bulanan tersedia');
select set_config('request.jwt.claim.sub',pg_temp.uid('owner')::text,true);
select set_config('p88.bukti_awal',jsonb_build_array(pg_temp.foto('P48-lain'),pg_temp.foto('P48-lembur'))::text,true);
select is(hrd_p48_putus_foto(jsonb_build_array(pg_temp.foto('P48-kedua')||'{"atribut":["Sepatu"]}'),
  'tolak','Foto lama diuji ulang'),1,'Owner dapat mengubah keputusan dengan payload atribut lama');
select is(hrd_p48_putus_foto(current_setting('p88.bukti_awal')::jsonb,'ok'),2,
  'Owner bisa memutus foto beberapa baris memakai akunnya sendiri');
select throws_ok($$select hrd_p48_putus_foto(current_setting('p88.bukti_awal')::jsonb,'ok')$$,
  'P0001','Bukti sudah berubah atau terkunci. Muat ulang daftar.','Pengiriman ganda tidak membuat putusan kedua');


select is((select jejak->>'peran_pelaku'
  from jsonb_array_elements(hrd_p48_rekap(date_trunc('month',pg_temp.hari()::timestamp)::date,null,'P48-kedua')#>'{orang,0,hari}') hari
  cross join lateral jsonb_array_elements(hari->'jejak') jejak
  where hari->>'tanggal'=pg_temp.hari()::text and jejak->>'peran_pelaku'='owner'),
  'owner','Rincian Rekap membawa peran Owner yang tercatat saat memutus foto');
reset role;
select is((select count(*) from hrd.p48_putusan where jenis='foto' and akun=pg_temp.uid('owner')),3::bigint,
  'Jejak mencatat akun Owner pada putusan tunggal dan dua putusan batch');
select is((select array_agg(array_to_string(d.atribut,',') order by d.dibuat) from hrd.p48_putusan d
  where d.jenis='foto' and d.subjek='P48-kedua'),array['Apron','Apron'],
  'Putusan baru mengabaikan atribut kiriman dan menyimpan jejak atribut sebelumnya');
delete from hrd.p48_putusan where jenis='foto' and subjek='P48-kedua' and akun=pg_temp.uid('owner');
select is((select status from hrd.riwayat_periksa('P48-crew',pg_temp.hari())),'foto_ditolak','Penolakan foto muncul di kontrak Riwayat');
select is((select atribut from hrd.riwayat_periksa('P48-crew',pg_temp.hari())),array[]::text[],'Payload atribut baru tidak menimpa riwayat lama');
select ok((select akun=pg_temp.uid('hrd') and alasan='Alasan foto uji' from hrd.p48_putusan
  where subjek='P48-crew' and jenis='foto'),'Jejak menyimpan akun, waktu, dan alasan');
insert into hrd.pengajuan(nomor,jenis,rincian,pengaju,outlet_id,tanggal,kelompok,alasan,status,banding_ditolak_pada)
select 'P48-BANDING','banding','penolakan_absen','P48-crew','00',pg_temp.hari(),gen_random_uuid(),
  'Banding uji','Disetujui',p.dibuat from hrd.p48_putusan p where p.subjek='P48-crew' and p.jenis='foto';
select is((select status from hrd.riwayat_periksa('P48-crew',pg_temp.hari())),'perlu_dicek',
  'Banding foto tidak mengesahkan temuan lain');
select is((select count(*) from hrd.p48_temuan_periode(date_trunc('month',pg_temp.hari()::timestamp)::date,pg_temp.hari())
  where karyawan='P48-crew' and perlu_dicek),1::bigint,'P54 menerima satu hari meskipun terdapat beberapa sebab');

set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('crew')::text,true);
select ok((select (b->>'perlu_dicek')::boolean and b->>'penolakan' is null from jsonb_array_elements(
    hrd_riwayat_absen(to_char(pg_temp.hari(),'YYYY-MM'))->'baris') b where b->>'tanggal'=pg_temp.hari()::text),
  'Kalender Crew menampilkan Perlu dicek setelah Banding foto berhasil');
select set_config('request.jwt.claim.sub',pg_temp.uid('manager')::text,true);
select throws_ok($$select hrd_p48_putus_hari('[]','sah')$$,'42501','AKSES_DITOLAK','Manager tidak memutus hari');
select set_config('request.jwt.claim.sub',pg_temp.uid('finance')::text,true);
select throws_ok($$select hrd_p48_putus_hari('[]','sah')$$,'42501','AKSES_DITOLAK','Finance tidak memutus hari');
select set_config('request.jwt.claim.sub',pg_temp.uid('owner')::text,true);
select throws_ok($$select hrd_p48_putus_hari(jsonb_build_array(pg_temp.temuan('P48-kedua',array['jam_tidak_wajar'])),'tolak','')$$,
  'P0001','Alasan wajib, 3 sampai 320 karakter.','Owner juga wajib memberi alasan penolakan');
select set_config('request.jwt.claim.sub',pg_temp.uid('hrd')::text,true);
select throws_ok($$select hrd_p48_putus_hari(jsonb_build_array(pg_temp.temuan('P48-kedua',array['jam_tidak_wajar'])),'tolak','')$$,
  'P0001','Alasan wajib, 3 sampai 320 karakter.','Tolak hari membutuhkan alasan');
select set_config('request.jwt.claim.sub',pg_temp.uid('owner')::text,true);
select is(hrd_p48_putus_hari(jsonb_build_array(
  pg_temp.temuan('P48-kedua',array['jam_tidak_wajar']),
  pg_temp.temuan('P48-crew',array['di_luar_jadwal','luar_radius','gps_gagal','jam_tidak_wajar'])
),'sah'),2,'Owner mengesahkan dua hari secara massal');
select throws_ok($$select hrd_p48_putus_hari(jsonb_build_array(pg_temp.temuan('P48-kedua',array['jam_tidak_wajar'])),'sah')$$,
  'P0001','Temuan sudah berubah atau diperiksa. Muat ulang daftar.','Sah ulang tidak mencatat audit ganda');
reset role;
select is((select status from hrd.riwayat_periksa('P48-crew',pg_temp.hari())),'sah','Riwayat menerima kelayakan hari setelah Sah');
select is((select count(*) from hrd.p48_putusan where jenis='hari' and akun=pg_temp.uid('owner')
  and peran_pelaku='owner' and subjek in ('P48-crew','P48-kedua')),2::bigint,
  'Jejak massal mencatat akun dan peran Owner pada dua hari');

select is((select count(*) from hrd.pemberitahuan where penerima=pg_temp.uid('crew')
  and judul='Foto absen ditolak' and teks='Alasan foto uji'
  and alamat='/outlet/riwayat-absen/?bulan='||to_char(pg_temp.hari(),'YYYY-MM')),1::bigint,
  'Pasangan foto ditolak mengirim satu alasan ke akun Crew subjek');
select is((select count(*) from hrd.pemberitahuan where penerima=pg_temp.uid('lain')
  and judul='Foto absen ditolak'),0::bigint,'Crew lain tidak menerima alasan');
select is((select count(*) from hrd.pemberitahuan where judul='Absen ditolak HRD'),0::bigint,
  'Putusan Sah tidak menambah alasan penolakan');

-- Outlet masuk menjadi acuan hari walaupun Outlet induk karyawan berbeda.
update hrd.absen_kejadian set outlet_id='01'
where subjek_id='P48-lain' and tanggal=pg_temp.hari() and jenis='masuk';
set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('hrd')::text,true);
select is((select o->'hari'->0->>'outlet_id'
  from jsonb_array_elements(hrd_p48_rekap(date_trunc('month',pg_temp.hari()::timestamp)::date,'01')->'orang') o
  where o->>'id'='P48-lain'),'01','Filter server mempertahankan Crew yang absen di Outlet lain');
select is((select count(*) from jsonb_array_elements(
    hrd_p48_rekap(date_trunc('month',pg_temp.hari()::timestamp)::date,'01')->'orang') o where o->>'id'='P48-crew'),
  0::bigint,'Filter server menyisihkan Crew dari Outlet lain tanpa absensi terkait');
select is((select h->>'bagian_kosong'
  from jsonb_array_elements(hrd_p48_rekap(date_trunc('month',pg_temp.hari()::timestamp)::date,'00')->'orang') o
  cross join lateral jsonb_array_elements(o->'hari') h
  where o->>'id'='P48-alpa' and h->>'tanggal'=pg_temp.hari()::text),
  'keduanya','Hari terjadwal tanpa absensi maupun pengajuan tetap terhitung sebagai Alpa');

reset role;

-- Jadwal lintas Outlet tetap dihitung sekali. Sakit memakai izin sehari yang sama dengan Rekap.
with versi as (
  insert into hrd.jadwal_outlet_versi(outlet_id,berlaku_mulai,alasan,peran_penyimpan)
  values ('01',pg_temp.hari()+1,'Jadwal lintas Outlet uji','hrd') returning id
)
insert into hrd.jadwal_outlet_anggota(versi_id,posisi,karyawan_id,nama,jabatan,outlet_asal,tampil,pola)
select id,1,'P48-alpa','Crew Uji alpa','Staff','00',true,'1111111' from versi;
insert into hrd.pengajuan(nomor,jenis,rincian,pengaju,outlet_id,tanggal,kelompok,sebab,alasan,status)
values ('P48-SAKIT','izin','tidak_masuk','P48-kosong','00',pg_temp.hari()+1,
  gen_random_uuid(),'sakit','Izin uji','Disetujui');

set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('hrd')::text,true);
with rekap as (
  select o->>'id' id,(h->>'belum_absen')::boolean belum
  from jsonb_array_elements(hrd_p48_rekap(date_trunc('month',(pg_temp.hari()+1)::timestamp)::date,'00')->'orang') o
  cross join lateral jsonb_array_elements(o->'hari') h where h->>'tanggal'=(pg_temp.hari()+1)::text
)
select is((select (w->>'belum')::bigint from jsonb_array_elements(hrd_p48_dashboard()->'outlet') w where w->>'id'='00'),
  (select count(*) from rekap where belum),'Angka Belum absen Dashboard sama dengan daftar tujuan Rekap');
select is((select jsonb_object_agg(o->>'id',o->'hari'->0->'belum_absen') from jsonb_array_elements(
    hrd_p48_rekap(date_trunc('month',(pg_temp.hari()+1)::timestamp)::date,'00')->'orang') o
    where o->>'id' in ('P48-alpa','P48-kosong')),
  '{"P48-alpa":true,"P48-kosong":false}'::jsonb,'Jadwal lintas Outlet dihitung dan Crew sakit dikecualikan');
select is((select (w->>'belum')::integer from jsonb_array_elements(hrd_p48_dashboard()->'outlet') w where w->>'id'='01'),
  0,'Satu Crew tanpa kejadian dihitung hanya di Outlet induknya');
reset role;

-- Data sintetis hanya dibuat di transaksi tes untuk memenuhi kolom wajib registri P51.
insert into hrd.freelance(id,nama,outlet_daftar_id,pelaku_daftar_id,nomor_whatsapp,bank,nomor_rekening,atas_nama)
select pg_temp.bukti('freelance'),'Freelance Uji P48','00','P48-crew',
  concat(0,8,repeat('0',7)),'Uji P48',repeat('0',5),'Subjek Uji';
insert into hrd.freelance_shift(id,freelance_id,outlet_id,masuk,pulang)
values (pg_temp.bukti('freelance-shift'),pg_temp.bukti('freelance'),'00',
  (pg_temp.hari()+time '08:00') at time zone 'Asia/Jakarta',
  (pg_temp.hari()+time '12:00') at time zone 'Asia/Jakarta');
insert into hrd.freelance_absen(id,shift_id,jenis,pelaku_id,akun_pelaku,waktu,diterima_pada,lokasi,foto)
select pg_temp.bukti('freelance-'||b.jenis),s.id,b.jenis,'P48-crew',pg_temp.uid('crew'),
  b.waktu,statement_timestamp(),'dalam_radius',
  pg_temp.uid('crew')||'/freelance/'||pg_temp.bukti('freelance-'||b.jenis)||'.jpg'
from hrd.freelance_shift s
cross join lateral (values ('masuk',s.masuk),('pulang',s.pulang)) b(jenis,waktu)
where s.id=pg_temp.bukti('freelance-shift');

set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('hrd')::text,true);
select is(hrd_p48_putus_foto(jsonb_build_array(pg_temp.foto(pg_temp.bukti('freelance-shift')::text)),'ok'),1,
  'P48 menyimpan OK untuk satu shift Freelance');
select lives_ok($$select hrd_putus_shift_freelance(pg_temp.bukti('freelance-shift'),true,'')$$,
  'P51 dapat menyetujui shift setelah kedua foto dinyatakan OK oleh P48');
select throws_ok($$select hrd_p48_putus_foto(
  jsonb_build_array(pg_temp.foto(pg_temp.bukti('freelance-shift')::text)),'tolak','Uji perubahan putusan')$$,
  'P0001','Bukti sudah berubah atau terkunci. Muat ulang daftar.','Foto shift yang sudah diputuskan tidak dapat diubah');
reset role;
select is((select count(*) from hrd.freelance_absen
  where shift_id=pg_temp.bukti('freelance-shift') and status_foto='ok'
    and diperiksa_oleh=pg_temp.uid('hrd') and diperiksa_pada is not null),2::bigint,
  'Kedua bukti P51 tetap OK dengan akun dan waktu pemeriksaan setelah upaya perubahan');

insert into hrd.absen_kejadian(id,jenis,pelaku_id,subjek_id,outlet_id,tanggal,waktu,diterima_pada,offline,lokasi,foto,perlu_dicek)
select pg_temp.bukti('foto-lama-'||selisih),'masuk','P48-crew','P48-crew','00',pg_temp.hari()+1-selisih,
  ((pg_temp.hari()+1-selisih)+time '08:00') at time zone 'Asia/Jakarta',
  statement_timestamp(),false,'dalam_radius','p48/foto-lama-'||selisih,false
from (values (30),(31),(45)) f(selisih);

set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('hrd')::text,true);
select is(hrd_p48_dashboard()->'foto'->>'sejak',(pg_temp.hari()+1-30)::text,
  'Kartu menghitung foto umur 30 hari dan mengecualikan foto umur 31 serta 45 hari');
select is((hrd_p48_dashboard()->'foto'->>'jumlah')::bigint,(select count(*)
  from jsonb_array_elements(hrd_p48_foto(pg_temp.hari()+1-30,pg_temp.hari()+1)) f
  cross join lateral jsonb_array_elements(f->'bukti') b
  where b->>'status'='belum' and not (f->>'terkunci')::boolean),
  'Kartu menghitung jumlah foto menunggu yang tersedia di rentang maksimum Periksa foto');
select is((select f->>'status' from jsonb_array_elements(hrd_p48_foto(pg_temp.hari()+1-45,pg_temp.hari()+1-45)) f
  where f->>'subjek'='P48-crew'),'belum','Foto umur 45 hari masih bisa dibuka dengan memilih tanggalnya');
reset role;

with periode as (select (date_trunc('month',pg_temp.hari()::timestamp)-interval '2 months')::date awal)
insert into hrd.absen_kejadian(id,jenis,pelaku_id,subjek_id,outlet_id,tanggal,waktu,diterima_pada,offline,lokasi,foto,perlu_dicek)
select pg_temp.bukti('temuan-'||bulan||jenis),jenis,'P48-kedua','P48-kedua','00',b.tanggal,
  (b.tanggal+pukul) at time zone 'Asia/Jakarta',statement_timestamp(),false,lokasi,'p48/temuan-'||bulan||jenis,lokasi='gps_gagal'
from periode cross join (values ('masuk',time '07:00','gps_gagal'),('pulang',time '15:00','dalam_radius')) e(jenis,pukul,lokasi)
cross join lateral (values ('acuan',awal),('berikutnya',(awal+interval '1 month')::date)) b(bulan,tanggal);

with periode as (select (date_trunc('month',pg_temp.hari()::timestamp)-interval '2 months')::date awal)
select is((select array_agg(t.tanggal order by t.tanggal) from periode
  cross join lateral hrd.p48_temuan_periode(awal+14,(awal+interval '1 month')::date) t where t.karyawan='P48-kedua'),
  (select array[awal] from periode),'Temuan P54 mencakup tanggal 1 dan berhenti sebelum bulan berikutnya');

select set_config('p88.bulan_tertutup',
  (date_trunc('month',pg_temp.hari()::timestamp)-interval '2 months')::date::text,true);
select set_config('p88.hari_tunggal', (select jsonb_build_array(jsonb_build_object(
  'subjek','P48-kedua','tanggal',(current_setting('p88.bulan_tertutup')::date+interval '1 month')::date,
  'sebab',h.sebab,'revisi',h.revisi))
  from hrd.p48_hari('P48-kedua',(current_setting('p88.bulan_tertutup')::date+interval '1 month')::date) h)::text,true);
insert into hrd.p54_periode_tutup(bulan,ditutup_oleh,tanda_sumber,snapshot,sumber)
values(current_setting('p88.bulan_tertutup')::date,pg_temp.uid('owner'),'fixture P88','{}','{}');
set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('owner')::text,true);
select throws_ok($$select hrd_p48_putus_hari(jsonb_build_array(jsonb_build_object(
  'subjek','P48-kedua','tanggal',current_setting('p88.bulan_tertutup'))),'sah')$$,
  'P0001','Periode gaji sudah ditutup.','Owner tidak bisa mengubah hari di periode tertutup');
select is(hrd_p48_putus_hari(current_setting('p88.hari_tunggal')::jsonb,'tolak','Bukti uji belum sesuai'),1,
  'Owner menolak satu hari dengan alasan');
reset role;
select is((select akun from hrd.p48_putusan where jenis='hari' and subjek='P48-kedua' and putusan='tolak'),
  pg_temp.uid('owner'),'Putusan tunggal juga menyimpan akun Owner');

select * from finish();
rollback;
