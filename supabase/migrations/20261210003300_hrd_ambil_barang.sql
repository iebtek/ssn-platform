create or replace function public.hrd_boleh_baca_foto_logistik(data text) returns boolean
language sql stable security definer set search_path='' as $$
  select (
    public.peran_saya()::text in ('owner','manager','logistik') and exists (
      select from hrd.log_checkpoint c where c.foto=data and
        (public.peran_saya()::text in ('owner','manager') or c.pelaku=auth.uid()))
  ) or exists (
    select from hrd.ambil_barang a join ck.faktur f on f.id=a.faktur_id where a.foto=data and (
      public.peran_saya()::text in ('owner','manager','logistik') or
      (public.peran_saya()::text='purchasing' and f.dibuat_oleh=auth.uid())
    ))
$$;

create function public.hrd_daftar_ambil(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare sekarang timestamptz := statement_timestamp();
begin
  perform hrd.periksa(array['owner','manager','logistik']::public.peran[]);
  return jsonb_build_object('hari_ini',(sekarang at time zone 'Asia/Jakarta')::date,
    'koreksi',public.peran_saya()::text in ('owner','manager'),
    'lapor',public.peran_saya()::text='logistik',
    'daftar',(select coalesce(jsonb_agg(jsonb_build_object(
      'id',f.id,'nomor',f.nomor,'supplier',s.nama,'barang',hrd.barang_ambil(f.id),
      'tanggal',a.tanggal,'tujuan',coalesce(a.outlet_id,'lain'),'antar_ke',coalesce(o.nama,a.alamat),
      'catatan',a.catatan,'status',hrd.status_ambil(a,f.status,sekarang),
      'status_sistem',hrd.status_ambil(jsonb_populate_record(a,'{"koreksi":null}'),f.status,sekarang),
      'boleh_koreksi',f.status='Diterima' and not a.perlu_atur_ulang,
      'boleh_lapor',a.status='Menunggu' and a.koreksi is null and f.status='Diterima'
        and hrd.status_ambil(a,f.status,sekarang) in ('Menunggu','Tidak terambil'),
      'hasil',a.hasil,'alasan',a.alasan,'keterangan',a.keterangan,'dilaporkan_pada',a.dilaporkan_pada,
      'di_luar_jadwal',a.di_luar_jadwal,'foto',a.foto,'lintang',a.lintang,'bujur',a.bujur,
      'alasan_koreksi',a.alasan_koreksi) order by a.tanggal desc,f.nomor),'[]')
      from hrd.ambil_barang a join ck.faktur f on f.id=a.faktur_id
      left join ck.supplier s on s.id=f.supplier_id left join hrd.outlet o on o.id=a.outlet_id
      where f.status<>'Draf'));
end $$;

create function public.hrd_lapor_ambil(data jsonb) returns text
language plpgsql security definer set search_path='' as $$
<<lapor>>
declare
  faktur uuid := (data->>'id')::uuid;
  dokumen ck.faktur;
  ambil hrd.ambil_barang;
  sekarang timestamptz := statement_timestamp();
  beda_hari boolean;
  hasil text := data->>'hasil';
  alasan text := data->>'alasan';
  catatan text := btrim(coalesce(data->>'keterangan',''));
  foto text := auth.uid()::text||'/'||(data->>'foto_id')::uuid::text||'.jpg';
  lintang double precision := (data->>'lintang')::double precision;
  bujur double precision := (data->>'bujur')::double precision;
  status_baru text;
begin
  perform hrd.periksa(array['logistik']::public.peran[]);
  select * into dokumen from ck.faktur f where f.id=faktur for share;
  if not found or dokumen.status<>'Diterima' then raise exception 'Pengambilan belum tersedia.'; end if;
  select * into ambil from hrd.ambil_barang a where a.faktur_id=faktur for update;
  if not found or ambil.status<>'Menunggu' or ambil.koreksi is not null
    or hrd.status_ambil(ambil,dokumen.status,sekarang) in ('Dikecualikan','Perlu atur ulang') then
    raise exception 'Pengambilan sudah berubah. Muat ulang daftar.';
  end if;
  beda_hari:=ambil.tanggal<>(sekarang at time zone 'Asia/Jakarta')::date;
  if beda_hari and not coalesce((data->>'konfirmasi_tanggal')::boolean,false) then
    raise exception 'Konfirmasi pengambilan di luar tanggal yang dijadwalkan.';
  end if;
  if coalesce(hasil,'') not in ('Sudah diambil','Tidak bisa diambil') then raise exception 'Pilih hasil pengambilan.'; end if;
  if (lintang is null)<>(bujur is null) or lintang not between -90 and 90 or bujur not between -180 and 180 then
    raise exception 'Koordinat GPS belum valid.';
  end if;
  if foto is not null and not exists(select from storage.objects o where o.bucket_id='hrd-logistik' and o.name=foto) then
    raise exception 'Foto bukti belum diunggah.';
  end if;
  if hasil='Sudah diambil' and (foto is null or lintang is null) then raise exception 'Tambahkan foto dan lokasi.'; end if;
  if hasil='Tidak bisa diambil' and coalesce(alasan,'') not in ('Supplier tutup','Barang belum siap','Lainnya') then
    raise exception 'Pilih alasan pengambilan gagal.';
  end if;
  if foto is null and lintang is null then raise exception 'Tambahkan foto atau lokasi.'; end if;
  if char_length(catatan)>500 then raise exception 'Keterangan maksimal 500 karakter.'; end if;
  status_baru:=case when hasil='Sudah diambil' then 'Terambil' else 'Menunggu konfirmasi' end;
  update hrd.ambil_barang a set status=status_baru, hasil=lapor.hasil, alasan=case when lapor.hasil='Tidak bisa diambil' then lapor.alasan end,
    keterangan=lapor.catatan,dilaporkan_oleh=auth.uid(),dilaporkan_pada=sekarang,
    di_luar_jadwal=beda_hari,foto=lapor.foto,lintang=lapor.lintang,bujur=lapor.bujur
  where a.faktur_id=faktur;
  if status_baru='Menunggu konfirmasi' then
    perform hrd.buat_pemberitahuan('Tidak bisa diambil', 'Konfirmasi laporan pengambilan pada Faktur.',
      '/central-kitchen/faktur-pembelian/?id='||faktur::text, akun=>dokumen.dibuat_oleh);
  end if;
  return status_baru;
end $$;

create function public.hrd_koreksi_ambil(data jsonb) returns text
language plpgsql security definer set search_path='' as $$
declare
  faktur uuid := (data->>'id')::uuid;
  status_baru text := data->>'koreksi';
  sebab text := btrim(coalesce(data->>'alasan',''));
begin
  perform hrd.periksa(array['owner','manager']::public.peran[]);
  if coalesce(status_baru,'') not in ('Terambil','Tidak terambil','Dikecualikan','Dibatalkan')
    or char_length(sebab) not between 1 and 500 then raise exception 'Pilih status akhir dan isi alasan koreksi.'; end if;
  perform 1 from ck.faktur f where f.id=faktur and f.status='Diterima' for share;
  if not found then raise exception 'Pengambilan belum tersedia.'; end if;
  update hrd.ambil_barang a set koreksi=status_baru,alasan_koreksi=sebab,
    dikoreksi_pada=statement_timestamp(),dikoreksi_oleh=auth.uid()
    where a.faktur_id=faktur and not a.perlu_atur_ulang;
  if not found then raise exception 'Pengambilan belum tersedia.'; end if;
  return status_baru;
end $$;

revoke all on function public.hrd_daftar_ambil(jsonb), public.hrd_lapor_ambil(jsonb),
  public.hrd_koreksi_ambil(jsonb) from public,anon,authenticated;
grant execute on function public.hrd_daftar_ambil(jsonb), public.hrd_lapor_ambil(jsonb),
  public.hrd_koreksi_ambil(jsonb) to authenticated;
