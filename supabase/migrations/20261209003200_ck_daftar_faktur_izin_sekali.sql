-- Evaluasi izin tiap kolom terlindungi sekali per kueri daftar Faktur.
create or replace view public.ck_faktur with (security_barrier=true) as
select id, nomor, tanggal, status, supplier_id, po_id, sumber,
  case when (select public.boleh_lihat_harga()) then total end as total,
  catatan, dibuat_oleh, dibuat_pada, diubah_oleh, diubah_pada, void_oleh, void_pada, alasan_void,
  nomor_supplier,
  array(
    select b.nama::text
    from ck.faktur_baris l
    join ck.bahan b on b.id = l.bahan_id
    where l.faktur_id = f.id
    order by l.urutan
  ) as barang, f.peran_pembuat,
  f.status_bayar,
  f.foto_nota, f.nota_lama,
  f.alasan_bayar,
  case when (select public.peran_saya() in ('owner','manager','purchasing')) then f.ringkasan_cek end as ringkasan_cek,
  case when (select public.peran_saya() in ('owner','manager','purchasing')) then f.selisih_cek end as selisih_cek,
  f.alasan_tanpa_nota,
  (f.status='Diterima' and f.status_bayar='menunggu_baca' and exists (
    select from ck.faktur_baca_nota b
    where b.faktur_id=f.id and b.dibuat_pada=f.mulai_baca_nota and b.selesai_pada is null
  )) is true as sedang_baca_nota, f.jatuh_tempo
from ck.faktur f
where public.boleh_buka_ck();
