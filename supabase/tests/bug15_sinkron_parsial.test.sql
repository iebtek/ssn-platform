begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(4);

create function pg_temp.berkas(id text, isi text) returns jsonb language sql as $$
  select jsonb_build_object('drive_id',id,'judul',id,'isi',jsonb_build_array(jsonb_build_object('jenis','paragraf','teks',isi)))
$$;
create temp table kategori_bug15 as
select id from hrd.kategori_dokumen where nama_lama='SOP Outlet';

select hrd_simpan_sinkron_dokumen(jsonb_build_object('kategori_id',(select id from kategori_bug15),
  'berkas',jsonb_build_array(pg_temp.berkas('bug15-gagal','Versi lama'),pg_temp.berkas('bug15-hapus','Dihapus dari Drive')),
  'contoh',true));

select hrd_simpan_sinkron_dokumen(jsonb_build_object('kategori_id',(select id from kategori_bug15),
  'berkas',jsonb_build_array(pg_temp.berkas('bug15-sukses','Dokumen baru')),'contoh',true));
select hrd_simpan_sinkron_dokumen(jsonb_build_object('kategori_id',(select id from kategori_bug15),
  'ditemukan',jsonb_build_array('bug15-gagal','bug15-sukses')));
select hrd_simpan_sinkron_dokumen(jsonb_build_object('kategori_id',(select id from kategori_bug15),
  'galat','Gambar gagal diunduh.'));

select is((select v.isi->0->>'teks' from hrd.dokumen d join hrd.dokumen_versi v on v.id=d.versi_tampil_id
  where d.drive_id='bug15-gagal' and not d.tidak_ada_di_drive),'Versi lama','Pertahankan versi dokumen yang gagal dikonversi');
select ok((select tidak_ada_di_drive from hrd.dokumen where drive_id='bug15-hapus'),
  'Dokumen yang telah hilang dari Drive tetap ditandai');
select ok((select not tidak_ada_di_drive and versi_tampil_id is not null from hrd.dokumen where drive_id='bug15-sukses'),
  'Dokumen yang berhasil tampil meskipun satu kategori dengan dokumen gagal');
select is((select k.hasil_sinkron->>'galat' from hrd.kategori_dokumen k join kategori_bug15 u using(id)),
  'Gambar gagal diunduh.','Simpan galat pada kategori yang sama');

select * from finish();
rollback;
