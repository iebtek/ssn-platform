begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(14);

create function pg_temp.uid(p text) returns uuid language sql immutable as $$
  select md5('p54-'||p||chr(64)||'example.test')::uuid
$$;
create function pg_temp.bulan() returns date language sql stable as $$
  select (date_trunc('month',now() at time zone 'Asia/Jakarta')-interval '1 month')::date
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
  ('P54-izin',null,'01','Crew Uji P54 Nonwajib','Staff',true,false,pg_temp.bulan()-30);

insert into hrd.absen_kejadian(id,jenis,pelaku_id,subjek_id,outlet_id,tanggal,waktu,diterima_pada,offline,lokasi,perlu_dicek,foto)
select gen_random_uuid(),jenis,'P54-uji','P54-uji','01',tanggal,
  (tanggal+pukul) at time zone 'Asia/Jakarta',now(),false,lokasi,lokasi='luar_radius',pg_temp.uid('crew')||'/'||gen_random_uuid()||'.jpg'
from (values
  ('masuk',pg_temp.bulan()+1,time '10:00','luar_radius'),('pulang',pg_temp.bulan()+1,time '20:00','dalam_radius'),
  ('masuk',(pg_temp.bulan()+interval '1 month')::date,time '10:00','dalam_radius')
) a(jenis,tanggal,pukul,lokasi);

insert into hrd.pengajuan(nomor,jenis,rincian,pengaju,outlet_id,tanggal,kelompok,alasan)
values ('P54-PENGAJUAN','izin','tidak_masuk','P54-uji','01',pg_temp.bulan()+2,gen_random_uuid(),'Izin uji');

select throws_ok($$select hrd_p54_sumber(pg_temp.bulan(),pg_temp.uid('crew'))$$,'42501','AKSES_DITOLAK','Crew ditolak');
select ok(hrd_p54_sumber(pg_temp.bulan(),pg_temp.uid('finance')) ? 'sumber','Finance boleh memakai layanan baca');
select throws_ok($$select hrd_p54_tutup(pg_temp.bulan(),pg_temp.uid('finance'),'salah','{}')$$,
  '42501','AKSES_DITOLAK','Finance tidak menutup periode');
select throws_ok($$select hrd_p54_tutup(pg_temp.bulan(),pg_temp.uid('owner'),'salah','{}')$$,
  'P0001','Sumber periode berubah. Buka ulang peringatan sebelum menutup.','Sumber berubah menolak penutupan');
select is((hrd_p54_sumber(pg_temp.bulan(),pg_temp.uid('hrd'))#>>'{sumber,temuan,perluDicek}')::integer,1,
  'P48 melaporkan absen tertunda');
select ok(not has_function_privilege('authenticated','public.hrd_p54_tutup(date,uuid,text,jsonb)','EXECUTE')
  and not has_function_privilege('authenticated','public.hrd_p54_sumber(date,uuid)','EXECUTE')
  and not has_table_privilege('authenticated','hrd.p54_periode_tutup','SELECT'),'Jalur langsung tertutup bagi pengguna');

insert into hrd.p54_transfer_resmi(bulan,karyawan_id,tahap,status,sebab)
values (pg_temp.bulan(),'P54-uji',2,'menunggu','Perlu diperiksa');
select lives_ok($$select hrd_p54_tutup(pg_temp.bulan(),pg_temp.uid('manager'),
    hrd_p54_sumber(pg_temp.bulan(),pg_temp.uid('hrd'))->>'tanda',
    jsonb_build_object('bulan',pg_temp.bulan(),'orang','[{"id":"P54-uji","hasil":{"komponen":{"tf2":1250}}}]'::jsonb,
      'tidakTampil','["P54-idle"]'::jsonb,'temuan','{"perluDicek":1}'::jsonb))$$,
  'Manager boleh menutup dengan absen dan transfer tertunda');
select is(hrd_p54_tutup(pg_temp.bulan(),pg_temp.uid('owner'),'salah','{}'),
  (select ditutup_pada from hrd.p54_periode_tutup where bulan=pg_temp.bulan()),'Tutup ulang memakai waktu yang sama');
select ok(hrd.riwayat_periode_tertutup(pg_temp.bulan()),'Banding dan P48 membaca periode terkunci');
select throws_ok($$update hrd.absen_kejadian set lokasi='dalam_radius' where subjek_id='P54-uji' and tanggal=pg_temp.bulan()+1$$,
  'P0001','Periode gaji sudah ditutup.','Tidak bisa menyunting absensi bulan lalu');
select throws_ok($$update hrd.pengajuan set status='Disetujui' where nomor='P54-PENGAJUAN'$$,
  'P0001','Periode gaji sudah ditutup.','Tidak bisa memverifikasi pengajuan bulan lalu');
select throws_ok($$insert into hrd.p54_penyesuaian(bulan,karyawan_id,bonus) values(pg_temp.bulan(),'P54-uji',500)$$,
  'P0001','Periode gaji sudah ditutup.','P55 tidak bisa menyunting bulan lalu');
select is((select count(*) from hrd.absen_kejadian where subjek_id='P54-uji' and tanggal>=pg_temp.bulan()+interval '1 month'),
  1::bigint,'Absen bulan berikutnya tetap tersimpan');
update hrd.p54_transfer_resmi set status='dibayar',pada=statement_timestamp() where karyawan_id='P54-uji';
select ok(not (select tampil_di_web from hrd.karyawan where id='P54-idle')
  and (select tampil_di_web from hrd.karyawan where id='P54-izin')
  and (hrd_p54_sumber(pg_temp.bulan(),pg_temp.uid('finance'))#>>'{snapshot,orang,0,hasil,komponen,tf2}')::integer=1250
  and hrd_p54_sumber(pg_temp.bulan(),pg_temp.uid('finance'))#>>'{overlay,bayar,0,status}'='dibayar',
  'Pembayaran resmi dapat diperbarui sesudah tutup, snapshot dan cakupan yang disembunyikan tetap sama');

select * from finish();
rollback;
