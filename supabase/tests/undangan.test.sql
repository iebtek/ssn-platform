begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();

create function pg_temp.faktur_dengan_foto(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare foto text:=auth.uid()::text||'/'||gen_random_uuid()::text||'.png';
begin
  insert into storage.objects(bucket_id,name) values('ck-nota',foto);
  return public.ck_simpan_faktur(data||jsonb_build_object('foto_nota',array[foto]));
end $$;

-- Satu transaksi QA lokal. Pulihkan daftar persis seperti semula saat rollback.
truncate table hrd.pemberitahuan, public.profil, public.undangan;
set constraints all immediate;

create function pg_temp.alamat(text) returns text language sql immutable as $$ select $1 || chr(64) || case when $1='pendaftar' then 'gmail.com' else 'example.test' end $$;
create function pg_temp.uid(text) returns uuid language sql immutable as $$ select md5('uji-p1-' || $1)::uuid $$;
create function pg_temp.pengguna(n text, provider text default 'google') returns void language sql as $$
  insert into auth.users (id,email,raw_app_meta_data) values (pg_temp.uid(n),pg_temp.alamat(n),jsonb_build_object('provider',provider))
$$;
create function pg_temp.hook(n text, provider text) returns jsonb language sql as $$
  select public.periksa_undangan_baru(jsonb_build_object('user',jsonb_build_object(
    'email',pg_temp.alamat(n),'app_metadata',jsonb_build_object('provider',provider))))
$$;
insert into public.undangan (alamat,peran)
  select upper(pg_temp.alamat(r::text)),r from unnest(enum_range(null::public.peran)) r;
select is((select count(*) from public.undangan where alamat = lower(alamat)),cardinality(enum_range(null::public.peran))::bigint,'alamat disimpan huruf kecil');
select throws_ok($$insert into public.undangan(alamat,peran) values (upper(pg_temp.alamat('owner')),'hrd')$$,'23505',null,'alamat unik');
select is(pg_temp.hook('baru','google') #>> '{error,message}', 'BELUM_DIUNDANG','hook menolak akun non-Gmail tanpa undangan');
select is(pg_temp.hook('owner','email') #>> '{error,message}', 'BELUM_DIUNDANG','hook memerlukan Google');
select is(pg_temp.hook('owner','google'), '{}'::jsonb,'hook mengizinkan Google yang diundang');
select throws_ok($$select pg_temp.pengguna('baru')$$,'P0001','BELUM_DIUNDANG','pembuatan akun ditolak walau tanpa hook');
select throws_ok($$select pg_temp.pengguna('owner','email')$$,'P0001','BELUM_DIUNDANG','penyedia selain Google ditolak');
select is((select count(*) from auth.users where id=pg_temp.uid('baru')),0::bigint,'tanpa undangan tidak memiliki akun');
select is((select count(*) from public.profil where id=pg_temp.uid('baru')),0::bigint,'tanpa undangan tidak memiliki profil');
select throws_ok($$insert into auth.sessions(id,user_id) values(gen_random_uuid(),pg_temp.uid('baru'))$$,'23503',null,'tanpa undangan tidak memperoleh sesi');
insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,email)
values('UJI-UNDANGAN-CREW','03','Contoh Crew','Staff',true,pg_temp.alamat('crew'));
select is(pg_temp.hook('pendaftar','google'),'{}'::jsonb,'Gmail Google dapat masuk sebagai pendaftar');
select lives_ok($$select pg_temp.pengguna('pendaftar')$$,'Gmail Google memperoleh profil pendaftar');
set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('pendaftar')::text,true);
select is(public.peran_saya(),null::public.peran,'Pendaftar tidak mendapat peran');
select is_empty('select id from public.profil','Pendaftar tidak membaca profil');
select is_empty('select id from public.undangan','Pendaftar tidak membaca undangan');
select throws_ok('select public.hrd_daftar_karyawan()','42501',null,'Pendaftar tidak membaca karyawan');
reset role;
select pg_temp.pengguna(r::text) from unnest(enum_range(null::public.peran)) r;
select throws_ok($$update public.undangan set aktif=false where peran='owner'$$,'P0001','OWNER_TERAKHIR','Owner terakhir tidak bisa dicabut');
select throws_ok($$update public.undangan set peran='hrd' where peran='owner'$$,'P0001','OWNER_TERAKHIR','Owner terakhir tidak bisa diturunkan');
set local role authenticated;
-- Jalur Owner yang dipakai API, memakai pembuat data contoh yang sudah ada.
savepoint p59_riwayat;
select set_config('request.jwt.claim.sub',pg_temp.uid('owner')::text,true);
insert into public.undangan(alamat,peran) values (pg_temp.alamat('p59-pengelola'),'inventory');
update public.undangan set aktif=false where alamat=pg_temp.alamat('p59-pengelola');
update public.undangan set aktif=true where alamat=pg_temp.alamat('p59-pengelola');
select results_eq($$
  select r.aksi from public.hrd_riwayat_akses r
  join public.undangan u on u.id=r.undangan_id
  where u.alamat=pg_temp.alamat('p59-pengelola') order by r.id
$$, $$values ('diundang'),('dicabut'),('diaktifkan')$$, 'P59: satu peristiwa audit per aksi undang, cabut dan aktifkan via API Owner');
rollback to savepoint p59_riwayat;
create function pg_temp.cek_peran(r public.peran) returns setof text language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub',pg_temp.uid(r::text)::text,true);
  return next is(public.peran_saya(), r, r || ' mendapatkan peran dari undangan');
  return next is(public.boleh_lihat_harga(),r in ('owner','manager','inventory','purchasing','finance'),r || ' hak harga sesuai');
  return next is((select array_agg(id) from public.profil),array[pg_temp.uid(r::text)],r || ' hanya membaca profil sendiri');
  return next is((select count(*) from public.undangan),case when r='owner' then cardinality(enum_range(null::public.peran)) else 0 end::bigint,r || ' visibilitas undangan');
  if r <> 'owner' then
    return next throws_ok($q$insert into public.undangan(alamat,peran) values(pg_temp.alamat('lain'),'owner')$q$,'42501',null,r || ' tidak dapat mengundang');
    return next is_empty($q$update public.undangan set peran='owner' returning id$q$,r || ' tidak dapat mengganti peran');
  end if;
end $$;
select pg_temp.cek_peran(r) from unnest(enum_range(null::public.peran)) r;
-- Gunakan identitas sementara yang sama untuk menguji RPC dan view CK.
set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('purchasing')::text,true);
create temporary table contoh_ck as select
 public.ck_simpan_bahan('{"nama":"Bahan uji","sku":"U-B","satuan":[{"satuan":"g","sku":"U-G","konversi_ke_dasar":1,"harga_beli":7}]}') bahan,
 public.ck_simpan_supplier('{"nama":"Supplier uji","telepon":"fiktif"}') supplier;
select throws_ok($q$select public.ck_simpan_bahan(jsonb_build_object('id',(select bahan from contoh_ck),'nama','Bahan uji','sku','U-B','satuan',
 '[{"satuan":"kg","sku":"U-G","konversi_ke_dasar":1}]'::jsonb))$q$,'P0001','SATUAN_DASAR_TERKUNCI','dasar terkunci sejak simpan');
select set_config('request.jwt.claim.sub',pg_temp.uid('inventory')::text,true);
create temporary table opname_ck as select public.ck_simpan_opname(jsonb_build_object('tanggal','2026-11-20','baris',
 jsonb_build_array(jsonb_build_object('item_id',bahan,'rincian_satuan','{"g":100}'::jsonb)))) hasil from contoh_ck;
create temporary table terbuang_ck as
select jsonb_build_object('tanggal','2026-11-21','baris',
 jsonb_build_array(jsonb_build_object('item_id',bahan,'qty',30,'alasan','Rusak'))) payload from contoh_ck;
alter table terbuang_ck add column hasil jsonb;
update terbuang_ck set hasil = public.ck_simpan_terbuang(payload || '{"draf":true}');
insert into storage.objects(bucket_id, name, metadata)
 select 'ck-terbuang-foto', b.terbuang_id || '/' || b.id || '.jpg', '{"mimetype":"image/jpeg","size":100}'
 from ck_stok_terbuang_baris b, terbuang_ck t where b.terbuang_id=(t.hasil->>'id')::uuid;
select public.ck_simpan_terbuang(payload || jsonb_build_object('id',hasil->>'id')) from terbuang_ck;
select set_config('request.jwt.claim.sub',pg_temp.uid('purchasing')::text,true);
select public.ck_putuskan_terbuang(jsonb_build_object('id',hasil->>'id','keputusan','setujui',
  'diubah_pada',(select d.diubah_pada from ck_stok_terbuang d where d.id=(hasil->>'id')::uuid))) from terbuang_ck;
select set_config('request.jwt.claim.sub',pg_temp.uid('inventory')::text,true);
select throws_ok($q$select public.ck_void_opname(jsonb_build_object('id',(select hasil->>'id' from opname_ck),'alasan_void','Uji'))$q$,
 'P0001','STOK_MINUS','Void Opname gagal jika saldo kemudian minus');
select is((select saldo::numeric from ck_stok_saldo where item_id=(select bahan from contoh_ck)),70::numeric,'saldo tetap 70');
select is((select count(*) from ck_kartu_stok where item_id=(select bahan from contoh_ck)),2::bigint,'penolakan tidak menambah kartu');
select throws_ok($q$select public.ck_hapus_supplier(jsonb_build_object('id',(select supplier from contoh_ck)))$q$,'42501','AKSES_DITOLAK','Inventory tidak menghapus');
select set_config('request.jwt.claim.sub',pg_temp.uid('purchasing')::text,true);
create temporary table pesanan_ck as select public.ck_simpan_po(jsonb_build_object('tanggal','2026-11-22','supplier_id',supplier,'baris',
 jsonb_build_array(jsonb_build_object('bahan_id',bahan,'qty',10,'harga_satuan',8)))) hasil from contoh_ck;
select set_config('request.jwt.claim.sub',pg_temp.uid('inventory')::text,true);
create temporary table faktur_ck as select pg_temp.faktur_dengan_foto(jsonb_build_object('tanggal','2026-11-22','po_id',b.po_id,'baris',
 jsonb_build_array(jsonb_build_object('bahan_id',b.bahan_id,'po_baris_id',b.id,'qty_diterima',5,'harga_satuan',8)))) hasil
 from ck_purchase_order_baris b where b.po_id=(select (hasil->>'id')::uuid from pesanan_ck);
select is((select status from ck_purchase_order where id=(select (hasil->>'id')::uuid from pesanan_ck)),'Diproses','penerimaan parsial');
select is((select harga_modal::numeric from ck_stok_saldo where item_id=(select bahan from contoh_ck)),8::numeric,'harga modal faktur');
select set_config('request.jwt.claim.sub',pg_temp.uid('purchasing')::text,true);
select public.ck_void_faktur(jsonb_build_object('id',hasil->>'id','alasan_void','Uji')) from faktur_ck;
select is((select status from ck_purchase_order where id=(select (hasil->>'id')::uuid from pesanan_ck)),'Menunggu','Void mengembalikan status');
create function pg_temp.akses_ck(r text) returns setof text language plpgsql as $$
declare v record; boleh boolean:=r in ('owner','manager','inventory','purchasing','finance'); q text;
begin
 perform set_config('request.jwt.claim.sub',pg_temp.uid(r)::text,true);
 return next is(public.boleh_buka_ck(),boleh,r||' akses CK');
 if boleh then
   return next is((select harga_beli::numeric from public.ck_bahan_satuan where sku='U-G'),7::numeric,r||' dapat harga');
 else
   for v in select table_name from information_schema.tables where table_schema='public' and left(table_name,3)='ck_' loop
     return next is_empty(format('select * from public.%I',v.table_name),r||' '||v.table_name);
   end loop;
   for v in select proname from pg_proc where pronamespace='public'::regnamespace and left(proname,3)='ck_' and proname<>'ck_boleh_menulis' loop
     q:=case v.proname
       when 'ck_rekap_stok' then 'current_date,current_date'
       when 'ck_opname_hari_ini' then 'null::date'
       when 'ck_po_belum_difaktur' then 'null::date'
       when 'ck_ubah_jadwal_opname_produk' then 'null::uuid,null::jsonb'
       when 'ck_kategori_daftar' then '''bahan'''
       when 'ck_kategori_tambah' then 'null::text,''bahan'''
       when 'ck_kategori_ubah' then 'null::uuid,null::text'
       when 'ck_kategori_hapus' then 'null::uuid'
       else '''{}''::jsonb'
     end;
     return next throws_ok(format('select public.%I(%s)',v.proname,q),'42501','AKSES_DITOLAK',r||' '||v.proname);
   end loop;
 end if;
 return next throws_ok('select * from ck.kartu_stok','42501',null,r||' tabel privat');
end $$;
select pg_temp.akses_ck(r) from unnest(array['owner','manager','inventory','purchasing','finance','hrd','logistik','baru','crew','pendaftar']) r;
reset role;
select throws_ok('update ck.kartu_stok set perubahan=0','P0001','KARTU_HANYA_TAMBAH','UPDATE ditolak');
select throws_ok('delete from ck.kartu_stok','P0001','KARTU_HANYA_TAMBAH','DELETE ditolak');

set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('owner')::text,true);
insert into public.undangan(alamat,peran) values(pg_temp.alamat('lain'),'hrd');
select is((select diundang_oleh from public.undangan where alamat=pg_temp.alamat('lain')),pg_temp.uid('owner'),'pencatat undangan berasal dari sesi');
update public.undangan set peran='inventory',aktif=false where alamat=pg_temp.alamat('hrd');
select set_config('request.jwt.claim.sub',pg_temp.uid('hrd')::text,true);
select pg_temp.akses_ck('hrd');
select is(public.peran_saya(),null::public.peran,'sesi dicabut tidak mendapat peran');
select is(public.boleh_lihat_harga(),false,'sesi dicabut tidak dapat harga');
select is_empty('select id from public.profil','sesi dicabut tidak melihat profil');
select is_empty('select id from public.undangan','sesi dicabut tidak melihat undangan');
reset role;
select is(public.periksa_token(jsonb_build_object('user_id',pg_temp.uid('hrd'))) #>> '{error,message}','AKSES_DICABUT','Auth menolak memperbarui token pengguna dicabut');
select is(pg_temp.hook('hrd','google') #>> '{error,message}','AKSES_DICABUT','hook membedakan dicabut');
select is(public.periksa_token(jsonb_build_object('user_id',pg_temp.uid('hrd'),'authentication_method','oauth')) #>> '{error,message}','AKSES_DICABUT','Auth menolak penerbitan token login baru setelah dicabut');
update public.undangan set aktif=true where alamat=pg_temp.alamat('hrd');
set local role authenticated;
select is(public.peran_saya(),'inventory'::public.peran,'aktif kembali memakai peran baru');
select throws_ok('select public.periksa_undangan_baru(null)','42501',null,'hook tidak dapat dipanggil pengguna');
set local role anon;
select throws_ok('select * from public.undangan','42501',null,'anon tidak boleh membaca undangan');
select * from finish();
rollback;
