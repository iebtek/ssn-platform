begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(6);

insert into public.undangan(alamat,peran) values('p11i-owner'||chr(64)||'example.test','owner');
insert into auth.users(id,email,raw_app_meta_data)
values(md5('p11i-owner')::uuid,'p11i-owner'||chr(64)||'example.test','{"provider":"google"}');

-- Impor lama baru mengambil kunci ini saat memproses produk, sesudah menulis bahan.
create function pg_temp.periksa_kunci_impor() returns trigger language plpgsql as $$
begin
  if new.nama='Bahan Uji P11i' and not exists(
    select from pg_locks where pid=pg_backend_pid() and locktype='advisory' and granted
      and mode='ExclusiveLock' and classid=20261130 and objid=9 and objsubid=2
  ) then
    raise exception 'Impor harus memegang kunci Acuan sebelum menulis bahan';
  end if;
  return new;
end $$;
create trigger uji_urutan_kunci before insert or update on ck.bahan
  for each row execute function pg_temp.periksa_kunci_impor();

set local role authenticated;
select set_config('request.jwt.claim.sub',md5('p11i-owner')::uuid::text,true);
select is(ck_impor_awal('{
  "bahan":[{"nama":"Bahan Uji P11i","harga_modal_awal":5,"satuan":[{"satuan":"g","konversi_ke_dasar":1}]}],
  "produk":[{"nama":"Produk Impor P11i","satuan_hasil":"g","jenis_produk":"Produksi","disimpan_sebagai_stok":true}],
  "supplier":[{"nama":"Supplier Uji P11i"}]
}'),'{"dibuat":3,"diperbarui":0,"dilewati":0}'::jsonb,'impor memakai kunci Acuan dan melaporkan tiga baris');
select is((select harga_modal_awal::numeric from ck_bahan where nama='Bahan Uji P11i'),5::numeric,'modal awal bahan tersimpan');
select is((select satuan_hasil::text from ck_produk where nama='Produk Impor P11i'),'g','produk induk tersimpan');
select is((select count(*) from ck_supplier where nama='Supplier Uji P11i'),1::bigint,'supplier tersimpan');

select lives_ok($$select ck_acuan_baru('{"nama":"Acuan Uji P11i","satuan_hasil":"g"}')$$,
  'simpan produk Acuan berhasil dengan kunci yang masih dipegang transaksi');
select is((select p #>> '{versi,0,status}' from jsonb_array_elements(ck_acuan_produksi()) p where p->>'nama'='Acuan Uji P11i'),
  'Draf','produk Acuan memiliki Draf tersimpan');

select * from finish();
rollback;
