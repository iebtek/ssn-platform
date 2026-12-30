select plan(18);

select has_table('outlet','terima_mutasi','Tabel Terima Mutasi tersedia');
select has_table('outlet','terima_mutasi_baris','Baris Terima Mutasi tersedia');
select has_table('outlet','terima_mutasi_riwayat','Riwayat Terima Mutasi tersedia');
select has_table('outlet','kirim_mutasi_sisa','Tabel penutupan sisa tersedia');
select has_column('outlet','terima_mutasi','kirim_id','Terima Mutasi merujuk Kirim Mutasi');
select has_column('outlet','terima_mutasi_baris','qty_dasar','Baris menyimpan jumlah dasar');
select has_column('outlet','terima_mutasi_baris','harga_modal','Baris menyimpan snapshot harga');
select has_function('public','outlet_opsi_terima_mutasi',array['jsonb'],'RPC opsi tersedia');
select has_function('public','outlet_daftar_terima_mutasi',array['jsonb'],'RPC daftar tersedia');
select has_function('public','outlet_detail_terima_mutasi',array['jsonb'],'RPC detail tersedia');
select has_function('public','outlet_simpan_terima_mutasi',array['jsonb'],'RPC simpan tersedia');
select has_function('public','outlet_aksi_terima_mutasi',array['jsonb'],'RPC aksi tersedia');
select has_function('public','outlet_tutup_sisa_mutasi',array['jsonb'],'RPC tutup sisa tersedia');
select has_function('public','outlet_cetak_terima_mutasi',array['jsonb'],'RPC cetak tersedia');
select ok(not has_table_privilege('authenticated','outlet.terima_mutasi','SELECT'),'Tabel Terima Mutasi privat');
select ok(has_function_privilege('authenticated','public.outlet_simpan_terima_mutasi(jsonb)','EXECUTE'),'Authenticated dapat menyimpan');
select ok(has_function_privilege('authenticated','public.outlet_aksi_terima_mutasi(jsonb)','EXECUTE'),'Authenticated dapat menjalankan aksi');
select ok(has_function_privilege('authenticated','public.outlet_cetak_terima_mutasi(jsonb)','EXECUTE'),'Authenticated dapat mencetak');

select * from finish();
