begin isolation level repeatable read;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
set local timezone='UTC';
select plan(25);

create function pg_temp.bulan() returns date language sql immutable as $$ select date '2011-01-01' $$;
create function pg_temp.aktor() returns uuid language sql immutable as $$
  select md5('uji-p92'||chr(64)||'example.test')::uuid
$$;

with undangan_uji as (
  insert into public.undangan(alamat,peran) values ('uji-p92'||chr(64)||'example.test','hrd') returning alamat
)
insert into auth.users(id,email,raw_app_meta_data)
select pg_temp.aktor(),alamat,'{"provider":"google"}' from undangan_uji;
insert into hrd.outlet(id,nama) values ('P92-T','Outlet Uji P92');
insert into hrd.karyawan(id,nama_lengkap,outlet_id,jabatan,tampil_di_web,wajib_absen,tanggal_tercatat)
values ('P92-T','Crew Uji P92','P92-T','Staff',true,true,pg_temp.bulan());
insert into hrd.absen_kejadian(id,jenis,pelaku_id,subjek_id,outlet_id,tanggal,waktu,diterima_pada,offline,lokasi,perlu_dicek,foto)
select gen_random_uuid(),jenis,'P92-T','P92-T','P92-T',pg_temp.bulan()+1,
  (pg_temp.bulan()+1+pukul) at time zone 'Asia/Jakarta',statement_timestamp(),false,lokasi,jenis='masuk','p92-uji/'||jenis
from (values ('masuk',time '09:00','gps_gagal'),('pulang',time '17:00','dalam_radius')) j(jenis,pukul,lokasi);

insert into hrd.p54_transfer_resmi(bulan,karyawan_id,tahap,status,pada,nominal)
values (pg_temp.bulan(),'P92-T',2,'dibayar','2011-02-15 08:00+07',20);
insert into hrd.p54_tf1_beku(bulan,karyawan_id,nominal,dibekukan_pada)
values (pg_temp.bulan(),'P92-T',10,'2011-02-05 08:00+07');
-- P58-B: perbandingan dengan main harus mencakup catatan HRD dan pembagian selisih stok.
insert into hrd.p54_penyesuaian(bulan,karyawan_id,bonus,selisih_stok,catatan)
values (pg_temp.bulan(),'P92-T',50,20,'Catatan uji P92');
insert into hrd.p55_pembagian(bulan,outlet_id,jenis,total,manual,revisi)
values (pg_temp.bulan(),'P92-T','selisih_stok',20,'{}',1);
insert into hrd.p54_slip_resmi(bulan,karyawan_id,versi,terbit_pada,isi)
values (pg_temp.bulan(),'P92-T',1,'2011-02-15 09:00+07',
  '{"id":"P92-T","hasil":{"komponen":{"tf1":10,"tf2":20}},"tanggalTf2":"2011-02-15"}');

select ok(has_function_privilege('service_role','public.hrd_p92_baca(date,uuid)','execute')
  and has_function_privilege('service_role','public.hrd_p92_revisi(date,text,jsonb,jsonb)','execute')
  and not has_function_privilege('service_role','hrd.p92_revisi(date,text,jsonb,jsonb)','execute'),
  'Hanya RPC publik untuk layanan server yang diberi hak panggil');
select ok(not has_function_privilege('anon','public.hrd_p92_baca(date,uuid)','execute')
  and not has_function_privilege('authenticated','public.hrd_p92_baca(date,uuid)','execute')
  and not has_function_privilege('anon','public.hrd_p92_revisi(date,text,jsonb,jsonb)','execute')
  and not has_function_privilege('authenticated','public.hrd_p92_revisi(date,text,jsonb,jsonb)','execute')
  and not has_function_privilege('authenticated','public.hrd_p58_revisi(date,text,jsonb)','execute'),
  'Hak baca dan revisi langsung tetap tertutup bagi akun pengguna');
select throws_ok($$select public.hrd_p92_baca(pg_temp.bulan(),gen_random_uuid())$$,
  '42501','AKSES_DITOLAK','Pembungkus tetap memeriksa peran aktor');

set local track_functions='all';
create function pg_temp.panggilan(fungsi text) returns bigint language sql as $$
  select coalesce(sum(calls),0)::bigint from pg_stat_xact_user_functions
  where schemaname='hrd' and funcname=fungsi
$$;

-- Edge memanggil Baca sebagai service_role, bukan sebagai pemilik fungsi. Galat dikembalikan sebagai data
-- agar kegagalan hak akses tampak sebagai tes gagal, bukan transaksi yang batal.
create function pg_temp.baca_service(p_bulan date,p_aktor uuid) returns jsonb language plpgsql as $$
declare
  hasil jsonb;
begin
  set local role service_role;
  hasil := public.hrd_p92_baca(p_bulan,p_aktor);
  reset role;
  return hasil;
exception when others then
  return jsonb_build_object('galat',sqlerrm);
end $$;

select pg_temp.panggilan('p48_sebab') as sebelum \gset
select count(*) as hasil_hari from hrd.p48_hari('P92-T',pg_temp.bulan()+1) \gset
select is(pg_temp.panggilan('p48_sebab')-:sebelum,1::bigint,
  'Satu pemeriksaan hari hanya menghitung sebab satu kali');
select is(:hasil_hari,1,'Pemeriksaan masih menghasilkan baris hari yang sama');

-- Bandingkan kontrak lengkap pada fixture, snapshot, dan zona waktu yang sama.
savepoint fungsi_p92;
\ir fixtures/p92_sumber_main.inc
select public.hrd_p54_sumber(pg_temp.bulan(),pg_temp.aktor()) as sumber_main \gset
rollback to fungsi_p92;

select public.hrd_p54_sumber(pg_temp.bulan(),pg_temp.aktor()) as sumber_p92 \gset
select is(:'sumber_p92'::jsonb,:'sumber_main'::jsonb,
  'JSON Baca termasuk tanda dan overlay identik dengan main e6853424');
select ok(:'sumber_main'::jsonb#>'{sumber,orang}' @>
    '[{"id":"P92-T","penyesuaian":{"catatan":"Catatan uji P92","selisihDibagi":true}}]',
  'Perbandingan main mencakup catatan slip P58-B');
-- Panggilan sebagai service_role harus lebih dulu dari panggilan pemilik mana pun dalam transaksi ini:
-- ekspresi plpgsql yang sudah dibangun oleh pemilik dipakai ulang tanpa memeriksa hak lagi.
select pg_temp.baca_service(pg_temp.bulan(),pg_temp.aktor()) as baca_service \gset
select pg_temp.panggilan('p54_masukan') as sebelum \gset
select public.hrd_p92_baca(pg_temp.bulan(),pg_temp.aktor()) as baca \gset
select is(:'baca_service'::jsonb->>'galat',null,'Baca dapat dipanggil sebagai service_role seperti dari Edge');
select is(:'baca_service'::jsonb->'data',:'baca'::jsonb->'data','Baca sebagai service_role mengembalikan data identik');
select ok(:'baca_service'::jsonb#>>'{validasi,penulisan}' is not null,'Baca sebagai service_role membawa penghitung penulisan');
select is(current_user::text,'postgres','Peran kembali ke pemilik sesudah Baca sebagai service_role');
select is(:'baca'::jsonb->'data',:'sumber_main'::jsonb,
  'Pembungkus Baca baru menjaga kontrak lengkap main');
select is(:'baca'::jsonb#>>'{data,sumber,temuan,perluDicek}','1','Temuan GPS tetap dihitung');
select ok(:'baca'::jsonb#>>'{validasi,snapshot}' is not null,'Periode terbuka dengan slip membawa konteks revisi');
select is(public.hrd_p92_revisi(pg_temp.bulan(),:'baca'::jsonb#>>'{data,tanda}',
    '{"P92-T":{"id":"P92-T","hasil":{"komponen":{"tf1":10,"tf2":30}}}}',:'baca'::jsonb->'validasi')
    #>>'{P92-T,versi}','2','Perubahan slip yang sah tetap diterbitkan');
select is(pg_temp.panggilan('p54_masukan')-:sebelum,1::bigint,
  'Baca dengan revisi slip menggunakan sumber satu kali saat snapshot masih sama');

-- Konteks asli dari Baca, lalu penulisan di transaksi yang sama. Pada REPEATABLE READ snapshot
-- tidak berubah oleh penulisan sendiri, jadi snapshot saja tidak cukup untuk menolak slip usang.
select public.hrd_p92_baca(pg_temp.bulan(),pg_temp.aktor()) as baca_bonus \gset
update hrd.p54_penyesuaian set bonus=100 where bulan=pg_temp.bulan() and karyawan_id='P92-T';
select is(:'baca_bonus'::jsonb#>>'{validasi,snapshot}',pg_current_snapshot()::text,
  'Penulisan sendiri tidak mengubah snapshot REPEATABLE READ');
select pg_temp.panggilan('p54_masukan') as sebelum \gset
select is(public.hrd_p92_revisi(pg_temp.bulan(),:'baca_bonus'::jsonb#>>'{data,tanda}',
    '{"P92-T":{"id":"P92-T","hasil":{"komponen":{"tf1":10,"tf2":40}}}}',
    :'baca_bonus'::jsonb->'validasi'),null::jsonb,
  'Penulisan sendiri sesudah Baca menolak tanda usang walau snapshot sama');
select is(pg_temp.panggilan('p54_masukan')-:sebelum,1::bigint,'Penulisan sendiri memicu satu pemeriksaan ulang');
select is((select max(versi) from hrd.p54_slip_resmi where karyawan_id='P92-T'),2,'Tanda usang tidak menulis slip');

-- Simulasikan penolakan yang mulai berlaku di antara kedua RPC pada snapshot yang sama. Insert di transaksi
-- ini menaikkan penghitung penulisan, yang sendiri sudah cukup untuk menolak. Agar yang diuji hanya klausa
-- waktu efektif, penghitung penulisan sengaja disamakan dan waktu baca diturunkan dari waktu putusan.
select public.hrd_p92_baca(pg_temp.bulan(),pg_temp.aktor()) as sebelum_penolakan \gset
insert into hrd.p48_putusan(jenis,sumber,subjek,tanggal,putusan,alasan,akun,dibuat)
values ('hari','crew','P92-T',pg_temp.bulan()+1,'tolak','Fixture P92',pg_temp.aktor(),clock_timestamp());
select jsonb_set(jsonb_set(:'sebelum_penolakan'::jsonb->'validasi','{penulisan}',to_jsonb(hrd.p92_penulisan_sendiri())),
  '{waktu}',to_jsonb((select d.dibuat-interval '1 second' from hrd.p48_putusan d where d.subjek='P92-T'))) as validasi_penolakan \gset
select ok(:'validasi_penolakan'::jsonb->>'penulisan'=hrd.p92_penulisan_sendiri()
    and :'validasi_penolakan'::jsonb->>'snapshot'=pg_current_snapshot()::text
    and (:'validasi_penolakan'::jsonb->>'waktu')::timestamptz<(select d.dibuat from hrd.p48_putusan d where d.subjek='P92-T'),
  'Snapshot dan penghitung penulisan sama; hanya waktu putusan lebih baru dari waktu baca');
select pg_temp.panggilan('p54_masukan') as sebelum \gset
select is(public.hrd_p92_revisi(pg_temp.bulan(),:'sebelum_penolakan'::jsonb#>>'{data,tanda}','{}',
    :'validasi_penolakan'::jsonb),
  null::jsonb,'Penolakan yang mulai berlaku menolak tanda lama walau snapshot sama');
select is(pg_temp.panggilan('p54_masukan')-:sebelum,1::bigint,'Perubahan waktu efektif memicu pemeriksaan ulang');
delete from hrd.p48_putusan where subjek='P92-T';

insert into hrd.p54_periode_tutup(bulan,ditutup_oleh,tanda_sumber,snapshot,sumber)
values (pg_temp.bulan(),pg_temp.aktor(),'arsip-uji','{"temuan":{},"orang":[]}','{}');
select pg_temp.panggilan('p54_masukan') as sebelum \gset
select public.hrd_p92_baca(pg_temp.bulan(),pg_temp.aktor()) as arsip \gset
select ok(:'arsip'::jsonb->'validasi'='null'::jsonb and :'arsip'::jsonb#>>'{data,snapshot,temuan,perluDicek}'='1',
  'Arsip membaca peringatan dan melewati persiapan revisi');
select is(pg_temp.panggilan('p54_masukan')-:sebelum,0::bigint,'Baca tertutup tidak memanggil sumber gaji');

select * from finish();
rollback;
