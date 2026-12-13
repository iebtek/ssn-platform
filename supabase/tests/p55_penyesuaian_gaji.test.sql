begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(40);

create function pg_temp.uid(p text) returns uuid language sql immutable as $$
  select md5('p55-'||p||chr(64)||'example.test')::uuid
$$;
create function pg_temp.bulan() returns date language sql stable as $$
  select (date_trunc('month',now() at time zone 'Asia/Jakarta')-interval '1 month')::date
$$;
create function pg_temp.isian(p_revisi integer,p_bonus numeric default 50,p_catatan text default 'Catatan uji')
returns jsonb language sql immutable as $$
  select jsonb_build_object('revisi',p_revisi,'reward_checkpoint',100,'selisih_stok',20,
    'bonus',p_bonus,'potongan_lain',7,'catatan',p_catatan)
$$;
with akun as (
  insert into public.undangan(alamat,peran)
  select 'p55-'||peran||chr(64)||'example.test',peran::public.peran
  from (values ('crew'),('owner'),('manager'),('hrd'),('finance')) a(peran)
  returning alamat
)
insert into auth.users(id,email,raw_app_meta_data)
select md5(alamat)::uuid,alamat,'{"provider":"google"}' from akun;
insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,wajib_absen,tanggal_tercatat)
values ('P55-A','01','Crew Uji A','Staff',true,false,pg_temp.bulan()-30),
  ('P55-B','01','Crew Uji B','Staff',true,false,pg_temp.bulan()-30);
insert into hrd.gaji_tarif_umum(berlaku_mulai,outlet,ck)
values(pg_temp.bulan(),
  '{"tarif_jam":4000,"transport_harian":4000,"uang_makan_harian":10000,"lembur_harian":10000,"tunjangan_spv":250000,"tunjangan_wakil_spv":150000,"denda_atribut":5000}',
  '{"tarif_jam":5000,"transport_harian":7500,"lembur_jam":6500}');
insert into hrd.berkah_bulan(bulan) values(pg_temp.bulan());
insert into hrd.berkah_outlet(bulan,outlet_id,dapat,bonus,aplikasi)
  values(pg_temp.bulan(),'01',true,true,'GoFood');
insert into hrd.p54_tf1_beku(bulan,karyawan_id,nominal) values(pg_temp.bulan(),'P55-A',12000);

select ok(not has_table_privilege('authenticated','hrd.p54_penyesuaian','INSERT')
  and not has_table_privilege('authenticated','hrd.p55_riwayat_penyesuaian','SELECT')
  and not has_function_privilege('anon','public.hrd_p55_baca(date)','EXECUTE'),'Tabel privat dan anon tak dapat membuka RPC');
set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('crew')::text,true);
select throws_ok($$select hrd_p55_baca(pg_temp.bulan())$$,'42501','AKSES_DITOLAK','Crew tidak boleh membaca');
select set_config('request.jwt.claim.sub',pg_temp.uid('finance')::text,true);
select throws_ok($$select hrd_p55_simpan(pg_temp.bulan(),jsonb_build_object('P55-A',pg_temp.isian(0)))$$,
  '42501','AKSES_DITOLAK','Finance tidak boleh menulis');
select set_config('request.jwt.claim.sub',pg_temp.uid('owner')::text,true);
select is(hrd_p55_baca(pg_temp.bulan())->'nilai','{}'::jsonb,'Owner dapat membaca');
select throws_ok($$select hrd_p55_simpan(pg_temp.bulan(),jsonb_build_object('P55-A',pg_temp.isian(0)))$$,
  '42501','AKSES_DITOLAK','Owner hanya baca');
select set_config('request.jwt.claim.sub',pg_temp.uid('hrd')::text,true);

select throws_ok($$select hrd_p55_simpan(pg_temp.bulan(),jsonb_build_object(
  'P55-A',pg_temp.isian(0),'P55-B',pg_temp.isian(0,0,chr(9))))$$,
  'P0001','Catatan wajib bila Bonus atau Potongan lain diisi.','Tolak catatan kosong di baris kedua');
select is(hrd_p55_baca(pg_temp.bulan())->'nilai','{}'::jsonb,'Seluruh batch dibatalkan');
select throws_ok($$select hrd_p55_simpan(pg_temp.bulan(),jsonb_build_object('P55-A',pg_temp.isian(0,0.5)))$$,
  'P0001','Nominal harus rupiah utuh antara 0 dan 999.999.999.999.','Tolak pecahan rupiah');
select throws_ok($$select hrd_p55_simpan(pg_temp.bulan(),jsonb_build_object('P55-tidak-ada',pg_temp.isian(0)))$$,
  'P0001','Karyawan tidak tercatat untuk periode ini.','Tolak karyawan di luar sumber periode');
select is(hrd_p55_simpan(pg_temp.bulan(),jsonb_build_object('P55-A',pg_temp.isian(0)))#>>'{nilai,P55-A,revisi}','1','HRD simpan rangkaian lengkap');
select is(hrd_p55_simpan(pg_temp.bulan(),jsonb_build_object('P55-A',pg_temp.isian(0)))#>>'{nilai,P55-A,revisi}','1','Kirim ulang identik aman');
select throws_ok($$select hrd_p55_simpan(pg_temp.bulan(),jsonb_build_object('P55-A',pg_temp.isian(0,9)))$$,
  'P0001','Penyesuaian sudah berubah. Muat ulang sebelum menyimpan.','Draf lama tidak menimpa edit tersimpan');
reset role;

select is((select o->'penyesuaian' from jsonb_array_elements(hrd.p54_masukan(pg_temp.bulan())->'orang') o where o->>'id'='P55-A'),
  '{"rewardCheckpoint":100,"selisihStok":20,"bonus":50,"potonganLain":7}'::jsonb,'P54 membaca empat nominal untuk P53');
select is((select nominal from hrd.p54_tf1_beku where bulan=pg_temp.bulan() and karyawan_id='P55-A'),12000::bigint,'TF 1 beku utuh');
select is((select pelaku from hrd.p55_riwayat_penyesuaian where bulan=pg_temp.bulan() and karyawan_id='P55-A'),pg_temp.uid('hrd'),'Audit mencatat pelaku sekali');

update hrd.berkah_outlet set bonus=false where bulan=pg_temp.bulan() and outlet_id='01';
select is((select o#>>'{penyesuaian,rewardCheckpoint}' from jsonb_array_elements(hrd.p54_masukan(pg_temp.bulan())->'orang') o
  where o->>'id'='P55-A'),'0','P54 memakai Reward nol ketika status P56 mati');
select is((select reward_checkpoint from hrd.p54_penyesuaian where bulan=pg_temp.bulan() and karyawan_id='P55-A'),
  100::bigint,'Nilai manual tetap tersimpan');
set local role authenticated;
select is(hrd_p55_baca(pg_temp.bulan())#>>'{checkpoint,01}','false','P55 membaca status P56 untuk Outlet dan bulan yang tepat');
select throws_ok($$select hrd_p55_simpan(pg_temp.bulan(),jsonb_build_object('P55-B',pg_temp.isian(0)))$$,
  'P0001','Bonus checkpoint tidak aktif untuk Outlet dan bulan ini.','Server menolak Reward nonnol pada Outlet dengan status mati');
select is(hrd_p55_simpan(pg_temp.bulan(),jsonb_build_object('P55-A',pg_temp.isian(1,50,'Catatan saat status mati')))#>>'{nilai,P55-A,reward_checkpoint}',
  '100','Mengedit catatan saat Reward mati mempertahankan nilai manual');
reset role;
update hrd.berkah_outlet set bonus=true where bulan=pg_temp.bulan() and outlet_id='01';
select is((select o#>>'{penyesuaian,rewardCheckpoint}' from jsonb_array_elements(hrd.p54_masukan(pg_temp.bulan())->'orang') o
  where o->>'id'='P55-A'),'100','Nilai manual aktif lagi ketika status P56 dinyalakan');
insert into hrd.p54_slip_resmi(bulan,karyawan_id,versi,terbit_pada,isi) values(pg_temp.bulan(),'P55-A',1,clock_timestamp(),'{}');
set local role authenticated;
select hrd_p55_simpan(pg_temp.bulan(),jsonb_build_object('P55-A',pg_temp.isian(2,51)));
select hrd_p55_simpan(pg_temp.bulan(),jsonb_build_object('P55-A',pg_temp.isian(3,51,'Catatan diperbarui')));
reset role;
select is((select array_agg(perlu_revisi_slip order by revisi) from hrd.p55_riwayat_penyesuaian
  where bulan=pg_temp.bulan() and karyawan_id='P55-A'),array[false,false,true,false],'P58 mendapat sinyal hanya saat nominal slip terbit berubah');
select is((select count(*) from hrd.p54_slip_resmi where bulan=pg_temp.bulan() and karyawan_id='P55-A'),1::bigint,'Slip terbit tetap utuh');
update hrd.karyawan set skema_manual='  Dikeluarkan (50%)  ' where id in ('P55-A','P55-B');
set local role authenticated;
select throws_ok($$select hrd_p55_simpan(pg_temp.bulan(),'{"P55-B":{"revisi":0,"reward_checkpoint":10}}')$$,
  'P0001','Karyawan belum berhak mendapat Reward Checkpoint pada periode ini.','Tolak Reward baru bila skema tidak berhak');
select throws_ok($$select hrd_p55_simpan(pg_temp.bulan(),'{"P55-A":{"revisi":4,"reward_checkpoint":0}}')$$,
  'P0001','Karyawan belum berhak mendapat Reward Checkpoint pada periode ini.','Kelayakan berubah tidak boleh menghapus Reward lama');
select is(hrd_p55_simpan(pg_temp.bulan(),'{"P55-A":{"revisi":4,"selisih_stok":2100}}')#>>'{nilai,P55-A,reward_checkpoint}',
  '100','Simpan kolom lain tetap bisa saat kelayakan berubah');
select is(hrd_p55_simpan(pg_temp.bulan(),'{"P55-B":{"revisi":0,"selisih_stok":1000}}',
  '{"selisih_stok/01":{"jenis":"selisih_stok","outlet_id":"01","total":3001,"manual":{"P55-A":2100},"revisi":0}}')
  #>'{pembagian,selisih_stok/01}',
  '{"jenis":"selisih_stok","outlet_id":"01","total":3001,"manual":{"P55-A":2100},"revisi":1}'::jsonb,
  'Simpan rencana dan bagian bersama dalam satu transaksi');
select is(hrd_p55_baca(pg_temp.bulan())#>'{pembagian,selisih_stok/01,manual}','{"P55-A":2100}'::jsonb,
  'Baca ulang mengembalikan edit manual asli');
select throws_ok($$select hrd_p55_simpan(pg_temp.bulan(),'{"P55-B":{"revisi":1,"selisih_stok":3000}}',
  '{"selisih_stok/01":{"jenis":"selisih_stok","outlet_id":"01","total":9000,"manual":{},"revisi":0}}')$$,
  'P0001','Pembagian sudah berubah. Muat ulang sebelum menyimpan.','Draf pembagian basi ditolak');
select is(hrd_p55_baca(pg_temp.bulan())#>>'{nilai,P55-B,selisih_stok}','1000','Konflik rencana membatalkan perubahan nominal');
select throws_ok($$select hrd_p55_simpan(pg_temp.bulan(),'{}',
  '{"selisih_stok/01":{"jenis":"selisih_stok","outlet_id":"01","total":3001,"manual":{"P55-B":1},"revisi":1}}')$$,
  'P0001','Bagian manual harus sesuai dengan nominal karyawan pada Outlet ini.','Bagian manual dan baris harus cocok');
select is(hrd_p55_simpan(pg_temp.bulan(),'{"P55-A":{"revisi":5,"selisih_stok":0}}',
  '{"selisih_stok/01":{"jenis":"selisih_stok","outlet_id":"01","total":3001,"manual":{"P55-A":0},"revisi":1}}')
  #>>'{pembagian,selisih_stok/01,manual,P55-A}','0','Edit manual nol tersimpan eksplisit');
select is(hrd_p55_simpan(pg_temp.bulan(),'{}',
  '{"selisih_stok/02":{"jenis":"selisih_stok","outlet_id":"02","total":500,"manual":{},"revisi":0}}')
  #>>'{pembagian,selisih_stok/01,total}','3001','Simpan Outlet lain tidak menimpa rencana awal');
select is(hrd_p55_simpan(pg_temp.bulan(),'{}',
  '{"selisih_stok/02":{"jenis":"selisih_stok","outlet_id":"02","total":500,"manual":{},"revisi":0}}')
  #>>'{pembagian,selisih_stok/02,revisi}','1','Ulang kiriman rencana identik aman');
select is(hrd_p55_baca((pg_temp.bulan()-interval '1 month')::date)->'pembagian','{}'::jsonb,
  'Rencana tersimpan hanya di bulan yang dituju');
reset role;
select ok(not has_table_privilege('authenticated','hrd.p55_pembagian','SELECT')
  and not has_table_privilege('authenticated','hrd.p55_pembagian','INSERT'),'Rencana memakai akses RPC');
update hrd.karyawan set skema_manual='  Resign Baik-baik  ' where id='P55-B';
set local role authenticated;
select is(hrd_p55_simpan(pg_temp.bulan(),'{"P55-B":{"revisi":1,"reward_checkpoint":10}}')#>>'{nilai,P55-B,reward_checkpoint}',
  '10','Skema Resign baik-baik berhak seperti rumus P53');
reset role;
select is((select nominal from hrd.p54_tf1_beku where bulan=pg_temp.bulan() and karyawan_id='P55-A'),12000::bigint,
  'TF 1 beku tetap utuh setelah perubahan kelayakan');
insert into hrd.p54_periode_tutup(bulan,ditutup_oleh,tanda_sumber,snapshot,sumber)
  values(pg_temp.bulan(),pg_temp.uid('owner'),'uji','{}','{}');
set local role authenticated;
select throws_ok($$select hrd_p55_simpan(pg_temp.bulan(),jsonb_build_object('P55-A',pg_temp.isian(6,51)))$$,
  'P0001','Periode gaji sudah ditutup.','Periode tertutup tidak menerima perubahan');
select throws_ok($$select hrd_p55_simpan(pg_temp.bulan(),'{}',
  '{"selisih_stok/02":{"jenis":"selisih_stok","outlet_id":"02","total":42,"manual":{},"revisi":1}}')$$,
  'P0001','Periode gaji sudah ditutup.','Periode tertutup juga menolak perubahan rencana');
reset role;

select * from finish();
rollback;
