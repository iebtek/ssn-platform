-- P97: Manager juga tidak boleh menolak pengajuan atas namanya sendiri.
create or replace function public.hrd_m2_putuskan(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  status_baru text := data->>'putusan';
  catatan_baru text := nullif(btrim(data->>'catatan'),'');
  penerima_baru text := nullif(data->>'penerima','');
  a hrd.pengajuan;
  absen_id text;
  periode_tertutup boolean;
begin
  perform hrd.periksa(array['owner','manager','hrd']::public.peran[]);
  if status_baru not in ('Disetujui','Ditolak') or status_baru is null or
    (status_baru='Ditolak' and catatan_baru is null) or length(catatan_baru)>500 then
    raise exception 'Isi putusan dan catatan yang valid. Catatan wajib saat menolak.';
  end if;
  select * into a from hrd.pengajuan where id=(data->>'id')::uuid for update;
  if a.id is null or a.status<>'Menunggu HRD' then raise exception 'Pengajuan sudah diputuskan atau tidak tersedia.'; end if;
  if (status_baru='Disetujui' or public.peran_saya()='manager') and (a.pengaju=hrd.karyawan_komunikasi() or exists (
    select from hrd.pengajuan_riwayat r
    where r.pengajuan_id=a.id and r.aksi='Diajukan' and r.pelaku=auth.uid()
  )) then
    if status_baru='Ditolak' then raise exception 'Pengajuan sendiri tidak bisa ditolak.'; end if;
    raise exception 'Pengajuan sendiri tidak bisa disetujui.';
  end if;
  if a.jenis='banding' then
    periode_tertutup:=hrd.riwayat_periode_tertutup(date_trunc('month',a.tanggal::timestamp)::date);
    if periode_tertutup is true then raise exception 'Periode gaji sudah ditutup.'; end if;
    if a.banding_tf2 and periode_tertutup is not false then
      raise exception 'Status periode gaji belum tersedia.';
    end if;
  end if;
  if penerima_baru is not null then
    select absen into absen_id from hrd.pengajuan_kompensasi where id=a.id;
    if status_baru<>'Disetujui' or a.jenis<>'kompensasi' or public.peran_saya() not in ('owner','hrd') or
      not exists(select from hrd.karyawan r where r.id=penerima_baru and r.outlet_id=a.outlet_id
        and r.id<>absen_id and r.tampil_di_web and
        (r.tanggal_keluar is null or r.tanggal_keluar>=(statement_timestamp() at time zone 'Asia/Jakarta')::date)) then
      raise exception 'Penerima kompensasi tidak valid.';
    end if;
    update hrd.pengajuan_kompensasi set penerima=penerima_baru where id=a.id;
  end if;
  update hrd.pengajuan set status=status_baru,catatan=catatan_baru,pemeriksa=auth.uid(),diperiksa=statement_timestamp(),
    info=case when a.jenis='banding' and a.banding_tf2 and status_baru='Disetujui' then 'Koreksi masuk TF 2' else info end
    where id=a.id;
  insert into hrd.pengajuan_riwayat(pengajuan_id,aksi,pelaku) values(a.id,status_baru,auth.uid());
  perform hrd.m2_kabar_hasil(a,status_baru);
end $$;
