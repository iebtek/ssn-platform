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

select hrd_simpan_sumber_dokumen(jsonb_build_object(
  'pelaku',md5('p29-owner')::uuid,'nama','Sumber SPK Pengganti','template_spk',true,'drive_id','p29-pengganti',
  'kategori_diperiksa',(select jsonb_agg(jsonb_build_object('id',id,'drive_id',drive_id,
    'aktif',aktif,'template_spk',template_spk) order by urutan) from hrd.kategori_dokumen)));
select is((select nama from hrd.kategori_dokumen where aktif and template_spk),'Sumber SPK Pengganti',
  'Hanya kategori pengganti yang menjadi sumber SPK');
select ok((select k.aktif and not k.template_spk and k.drive_id is null and d.tidak_ada_di_drive
  and d.versi_tampil_id is not null and d.versi_konfirmasi_id is not null from hrd.dokumen d join hrd.kategori_dokumen k
  on d.kategori_id=k.id where d.drive_id='p29-template'),'Kategori lama melepas link dan bisa dinonaktifkan; dokumen lamanya disimpan');
select ok(not exists(select from hrd.panduan_karyawan('p29-lama') where drive_id='p29-template'),
  'Template lama tidak terbuka di Panduan');
select is((select count(*) from hrd.spk where karyawan_id='p29-lama'),2::bigint,
  'Mengganti sumber template tidak mengubah SPK yang telah ditandatangani');

select * from finish();
rollback;
