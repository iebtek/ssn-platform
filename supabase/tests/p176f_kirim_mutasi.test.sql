begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(14);

select has_table('outlet','kirim_mutasi','Tabel dokumen Kirim Mutasi tersedia');
select has_table('outlet','kirim_mutasi_baris','Tabel baris Kirim Mutasi tersedia');
select has_table('outlet','kirim_mutasi_riwayat','Riwayat Kirim Mutasi tersedia');
select has_table('outlet','aksi_kirim_mutasi','Idempotensi Kirim Mutasi tersedia');
select has_column('outlet','kirim_mutasi','asal_id','Kirim Mutasi menyimpan outlet asal');
select has_column('outlet','kirim_mutasi','tujuan_id','Kirim Mutasi menyimpan outlet tujuan');
select has_column('outlet','kirim_mutasi_baris','sku','Baris menyimpan snapshot SKU');
select has_column('outlet','kirim_mutasi_baris','harga_modal','Baris menyimpan snapshot harga modal yang boleh kosong');
select has_column('hrd','ambil_barang','kirim_mutasi_id','Tugas Logistik merujuk Kirim Mutasi');
select ok(not has_table_privilege('authenticated','outlet.kirim_mutasi','SELECT'),'Tabel Kirim Mutasi privat');
select ok(not has_function_privilege('anon','public.outlet_simpan_kirim_mutasi(jsonb)','EXECUTE'),'Anon tidak dapat menyimpan');
select ok(has_function_privilege('authenticated','public.outlet_simpan_kirim_mutasi(jsonb)','EXECUTE'),'Authenticated dapat memakai RPC simpan');
select ok(has_function_privilege('authenticated','public.outlet_aksi_kirim_mutasi(jsonb)','EXECUTE'),'Authenticated dapat memakai RPC aksi');
select ok(has_function_privilege('authenticated','public.outlet_detail_kirim_mutasi(jsonb)','EXECUTE'),'Authenticated dapat membaca detail melalui RPC');

rollback;
