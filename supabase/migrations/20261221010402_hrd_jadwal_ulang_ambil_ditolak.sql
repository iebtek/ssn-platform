alter table hrd.ambil_barang add column asal_tunda date;
alter table hrd.ambil_barang_riwayat add column peran_pelaku public.peran;

create or replace function hrd.tertunda_dari_ambil(ambil hrd.ambil_barang, hari_ini date) returns date
language sql stable set search_path='' as $$
  select case when ambil.mode_jadwal='otomatis' and ambil.status='Menunggu'
    and ambil.hasil is null and ambil.dilaporkan_pada is null and ambil.koreksi is null then
    coalesce(ambil.asal_tunda,case when ambil.tanggal<hari_ini or not exists(
      select from hrd.rute_logistik(ambil.tanggal) r where cardinality(r.outlet)>0
    ) then ambil.tanggal end)
  end
$$;

create function hrd.salin_percobaan_ambil(ambil hrd.ambil_barang) returns jsonb
language sql immutable set search_path='' as $$
  select jsonb_build_object(
    'tanggal',ambil.tanggal,'hasil',ambil.hasil,'alasan',ambil.alasan,'keterangan',ambil.keterangan,
    'foto',ambil.foto,'lintang',ambil.lintang,'bujur',ambil.bujur,'alasan_lokasi',ambil.alasan_lokasi,
    'dilaporkan_oleh',ambil.dilaporkan_oleh,'dilaporkan_pada',ambil.dilaporkan_pada,
    'di_luar_jadwal',ambil.di_luar_jadwal)
$$;

-- Keputusan Owner B. Jalur ini hanya dipanggil untuk penolakan yang sah.
-- Mulai setelah tanggal percobaan, atau hari ini bila Purchasing baru memutuskan belakangan.
create function hrd.geser_setelah_laporan_ditolak(ambil hrd.ambil_barang, kini timestamptz) returns boolean
language plpgsql set search_path='' as $$
declare
  hari_ini date := (kini at time zone 'Asia/Jakarta')::date;
  mulai date;
begin
  if ambil.mode_jadwal is distinct from 'otomatis' or ambil.hasil is distinct from 'Tidak bisa diambil'
    or ambil.koreksi is not null then return false; end if;
  mulai:=greatest(hari_ini,greatest(ambil.tanggal,(ambil.dilaporkan_pada at time zone 'Asia/Jakarta')::date)+1);
  update hrd.ambil_barang set asal_tunda=coalesce(ambil.asal_tunda,ambil.tanggal),
    tanggal=coalesce(hrd.rute_ambil_berikutnya(mulai),mulai),perlu_atur_ulang=false,
    status='Menunggu',hasil=null,alasan=null,keterangan=null,foto=null,lintang=null,bujur=null,alasan_lokasi=null,
    dilaporkan_oleh=null,dilaporkan_pada=null,keputusan=null,diputuskan_pada=null,di_luar_jadwal=false
    where id=ambil.id;
  return true;
end $$;

create or replace function public.hrd_konfirmasi_ambil(data jsonb) returns text
language plpgsql security definer set search_path='' as $$
declare
  faktur uuid := (data->>'id')::uuid;
  pilihan text := data->>'keputusan';
  dokumen hrd.dokumen_ambil;
  dari_po boolean := coalesce((data->>'dari_po')::boolean,false);
  ambil hrd.ambil_barang;
  status_baru text;
  laporan_lama jsonb;
  dijadwalkan_ulang boolean := false;
  peran public.peran := public.peran_saya();
  kini timestamptz := statement_timestamp();
begin
  perform hrd.periksa(array['owner','purchasing']::public.peran[]);
  dokumen:=hrd.kunci_dokumen_ambil(faktur,dari_po);
  if dokumen.id is null or (peran<>'owner' and dokumen.dibuat_oleh<>auth.uid()) then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  if coalesce(pilihan,'') not in ('Terima','Tolak') then raise exception 'Pilih Terima atau Tolak.'; end if;
  perform pg_advisory_xact_lock(hashtext('hrd.rute_logistik'));
  select * into ambil from hrd.ambil_barang a where a.id=faktur for update;
  if not found or dokumen.status<>'Diterima'
    or hrd.status_ambil(ambil,dokumen.status,kini)<>'Menunggu konfirmasi' then
    raise exception 'Laporan sudah tidak menunggu konfirmasi.';
  end if;
  if (ambil.mode_jadwal='otomatis' or data ? 'dilaporkan_pada') and
    nullif(data->>'dilaporkan_pada','')::timestamptz is distinct from ambil.dilaporkan_pada then
    raise exception 'Laporan pengambilan sudah berubah. Muat ulang rincian.';
  end if;
  if pilihan='Tolak' then dijadwalkan_ulang:=hrd.geser_setelah_laporan_ditolak(ambil,kini); end if;
  if dijadwalkan_ulang then
    status_baru:='Tertunda';
    laporan_lama:=hrd.salin_percobaan_ambil(ambil);
  else
    status_baru:=case when pilihan='Terima' then 'Dikecualikan' else 'Tidak terambil' end;
    update hrd.ambil_barang set keputusan=pilihan,diputuskan_pada=kini,status=status_baru where id=ambil.id;
  end if;
  insert into hrd.ambil_barang_riwayat(ambil_id,pelaku,waktu,aksi,keputusan,laporan_lama,peran_pelaku)
    values(ambil.id,auth.uid(),kini,'Konfirmasi',pilihan,laporan_lama,peran);
  return status_baru;
end $$;

-- Lengkapi percobaan Otomatis lama bila sebelumnya sudah ditolak pada aturan A.
-- Catatan Konfirmasi yang ada tetap menyimpan keputusan, pelaku, dan waktu semula.
do $$
declare
  lama record;
  ambil hrd.ambil_barang;
begin
  for lama in
    select a.id,r.id riwayat from hrd.ambil_barang a
    join hrd.dokumen_ambil d on d.id=a.po_id and d.dari_po and d.status='Diterima'
    join lateral (
      select r.id from hrd.ambil_barang_riwayat r
      where r.ambil_id=a.id and r.aksi='Konfirmasi' and r.keputusan='Tolak'
        and r.waktu=a.diputuskan_pada and r.laporan_lama is null order by r.id desc limit 1
    ) r on true
    where a.mode_jadwal='otomatis' and a.status='Tidak terambil' and a.keputusan='Tolak'
  loop
    select * into strict ambil from hrd.ambil_barang a where a.id=lama.id for update;
    if hrd.geser_setelah_laporan_ditolak(ambil,statement_timestamp()) then
      update hrd.ambil_barang_riwayat set laporan_lama=hrd.salin_percobaan_ambil(ambil) where id=lama.riwayat;
    end if;
  end loop;
end $$;

create or replace function public.hrd_lapor_ambil(data jsonb) returns text
language plpgsql security definer set search_path='' as $$
<<lapor>>
declare
  faktur uuid := (data->>'id')::uuid;
  dokumen hrd.dokumen_ambil;
  dari_po boolean := coalesce((data->>'dari_po')::boolean,false);
  ambil hrd.ambil_barang;
  sekarang timestamptz := statement_timestamp();
  tanggal_efektif date;
  beda_hari boolean;
  hasil text := data->>'hasil';
  alasan text := data->>'alasan';
  alasan_lokasi text := nullif(btrim(data->>'alasan_lokasi'),'');
  catatan text := btrim(coalesce(data->>'keterangan',''));
  foto text := auth.uid()::text||'/'||(data->>'foto_id')::uuid::text||'.jpg';
  lintang double precision := (data->>'lintang')::double precision;
  bujur double precision := (data->>'bujur')::double precision;
  status_baru text;
begin
  perform hrd.periksa(array['owner','logistik']::public.peran[]);
  dokumen:=hrd.kunci_dokumen_ambil(faktur,dari_po);
  if dokumen.id is null or dokumen.status<>'Diterima' then raise exception 'Pengambilan belum tersedia.'; end if;
  perform pg_advisory_xact_lock(hashtext('hrd.rute_logistik'));
  select * into ambil from hrd.ambil_barang a where a.id=faktur for update;
  if not found or ambil.status<>'Menunggu' or ambil.koreksi is not null or ambil.perlu_atur_ulang
    or hrd.status_ambil(ambil,dokumen.status,sekarang) in ('Dikecualikan','Perlu atur ulang') then
    raise exception 'Pengambilan sudah berubah. Muat ulang daftar.';
  end if;
  tanggal_efektif:=hrd.tanggal_efektif_ambil(ambil,(sekarang at time zone 'Asia/Jakarta')::date);
  if tanggal_efektif is null then raise exception 'Jadwal rute Logistik kosong. Atur rute terlebih dahulu.'; end if;
  beda_hari:=tanggal_efektif<>(sekarang at time zone 'Asia/Jakarta')::date;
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
  if foto is not null and exists(select from hrd.ambil_barang_riwayat r where r.laporan_lama->>'foto'=foto) then
    raise exception 'Foto bukti sudah dipakai pada laporan sebelumnya.';
  end if;
  if dari_po then
    if hasil='Sudah diambil' and foto is null then raise exception 'Tambahkan foto bukti.'; end if;
    if lintang is null and alasan_lokasi is null then raise exception 'Isi alasan saat GPS tidak terbaca.'; end if;
  elsif hasil='Sudah diambil' and (foto is null or lintang is null) then
    raise exception 'Tambahkan foto dan lokasi.';
  end if;
  if hasil='Tidak bisa diambil' and coalesce(alasan,'') not in ('Supplier tutup','Barang belum siap','Lainnya') then
    raise exception 'Pilih alasan pengambilan gagal.';
  end if;
  if not dari_po and foto is null and lintang is null then raise exception 'Tambahkan foto atau lokasi.'; end if;
  if greatest(char_length(catatan),case when dari_po then char_length(alasan_lokasi) end)>500 then raise exception 'Keterangan maksimal 500 karakter.'; end if;
  status_baru:=case when hasil='Sudah diambil' then 'Terambil' else 'Menunggu konfirmasi' end;
  update hrd.ambil_barang a set tanggal=tanggal_efektif,status=status_baru,
    asal_tunda=coalesce(ambil.asal_tunda,hrd.tertunda_dari_ambil(ambil,(sekarang at time zone 'Asia/Jakarta')::date)), hasil=lapor.hasil, alasan=case when lapor.hasil='Tidak bisa diambil' then lapor.alasan end,
    keterangan=lapor.catatan,dilaporkan_oleh=auth.uid(),dilaporkan_pada=sekarang,
    di_luar_jadwal=beda_hari,alasan_lokasi=case when dari_po and lapor.lintang is null then lapor.alasan_lokasi end,
    foto=lapor.foto,lintang=lapor.lintang,bujur=lapor.bujur
  where a.id=faktur;
  if status_baru='Menunggu konfirmasi' then
    perform hrd.buat_pemberitahuan('Tidak bisa diambil',
      case when dari_po then 'Konfirmasi laporan pengambilan pada Purchase Order.' else 'Konfirmasi laporan pengambilan pada Faktur.' end,
      '/central-kitchen/'||case when dari_po then 'purchase-order' else 'faktur-pembelian' end||'/?id='||faktur::text,
      akun=>dokumen.dibuat_oleh);
  end if;
  return status_baru;
end $$;

create function hrd.percobaan_ambil(ambil hrd.ambil_barang, status_dokumen text) returns jsonb
language sql stable set search_path='' as $$
  with percobaan as (
    select r.id,coalesce((r.laporan_lama->>'tanggal')::date,r.tanggal_lama) tanggal,
      (r.laporan_lama->>'dilaporkan_pada')::timestamptz waktu,r.laporan_lama->>'hasil' hasil,
      'Tidak terambil' status,coalesce(r.peran_pelaku,d.peran_pelaku) peran_penolak,true ditolak
    from hrd.ambil_barang_riwayat r
    left join lateral (
      select k.peran_pelaku from hrd.ambil_barang_riwayat k
      where k.ambil_id=r.ambil_id and k.aksi='Konfirmasi' and k.keputusan='Tolak'
        and k.waktu=(r.laporan_lama->>'diputuskan_pada')::timestamptz
      order by k.id desc limit 1
    ) d on r.aksi='Atur ulang'
    where r.ambil_id=ambil.id and r.laporan_lama->>'dilaporkan_pada' is not null
    union all
    select null,ambil.tanggal,ambil.dilaporkan_pada,ambil.hasil,hrd.status_ambil(ambil,status_dokumen,statement_timestamp()),
      d.peran_pelaku,coalesce(ambil.keputusan='Tolak',false)
    from (select 1) q
    left join lateral (
      select r.peran_pelaku from hrd.ambil_barang_riwayat r
      where r.ambil_id=ambil.id and r.aksi='Konfirmasi' and r.keputusan='Tolak' and r.waktu=ambil.diputuskan_pada
      order by r.id desc limit 1
    ) d on true
    where ambil.hasil is not null and ambil.dilaporkan_pada is not null
  )
  select coalesce(jsonb_agg(to_jsonb(p) order by p.id desc nulls first),'[]') from percobaan p
$$;

create function public.hrd_percobaan_ambil(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform hrd.periksa(array['owner','manager','logistik']::public.peran[]);
  return coalesce((
    select hrd.percobaan_ambil(a,d.status)
    from hrd.ambil_barang a join hrd.dokumen_ambil d on d.id=a.po_id and d.dari_po
    where a.po_id=(data->>'id')::uuid and d.status<>'Draf'
  ),'[]');
end $$;

create or replace function hrd.isian_ambil_dokumen(a hrd.ambil_barang, d hrd.dokumen_ambil) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object('perlu_dicek',a.alasan_lokasi is not null) ||
    case when hrd.boleh_baca_bukti_ambil(d.dibuat_oleh) then hrd.isian_ambil(a,d) ||
      case when d.dari_po then jsonb_build_object('percobaan',hrd.percobaan_ambil(a,d.status)) else '{}'::jsonb end ||
      jsonb_build_object('riwayat',(select coalesce(jsonb_agg(jsonb_build_object(
        'pelaku',r.pelaku,'waktu',r.waktu,'aksi',r.aksi,'keputusan',r.keputusan,
        'tanggal_lama',r.tanggal_lama,'tanggal_baru',r.tanggal_baru,'laporan_lama',r.laporan_lama) order by r.id),'[]'::jsonb)
        from hrd.ambil_barang_riwayat r where r.ambil_id=a.id))
    else jsonb_build_object('id',a.id,'po_id',a.po_id,'faktur_id',a.faktur_id,
      'tanggal',hrd.tanggal_efektif_ambil(a,(statement_timestamp() at time zone 'Asia/Jakarta')::date),
      'mode',coalesce(a.mode_jadwal,'manual'),
      'tertunda_dari',hrd.tertunda_dari_ambil(a,(statement_timestamp() at time zone 'Asia/Jakarta')::date),'tujuan',coalesce(a.outlet_id,'lain'),'alamat',a.alamat,'catatan',a.catatan,
      'status',hrd.status_ambil(a,d.status,statement_timestamp())) end
$$;

revoke all on function hrd.salin_percobaan_ambil(hrd.ambil_barang),
  hrd.geser_setelah_laporan_ditolak(hrd.ambil_barang,timestamptz),
  hrd.percobaan_ambil(hrd.ambil_barang,text),public.hrd_percobaan_ambil(jsonb) from public,anon,authenticated;
grant execute on function public.hrd_percobaan_ambil(jsonb) to authenticated;
