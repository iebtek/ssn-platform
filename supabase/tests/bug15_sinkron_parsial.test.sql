begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

create function pg_temp.berkas(id text, isi text) returns jsonb language sql as $$
  select jsonb_build_object('drive_id',id,'judul',id,'isi',jsonb_build_array(jsonb_build_object('jenis','paragraf','teks',isi)))
$$;
create temp table kategori_bug15 as
select id from hrd.kategori_dokumen where nama_lama='SOP Outlet';

select hrd_simpan_sinkron_dokumen(jsonb_build_object('kategori_id',(select id from kategori_bug15),
  'berkas',jsonb_build_array(pg_temp.berkas('bug15-gagal','Versi lama'),pg_temp.berkas('bug15-hapus','Dihapus dari Drive'),
    pg_temp.berkas('bug15-ubah','Versi sebelum transaksi')),
  'contoh',true));

create function pg_temp.putus() returns trigger language plpgsql as $$
begin
  if new.hasil_sinkron->>'galat'='Simulasi putus' then
    raise query_canceled using message='Simulasi putus';
  end if;
  return new;
end $$;
create trigger bug15_putus before update on hrd.kategori_dokumen
for each row execute function pg_temp.putus();

create function pg_temp.parsial(galat text) returns boolean language sql as $$
  select hrd_simpan_sinkron_dokumen(jsonb_build_object('kategori_id',(select id from kategori_bug15),
    'berkas',jsonb_build_array(pg_temp.berkas('bug15-sukses','Dokumen baru'),pg_temp.berkas('bug15-ubah','Versi setelah transaksi')),
    'ditemukan',jsonb_build_array('bug15-gagal','bug15-sukses','bug15-ubah'),'dilewati',2,
    'galat',galat,'dokumen_gagal','[{"nama":"Dokumen Uji","galat":"Gambar gagal diunduh."}]'::jsonb));
$$;
-- PL/pgSQL WHEN OTHERS (termasuk throws_ok) tidak menangkap query_canceled.
create function pg_temp.uji_putus() returns boolean language plpgsql as $$
begin
  perform pg_temp.parsial('Simulasi putus');
  return false;
exception when query_canceled then
  return sqlerrm='Simulasi putus';
end $$;
select ok(pg_temp.uji_putus(),'Gangguan saat menyimpan status membatalkan seluruh batch');
select ok(not exists(select from hrd.dokumen where drive_id='bug15-sukses'),'Penulisan dokumen baru ikut dibatalkan');
select ok((select not tidak_ada_di_drive from hrd.dokumen where drive_id='bug15-hapus'),
  'Rekonsiliasi ikut dibatalkan');
select is((select v.isi->0->>'teks' from hrd.dokumen d join hrd.dokumen_versi v on v.id=d.versi_terbaru_id
  where d.drive_id='bug15-ubah'),'Versi sebelum transaksi','Versi dokumen sebelumnya tetap utuh sesudah pembatalan');
select ok((select not (k.hasil_sinkron ? 'galat') from hrd.kategori_dokumen k join kategori_bug15 u using(id)),
  'Status kategori sebelumnya tetap utuh');
select pg_temp.parsial('Gambar gagal diunduh.');

select is((select v.isi->0->>'teks' from hrd.dokumen d join hrd.dokumen_versi v on v.id=d.versi_tampil_id
  where d.drive_id='bug15-gagal' and not d.tidak_ada_di_drive),'Versi lama','Pertahankan versi dokumen yang gagal dikonversi');
select ok((select tidak_ada_di_drive from hrd.dokumen where drive_id='bug15-hapus'),
  'Dokumen yang telah hilang dari Drive tetap ditandai');
select ok((select not tidak_ada_di_drive and versi_tampil_id is not null from hrd.dokumen where drive_id='bug15-sukses'),
  'Dokumen yang berhasil tampil meskipun satu kategori dengan dokumen gagal');
select is((select k.hasil_sinkron->>'galat' from hrd.kategori_dokumen k join kategori_bug15 u using(id)),
  'Gambar gagal diunduh.','Simpan galat pada kategori yang sama');

select is((select hasil_sinkron->'dokumen_gagal'->0->>'nama'
  from hrd.kategori_dokumen k join kategori_bug15 u using(id)), 'Dokumen Uji', 'Rincian dokumen tersimpan');
select is((select hasil_sinkron->>'dilewati' from hrd.kategori_dokumen k join kategori_bug15 u using(id)),
  '2', 'Jumlah dilewati tersimpan pada hasil parsial');

update hrd.dokumen_versi set sinkron_pada='2026-11-01T00:00:00Z'
where dokumen_id=(select id from hrd.dokumen where drive_id='bug15-sukses');
select hrd_simpan_sinkron_dokumen(pg_temp.berkas('bug15-sukses','Dokumen baru') ||
  jsonb_build_object('kategori_id',(select id from kategori_bug15)));
select ok((select v.sinkron_pada='2026-11-01T00:00:00Z' and d.sinkron_pada>v.sinkron_pada
  from hrd.dokumen d join hrd.dokumen_versi v on v.id=d.versi_terbaru_id where d.drive_id='bug15-sukses'),
  'Isi yang sama mempertahankan waktu versi meski sinkron diulang');
select * from finish();
rollback;
