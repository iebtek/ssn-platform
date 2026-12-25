begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(27);

insert into public.undangan(alamat,peran)
select alias || chr(64) || 'example.test',peran::public.peran
from (values ('qa-p13a-owner','owner'), ('qa-p13a-manager','manager'), ('qa-p13a-inventory','inventory'), ('qa-p13a-hrd','hrd')) u(alias,peran);
insert into auth.users(id,email,raw_app_meta_data)
select md5(alias)::uuid,alias || chr(64) || 'example.test','{"provider":"google"}'
from (values ('qa-p13a-owner'),('qa-p13a-manager'),('qa-p13a-inventory'),('qa-p13a-hrd')) u(alias);

create function pg_temp.jadwal() returns jsonb language sql as $$
  select '{"setiap":1,"periode":"minggu","hari":["Senin","Kamis"],"urutan":"pertama","tanggal":1,"bulanan":"hari","mulai":"2026-12-01"}'::jsonb
$$;
create function pg_temp.baris(jenis text) returns jsonb language sql as $$
  select r from jsonb_array_elements(ck_opname_hari_ini('2026-12-03')->'baris') r
    where r->>'nama'='P13a ' || jenis
$$;

set local role authenticated;
select set_config('request.jwt.claim.sub',md5('qa-p13a-owner')::uuid::text,true);
create temp table resep_uji as select ck_acuan_baru('{"nama":"P13a produk","jenis":"Produk","satuan_hasil":"g"}') hasil;
create temp table sub_uji as select ck_acuan_baru('{"nama":"P13a sub","jenis":"Sub Produk","satuan_hasil":"g"}') hasil;
create temp table bahan_uji as select ck_simpan_bahan(jsonb_build_object('nama','P13a bahan','sku','P13A-B',
  'monitor',true,'frekuensi_opname',pg_temp.jadwal(),'satuan','[{"satuan":"g","konversi_ke_dasar":1}]'::jsonb)) id;
select is((ck_acuan_produksi(jsonb_build_object('produk_id',hasil->>'produk_id'))->0->'frekuensi_opname'),
  'null'::jsonb,'produk baru tanpa jadwal') from resep_uji;
create temp table versi_awal as select ck_acuan_produksi(jsonb_build_object('produk_id',hasil->>'produk_id'))->0->'versi' versi from resep_uji;
select lives_ok($$select ck_ubah_jadwal_opname_produk((hasil->>'produk_id')::uuid,pg_temp.jadwal()) from resep_uji$$,'Owner menyimpan');
select is(ck_acuan_produksi(jsonb_build_object('produk_id',hasil->>'produk_id'))->0->'frekuensi_opname',
  pg_temp.jadwal(),'format dan tanggal mulai tersimpan') from resep_uji;
select is(ck_acuan_produksi(jsonb_build_object('produk_id',hasil->>'produk_id'))->0->'versi',
  (select versi from versi_awal),'jadwal tanpa versi baru') from resep_uji;
select throws_ok($$select ck_ubah_jadwal_opname_produk((hasil->>'produk_id')::uuid,pg_temp.jadwal()) from sub_uji$$,
  '22023','PRODUK_JADWAL_TIDAK_SAH','Sub Produk ditolak');
select throws_ok($$select ck_ubah_jadwal_opname_produk((hasil->>'produk_id')::uuid,pg_temp.jadwal() || '{"hari":[]}'::jsonb) from resep_uji$$,
  '22023','JADWAL_OPNAME_TIDAK_SAH','jadwal mingguan tanpa hari ditolak');
select throws_ok($$select ck_ubah_jadwal_opname_produk((hasil->>'produk_id')::uuid,pg_temp.jadwal() || '{"mulai":"2026-02-30"}'::jsonb) from resep_uji$$,
  '22023','JADWAL_OPNAME_TIDAK_SAH','tanggal mulai salah ditolak');
create temp table ubah_jenis as select ck_acuan_baru('{"nama":"P13a ubah jenis","jenis":"Produk","satuan_hasil":"g"}') hasil;
select ck_ubah_jadwal_opname_produk((hasil->>'produk_id')::uuid,pg_temp.jadwal()) from ubah_jenis;
select lives_ok($$select ck_simpan_draf_resep(hasil || '{"jenis":"Sub Produk"}'::jsonb) from ubah_jenis$$,
  'Draf pertama tetap boleh berubah menjadi Sub Produk');
select is(ck_acuan_produksi(jsonb_build_object('produk_id',hasil->>'produk_id'))->0->'frekuensi_opname',
  'null'::jsonb,'jadwal dilepas saat beralih ke Sub Produk') from ubah_jenis;

reset role;
create temp table varian_uji as
  with baru as (insert into ck.produk(kode,nama,jenis_produk,satuan_hasil,produk_induk_id)
  values ('P13A-V','P13a varian','Varian','pak',(select (hasil->>'produk_id')::uuid from resep_uji)) returning id)
  select id from baru;
grant select on varian_uji to authenticated;
insert into ck.bahan(kode,sku,nama,monitor,frekuensi_opname,status)
values ('P13A-OFF','P13A-OFF','P13a nonaktif',true,pg_temp.jadwal(),'nonaktif');

set local role authenticated;
select throws_ok($$select ck_ubah_jadwal_opname_produk(id,pg_temp.jadwal()) from varian_uji$$,
  '22023','PRODUK_JADWAL_TIDAK_SAH','Varian ditolak');
select set_config('request.jwt.claim.sub',md5('qa-p13a-manager')::uuid::text,true);
select lives_ok($$select ck_ubah_jadwal_opname_produk((hasil->>'produk_id')::uuid,null) from resep_uji$$,'Manager boleh menghapus');
select is(ck_acuan_produksi(jsonb_build_object('produk_id',hasil->>'produk_id'))->0->'frekuensi_opname',
  'null'::jsonb,'null menghapus jadwal') from resep_uji;
select lives_ok($$select ck_ubah_jadwal_opname_produk((hasil->>'produk_id')::uuid,pg_temp.jadwal()) from resep_uji$$,'Manager boleh menyimpan');
select set_config('request.jwt.claim.sub',md5('qa-p13a-inventory')::uuid::text,true);
select throws_ok($$select ck_ubah_jadwal_opname_produk((hasil->>'produk_id')::uuid,null) from resep_uji$$,
  '42501','AKSES_DITOLAK','Inventory tidak boleh mengubah jadwal');
select is(ck_opname_hari_ini()->>'tanggal',((now() at time zone 'Asia/Jakarta')::date)::text,'default memakai tanggal Jakarta');
select is(pg_temp.baris('produk')->>'jenis_item','produk','produk aktif tercakup');
select is(pg_temp.baris('bahan')->>'jenis_item','bahan','bahan aktif tercakup');
select is(pg_temp.baris('nonaktif'),null::jsonb,'bahan nonaktif diabaikan');

reset role;
insert into ck.stok_opname(id,nomor,tanggal,status,dibuat_oleh,dibuat_pada)
select md5(nomor)::uuid,nomor,tanggal::date,status,md5('qa-p13a-owner')::uuid,waktu::timestamptz
from (values ('P13A-FINAL-1','2026-12-01','Tersimpan','2026-12-01T09:00Z'),
 ('P13A-FINAL-2','2026-12-03','Tersimpan','2026-12-03T09:00Z'),
 ('P13A-VOID','2026-12-03','Void','2026-12-03T10:00Z'),
 ('P13A-DRAF-1','2026-12-03','Draf','2026-12-03T11:00Z'),
 ('P13A-DRAF-2','2026-12-03','Draf','2026-12-03T12:00Z')) d(nomor,tanggal,status,waktu);
insert into ck.stok_opname_baris(opname_id,urutan,jenis_item,item_id,rincian_satuan,stok_fisik)
select md5(nomor)::uuid,urutan,jenis::ck.jenis_item,item,'{}'::jsonb,fisik
from (values
 ('P13A-FINAL-1',1,'produk',(select (hasil->>'produk_id')::uuid from resep_uji),0),
 ('P13A-FINAL-2',1,'produk',(select id from varian_uji),1),
 ('P13A-FINAL-2',2,'produk',(select (hasil->>'produk_id')::uuid from resep_uji),null),
 ('P13A-FINAL-2',3,'bahan',(select id from bahan_uji),3),
 ('P13A-VOID',1,'produk',(select (hasil->>'produk_id')::uuid from resep_uji),8),
 ('P13A-DRAF-1',1,'bahan',(select id from bahan_uji),null),
 ('P13A-DRAF-2',1,'produk',(select (hasil->>'produk_id')::uuid from resep_uji),null)
) r(nomor,urutan,jenis,item,fisik);

set local role authenticated;
select is(pg_temp.baris('produk')->>'terakhir','2026-12-01','Belum dikemas nol dihitung, varian/kolom kosong/Void bukan patokan');
select is(pg_temp.baris('bahan')->>'terakhir','2026-12-03','bahan final ditemukan');
select is(pg_temp.baris('produk')->>'draf_nomor','P13A-DRAF-2','draf barang meski fisik kosong');
select is(pg_temp.baris('bahan')->>'draf_nomor','P13A-DRAF-1','draf per barang tidak harus sama dengan draf terbaru');
select is(ck_opname_hari_ini('2026-12-03')->'draf',jsonb_build_object('id',md5('P13A-DRAF-2')::uuid,'nomor','P13A-DRAF-2'),'draf terbaru');
select is(ck_opname_hari_ini('2026-12-02')->'draf','null'::jsonb,'draf hanya pada tanggal diminta');
select is(ck_beranda()->'opname',ck_opname_hari_ini(),'Beranda memakai kontrak yang sama pada tanggal Jakarta');
select set_config('request.jwt.claim.sub',md5('qa-p13a-hrd')::uuid::text,true);
select throws_ok($$select ck_opname_hari_ini()$$,'42501','AKSES_DITOLAK','akun luar CK ditolak');
select throws_ok($$select ck_beranda()$$,'42501','AKSES_DITOLAK','Beranda tetap menolak akun luar CK');

select * from finish();
rollback;
