begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

create function pg_temp.hrd_login(nama text) returns void language sql as $$
  select set_config('request.jwt.claim.sub',md5('p15a-'||nama)::uuid::text,true)::text
$$;
create function pg_temp.alamat_hrd(nama text) returns text language sql immutable as $$
  select 'uji.p15a.'||nama||chr(64)||'gmail.com'
$$;
create function pg_temp.tabel_terbaca() returns text[]
language plpgsql set search_path='' as $$
declare
  rel record;
  ada boolean;
  hasil text[] := '{}';
begin
  for rel in select n.nspname,c.relname from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname in ('public','hrd','ck','storage') and c.relkind in ('r','v','m')
      and has_schema_privilege(n.oid,'USAGE') and has_table_privilege(c.oid,'SELECT')
  loop
    begin
      execute format('select exists(select from %I.%I)',rel.nspname,rel.relname) into ada;
      if ada then hasil := array_append(hasil,rel.nspname||'.'||rel.relname); end if;
    exception when insufficient_privilege then null;
    end;
  end loop;
  return hasil;
end $$;
insert into public.undangan(alamat,peran)
select pg_temp.alamat_hrd(nama),nama::public.peran from unnest(array['owner','hrd','manager','inventory']) nama;
insert into auth.users(id,email,raw_app_meta_data)
select md5('p15a-'||nama)::uuid,pg_temp.alamat_hrd(nama),'{"provider":"google"}'
from unnest(array['owner','hrd','manager','inventory','pelamar','pelamar-ewallet','penghubung','orang-asing','impor']) nama;
insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web) values
  ('UJI-P15A-01','03','Contoh Anggrek Biru','Staff',true),
  ('UJI-P15A-02','03','Contoh Anggrek Putih','Staff',true),
  ('UJI-P15A-03','03','Contoh Anggrek Ungu','Staff',true),
  ('UJI-P15A-04','03','Contoh Mawar Kuning','Staff',true),
  ('UJI-P15A-05','04','Contoh Anggrek','Staff',true);
insert into hrd.karyawan_rahasia(karyawan_id,nik,nomor_rekening,foto_ktp)
values('UJI-P15A-01','fiktif-NIK-0000','fiktif-rekening-0000','uji/ktp/foto-fiktif.jpg');
insert into storage.objects(bucket_id,name) values('hrd-foto','uji/ktp/foto-fiktif.jpg');

create function pg_temp.form_p15d(uid uuid, jenis_rekening text) returns jsonb
language sql immutable as $$
  select '{"jenis":"daftar_baru","outlet_id":"01"}'::jsonb || jsonb_build_object('isi',
    '{"nama_lengkap":"Contoh Karyawan Baru","jabatan":"Staff","nama_panggilan":"Contoh",
      "tempat_lahir":"Kota Uji","tanggal_lahir":"2000-01-01","alamat":"Alamat fiktif","provinsi":"Provinsi Uji",
      "kota":"Kota Uji","kode_pos":"fiktif","jenis_kelamin":"Perempuan","ukuran_seragam":"M","telepon":"fiktif",
      "nik":"fiktif","kk":"fiktif","bank":"Penyedia Uji","nomor_rekening":"fiktif","nama_pemilik_rekening":"Contoh"}'::jsonb
    || jsonb_build_object('jenis_rekening',jenis_rekening,'foto',uid||'/karyawan/00000000-0000-0000-0000-000000000001.jpg',
      'foto_ktp',uid||'/ktp/00000000-0000-0000-0000-000000000002.jpg'))
$$;
insert into storage.objects(bucket_id,name)
select 'hrd-foto', pg_temp.form_p15d(md5('p15a-'||nama)::uuid,'bank') #>> array['isi',k]
from unnest(array['foto','foto_ktp']) k cross join unnest(array['pelamar','pelamar-ewallet']) nama;

set local role authenticated;
select pg_temp.hrd_login('orang-asing');
select is(public.peran_saya(),null::public.peran,'Pendaftar tidak punya peran');
select ok(public.hrd_status_pendaftar(),'Akun masuk sebagai pendaftar');
select is(pg_temp.tabel_terbaca(),'{}'::text[],'Tidak ada baris yang dapat dibaca pendaftar dari relasi aplikasi');
select is((select count(*) from public.profil),0::bigint,'Pendaftar tidak membaca profil');
select is((select count(*) from public.undangan),0::bigint,'Pendaftar tidak membaca undangan');
select throws_ok($$select * from hrd.karyawan$$,'42501',null,'Tabel karyawan tertutup untuk pendaftar');
select throws_ok($$select * from hrd.pengajuan_data$$,'42501',null,'Tabel pengajuan tertutup untuk pendaftar');
select throws_ok($$select public.hrd_daftar_karyawan()$$,'42501',null,'Pendaftar tidak bisa membaca daftar karyawan');
select throws_ok($$select public.hrd_detail_pengajuan('{}')$$,'42501',null,'Pendaftar tidak bisa melihat kandidat');
select throws_ok($$select public.ck_beranda()$$,'42501',null,'Pendaftar tidak bisa membaca Beranda CK');
select is(jsonb_array_length(public.hrd_outlet()),7,'Pendaftar hanya bisa mengambil daftar lokasi publik');
select is(public.hrd_status_pengajuan(),null::jsonb,'Pendaftar tidak bisa melihat status pengajuan akun lain');

select pg_temp.hrd_login('pelamar');
select throws_ok($$select public.hrd_ajukan_data(pg_temp.form_p15d(auth.uid(),'bank') - 'outlet_id')$$,
  'P15D1','Pilih outlet.','Daftar baru menolak outlet kosong');
select throws_ok(format('select public.hrd_ajukan_data(%L)', jsonb_set(d.form,'{isi}',(d.form->'isi')-kunci)),
  'P15D1',null,'Daftar baru menolak kolom hilang: '||kunci)
from (select pg_temp.form_p15d(auth.uid(),'bank') form) d cross join jsonb_object_keys(d.form->'isi') kunci;
select throws_ok(format('select public.hrd_ajukan_data(%L)', jsonb_set(d.form,array['isi',kunci],to_jsonb(E' \t '::text))),
  'P15D1',null,'Daftar baru menolak spasi: '||kunci)
from (select pg_temp.form_p15d(auth.uid(),'e-wallet') form) d cross join jsonb_object_keys(d.form->'isi') kunci;
select throws_ok($$select public.hrd_ajukan_data(jsonb_set(pg_temp.form_p15d(auth.uid(),'bank'),'{isi,foto}', '"fiktif.jpg"'))$$,
  'P15D1','Foto pengajuan belum tersedia.','Daftar baru memeriksa jalur foto milik pendaftar');
select lives_ok($$select public.hrd_ajukan_data(pg_temp.form_p15d(auth.uid(),'bank'))$$,'Daftar baru lengkap dengan Bank diterima');
select pg_temp.hrd_login('pelamar-ewallet');
select lives_ok($$select public.hrd_ajukan_data(pg_temp.form_p15d(auth.uid(),'e-wallet'))$$,'Daftar baru lengkap dengan E-wallet diterima');
select pg_temp.hrd_login('penghubung');
select lives_ok($$select public.hrd_ajukan_data('{"jenis":"hubungkan_akun","outlet_id":"03","isi":{"nama_lengkap":"Contoh Anggrek Biru"}}')$$,
  'Pendaftar bisa mengirim nama tanpa membaca daftar');

select pg_temp.hrd_login('manager');
select ok(exists(select from jsonb_array_elements(public.hrd_daftar_karyawan()->'karyawan') k where k->>'id'='UJI-P15A-01'),'Manager membaca daftar');
select ok(not public.hrd_detail_karyawan('{"id":"UJI-P15A-01"}') ? 'rahasia','Manager membaca detail tanpa rahasia');
select throws_ok($$select public.hrd_buka_rahasia('{"id":"UJI-P15A-01"}')$$,'42501',null,'Manager tidak bisa membuka rahasia');
select throws_ok($$select public.hrd_periksa_pengajuan('{}')$$,'42501',null,'Manager tidak bisa menyetujui');
select throws_ok($$select public.hrd_akses_karyawan('{}')$$,'42501',null,'Manager tidak bisa resign atau mencabut akses');
select throws_ok($$select public.hrd_impor_karyawan('[]')$$,'42501',null,'Manager tidak bisa impor');
select throws_ok($$select public.hrd_ubah_karyawan('{}')$$,'42501',null,'Manager tidak bisa mengubah');

select pg_temp.hrd_login('inventory');
select throws_ok($$select public.hrd_daftar_karyawan()$$,'42501',null,'Inventory tidak membaca data HRD');
select throws_ok($$select public.hrd_detail_karyawan('{}')$$,'42501',null,'Inventory tidak membaca detail HRD');
select throws_ok($$select public.hrd_periksa_pengajuan('{}')$$,'42501',null,'Inventory tidak bisa menyetujui');
select throws_ok($$select public.hrd_buka_rahasia('{}')$$,'42501',null,'Inventory tidak bisa membaca rahasia');
select throws_ok($$select public.hrd_akses_karyawan('{}')$$,'42501',null,'Inventory tidak bisa mencabut akses');
select throws_ok($$select public.hrd_impor_karyawan('[]')$$,'42501',null,'Inventory tidak bisa impor');

reset role;
select set_config('p15a.hubung',(select id::text from hrd.pengajuan_data where jenis='hubungkan_akun' and pengaju_id=md5('p15a-penghubung')::uuid),true);
select set_config('p15a.baru',(select id::text from hrd.pengajuan_data where jenis='daftar_baru' and pengaju_id=md5('p15a-pelamar')::uuid),true);
set local role authenticated;
select pg_temp.hrd_login('hrd');
select is(jsonb_array_length(public.hrd_detail_pengajuan(jsonb_build_object('id',current_setting('p15a.hubung')))->'kandidat'),3,
  'HRD menerima maksimal tiga kandidat');
select is(public.hrd_detail_pengajuan(jsonb_build_object('id',current_setting('p15a.hubung')))#>>'{kandidat,0,id}',
  'UJI-P15A-01','Kandidat pertama cocok dan berada di outlet yang dipilih');
select is(public.hrd_periksa_pengajuan(jsonb_build_object('id',current_setting('p15a.hubung'),'setuju',true,'karyawan_id','UJI-P15A-01')),
  'UJI-P15A-01','HRD bisa menghubungkan akun yang benar');
select lives_ok($$select public.hrd_periksa_pengajuan(jsonb_build_object('id',current_setting('p15a.baru'),'setuju',true))$$,
  'HRD menyetujui karyawan baru');
select is(public.hrd_detail_karyawan('{"id":"UJI-P15A-01"}')#>>'{rahasia,nomor_rekening}','•••• 0000','Detail menyamarkan rekening');
select is((select count(*) from storage.objects where bucket_id='hrd-foto' and name='uji/ktp/foto-fiktif.jpg'),
  0::bigint,'Foto KTP tertutup sebelum pembukaan tercatat');
select is(public.hrd_buka_rahasia('{"id":"UJI-P15A-01"}')->>'nomor_rekening','fiktif-rekening-0000','HRD bisa membuka rahasia');
select is((select count(*) from storage.objects where bucket_id='hrd-foto' and name='uji/ktp/foto-fiktif.jpg'),
  1::bigint,'HRD bisa membaca foto hanya setelah RPC audit');
select is(public.hrd_ubah_karyawan('{"id":"UJI-P15A-01","outlet_id":"02"}'),'UJI-P15A-01','HRD mengubah outlet');
select throws_ok($$select public.hrd_impor_karyawan('[]')$$,'42501',null,'HRD tidak menjalankan impor awal');

select pg_temp.hrd_login('penghubung');
select is(public.peran_saya(),'crew'::public.peran,'Persetujuan memberi akses crew');
select is(public.hrd_detail_karyawan('{"id":"UJI-P15A-02"}')->>'id','UJI-P15A-01','Crew selalu menerima data sendiri');
select throws_ok($$select public.hrd_daftar_karyawan()$$,'42501',null,'Crew tidak membaca daftar');
select throws_ok($$select public.hrd_buka_rahasia('{"id":"UJI-P15A-01"}')$$,'42501',null,'Crew tidak membuka rahasia');
select is((select count(*) from storage.objects where bucket_id='hrd-foto' and name='uji/ktp/foto-fiktif.jpg'),
  0::bigint,'Crew tetap tidak bisa membaca foto KTP setelah aksi HRD');
select throws_ok($$select public.hrd_periksa_pengajuan('{}')$$,'42501',null,'Crew tidak menyetujui');
select throws_ok($$select public.hrd_ubah_karyawan('{}')$$,'42501',null,'Crew tidak langsung mengubah');
select throws_ok($$select public.hrd_akses_karyawan('{}')$$,'42501',null,'Crew tidak mencabut akses');
select throws_ok($$select public.hrd_impor_karyawan('[]')$$,'42501',null,'Crew tidak bisa impor');
select throws_ok($$select public.hrd_ajukan_data('{"jenis":"perubahan","isi":{"nik":null}}')$$,
  'P15D1','Lengkapi NIK.','Crew tidak boleh mengosongkan NIK');
select throws_ok($$select public.hrd_ajukan_data('{"jenis":"perubahan","isi":{"jenis_rekening":"e-wallet"}}')$$,
  'P15D1',null,'Crew tidak boleh mengganti jenis tanpa rekening lengkap');
select lives_ok($$select public.hrd_ajukan_data('{"jenis":"perubahan","isi":{"nama_panggilan":"Contoh","jabatan":"SPV"}}')$$,
  'Crew mengajukan perubahan miliknya');

select pg_temp.hrd_login('hrd');
select lives_ok($$select public.hrd_akses_karyawan(jsonb_build_object('id','UJI-P15A-01','aksi','resign',
  'tanggal_keluar',(now() at time zone 'Asia/Jakarta')::date - 1,'jenis_resign','baik-baik'))$$,'HRD menyimpan resign');
select pg_temp.hrd_login('penghubung');
select is(public.peran_saya(),null::public.peran,'Resign yang sudah efektif langsung menutup akses RPC');
select throws_ok($$select public.hrd_detail_karyawan('{}')$$,'42501',null,'Token lama kehilangan akses data diri');

select pg_temp.hrd_login('owner');
select is(public.hrd_impor_karyawan(jsonb_build_array(jsonb_build_object('id','P15A-IM','outlet_id','02',
  'nama_lengkap','Contoh Impor','jabatan','Staff','tampil_di_web',true,'wajib_absen',true,'email',pg_temp.alamat_hrd('impor'))))->>'undangan',
  '1','Management menyiapkan satu akun lewat impor');
select throws_ok($$select public.hrd_impor_karyawan('[{}]')$$,'P0001','Impor awal sudah dilakukan.','Impor terkunci setelah berhasil');
select pg_temp.hrd_login('impor');
select is(public.peran_saya(),'crew'::public.peran,'Pendaftar yang cocok dengan impor langsung menjadi crew');
select pg_temp.hrd_login('hrd');
select lives_ok($$select public.hrd_akses_karyawan('{"id":"P15A-IM","aksi":"cabut"}')$$,'HRD bisa mencabut akun Crew');
select pg_temp.hrd_login('impor');
select is(public.peran_saya(),null::public.peran,'Cabut akses langsung menutup akses Crew');

reset role;
select is(public.periksa_token(jsonb_build_object('user_id',md5('p15a-penghubung')::uuid))#>>'{error,message}',
  'AKSES_DICABUT','Auth menolak refresh setelah tanggal keluar');
select is(public.periksa_token(jsonb_build_object('user_id',md5('p15a-impor')::uuid))#>>'{error,message}',
  'AKSES_DICABUT','Auth menolak refresh setelah cabut akses');
select is((select count(*) from hrd.karyawan_riwayat where karyawan_id='UJI-P15A-01' and aksi='Buka data rahasia'),
  1::bigint,'Pembukaan rahasia memiliki jejak audit');
select is((select sesudah->>'outlet_id' from hrd.karyawan_riwayat where karyawan_id='UJI-P15A-01' and aksi='Ubah data kerja'),
  '02','Perpindahan outlet tercatat');
select ok(not exists(select from hrd.pengajuan_data where jenis='perubahan' and pengaju_id=md5('p15a-penghubung')::uuid and data ? 'jabatan'),
  'Pengajuan perubahan tidak menerima kolom jabatan');
select is(public.periksa_undangan_baru(jsonb_build_object('user',jsonb_build_object('email',pg_temp.alamat_hrd('tidak-dikenal'),
  'app_metadata',jsonb_build_object('provider','google')))), '{}'::jsonb, 'Hook menerima Gmail Google yang belum dikenal');
select is(public.periksa_undangan_baru(jsonb_build_object('user',jsonb_build_object('email',pg_temp.alamat_hrd('tidak-dikenal'),
  'app_metadata',jsonb_build_object('provider','email'))))#>>'{error,message}', 'BELUM_DIUNDANG', 'Pendaftar hanya melalui Google');
select * from finish();
rollback;
