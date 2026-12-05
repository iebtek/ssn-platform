begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

select is(hrd.impor_master_dengan_tautan('[{
  "id":"UJI-P15F","outlet_id":"03","nama_lengkap":"Contoh Arsip","jabatan":"Staff",
  "tampil_di_web":false,"wajib_absen":false,"tanggal_tercatat":"2024-01-01",
  "tautan_foto":"https://example.invalid/foto-tiruan","tautan_foto_ktp":"https://example.invalid/ktp-tiruan"
}]')->>'jumlah','1','Impor menyimpan karyawan dengan dua tautan');
select is((select tanggal_tercatat from hrd.karyawan where id='UJI-P15F'),'2024-01-01'::date,'Tanggal bergabung disimpan');
select results_eq($$select jenis,tautan from hrd.impor_foto_lama where karyawan_id='UJI-P15F' order by jenis$$,
  $$values ('karyawan','https://example.invalid/foto-tiruan'),('ktp','https://example.invalid/ktp-tiruan')$$,
  'Kedua referensi tersimpan sesuai jenis, terpisah dari foto aktif');
select ok((select k.foto is null and r.foto_ktp is null
  from hrd.karyawan k left join hrd.karyawan_rahasia r on r.karyawan_id=k.id where k.id='UJI-P15F'),
  'Kolom jalur Storage aktif tetap kosong');

select lives_ok($$select hrd.impor_master_dengan_tautan('[{
  "id":"UJI-P15F","outlet_id":"03","nama_lengkap":"Contoh Arsip","jabatan":"Staff",
  "tampil_di_web":false,"wajib_absen":false,"tautan_foto":"https://example.invalid/foto-baru"
}]',true)$$,'Impor ulang dapat mengganti tautan untuk satu jenis');
select results_eq($$select jenis,tautan from hrd.impor_foto_lama where karyawan_id='UJI-P15F' order by jenis$$,
  $$values ('karyawan','https://example.invalid/foto-baru'),('ktp','https://example.invalid/ktp-tiruan')$$,
  'Impor ulang memperbarui tautan yang diisi dan mempertahankan yang absen');
select throws_ok($$select hrd.impor_master_dengan_tautan('[{
  "id":"UJI-P15F-BATAL","outlet_id":"03","nama_lengkap":"Contoh Batal","jabatan":"Staff",
  "tampil_di_web":false,"wajib_absen":false,"tautan_foto":"label saja"
}]',true)$$,'23514',null,'Penyimpanan menolak referensi yang bukan tautan HTTP');
select ok(not exists(select from hrd.karyawan where id='UJI-P15F-BATAL'),'Penyimpanan karyawan ikut batal saat tautan ditolak');

select ok(not exists(
  select from unnest(array['anon','authenticated','service_role']) as peran
  where has_table_privilege(peran,'hrd.impor_foto_lama','SELECT')
    or has_function_privilege(peran,'hrd.impor_master_dengan_tautan(jsonb,boolean)','EXECUTE')
),'Peran API tidak bisa membaca tautan atau memanggil fungsi impor');
select ok((select relrowsecurity from pg_class where oid='hrd.impor_foto_lama'::regclass),'RLS aktif di penampung tautan');

select * from finish();
rollback;
