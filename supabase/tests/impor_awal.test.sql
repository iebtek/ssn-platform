begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public,extensions;
select no_plan();

-- Sumber peran tetap peran_saya() nyata, termasuk trigger pembuatan profil.
insert into public.undangan(alamat,peran)
  select 'p3i-'||r||chr(64)||'example.test',r from unnest(enum_range(null::public.peran)) r;
insert into auth.users(id,email,raw_app_meta_data)
  select md5('p3i-'||r)::uuid,'p3i-'||r||chr(64)||'example.test','{"provider":"google"}'::jsonb
  from unnest(enum_range(null::public.peran)) r;
set local role authenticated;
select set_config('request.jwt.claim.sub',md5('p3i-owner')::uuid::text,true);
create temp table payload as select '{
  "bahan":[{"nama":"Tepung Uji","kategori":"Bubuk Uji","satuan":[{"satuan":"g","konversi_ke_dasar":"1"}],"harga_modal_awal":"4"}],
  "produk":[{"nama":"Hasil Uji Kecil","jenis_produk":"Kemasan_Ulang","produk_induk":"Hasil Uji","satuan_hasil":"pcs","disimpan_sebagai_stok":false},
    {"nama":"Hasil Uji","jenis_produk":"Produksi","satuan_hasil":"g","disimpan_sebagai_stok":true}],
  "supplier":[{"nama":"Pemasok Uji Awal","keterangan":"Catatan uji"}]}'::jsonb as d;
select is(ck_impor_awal(d),'{"dibuat":4,"diperbarui":0,"dilewati":0}'::jsonb,'buat seluruh master atomik') from payload;
select is(ck_impor_awal(d),'{"dibuat":0,"diperbarui":0,"dilewati":4}'::jsonb,'ulang semua identik') from payload;
select ok(sku=kode,'SKU bahan kosong memakai kode sistem') from ck_bahan where nama='Tepung Uji';
select ok(s.saldo=0 and s.harga_modal=4,'saldo nol dengan harga modal awal') from ck_stok_saldo s
 join ck_bahan b on b.id=s.item_id where b.nama='Tepung Uji';
select is(p.produk_induk_id,i.id,'induk terhubung walau anak masuk dulu') from ck_produk p,ck_produk i
 where p.nama='Hasil Uji Kecil' and i.nama='Hasil Uji';
select ok(telepon is null,'impor boleh tanpa telepon') from ck_supplier where nama='Pemasok Uji Awal';
select throws_ok($$select ck_simpan_supplier('{"nama":"Manual","telepon":" "}')$$,'P0001','TELEPON_WAJIB','manual wajib telepon');
select throws_ok($$select ck_simpan_supplier(jsonb_build_object('id',id,'nama',nama)) from ck_supplier where nama='Pemasok Uji Awal'$$,
 'P0001','TELEPON_WAJIB','edit manual hasil impor wajib telepon');
select ck_simpan_supplier(jsonb_build_object('id',id,'nama',nama,'telepon','fiktif','keterangan',keterangan))
 from ck_supplier where nama='Pemasok Uji Awal';
update payload set d=jsonb_set(jsonb_set(jsonb_set(d,'{bahan,0,nama}','"TEPUNG UJI"'),
 '{produk,1,nama}','"HASIL UJI"'),'{supplier,0,nama}','"PEMASOK UJI AWAL"');
select is(ck_impor_awal(d),'{"dibuat":0,"diperbarui":3,"dilewati":1}'::jsonb,'kapitalisasi memperbarui ID yang sama') from payload;
select is(telepon,'fiktif','impor ulang menjaga telepon manual') from ck_supplier where nama='PEMASOK UJI AWAL';
select throws_ok($$select ck_impor_awal(jsonb_build_object('produk','[]'::jsonb,'supplier','[]'::jsonb,'bahan',
 jsonb_build_array(d#>'{bahan,0}'||'{"nama":"Uji satu","sku":"UJI-SAMA"}'::jsonb,
 d#>'{bahan,0}'||'{"nama":"Uji dua","sku":"uji-sama"}'::jsonb))) from payload$$,
 'P0001','SKU_KEMBAR','konflik SKU membatalkan batch');
select is_empty($$select id from ck_bahan where nama='Uji satu'$$,'baris sebelum galat ikut batal');
select throws_ok($$select ck_impor_awal('{}')$$,'P0001','FORMAT_IMPOR','format salah ditolak');
create function pg_temp.tolak(r text) returns text language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub',md5('p3i-'||r)::uuid::text,true);
  return throws_ok($q$select ck_impor_awal('{}')$q$,'42501','AKSES_DITOLAK',r||' ditolak');
end $$;
select pg_temp.tolak(r) from unnest(array['manager','inventory','hrd','logistik','asing']) r;
select * from finish();
rollback;
