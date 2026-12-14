begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(32);

create function pg_temp.uid(p text) returns uuid language sql immutable as $$
  select md5('p54-'||p||chr(64)||'example.test')::uuid
$$;
create function pg_temp.bulan() returns date language sql stable as $$
  select (date_trunc('month',now() at time zone 'Asia/Jakarta')
    - case when extract(day from now() at time zone 'Asia/Jakarta')<3 then interval '2 months' else interval '1 month' end)::date
$$;
with akun as (
  insert into public.undangan(alamat,peran)
  select 'p54-'||peran||chr(64)||'example.test',peran::public.peran
  from (values ('crew'),('owner'),('manager'),('hrd'),('finance')) a(peran)
  returning alamat
)
insert into auth.users(id,email,raw_app_meta_data)
select md5(alamat)::uuid,alamat,'{"provider":"google"}' from akun;

insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web,wajib_absen,tanggal_tercatat)
values ('P54-uji',pg_temp.uid('crew'),'01','Crew Uji P54','Staff',true,true,pg_temp.bulan()-30),
  ('P54-idle',null,'01','Crew Uji Tanpa Absen','Staff',true,true,pg_temp.bulan()-30),
  ('P54-malam',null,'01','Crew Uji Malam','Staff',true,true,pg_temp.bulan()-30),
  ('P54-transfer',null,'01','Crew Uji Transfer','Staff',false,true,pg_temp.bulan()-30),
  ('P54-izin',null,'01','Crew Uji P54 Nonwajib','Staff',true,false,pg_temp.bulan()-30);

insert into hrd.absen_kejadian(id,jenis,pelaku_id,subjek_id,outlet_id,tanggal,waktu,diterima_pada,offline,lokasi,perlu_dicek,foto)
select gen_random_uuid(),jenis,'P54-uji','P54-uji','01',tanggal,
  (tanggal+pukul) at time zone 'Asia/Jakarta',now(),false,lokasi,lokasi='luar_radius',pg_temp.uid('crew')||'/'||gen_random_uuid()||'.jpg'
from (values
  ('masuk',pg_temp.bulan()+1,time '10:00','luar_radius'),('pulang',pg_temp.bulan()+1,time '20:00','dalam_radius'),
  ('masuk',(pg_temp.bulan()+interval '1 month')::date,time '10:00','dalam_radius')
) a(jenis,tanggal,pukul,lokasi);

insert into hrd.p48_putusan(jenis,sumber,subjek,tanggal,putusan,atribut,bukti,akun)
select 'foto','crew','P54-uji',pg_temp.bulan()+1,'ok',array['Topi'],array_agg(id),pg_temp.uid('hrd')
from hrd.absen_kejadian where subjek_id='P54-uji' and tanggal=pg_temp.bulan()+1;

insert into hrd.pengajuan(nomor,jenis,rincian,pengaju,outlet_id,tanggal,kelompok,alasan)
values ('P54-PENGAJUAN','izin','tidak_masuk','P54-uji','01',pg_temp.bulan()+2,gen_random_uuid(),'Izin uji');
select is((select h->>'atribut' from jsonb_array_elements(hrd.p54_masukan(pg_temp.bulan())->'orang') o
  cross join lateral jsonb_array_elements(o->'hari') h
  where o->>'id'='P54-uji' and h->>'tanggal'=(pg_temp.bulan()+1)::text), '[]',
  'Periode terbuka mengabaikan atribut lama dalam sumber hitung');


insert into hrd.absen_kejadian(id,jenis,pelaku_id,subjek_id,outlet_id,tanggal,waktu,diterima_pada,offline,lokasi,perlu_dicek,foto)
select gen_random_uuid(),jenis,'P54-malam','P54-malam','01',pg_temp.bulan()+3,
  ((pg_temp.bulan()+hari)+pukul) at time zone 'Asia/Jakarta',now(),false,'dalam_radius',false,pg_temp.uid('hrd')||'/'||gen_random_uuid()||'.jpg'
from (values ('masuk',3,time '20:00'),('pulang',4,time '06:00')) a(jenis,hari,pukul);
insert into hrd.p48_putusan(jenis,sumber,subjek,tanggal,putusan,akun)
values ('hari','crew','P54-malam',pg_temp.bulan()+3,'sah',pg_temp.uid('hrd'));
select ok(exists(select from jsonb_array_elements(hrd.p54_masukan(pg_temp.bulan())->'orang') o
  cross join lateral jsonb_array_elements(o->'hari') h
  where o->>'id'='P54-malam' and (h->>'durasi')::numeric=600 and h->>'perlu_dicek'='false'),
  'Sumber P54 membawa durasi malam 600 menit setelah hari disahkan');

select throws_ok($$select hrd.p54_jaga_tenggat_tutup(pg_temp.bulan(),hrd.batas_banding(pg_temp.bulan())-interval '1 microsecond')$$,
  'P0001','Periode hanya bisa ditutup setelah batas banding berakhir.','Tolak penutupan tepat sebelum batas WIB');
select lives_ok($$select hrd.p54_jaga_tenggat_tutup(pg_temp.bulan(),hrd.batas_banding(pg_temp.bulan()))$$,
  'Terima penutupan tepat pukul 00.00 WIB tanggal 3');

insert into hrd.p54_tf1_beku(bulan,karyawan_id,nominal) values (pg_temp.bulan(),'P54-transfer',12000);
select ok(exists(select from jsonb_array_elements(hrd.p54_masukan(pg_temp.bulan())->'orang') o where o->>'id'='P54-transfer'),
  'Crew tersembunyi tanpa absen tetap masuk sumber saat TF 1 beku');
select ok(exists(select from jsonb_array_elements(hrd.p54_masukan(pg_temp.bulan())->'orang') o
  where o->>'id'='P54-uji' and o->>'absen_lebih_baru'='true'),'Masuk bulan berikutnya tetap melindungi Crew tanpa pulang');

select throws_ok($$select hrd_p54_sumber(pg_temp.bulan(),pg_temp.uid('crew'))$$,'42501','AKSES_DITOLAK','Crew ditolak');
select ok(hrd_p54_sumber(pg_temp.bulan(),pg_temp.uid('finance')) ? 'sumber','Finance boleh memakai layanan baca');
select throws_ok($$select hrd_p54_tutup(pg_temp.bulan(),pg_temp.uid('finance'),'salah','{}')$$,
  '42501','AKSES_DITOLAK','Finance tidak menutup periode');
select throws_ok($$select hrd_p54_tutup(pg_temp.bulan(),pg_temp.uid('owner'),'salah',jsonb_build_object(
  'bulan',pg_temp.bulan(),'orang','[]'::jsonb,'tidakTampil','[]'::jsonb,'temuan','{}'::jsonb))$$,
  'P0001','Sumber periode berubah. Buka ulang peringatan sebelum menutup.','Sumber berubah menolak penutupan');
select is((hrd_p54_sumber(pg_temp.bulan(),pg_temp.uid('hrd'))#>>'{sumber,temuan,perluDicek}')::integer,1,
  'P48 melaporkan absen tertunda');
select ok(has_function_privilege('service_role','public.hrd_p54_tutup(date,uuid,text,jsonb)','EXECUTE')
  and not has_function_privilege('anon','public.hrd_p54_tutup(date,uuid,text,jsonb)','EXECUTE')
  and not has_function_privilege('authenticated','public.hrd_p54_tutup(date,uuid,text,jsonb)','EXECUTE')
  and not has_function_privilege('authenticated','public.hrd_p54_sumber(date,uuid)','EXECUTE')
  and not has_table_privilege('authenticated','hrd.p54_periode_tutup','SELECT'),'Jalur langsung tertutup bagi pengguna');

-- Pengukuran berbasis jumlah panggilan stabil pada runner dengan kecepatan berbeda.
set local track_functions='all';
create function pg_temp.jumlah_baca_sumber() returns bigint language sql as $$
  select coalesce((select calls from pg_stat_xact_user_functions
    where schemaname='hrd' and funcname='p54_masukan'),0)
$$;
select hrd.p57_tanda_gaji(date '2014-01-01') as tanda_kosong \gset
select pg_temp.jumlah_baca_sumber() as baca_awal \gset
select lives_ok(format(
  'select hrd_p54_tutup(date %L,pg_temp.uid(%L),%L,%L::jsonb)',
  '2014-01-01','owner',:'tanda_kosong',
  '{"bulan":"2014-01-01","orang":[],"tidakTampil":[],"temuan":{},"revisiSlip":{}}'),
  'Edge P88 dapat menutup periode tanpa slip');
select is(pg_temp.jumlah_baca_sumber()-:baca_awal,1::bigint,
  'Penutupan dengan payload revisi kosong menghitung sumber sekali');
reset track_functions;

insert into hrd.p54_transfer_resmi(bulan,karyawan_id,tahap,status,sebab)
values (pg_temp.bulan(),'P54-uji',2,'menunggu','Perlu diperiksa');
select lives_ok($$select hrd_p54_tutup(pg_temp.bulan(),pg_temp.uid('manager'),
    hrd_p54_sumber(pg_temp.bulan(),pg_temp.uid('hrd'))->>'tanda',
    jsonb_build_object('bulan',pg_temp.bulan(),'orang','[{"id":"P54-uji","hasil":{"komponen":{"tf2":1250}},"nominalHitung":{"tf1":500,"tf2":1250,"total":1750}},{"id":"P54-transfer","hasil":null,"riwayatTransfer":true,"nominalHitung":{"tf1":12000,"tf2":null,"total":null}}]'::jsonb,
      'tidakTampil','["P54-idle","P54-uji"]'::jsonb,'temuan','{"perluDicek":1}'::jsonb))$$,
  'Pemanggil lama tetap bisa menutup tanpa slip beratribut');
select is(hrd_p54_tutup(pg_temp.bulan(),pg_temp.uid('owner'),'salah','{}'),
  (select ditutup_pada from hrd.p54_periode_tutup where bulan=pg_temp.bulan()),'Tutup ulang memakai waktu yang sama');
select ok(hrd.riwayat_periode_tertutup(pg_temp.bulan()),'Banding dan P48 membaca periode terkunci');
update hrd.p54_periode_tutup set snapshot=jsonb_set(snapshot,'{bug39_arsip}', '{"dendaAtribut":5200}'::jsonb)
where bulan=pg_temp.bulan();
select is(hrd_p54_sumber(pg_temp.bulan(),pg_temp.uid('finance'))#>>'{snapshot,bug39_arsip,dendaAtribut}',
  '5200','Snapshot periode tertutup mempertahankan nilai atribut lama');

select throws_ok($$update hrd.absen_kejadian set lokasi='dalam_radius' where subjek_id='P54-uji' and tanggal=pg_temp.bulan()+1$$,
  'P0001','Periode gaji sudah ditutup.','Tidak bisa menyunting absensi bulan lalu');
select throws_ok($$update hrd.pengajuan set status='Disetujui' where nomor='P54-PENGAJUAN'$$,
  'P0001','Periode gaji sudah ditutup.','Tidak bisa memverifikasi pengajuan bulan lalu');
select throws_ok($$insert into hrd.p54_penyesuaian(bulan,karyawan_id,bonus) values(pg_temp.bulan(),'P54-uji',500)$$,
  'P0001','Periode gaji sudah ditutup.','P55 tidak bisa menyunting bulan lalu');
select is((select count(*) from hrd.absen_kejadian where subjek_id='P54-uji' and tanggal>=pg_temp.bulan()+interval '1 month'),
  1::bigint,'Absen bulan berikutnya tetap tersimpan');
select throws_ok($$update hrd.p54_transfer_resmi set status='dibayar',pada=statement_timestamp()
  where karyawan_id='P54-uji' and tahap=2$$, '23514', null, 'Gagal mengubah status ke dibayar tanpa nominal resmi');
select throws_ok($$insert into hrd.p54_transfer_resmi(bulan,karyawan_id,tahap,status,pada)
  values (pg_temp.bulan(),'P54-transfer',1,'dibayar',statement_timestamp())$$,
  '23514', null, 'Gagal langsung membuat catatan dibayar tanpa nominal resmi');

update hrd.p54_transfer_resmi set status='dibayar',pada=statement_timestamp(),nominal=1550 where karyawan_id='P54-uji';
select ok(not (select tampil_di_web from hrd.karyawan where id='P54-idle')
  and (select tampil_di_web from hrd.karyawan where id='P54-izin')
  and (hrd_p54_sumber(pg_temp.bulan(),pg_temp.uid('finance'))#>>'{snapshot,orang,0,nominalHitung,tf2}')::integer=1250
  and hrd_p54_sumber(pg_temp.bulan(),pg_temp.uid('finance'))#>>'{overlay,bayar,0,status}'='dibayar',
  'Pembayaran resmi dapat diperbarui sesudah tutup, snapshot dan cakupan yang disembunyikan tetap sama');

select ok((select tampil_di_web from hrd.karyawan where id='P54-uji')
  and not (hrd_p54_sumber(pg_temp.bulan(),pg_temp.uid('finance'))#>'{snapshot,tidakTampil}' ? 'P54-uji'),
  'Penutupan melindungi Crew dan memperbaiki daftar di snapshot');
select is((hrd_p54_sumber(pg_temp.bulan(),pg_temp.uid('finance'))#>>'{snapshot,orang,1,nominalHitung,tf1}')::integer,12000,
  'Riwayat menyimpan nominal TF 1 beku tanpa nominal rekaan');

select is((hrd_p54_sumber(pg_temp.bulan(),pg_temp.uid('finance'))#>>'{overlay,bayar,0,nominal}')::integer,1550,
  'Nominal pembayaran TF 2 resmi tersedia di overlay setelah penutupan');

insert into hrd.p54_slip_resmi(bulan,karyawan_id,versi,terbit_pada,isi)
values (pg_temp.bulan(),'P54-uji',1,statement_timestamp(),'{"nominalTercatat":{"tf1":500,"tf2":1550,"total":2050}}');

insert into hrd.p54_transfer_resmi(bulan,karyawan_id,tahap,status,pada,nominal)
values (pg_temp.bulan(),'P54-transfer',2,'dibayar',statement_timestamp(),2400);
select ok(not exists(select from hrd.absen_kejadian where subjek_id='P54-transfer')
  and exists (select from jsonb_array_elements(hrd_p54_sumber(pg_temp.bulan(),pg_temp.uid('finance'))#>'{overlay,bayar}') b
    where b->>'karyawan_id'='P54-transfer' and b->>'status'='dibayar' and (b->>'nominal')::integer=2400),
  'Pembayaran resmi baru tersedia setelah tutup bagi penerima tanpa absen sah');

select is(hrd_p54_sumber(pg_temp.bulan(),pg_temp.uid('finance'))#>'{snapshot,orang,1,nominalHitung}',
  '{"tf1":12000,"tf2":null,"total":null}'::jsonb,'Pembayaran setelah tutup tidak menambah angka hitung di snapshot');
select is(hrd_p54_sumber(pg_temp.bulan(),pg_temp.uid('finance'))#>'{overlay,slip,P54-uji,isi}',
  '{"nominalTercatat":{"tf1":500,"tf2":1550,"total":2050}}'::jsonb,'Slip yang sudah terbit tetap utuh saat overlay bertambah');
select is(hrd_p54_sumber(pg_temp.bulan(),pg_temp.uid('finance'))#>>'{overlay,slip,P54-uji,versi}',
  '1','Menambah pembayaran resmi tidak menerbitkan slip baru');

select * from finish();
rollback;
