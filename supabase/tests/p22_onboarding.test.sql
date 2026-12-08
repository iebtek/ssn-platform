begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();

create function pg_temp.akun(nama text, peran public.peran) returns uuid language plpgsql as $$
declare uid uuid := md5('p22-'||nama)::uuid;
  alamat text := 'p22-'||nama||chr(64)||case when peran is null then 'gmail.com' else 'example.test' end;
begin
  if peran is not null then insert into public.undangan(alamat,peran) values(alamat,peran); end if;
  insert into auth.users(id,email,raw_app_meta_data) values(uid,alamat,'{"provider":"google"}');
  return uid;
end $$;
create function pg_temp.login(nama text) returns void language sql as $$
  select set_config('request.jwt.claim.sub',md5('p22-'||nama)::uuid::text,true)
$$;
select pg_temp.akun(nama,peran::public.peran) from (values
  ('owner','owner'),('manager','manager'),('hrd','hrd'),('inventory','inventory'),
  ('finance','finance'),('purchasing','purchasing'),('logistik','logistik'),('outlet','crew'),('ck','crew'),('ho','crew'),('lama','crew'),('spv','crew'),('wakil','crew'),
  ('baru',null),('bukan',null),('outlet-kosong',null)) a(nama,peran);
insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web)
select 'p22-'||nama,md5('p22-'||nama)::uuid,outlet,'Karyawan Uji '||nama,jabatan,true
from (values ('outlet','01','Staff'),('ck','00','Staff'),('ho','HO','Staff'),('lama','01','Staff'),
  ('spv','01','SPV'),('wakil','01','Wakil SPV')) a(nama,outlet,jabatan);
insert into hrd.onboarding_langkah(karyawan_id,langkah,mulai)
select 'p22-'||nama,n,now()-interval '6 days' from unnest(array['outlet','ck','ho']) nama cross join generate_series(1,7) n;

select results_eq(
  $$select langkah,tuntas,total from hrd.langkah_onboarding('p22-ho') where langkah in (2,3)$$,
  $$select * from (values (2::smallint,false,0),(3::smallint,false,0)) v$$,'Bacaan kosong tetap menunggu');
select is(hrd.kelompok_karyawan('HO'),'head_office','Kode HO memakai kelompok Head Office');

create temp table dok_uji (nama text primary key, data jsonb);
grant select on dok_uji to authenticated;
create function pg_temp.dok(nama text,kategori text,target text,ikut boolean default true) returns boolean language plpgsql as $$
begin
  perform hrd_simpan_sinkron_dokumen(jsonb_build_object('drive_id','p22-'||nama,'judul',nama,'kategori',kategori,
    'isi',jsonb_build_array(jsonb_build_object('jenis','paragraf','teks',nama))));
  insert into dok_uji select dok.nama,jsonb_build_object('id',id,'versi_terbaru_id',versi_terbaru_id,'target',dok.target,'ikut_onboarding',ikut)
    from hrd.dokumen where drive_id='p22-'||dok.nama;
  return true;
end $$;
select pg_temp.dok('Aturan bersama','Peraturan SN','semua'),
  pg_temp.dok('Aturan HO','Peraturan SN','head_office'),
  pg_temp.dok('Outlet','SOP Outlet','team_outlet'),
  pg_temp.dok('CK','SOP CK','central_kitchen'),
  pg_temp.dok('HO','SOP HO','head_office'),
  pg_temp.dok('Panduan opsional','Panduan aplikasi','semua',false),
  pg_temp.dok('Template','Template','semua',false);
set local role authenticated;
select pg_temp.login('hrd');
select hrd_atur_dokumen(data) from dok_uji;
select is(hrd_daftar_dokumen('{}')->'folder_url','null'::jsonb,'Belum sinkron sumber: folder null');
select throws_ok($$select hrd_simpan_sinkron_dokumen('{"folder_url":null}')$$, '42501',
  'permission denied for function hrd_simpan_sinkron_dokumen','Klien tidak boleh mencatat sumber sinkron');
reset role;
set local role service_role;
select is(hrd_simpan_sinkron_dokumen('{"folder_url":"https://drive.google.com/drive/folders/folder-uji"}'),false,
  'Catatan sinkron tidak menambah versi dokumen');
reset role;
set local role authenticated;
select is(hrd_daftar_dokumen('{"target":"head_office"}')->>'folder_url','https://drive.google.com/drive/folders/folder-uji',
  'Filter dokumen tetap menyertakan tautan sumber');
reset role;
set local role service_role;
select throws_ok($$select hrd_simpan_sinkron_dokumen('{"folder_url":"https://example.test/folder-uji"}')$$,
  '23514',null,'Catatan hanya menerima tautan folder Google Drive');
select is(hrd_simpan_sinkron_dokumen('{"folder_url":null}'),false,'Mode contoh mengosongkan tautan sumber');
reset role;
set local role authenticated;
select is(hrd_daftar_dokumen('{}')->'folder_url','null'::jsonb,'Mode contoh mengembalikan folder null');
select is(jsonb_array_length(hrd_daftar_dokumen('{"target":"head_office"}')->'dokumen'),2,'Filter Dokumen HO memuat dua dokumen');
select throws_ok($$select hrd_atur_dokumen(data||'{"target":"outlet","sasaran":["01"]}') from dok_uji where nama='Outlet'$$,
  'P0001','SASARAN_TIDAK_VALID','Target Dokumen lama tidak dapat dipakai kembali');
select pg_temp.login('outlet');
select results_eq($$select d->>'judul' from jsonb_array_elements(hrd_panduan('{}')) d order by (d->>'judul') collate "C"$$,
  $$select * from (values ('Aturan bersama'),('Outlet'),('Panduan opsional')) v$$,'Team Outlet hanya melihat semua dan kelompoknya');
select is((hrd_pengingat_onboarding('{}')->>'panduan_belum')::int,2,'Pengingat menghitung bacaan ikut onboarding yang belum dikonfirmasi');
select ok((select (d->>'perlu_konfirmasi')::boolean from jsonb_array_elements(hrd_panduan('{}')) d
  where d->>'judul'='Outlet'),'SOP nonwajib tetap perlu konfirmasi selama onboarding');
select throws_ok($$select hrd_konfirmasi_panduan(data||jsonb_build_object('versi_id',data->>'versi_terbaru_id')) from dok_uji where nama='HO'$$,
  '42501','AKSES_DITOLAK','Konfirmasi lintas kelompok ditolak');
select hrd_konfirmasi_panduan(jsonb_build_object('id',d->>'id','versi_id',d->>'versi_id'))
  from jsonb_array_elements(hrd_panduan('{}')) d where d->>'ikut_onboarding'='true';
select is((hrd_pengingat_onboarding('{}')->>'panduan_belum')::int,0,'Konfirmasi menghapus pengingat panduan');
select ok((hrd_pengingat_onboarding('{}')->>'spk_belum')::boolean,'SPK belum ditandatangani masih diingatkan');
select pg_temp.login('ck');
select results_eq($$select d->>'judul' from jsonb_array_elements(hrd_panduan('{}')) d order by (d->>'judul') collate "C"$$,
  $$select * from (values ('Aturan bersama'),('CK'),('Panduan opsional')) v$$,'CK hanya melihat semua dan kelompoknya');
select pg_temp.login('ho');
select results_eq($$select d->>'judul' from jsonb_array_elements(hrd_panduan('{}')) d order by (d->>'judul') collate "C"$$,
  $$select * from (values ('Aturan HO'),('Aturan bersama'),('HO'),('Panduan opsional')) v$$,'HO hanya melihat semua dan kelompoknya');
select pg_temp.login('lama');
select is(hrd_pengingat_onboarding('{}'),'{"spk_belum":false,"panduan_belum":0}'::jsonb,'Karyawan lama tanpa pengingat');
select ok(not exists(select from jsonb_array_elements(hrd_panduan('{}')) d where (d->>'perlu_konfirmasi')::boolean),
  'Karyawan lama tidak wajib konfirmasi panduan onboarding nonwajib');
reset role;
select results_eq($$select total from hrd.langkah_onboarding('p22-ho') where langkah in (2,3) order by langkah$$,
  $$select * from (values (2),(1)) v$$,'Langkah HO menghitung Peraturan dan SOP masing-masing sesuai kelompok');
select results_eq($$select total,tuntas from hrd.langkah_onboarding('p22-outlet') where langkah in (2,3) order by langkah$$,
  $$select * from (values (1,true),(1,true)) v$$,'Konfirmasi menuntaskan langkah 2 dan 3 untuk Outlet');
insert into hrd.spk(karyawan_id,versi_template_id,isi,tanda_tangan,akun,perangkat,sidik)
select 'p22-outlet',(data->>'versi_terbaru_id')::uuid,
  jsonb_build_array(jsonb_build_object('jenis','paragraf','teks',repeat('0',16))),decode(repeat('00',45),'hex'),md5('p22-outlet')::uuid,'uji',sha256('uji')
from dok_uji where nama='Template';

insert into hrd.karyawan_rahasia(karyawan_id,nik) values ('p22-outlet',repeat('0',16))
  on conflict(karyawan_id) do update set nik=excluded.nik;

set local role authenticated;
select pg_temp.login('outlet');
select is((hrd_pengingat_onboarding('{}')->>'spk_belum')::boolean,false,'SPK tersimpan menghapus pengingat SPK');
select throws_ok($$select hrd_ringkasan_onboarding('{}')$$,'42501','AKSES_DITOLAK','Crew tidak dapat membaca ringkasan HO');
create temp table spk_uji(data jsonb);
insert into spk_uji values (hrd_spk_saya('{}'));
select ok((select data is not null from spk_uji),'Fixture memuat salinan SPK milik sesi');
select ok(not has_function_privilege('anon','public.hrd_spk_karyawan(jsonb)','EXECUTE'),'Anon tidak punya izin RPC salinan');
create function pg_temp.uji_spk() returns setof text language plpgsql as $$
declare
  nama text;
  baca text := $uji$select hrd_spk_karyawan('{"id":"p22-outlet"}')$uji$;
begin
  foreach nama in array array['outlet','spv','wakil','inventory','finance','purchasing','logistik','baru'] loop
    perform pg_temp.login(nama);
    return next throws_ok(baca,'42501','AKSES_DITOLAK',nama||' ditolak membaca salinan HO');
  end loop;
  foreach nama in array array['owner','manager','hrd'] loop
    perform pg_temp.login(nama);
    return next is(hrd_spk_karyawan('{"id":"p22-outlet"}'),(select data from spk_uji),nama||' membaca salinan yang sama');
    return next is(hrd_spk_karyawan('{"id":"p22-lama"}'),null,nama||' mendapat null tanpa salinan');
  end loop;
end $$;
select * from pg_temp.uji_spk();
select pg_temp.login('spv');
select is(hrd_spk_saya('{}'),null,'Crew lain tidak menerima salinan lewat RPC karyawan sendiri');
select pg_temp.login('manager');
select throws_ok($$select hrd_buka_rahasia('{"id":"p22-outlet"}')$$,
  '42501','AKSES_DITOLAK','Manager tetap tidak bisa membuka NIK dari Data Karyawan');
select ok(not (hrd_detail_karyawan('{"id":"p22-outlet"}') ? 'rahasia'),
  'Detail Data Karyawan Manager tidak mengirim data rahasia');
reset role;
select results_eq(
  $$select pelaku,count(*) from hrd.karyawan_riwayat where karyawan_id='p22-outlet'
      and aksi='Buka salinan SPK' group by pelaku order by pelaku$$,
  $$select md5('p22-'||nama)::uuid,1::bigint from unnest(array['owner','manager','hrd']) nama order by 1$$,
  'Satu pembukaan tercatat untuk tiap peran yang berhak');
select is((select count(*) from hrd.karyawan_riwayat where aksi='Buka salinan SPK'),3::bigint,
  'Panggilan yang ditolak, salinan kosong, dan pembacaan sendiri tidak menambah catatan HO');
select ok((select bool_and(waktu is not null and sebelum is null and sesudah is null)
  from hrd.karyawan_riwayat where aksi='Buka salinan SPK'),
  'Catatan berisi waktu dan metadata akses tanpa NIK atau isi salinan');
set local role authenticated;


create function pg_temp.uji_centang() returns setof text language plpgsql as $$
declare
  nama text;
  centang text := $uji$select hrd_centang_onboarding('{"id":"p22-outlet","langkah":5}')$uji$;
  batal text := $uji$select hrd_centang_onboarding('{"id":"p22-outlet","langkah":5,"batal":true}')$uji$;
begin
  foreach nama in array array['outlet','spv','wakil','inventory'] loop
    perform pg_temp.login(nama);
    return next throws_ok(centang,'42501','AKSES_DITOLAK',nama||' tidak boleh mencentang');
    return next throws_ok(batal,'42501','AKSES_DITOLAK',nama||' tidak boleh batal centang');
  end loop;
  foreach nama in array array['owner','manager','hrd'] loop
    perform pg_temp.login(nama);
    return next lives_ok(centang,nama||' boleh centang');
    return next lives_ok(batal,nama||' boleh batal centang');
  end loop;
end $$;
select * from pg_temp.uji_centang();
select pg_temp.login('manager');
select is((select count(*) from jsonb_array_elements(hrd_detail_karyawan('{"id":"p22-outlet"}')->'riwayat') r
  where r->>'aksi' in ('Centang onboarding','Batalkan centang onboarding')),6::bigint,'Manager melihat enam aksi dan audit');
select is(hrd_ringkasan_onboarding('{}')->'berjalan'->0->>'yang_ditunggu','lewat_5_hari','Lewat lima hari menang atas segmen lain');
reset role;
select is((select count(distinct pelaku) from hrd.karyawan_riwayat where karyawan_id='p22-outlet'),3::bigint,'Audit mencatat tiga pelaku');
update hrd.karyawan set tempat_lahir='Kota Uji',tanggal_lahir=date '2000-01-01',
  alamat='Alamat fiktif',jenis_kelamin='Perempuan',ukuran_seragam='M' where id='p22-outlet';
update hrd.onboarding_langkah set mulai=now()-interval '1 day' where karyawan_id='p22-outlet';
set local role authenticated;
select pg_temp.login('manager');
select is((select d->>'yang_ditunggu' from jsonb_array_elements(hrd_ringkasan_onboarding('{}')->'berjalan') d
  where d->>'id'='p22-outlet'),'menunggu_hrd','Langkah 1–4 tuntas menunggu pengelola sebelum batas');
select hrd_centang_onboarding(jsonb_build_object('id','p22-outlet','langkah',n)) from generate_series(5,7) n;
select is((hrd_detail_onboarding('{"id":"p22-outlet"}')->>'jumlah')::int,7,'Detail menghitung semua langkah selesai');
select ok(hrd_detail_onboarding('{"id":"p22-outlet"}')->>'selesai' is not null,'Detail menyertakan waktu selesai');
create function pg_temp.uji_progres_daftar() returns setof text language plpgsql as $$
declare nama text;
begin
  foreach nama in array array['owner','manager','hrd'] loop
    perform pg_temp.login(nama);
    return next ok(hrd_daftar_karyawan()->'karyawan' @> '[
      {"id":"p22-outlet","onboarding_jumlah":7,"onboarding_selesai":true},
      {"id":"p22-lama","onboarding_jumlah":null,"onboarding_selesai":false}
    ]'::jsonb,nama||' mendapat jumlah, penanda selesai, dan null tanpa onboarding');
  end loop;
end $$;
select * from pg_temp.uji_progres_daftar();
select ok(not exists(select from jsonb_array_elements(hrd_ringkasan_onboarding('{}')->'berjalan') d
  where d->>'id'='p22-outlet'),'Ringkasan tidak memuat onboarding 7/7');
select hrd_centang_onboarding('{"id":"p22-outlet","langkah":7,"batal":true}');
select is((hrd_detail_onboarding('{"id":"p22-outlet"}')->>'jumlah')::int,6,'Batal centang membuka kembali onboarding');
select ok(hrd_daftar_karyawan()->'karyawan' @> '[{"id":"p22-outlet","onboarding_jumlah":6,"onboarding_selesai":false}]'::jsonb,
  'Daftar kembali berjalan setelah centang dibatalkan');
select is(hrd_detail_onboarding('{"id":"p22-outlet"}')->>'selesai',null,'Waktu selesai kosong setelah batal');
select ok(hrd_ringkasan_onboarding('{}')->'berjalan' @> '[{"id":"p22-outlet"}]'::jsonb,
  'Setelah batal, karyawan kembali ke ringkasan berjalan');
reset role;
update hrd.dokumen set versi_tampil_id=null,versi_konfirmasi_id=null where drive_id='p22-HO';
set local role authenticated;
select pg_temp.login('hrd');
select is(hrd_ringkasan_onboarding('{}')->'kelompok_tanpa_sop','["head_office"]'::jsonb,'Peringatan menunjukkan kelompok SOP kosong');
reset role;

insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tanggal_keluar)
select 'p22-'||id,outlet,'Karyawan Uji '||id,'Staff',keluar from (values
 ('batas','01',(now() at time zone 'Asia/Jakarta')::date+30),
 ('jauh','01',(now() at time zone 'Asia/Jakarta')::date+31),
 ('lewat','01',date '2026-11-01'),('lama-impor','01',date '2026-10-31'),
 ('ditandai','01',(now() at time zone 'Asia/Jakarta')::date),
 ('outlet-lain','02',date '2026-11-01')) x(id,outlet,keluar);

create temp table aju_uji(nama text primary key,id uuid);
grant select on aju_uji to authenticated;
with baru as (
  insert into hrd.pengajuan_data(pengaju_id,outlet_id,jenis,data)
  select md5('p22-'||nama)::uuid,outlet,'daftar_baru',jsonb_build_object('nama_lengkap','Pendatang Uji '||nama,'jabatan','Staff')
    from (values ('baru','01'),('bukan','01'),('outlet-kosong','03')) x(nama,outlet)
  returning id,data
)
insert into aju_uji select replace(data->>'nama_lengkap','Pendatang Uji ',''),id from baru;

set local role authenticated;
select pg_temp.login('spv');
select throws_ok($$select hrd_perlu_pengganti('{}')$$,'42501','AKSES_DITOLAK','Crew tidak membaca daftar pengganti');
select throws_ok($$select hrd_tandai_tidak_perlu_pengganti('{"id":"p22-ditandai"}')$$,'42501','AKSES_DITOLAK','Crew tidak membuat keputusan pengganti');
select pg_temp.login('manager');
select results_eq($$select d->>'id',d->>'status' from jsonb_array_elements(hrd_perlu_pengganti('{"outlet_id":"01"}')) d order by d->>'tanggal_keluar',d->>'id'$$,
 $$select * from (values ('p22-lewat','Sudah keluar'),('p22-ditandai','Segera keluar'),('p22-batas','Segera keluar')) v$$,
 'Tanggal mulai inklusif; hari +30 masuk, +31 dan impor sebelum mulai keluar');
select lives_ok($$select hrd_tandai_tidak_perlu_pengganti('{"id":"p22-ditandai","alasan":"Posisi ditutup"}')$$,'Manager boleh menandai tidak perlu');
select is(jsonb_array_length(hrd_perlu_pengganti('{"outlet_id":"01"}')),2,'Keputusan mengeluarkan nama dari daftar');
select pg_temp.login('hrd');
select throws_ok($$select hrd_periksa_pengajuan(jsonb_build_object('id',id,'setuju',true)) from aju_uji where nama='baru'$$,
 'P0001','Pilih yang digantikan atau Bukan pengganti.','Setujui wajib pilih saat outlet punya posisi kosong');
select throws_ok($$select hrd_periksa_pengajuan(jsonb_build_object('id',id,'setuju',true,'menggantikan_id','p22-outlet-lain')) from aju_uji where nama='baru'$$,
 'P0001','Pengganti tidak tersedia di outlet pengajuan.','Setujui menolak posisi di outlet lain');
select lives_ok($$select hrd_periksa_pengajuan(jsonb_build_object('id',id,'setuju',true,'menggantikan_id','p22-lewat')) from aju_uji where nama='baru'$$,
 'Persetujuan pengganti menyimpan relasi');
select is(jsonb_array_length(hrd_perlu_pengganti('{"outlet_id":"01"}')),1,'Nama hilang saat digantikan');
select throws_ok($$select hrd_periksa_pengajuan(jsonb_build_object('id',id,'setuju',true,'menggantikan_id','p22-lewat')) from aju_uji where nama='bukan'$$,
 'P0001','Pengganti tidak tersedia di outlet pengajuan.','Posisi yang sudah diisi tidak dapat dipilih lagi');
select lives_ok($$select hrd_periksa_pengajuan(jsonb_build_object('id',id,'setuju',true,'menggantikan_id','bukan_pengganti')) from aju_uji where nama='bukan'$$,
 'Bukan pengganti merupakan pilihan eksplisit');
select lives_ok($$select hrd_periksa_pengajuan(jsonb_build_object('id',id,'setuju',true)) from aju_uji where nama='outlet-kosong'$$,
 'Outlet tanpa kandidat menyetujui tanpa pilihan');
reset role;
select is((select menggantikan_id from hrd.karyawan where akun_id=md5('p22-baru')::uuid),'p22-lewat','ID yang digantikan tersimpan');
select is((select menggantikan_id from hrd.karyawan where akun_id=md5('p22-bukan')::uuid),null,'Bukan pengganti menyimpan null');
select is((select sesudah->>'alasan' from hrd.karyawan_riwayat where karyawan_id='p22-ditandai'),'Posisi ditutup','Alasan tersimpan di audit');
select * from finish();
rollback;
