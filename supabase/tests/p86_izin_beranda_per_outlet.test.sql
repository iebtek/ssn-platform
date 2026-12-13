begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

create function pg_temp.hari() returns date language sql stable as $$
  select (statement_timestamp() at time zone 'Asia/Jakarta')::date
$$;

create function pg_temp.uid(peran text) returns uuid language sql immutable as $$
  select md5('uji-p86-izin-'||peran)::uuid
$$;

-- Pakai peran sintetis selama transaksi uji. Tidak membuat akun dengan alamat kontak.
create or replace function public.peran_saya() returns public.peran
language sql stable set search_path='' as $$
  select case auth.uid()
    when md5('uji-p86-izin-owner')::uuid then 'owner'::public.peran
    when md5('uji-p86-izin-crew')::uuid then 'crew'::public.peran
  end
$$;
set local session_replication_role=replica;
insert into auth.users(id) values (pg_temp.uid('owner')),(pg_temp.uid('crew'));
set local session_replication_role=origin;

insert into hrd.outlet(id,nama) values ('P86-I-A','Outlet izin uji A'),('P86-I-B','Outlet izin uji B');
insert into hrd.jam_kerja_outlet(outlet_id,berlaku_mulai,jam_masuk,jam_pulang,toleransi_telat_menit,
  batas_pulang_cepat_menit,mode_lembur,nominal_lembur)
select id,pg_temp.hari(),'09:00','17:00',5,30,'per_hari',0 from hrd.outlet where id like 'P86-I-%';

insert into hrd.karyawan(id,nama_lengkap,outlet_id,jabatan,tampil_di_web,akun_id)
values ('P86-I-kosong','Crew Uji Kosong','P86-I-B','Staff',true,pg_temp.uid('crew')),
  ('P86-I-jam-A','Crew Uji Jam A','P86-I-A','Staff',true,null),
  ('P86-I-jam-B','Crew Uji Jam B','P86-I-B','Staff',true,null),
  ('P86-I-lembur-A','Crew Uji Lembur A','P86-I-B','Staff',true,null),
  ('P86-I-lembur-B','Crew Uji Lembur B','P86-I-A','Staff',true,null);

-- Jalur aplikasi menyimpan Outlet asal ketika izin diajukan. Outlet karyawan kemudian berubah.
set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('crew')::text,true);
select lives_ok($$select hrd_m2_ajukan(jsonb_build_object('jenis','izin','rincian','tidak_masuk',
  'sebab','pribadi','alasan','Izin uji pindah Outlet','tanggal',pg_temp.hari()))$$,'Crew dapat mengajukan izin dari Outlet B');
reset role;
update hrd.pengajuan set status='Disetujui' where pengaju='P86-I-kosong';
update hrd.karyawan set outlet_id='P86-I-A' where id='P86-I-kosong';
select is((select outlet_id from hrd.pengajuan where pengaju='P86-I-kosong'),
  'P86-I-B','Pindah Outlet tidak mengubah Outlet izin tersimpan');

with versi as (
  insert into hrd.jadwal_outlet_versi(outlet_id,berlaku_mulai,alasan,peran_penyimpan)
  select id,pg_temp.hari(),'Jadwal uji izin','owner' from hrd.outlet where id like 'P86-I-%'
  returning id,outlet_id
)
insert into hrd.jadwal_outlet_anggota(versi_id,posisi,karyawan_id,nama,jabatan,outlet_asal,tampil,pola)
select v.id,a.posisi,k.id,k.nama_lengkap,k.jabatan,k.outlet_id,true,a.pola
from versi v
join (values ('P86-I-A',1,'P86-I-kosong','1111111'),('P86-I-B',1,'P86-I-kosong','1111111'),
  ('P86-I-A',2,'P86-I-jam-A','1111111'),('P86-I-B',2,'P86-I-jam-B','1111111'),
  ('P86-I-A',3,'P86-I-lembur-A','0000000'),('P86-I-B',3,'P86-I-lembur-B','0000000')
) a(outlet,posisi,karyawan,pola) on a.outlet=v.outlet_id
join hrd.karyawan k on k.id=a.karyawan;

insert into hrd.absen_kejadian(id,jenis,pelaku_id,subjek_id,outlet_id,tanggal,waktu,diterima_pada,offline,lokasi,foto,perlu_dicek)
select gen_random_uuid(),j.jenis,a.karyawan,a.karyawan,a.outlet,pg_temp.hari(),
  (pg_temp.hari()+case when j.jenis='masuk' and a.karyawan like 'P86-I-lembur-%' then time '09:00' else j.jam end)
    at time zone 'Asia/Jakarta',statement_timestamp(),false,'dalam_radius',
  'p86-izin/'||a.karyawan||'-'||j.jenis||'.jpg',false
from (values ('P86-I-jam-A','P86-I-A'),('P86-I-jam-B','P86-I-B'),
  ('P86-I-lembur-A','P86-I-A'),('P86-I-lembur-B','P86-I-B')) a(karyawan,outlet)
cross join (values ('masuk',time '09:12'),('pulang',time '17:00')) j(jenis,jam);

create function pg_temp.izin(nomor text, karyawan text, outlet text, rincian text,
  jam time default null, urutan integer default 0) returns void language sql as $$
  insert into hrd.pengajuan(nomor,jenis,rincian,pengaju,outlet_id,tanggal,kelompok,sebab,masuk,pulang,alasan,status,diperiksa)
  values ('P86-I-'||nomor,'izin',rincian,karyawan,outlet,pg_temp.hari(),gen_random_uuid(),
    case when rincian='tidak_masuk' then 'pribadi' end,jam,case when jam is not null then time '17:00' end,
    'Perizinan uji lintas Outlet','Disetujui',statement_timestamp()+make_interval(secs=>urutan))
$$;

do $$
begin
  perform pg_temp.izin('JAM-LAIN-A','P86-I-jam-A','P86-I-B','masuk_sebagian',time '10:00',60);
  perform pg_temp.izin('JAM-LAIN-B','P86-I-jam-B','P86-I-A','masuk_sebagian',time '10:00',60);
  perform pg_temp.izin('LEMBUR-LAIN-A','P86-I-lembur-A','P86-I-B','lembur');
  perform pg_temp.izin('LEMBUR-LAIN-B','P86-I-lembur-B','P86-I-A','lembur');
end $$;

create function pg_temp.angka(p_outlet text, p_kolom text) returns integer language sql stable as $$
  select (o->>p_kolom)::int
  from jsonb_array_elements(hrd_p86_beranda()->'outlet') o where o->>'id'=p_outlet
$$;
set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('owner')::text,true);
select is(pg_temp.angka('P86-I-A','belum'),1,'Izin Tidak masuk Outlet B tidak menutupi Belum masuk di A sesudah pindah');
select is(pg_temp.angka('P86-I-B','belum'),0,'Izin Tidak masuk tetap berlaku pada jadwal Outlet B');
select is(pg_temp.angka('P86-I-A','telat'),1,'Izin Masuk sebagian dari B tidak menggeser jam masuk A');
select is(pg_temp.angka('P86-I-B','telat'),1,'Izin Masuk sebagian dari A tidak menggeser jam masuk B');
select is(pg_temp.angka('P86-I-A','masuk'),1,'Lembur B tidak mengesahkan absen di A saat jadwal A libur');
select is(pg_temp.angka('P86-I-B','masuk'),1,'Lembur A tidak mengesahkan absen di B saat jadwal B libur');

reset role;
select is((select status from hrd.p48_hari('P86-I-lembur-A',pg_temp.hari())),null::text,
  'Pembaca P48 lama tetap memakai semantik sebelumnya untuk konsumen gaji');
select is((select status from hrd.p48_hari('P86-I-lembur-A',pg_temp.hari(),'P86-I-A')),'perlu_dicek',
  'Pembaca P48 per Outlet tetap menandai absen A ketika lembur hanya di B');
select is((select sebab from hrd.p48_hari('P86-I-lembur-B',pg_temp.hari(),'P86-I-B')),
  array['di_luar_jadwal'],'Pembaca P48 per Outlet menandai alasan yang sama untuk arah sebaliknya');

do $$
begin
  perform pg_temp.izin('TIDAK-MASUK-A','P86-I-kosong','P86-I-A','tidak_masuk');
  perform pg_temp.izin('JAM-A-LAMA','P86-I-jam-A','P86-I-A','masuk_sebagian',time '09:00',1);
  perform pg_temp.izin('JAM-A','P86-I-jam-A','P86-I-A','masuk_sebagian',time '09:10',2);
  perform pg_temp.izin('JAM-B','P86-I-jam-B','P86-I-B','masuk_sebagian',time '09:10',1);
  perform pg_temp.izin('LEMBUR-A','P86-I-lembur-A','P86-I-A','lembur');
  perform pg_temp.izin('LEMBUR-B','P86-I-lembur-B','P86-I-B','lembur');
end $$;
select is((select sebab from hrd.p48_hari('P86-I-lembur-A',pg_temp.hari(),'P86-I-A')),
  '{}'::text[],'Lembur disetujui di Outlet absen menghapus sebab Di luar jadwal pada pembaca P48 per Outlet');
select ok(not has_function_privilege('authenticated','hrd.p48_hari(text,date,text)','EXECUTE'),
  'Pembaca P48 per Outlet tetap privat');

set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('owner')::text,true);
select is(pg_temp.angka('P86-I-A','belum'),0,'Izin Tidak masuk di A kini menutup Belum masuk A');
select is(pg_temp.angka('P86-I-B','belum'),0,'Izin Tidak masuk di B tetap berlaku meski ada izin A pada tanggal sama');
select is(pg_temp.angka('P86-I-A','telat'),0,'Izin Masuk sebagian terbaru di A berlaku walau izin B diperiksa lebih akhir');
select is(pg_temp.angka('P86-I-B','telat'),0,'Izin Masuk sebagian di B berlaku walau izin A diperiksa lebih akhir');
select is(pg_temp.angka('P86-I-A','masuk'),2,'Lembur yang disetujui di A mengesahkan absen A');
select is(pg_temp.angka('P86-I-B','masuk'),2,'Lembur yang disetujui di B mengesahkan absen B');

reset role;
update hrd.absen_kejadian set lokasi='gps_gagal',perlu_dicek=true
where subjek_id='P86-I-lembur-A' and tanggal=pg_temp.hari() and jenis='pulang';
select is((select sebab from hrd.p48_hari('P86-I-lembur-A',pg_temp.hari(),'P86-I-A')),
  array['gps_gagal'],'Lembur yang sah tetap tidak menghapus temuan lokasi');
insert into hrd.p48_putusan(jenis,sumber,subjek,tanggal,putusan,alasan,akun)
values ('hari','crew','P86-I-lembur-B',pg_temp.hari(),'tolak','Putusan uji HRD',pg_temp.uid('owner'));
select is((select status from hrd.p48_hari('P86-I-lembur-B',pg_temp.hari(),'P86-I-B')),'ditolak_hrd',
  'Pemeriksaan per Outlet mempertahankan putusan HRD');
set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('owner')::text,true);
select is(pg_temp.angka('P86-I-A','masuk'),1,'Temuan lokasi tetap mengecualikan absen dari Masuk sah');
select is(pg_temp.angka('P86-I-B','masuk'),1,'Izin lembur tidak mengesampingkan putusan Tolak');

select * from finish();
rollback;
