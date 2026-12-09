begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

insert into public.undangan(alamat,peran) values('p29-owner' || chr(64) || 'example.test','owner');
insert into auth.users(id,email,raw_app_meta_data)
select md5('p29-owner')::uuid,alamat,'{"provider":"google"}' from public.undangan where alamat like 'p29-owner%';
insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web)
values('p29-lama','01','Karyawan Contoh','Staff',true);
select hrd_simpan_sinkron_dokumen('{"kategori":"Template","drive_id":"p29-template","judul":"SPK Uji","isi":[{"jenis":"paragraf","teks":"SPK {{nama}}"}]}');
select hrd_simpan_sinkron_dokumen('{"kategori":"Peraturan SN","drive_id":"p29-panduan","judul":"Panduan Uji","isi":[{"jenis":"paragraf","teks":"Tutup pintu."}]}');
select ok((select versi_tampil_id=versi_terbaru_id and versi_konfirmasi_id=versi_tampil_id
  and target='semua' and ikut_onboarding from hrd.dokumen where drive_id='p29-panduan'),
  'Sinkron membuat dokumen baru langsung tampil dengan bawaan kategori');
select is((select count(*) from hrd.panduan_karyawan('p29-lama') where drive_id='p29-panduan'),
  1::bigint, 'Karyawan lama bisa membaca dokumen baru');

insert into hrd.spk(karyawan_id,versi_template_id,isi,tanda_tangan,akun,perangkat,sidik)
select 'p29-lama',versi_tampil_id,'[]',decode(repeat('01',45),'hex'),md5('p29-lama')::uuid,'Uji',sha256('v1')
from hrd.dokumen where drive_id='p29-template';
select is((select versi from hrd.spk where karyawan_id='p29-lama'),1,'SPK pertama mempunyai versi 1');
insert into hrd.spk(karyawan_id,versi_template_id,isi,tanda_tangan,akun,perangkat,sidik,versi)
select karyawan_id,versi_template_id,'[]',decode(repeat('02',45),'hex'),akun,perangkat,sha256('v2'),2
from hrd.spk where karyawan_id='p29-lama' and versi=1;
select results_eq($$select versi,sidik from hrd.spk where karyawan_id='p29-lama' order by versi$$,
  $$values (1,sha256('v1')),(2,sha256('v2'))$$, 'SPK versi baru mempertahankan salinan dan sidik lama');
select throws_ok($$update hrd.spk set versi=1 where karyawan_id='p29-lama' and versi=2$$,
  '23505',null,'Versi SPK per karyawan tidak dapat diduplikasi');
select ok(not has_table_privilege('authenticated','hrd.spk','INSERT'),'Versi baru tidak dapat disisipkan langsung oleh pengguna');

select set_config('request.jwt.claim.sub',md5('p29-owner')::uuid::text,true);
set local role authenticated;
select is((hrd_spk_karyawan('{"id":"p29-lama"}')->>'versi')::int,2,'HRD membaca SPK yang berlaku, versi 2');
reset role;

create function pg_temp.sumber(pengganti text, id uuid default null) returns jsonb language sql as $$
  select jsonb_build_object(
    'pelaku',md5('p29-owner')::uuid,'nama','Sumber SPK Pengganti','template_spk',true,'drive_id',pengganti,
    'kategori_diperiksa',(select jsonb_agg(jsonb_build_object('id',k.id,'drive_id',k.drive_id,
      'aktif',k.aktif,'template_spk',k.template_spk) order by k.urutan) from hrd.kategori_dokumen k)) ||
    case when id is null then '{}'::jsonb else jsonb_build_object('id',id) end
$$;
select throws_ok($$select hrd_simpan_sumber_dokumen(pg_temp.sumber('p29-pengganti'))$$,
  'P0001','Template pengganti belum siap. Template lama tetap dipakai.','Promosi kategori tanpa konversi ditolak');
select throws_ok($$select hrd_simpan_sumber_dokumen(pg_temp.sumber('p29-pengganti',
  (select id from hrd.kategori_dokumen where template_spk)) || '{"template_siap":{"drive_id":"p29-pengganti","isi":[{"jenis":"paragraf","teks":"{{tidak_dikenal}}"}]}}')$$,
  'P0001','Template pengganti belum siap. Template lama tetap dipakai.','Ganti tautan kategori sama dengan isi tidak sah ditolak');
select throws_ok($$select hrd_simpan_sumber_dokumen(pg_temp.sumber('p29-pengganti') ||
  jsonb_build_object('template_siap',jsonb_build_object('drive_id','p29-pengganti','judul','SPK Pengganti',
    'isi',jsonb_build_array(jsonb_build_object('jenis','paragraf','teks',repeat('0',16))))))$$,
  'P0001','Template memuat nomor pribadi. Ganti dengan kolom isian.','Validasi saat terbit membatalkan pergantian sumber');
select ok((select k.template_spk and not d.tidak_ada_di_drive and d.versi_tampil_id is not null
  from hrd.dokumen d join hrd.kategori_dokumen k on d.kategori_id=k.id where d.drive_id='p29-template'),
  'Template lama tetap dapat dipakai setelah kegagalan penggantian');
select ok(not has_function_privilege('authenticated','public.hrd_simpan_sumber_dokumen(jsonb)','EXECUTE')
  and not has_function_privilege('authenticated','public.hrd_simpan_sinkron_dokumen(jsonb)','EXECUTE'),
  'Pengguna tidak dapat mengganti template atau menulis hasil sinkron langsung');

select hrd_simpan_sumber_dokumen(pg_temp.sumber('p29-pengganti') ||
  '{"template_siap":{"drive_id":"p29-pengganti","judul":"SPK Pengganti","isi":[{"jenis":"paragraf","teks":"SPK {{nama}}"}]}}');
select ok((select not tidak_ada_di_drive and versi_tampil_id is not null
  from hrd.dokumen where drive_id='p29-pengganti'),'Sumber baru dan versi tampil terbit bersama');
select is((select nama from hrd.kategori_dokumen where aktif and template_spk),'Sumber SPK Pengganti',
  'Hanya kategori pengganti yang menjadi sumber SPK');
select ok((select k.aktif and not k.template_spk and k.drive_id is null and d.tidak_ada_di_drive
  and d.versi_tampil_id is not null and d.versi_konfirmasi_id is not null from hrd.dokumen d join hrd.kategori_dokumen k
  on d.kategori_id=k.id where d.drive_id='p29-template'),'Kategori lama melepas link dan bisa dinonaktifkan; dokumen lamanya disimpan');
select ok(not exists(select from hrd.panduan_karyawan('p29-lama') where drive_id='p29-template'),
  'Template lama tidak terbuka di Panduan');
select is((select count(*) from hrd.spk where karyawan_id='p29-lama'),2::bigint,
  'Mengganti sumber template tidak mengubah SPK yang telah ditandatangani');

select hrd_simpan_sinkron_dokumen(jsonb_build_object(
  'kategori_id',(select id from hrd.kategori_dokumen where template_spk),'sumber_drive_id','p29-pengganti',
  'berkas','[]'::jsonb,'ditemukan','["p29-pengganti"]'::jsonb,'galat','Gambar gagal.'));
select ok((select not tidak_ada_di_drive from hrd.dokumen where drive_id='p29-pengganti'),
  'Unduhan gagal tidak menyembunyikan template terakhir yang sah');
select hrd_simpan_sinkron_dokumen(jsonb_build_object(
  'kategori_id',(select id from hrd.kategori_dokumen where template_spk),'sumber_drive_id','p29-pengganti',
  'berkas','[{"drive_id":"p29-pengganti","judul":"SPK Pengganti","isi":[{"jenis":"paragraf","teks":"{{tidak_dikenal}}"}]}]'::jsonb));
select ok((select hasil_sinkron->>'jumlah'='0' and hasil_sinkron->>'galat'='Template memuat kolom yang tidak dikenal.'
  from hrd.kategori_dokumen where template_spk), 'Template dengan kolom asing bukan hasil berhasil');
select ok((select versi_tampil_id is distinct from versi_terbaru_id and versi_tampil_id is not null and not tidak_ada_di_drive
  from hrd.dokumen where drive_id='p29-pengganti'), 'Pratinjau tetap menyimpan versi asing dan penandatanganan tetap memakai versi sah');
select hrd_simpan_sinkron_dokumen(jsonb_build_object(
  'kategori_id',(select id from hrd.kategori_dokumen where template_spk),'sumber_drive_id','p29-pengganti',
  'ditemukan','[]'::jsonb,'galat','Sumber Drive sudah dipindah ke sampah.'));
select ok((select tidak_ada_di_drive from hrd.dokumen where drive_id='p29-pengganti'),
  'Sumber yang diketahui dihapus dari Drive tidak lagi dapat dipakai');
update hrd.dokumen set tidak_ada_di_drive=false where drive_id='p29-pengganti';
select hrd_simpan_sumber_dokumen(pg_temp.sumber(null,(select id from hrd.kategori_dokumen where template_spk)));
select ok((select tidak_ada_di_drive and k.drive_id is null
  from hrd.dokumen d join hrd.kategori_dokumen k on k.id=d.kategori_id where d.drive_id='p29-pengganti'),
  'Pengosongan tautan secara sengaja memutus versi lama');

select * from finish();
rollback;
