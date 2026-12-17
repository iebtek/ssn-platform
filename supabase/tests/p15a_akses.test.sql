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
  ('UJI-P15A-05','04','Contoh Anggrek','Staff',true),
  ('UJI-P15A-06','03','Contoh Nonaktif','Staff',true),
  ('UJI-P15A-07','03','Contoh Gmail','Staff',true),
  ('UJI-P15A-08','03','Contoh Tersembunyi','Staff',false);
update hrd.karyawan set tanggal_keluar=current_date-2 where id='UJI-P15A-06';
update hrd.karyawan set email=pg_temp.alamat_hrd('pekerja') where id='UJI-P15A-01';
update hrd.karyawan set akun_id=md5('p15a-inventory')::uuid where id='UJI-P15A-07';
select set_config('p21a.token_karyawan_luar',
  (select pilihan_pendaftar::text from hrd.karyawan where id='UJI-P15A-05'),true);
insert into hrd.karyawan_rahasia(karyawan_id,nik,nomor_rekening,foto_ktp)
values('UJI-P15A-01','fiktif-NIK-0000','fiktif-rekening-0000','uji/ktp/foto-fiktif.jpg');
insert into storage.objects(bucket_id,name) values('hrd-foto','uji/ktp/foto-fiktif.jpg');

create function pg_temp.form_p15d(uid uuid, jenis_rekening text) returns jsonb
language sql immutable as $$
  select '{"jenis":"daftar_baru","outlet_id":"01"}'::jsonb || jsonb_build_object('isi',
    '{"nama_lengkap":"Contoh Karyawan Baru","jabatan":"Staff","nama_panggilan":"Contoh",
      "tempat_lahir":"Kota Uji","tanggal_lahir":"2000-01-01","alamat":"Alamat fiktif","provinsi":"Jawa Timur",
      "kota":"Kabupaten Nganjuk","kode_pos":"00000","jenis_kelamin":"Perempuan","ukuran_seragam":"M","telepon":"+628000000000",
      "nik":"0000000000000001","tanggal_tercatat":"2025-01-01","bank":"Penyedia Uji","nomor_rekening":"00000000","nama_pemilik_rekening":"Contoh"}'::jsonb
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
select throws_ok(format('select public.hrd_ajukan_data(%L)',jsonb_set(pg_temp.form_p15d(auth.uid(),'bank'),array['isi',kunci],to_jsonb(nilai))),
  'P15E1',null,'Server menolak format: '||kunci)
from (values ('nik','salah'),('telepon','123'),('kode_pos','123'),('tempat_lahir','Kota 2'),
  ('tanggal_lahir','2025-01-01'),('tanggal_tercatat','2099-01-01'),('alamat','singkat'),
  ('ukuran_seragam','XXXL'),('provinsi','Salah'),('kota','Kota Jakarta Selatan'),
  ('bank','Dompet 12'),('nomor_rekening','00-01')) uji(kunci,nilai);
select lives_ok($$select public.hrd_ajukan_data(pg_temp.form_p15d(auth.uid(),'bank'))$$,'Daftar baru lengkap dengan Bank diterima');
select pg_temp.hrd_login('pelamar-ewallet');
select lives_ok($$select public.hrd_ajukan_data(pg_temp.form_p15d(auth.uid(),'e-wallet'))$$,'Daftar baru lengkap dengan E-wallet diterima');
select pg_temp.hrd_login('penghubung');
select ok(exists (
  select from jsonb_array_elements(public.hrd_nama_pendaftar('{"outlet_id":"03"}')) x
  where x->>'nama'='Contoh Anggrek Biru'
),'Pendaftar membaca nama karyawan aktif yang memiliki Gmail lama');
select ok(not exists (
  select from jsonb_array_elements(public.hrd_nama_pendaftar('{"outlet_id":"03"}')) x
  where x - array['id','nama'] <> '{}' or coalesce(x->>'id','') !~ '^[a-f0-9-]{36}$'
    or x->>'nama' in ('Contoh Anggrek','Contoh Nonaktif','Contoh Gmail','Contoh Tersembunyi')
),'Hanya kode acak dan nama dari outlet untuk karyawan aktif yang belum terhubung');
select throws_ok($$select public.hrd_ajukan_data(jsonb_build_object('jenis','hubungkan_akun','outlet_id','03',
  'karyawan_id',current_setting('p21a.token_karyawan_luar'),'isi','{}'::jsonb))$$,
  'P0001','Pilih nama yang tersedia di outlet.','Pendaftar tidak bisa memilih karyawan luar outlet');
select lives_ok($$select public.hrd_ajukan_data(jsonb_build_object('jenis','hubungkan_akun','outlet_id','03',
  'karyawan_id',(select x->>'id' from jsonb_array_elements(public.hrd_nama_pendaftar('{"outlet_id":"03"}')) x
    where x->>'nama'='Contoh Anggrek Biru'),'isi','{}'::jsonb))$$,
  'Pendaftar bisa mengirim token nama yang dipilih');

select pg_temp.hrd_login('manager');
select throws_ok($$select public.hrd_nama_pendaftar('{}')$$,'42501',null,'Daftar nama khusus pendaftar');
select ok(exists(select from jsonb_array_elements(public.hrd_daftar_karyawan()->'karyawan') k where k->>'id'='UJI-P15A-01'),'Manager membaca daftar');
select ok(not public.hrd_detail_karyawan('{"id":"UJI-P15A-01"}') ? 'rahasia','Manager membaca detail tanpa rahasia');
select throws_ok($$select public.hrd_buka_rahasia('{"id":"UJI-P15A-01"}')$$,'42501',null,'Manager tidak bisa membuka rahasia');
select throws_ok($$select public.hrd_periksa_pengajuan('{}')$$,'42501',null,'Manager tidak bisa menyetujui');
select throws_ok($$select public.hrd_akses_karyawan('{}')$$,'42501',null,'Manager tidak bisa resign atau mencabut akses');
select throws_ok($$select public.hrd_impor_karyawan('[]')$$,'42501',null,'Manager tidak bisa impor');
select throws_ok($$select public.hrd_ubah_karyawan('{}')$$,'42501',null,'Manager tidak bisa mengubah');

select pg_temp.hrd_login('inventory');
select throws_ok($$select public.hrd_daftar_karyawan()$$,'42501',null,'Inventory tidak membaca data HRD');
select throws_ok($$select public.hrd_detail_karyawan('{"id":"UJI-P15A-01"}')$$,'42501',null,'Inventory tidak membaca detail HRD karyawan lain');
select throws_ok($$select public.hrd_periksa_pengajuan('{}')$$,'42501',null,'Inventory tidak bisa menyetujui');
select throws_ok($$select public.hrd_buka_rahasia('{}')$$,'42501',null,'Inventory tidak bisa membaca rahasia');
select throws_ok($$select public.hrd_akses_karyawan('{}')$$,'42501',null,'Inventory tidak bisa mencabut akses');
select throws_ok($$select public.hrd_impor_karyawan('[]')$$,'42501',null,'Inventory tidak bisa impor');

reset role;
-- Crew tanpa akun tetap memakai ID karyawan saat diabsenkan oleh wakil.
insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web)
values ('P104-owner',md5('p15a-owner')::uuid,'03','Owner Uji Pemulihan','Staff',true);
insert into hrd.broadcast(id,judul,isi,target,wajib,batas,pengirim_peran)
values (md5('p104-pemulihan')::uuid,'Pengumuman pemulihan','Isi sintetis.','semua',true,
  (statement_timestamp() at time zone 'Asia/Jakarta')::date,'hrd');
insert into hrd.broadcast_penerima(broadcast_id,karyawan_id)
values (md5('p104-pemulihan')::uuid,'UJI-P15A-01');
create function pg_temp.kiriman_p104(jenis text) returns jsonb language sql stable as $$
  select jsonb_build_object('id',md5('p104-pemulihan-'||jenis)::uuid,'jenis',jenis,
    'subjek_id','UJI-P15A-01','offline',true,'alasan_wakil','Perangkat tidak tersedia','alasan_lokasi','Lokasi sintetis',
    'waktu_hp',((statement_timestamp() at time zone 'Asia/Jakarta')::date-1+
      case when jenis='masuk' then time '11:00' else time '22:50' end) at time zone 'Asia/Jakarta')
$$;
insert into storage.objects(bucket_id,name)
select 'hrd-absensi',md5('p15a-owner')::uuid||'/'||md5('p104-pemulihan-'||jenis)::uuid||'.jpg'
from unnest(array['masuk','pulang']) jenis;
set local role authenticated;
select pg_temp.hrd_login('owner');
select ok(hrd_absen_hari()->'teman' @> '[{"id":"UJI-P15A-01","jenis":"masuk"}]',
  'Owner melihat subjek satu outlet walau Crew belum punya akun');
select throws_ok($$select hrd_catat_absen(pg_temp.kiriman_p104('masuk') || '{"subjek_id":"UJI-P15A-05"}')$$,
  '42501','AKSES_DITOLAK','Owner tetap ditolak jika mewakili subjek outlet lain');
select is(hrd_catat_absen(pg_temp.kiriman_p104('masuk'))->>'jenis','masuk','Owner bisa mencatat masuk bagi Crew tanpa akun');
select throws_ok($$select hrd_catat_absen(pg_temp.kiriman_p104('pulang'))$$,
  'P4601','Teman belum mengonfirmasi pengumuman wajib melalui akunnya.','Pulang Crew tanpa akun ditahan oleh kewajiban subjek');
select throws_ok($$select hrd_baca_broadcast(jsonb_build_object('id',md5('p104-pemulihan')::uuid,'konfirmasi',true,
  'karyawan_id','UJI-P15A-01'))$$,'42501','AKSES_DITOLAK','Owner tidak dapat mengonfirmasi atas nama Crew');
reset role;
select set_config('p15a.hubung',(select id::text from hrd.pengajuan_data where jenis='hubungkan_akun' and pengaju_id=md5('p15a-penghubung')::uuid),true);
select set_config('p15a.baru',(select id::text from hrd.pengajuan_data where jenis='daftar_baru' and pengaju_id=md5('p15a-pelamar')::uuid),true);
set local role authenticated;
select pg_temp.hrd_login('hrd');
select is(jsonb_array_length(public.hrd_detail_pengajuan(jsonb_build_object('id',current_setting('p15a.hubung')))->'kandidat'),1,
  'HRD hanya menerima nama yang dipilih');
select is(public.hrd_detail_pengajuan(jsonb_build_object('id',current_setting('p15a.hubung')))#>>'{kandidat,0,id}',
  'UJI-P15A-01','Kandidat pertama cocok dan berada di outlet yang dipilih');
select throws_ok($$select public.hrd_periksa_pengajuan(jsonb_build_object('id',current_setting('p15a.hubung'),'setuju',true,'karyawan_id','UJI-P15A-02'))$$,
  'P0001','Pilih karyawan dari outlet pengajuan.','HRD tidak bisa mengganti target pendaftar');
select is(public.hrd_periksa_pengajuan(jsonb_build_object('id',current_setting('p15a.hubung'),'setuju',true,'karyawan_id','UJI-P15A-01')),
  'UJI-P15A-01','HRD bisa menghubungkan akun yang benar');
select pg_temp.hrd_login('penghubung');
select ok(hrd_pengumuman(jsonb_build_object('id',md5('p104-pemulihan')::uuid)) @> '[{"wajib":true,"dikonfirmasi":null}]',
  'Setelah penautan, akun Crew menerima kewajiban pada catatan karyawan yang sama');
select is(hrd_m2_konteks(jsonb_build_object('tanggal_banding',
  (statement_timestamp() at time zone 'Asia/Jakarta')::date-1))#>>'{banding,bagian_kosong}',
  'pulang','Jika pulang belum tercatat, Riwayat menyediakan konteks Banding Pulang kosong setelah tanggal absen');
-- Cabang Banding membuktikan koreksi yang berlaku sambil membiarkan pengumuman belum dikonfirmasi.
-- Pulihkan kondisi uji agar skenario kirim ulang sesudah konfirmasi dapat berjalan terpisah.
savepoint p104_banding;
select lives_ok($$
  select hrd_m2_ajukan(jsonb_build_object('jenis','banding','rincian','lupa_absen','absen_kosong','pulang',
    'tanggal',(statement_timestamp() at time zone 'Asia/Jakarta')::date-1,'alasan','Jam pulang belum tercatat'))
$$,'Crew mengirim Banding Pulang kosong setelah tanggal absen berganti WIB');
select is((select r->>'status' from jsonb_array_elements(hrd_m2_daftar('{"lingkup":"sendiri"}')) r
  where r->>'rincian'='lupa_absen' and r->>'absen_kosong'='pulang'),
  'Menunggu HRD','Crew melihat Banding Pulang kosong menunggu putusan');
select set_config('p104.banding_id',(select r->>'id' from jsonb_array_elements(hrd_m2_daftar('{"lingkup":"sendiri"}')) r
  where r->>'rincian'='lupa_absen' and r->>'absen_kosong'='pulang'),true);
select pg_temp.hrd_login('hrd');
select lives_ok($$select hrd_m2_putuskan(jsonb_build_object('id',current_setting('p104.banding_id'),
  'putusan','Disetujui'))$$,'HRD menyetujui melalui putusan pengajuan yang berlaku');
select pg_temp.hrd_login('penghubung');
select is((select r->>'status' from jsonb_array_elements(hrd_m2_daftar('{"lingkup":"sendiri"}')) r
  where r->>'id'=current_setting('p104.banding_id')),
  'Disetujui','Crew menerima putusan Banding Pulang kosong');
select ok(hrd_pengumuman(jsonb_build_object('id',md5('p104-pemulihan')::uuid)) @> '[{"wajib":true,"dikonfirmasi":null}]',
  'Putusan Banding tidak mengonfirmasi pengumuman');
select pg_temp.hrd_login('owner');
select throws_ok($$select hrd_catat_absen(pg_temp.kiriman_p104('pulang'))$$,
  'P4601','Teman belum mengonfirmasi pengumuman wajib melalui akunnya.','Gerbang pulang tetap menahan kiriman setelah putusan Banding');
reset role;
select is((select count(*) from hrd.absen_kejadian where subjek_id='UJI-P15A-01' and jenis='pulang'),
  0::bigint,'Putusan Banding tidak membuat kejadian kamera');
rollback to savepoint p104_banding;
release savepoint p104_banding;
select lives_ok($$select hrd_baca_broadcast(jsonb_build_object('id',md5('p104-pemulihan')::uuid,'konfirmasi',true))$$,
  'Crew yang baru ditautkan mengonfirmasi pengumumannya sendiri');
select pg_temp.hrd_login('owner');
select is(hrd_catat_absen(pg_temp.kiriman_p104('pulang'))->>'id',md5('p104-pemulihan-pulang')::uuid::text,
  'Kiriman wakil semula dapat dicatat setelah akun subjek mengonfirmasi');
select is(hrd_catat_absen(pg_temp.kiriman_p104('pulang'))->>'id',md5('p104-pemulihan-pulang')::uuid::text,
  'Percobaan berikutnya dengan ID yang sama mengembalikan satu catatan');
reset role;
select is((select count(*)::integer from hrd.absen_kejadian where subjek_id='UJI-P15A-01'
  and pelaku_id='P104-owner' and jenis='pulang' and akun_pelaku=md5('p15a-owner')::uuid),1,
  'Catatan pulang tunggal mempertahankan identitas Owner sebagai pelaku');
set local role authenticated;
select pg_temp.hrd_login('hrd');
select results_eq($$
  select r.aksi,r.peran_pelaku::text
    from public.hrd_riwayat_akses r join public.hrd_terakhir_masuk() m on m.undangan_id=r.undangan_id
    where m.karyawan_id='UJI-P15A-01' order by r.id
$$,$$values ('diundang','hrd')$$,'P59: satu riwayat Crew untuk undangan dan tautan yang dibuat bersamaan');
select is(public.hrd_detail_karyawan('{"id":"UJI-P15A-01"}')->>'email_login',
  'uji•••'||chr(64)||'gmail.com','Gmail penghubung tertaut tampil tersamar');
select lives_ok($$select public.hrd_periksa_pengajuan(jsonb_build_object('id',current_setting('p15a.baru'),'setuju',true))$$,
  'HRD menyetujui karyawan baru');
select is(public.hrd_detail_karyawan('{"id":"UJI-P15A-01"}')#>>'{rahasia,nomor_rekening}','•••• 0000','Detail menyamarkan rekening');
select is((select count(*) from storage.objects where bucket_id='hrd-foto' and name='uji/ktp/foto-fiktif.jpg'),
  0::bigint,'Foto KTP tertutup sebelum pembukaan tercatat');
select is(public.hrd_buka_rahasia('{"id":"UJI-P15A-01"}')->>'nomor_rekening','fiktif-rekening-0000','HRD bisa membuka rahasia');
select is((select count(*) from storage.objects where bucket_id='hrd-foto' and name='uji/ktp/foto-fiktif.jpg'),
  0::bigint,'Foto KTP tetap tertutup setelah pembukaan rekening');
select is(public.hrd_buka_foto_ktp('{"id":"UJI-P15A-01"}'),'uji/ktp/foto-fiktif.jpg','HRD membuka foto KTP lewat RPC khusus');
select is((select count(*) from storage.objects where bucket_id='hrd-foto' and name='uji/ktp/foto-fiktif.jpg'),
  1::bigint,'HRD bisa membaca foto hanya setelah RPC audit');
select is(public.hrd_ubah_karyawan('{"id":"UJI-P15A-01","outlet_id":"02"}'),'UJI-P15A-01','HRD mengubah outlet');
select throws_ok($$select public.hrd_impor_karyawan('[]')$$,'42501',null,'HRD tidak menjalankan impor awal');

select pg_temp.hrd_login('pelamar-ewallet');
select throws_ok($$select public.hrd_ajukan_data(pg_temp.form_p15d(auth.uid(),'e-wallet'))$$,
  'P15E1','NIK sudah dipakai karyawan lain.','Server menolak NIK karyawan lain');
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

select throws_ok($$select data from hrd.pengajuan_data$$,'42501',null,'Crew tidak membaca tabel pengajuan');
select pg_temp.hrd_login('hrd');
select lives_ok($$select public.hrd_akses_karyawan(jsonb_build_object('id','UJI-P15A-01','aksi','resign',
  'tanggal_keluar',(now() at time zone 'Asia/Jakarta')::date,'jenis_resign','baik-baik'))$$,'HRD menyimpan resign');
reset role;
update hrd.karyawan set tanggal_keluar=(now() at time zone 'Asia/Jakarta')::date-1 where id='UJI-P15A-01';
set local role authenticated;
select pg_temp.hrd_login('penghubung');
select is(public.peran_saya(),null::public.peran,'Resign yang sudah efektif langsung menutup akses RPC');
select throws_ok($$select public.hrd_detail_karyawan('{}')$$,'42501',null,'Token lama kehilangan akses data diri');

select pg_temp.hrd_login('owner');
select throws_ok($$select public.hrd_impor_karyawan('[]')$$,'42501',null,'Owner web tidak bisa impor');
reset role;
select hasnt_column('hrd','karyawan_rahasia','kk','Kolom No. KK telah dihapus');
select throws_ok($$select hrd.impor_master('[{}]')$$,'P0001','Data karyawan sudah ada.','Impor awal menolak tabel berisi');
select is(hrd.impor_master(jsonb_build_array(jsonb_build_object('id','P15A-IM','outlet_id','02',
  'nama_lengkap','Contoh Impor','jabatan','Staff','tampil_di_web',true,'wajib_absen',true,'email',pg_temp.alamat_hrd('impor'),'nik','nik arsip','telepon','nomor arsip')),true)->>'undangan',
  '1','Impor postgres dengan flag ganti menyiapkan satu akun');
select is((select nik from hrd.karyawan_rahasia where karyawan_id='P15A-IM'),'nik arsip','NIK arsip disimpan tanpa validasi baru');
select is((select telepon from hrd.karyawan where id='P15A-IM'),'nomor arsip','HP arsip disimpan tanpa normalisasi');
select ok(exists(select from hrd.karyawan where id='UJI-P15A-01'),'Impor ganti mempertahankan ID yang tidak ikut di workbook');
set local role authenticated;
select pg_temp.hrd_login('impor');
select is(public.peran_saya(),'crew'::public.peran,'Pendaftar yang cocok dengan impor langsung menjadi crew');
select pg_temp.hrd_login('hrd');
select throws_ok($$select public.hrd_akses_karyawan('{"id":"P15A-IM","aksi":"cabut"}')$$,
  'P0001','Aksi akun belum dikenal.','RPC lama tidak dapat mencabut akses Crew');
reset role;
update hrd.karyawan set tanggal_keluar=(now() at time zone 'Asia/Jakarta')::date-1,jenis_resign='dikeluarkan' where id='P15A-IM';
set local role authenticated;
select pg_temp.hrd_login('impor');
select is(public.peran_saya(),null::public.peran,'Tanggal keluar yang sudah lewat menutup akses Crew');

reset role;
select is(public.periksa_token(jsonb_build_object('user_id',md5('p15a-penghubung')::uuid))#>>'{error,message}',
  'AKSES_DICABUT','Auth menolak refresh setelah tanggal keluar');
select is(public.periksa_token(jsonb_build_object('user_id',md5('p15a-impor')::uuid))#>>'{error,message}',
  'AKSES_DICABUT','Auth menolak refresh Crew setelah tanggal keluar');
select is((select k.tanggal_tercatat from hrd.karyawan k join hrd.pengajuan_data p on p.karyawan_id=k.id
  where p.id::text=current_setting('p15a.baru')),'2025-01-01'::date,'Tanggal bergabung tersimpan sesuai isian');
select is((select k.telepon from hrd.karyawan k join hrd.pengajuan_data p on p.karyawan_id=k.id
  where p.id::text=current_setting('p15a.baru')),'08000000000','HP dinormalisasi menjadi 08');
select is((select count(*) from hrd.karyawan_riwayat where karyawan_id='UJI-P15A-01' and aksi='Buka data sensitif'),
  1::bigint,'Pembukaan rahasia memiliki jejak audit');
select is((select sesudah->>'outlet_id' from hrd.karyawan_riwayat where karyawan_id='UJI-P15A-01' and aksi='Ubah data kerja'),
  '02','Perpindahan outlet tercatat');
select ok(not exists(select from hrd.pengajuan_data where jenis='perubahan' and pengaju_id=md5('p15a-penghubung')::uuid and data ? 'jabatan'),
  'Pengajuan perubahan tidak menerima kolom jabatan');
select is(public.periksa_undangan_baru(jsonb_build_object('user',jsonb_build_object('email',pg_temp.alamat_hrd('tidak-dikenal'),
  'app_metadata',jsonb_build_object('provider','google')))), '{}'::jsonb, 'Hook menerima Gmail Google yang belum dikenal');
select is(public.periksa_undangan_baru(jsonb_build_object('user',jsonb_build_object('email',pg_temp.alamat_hrd('tidak-dikenal'),
  'app_metadata',jsonb_build_object('provider','email'))))#>>'{error,message}', 'BELUM_DIUNDANG', 'Pendaftar hanya melalui Google');
select is(public.periksa_undangan_baru(jsonb_build_object('user',jsonb_build_object(
  'email',pg_temp.alamat_hrd('pekerja'),'app_metadata',jsonb_build_object('provider','google'))))#>>'{error,message}',
  'AKSES_DICABUT','Gmail lama ditolak saat masuk kembali');
select * from finish();
rollback;
