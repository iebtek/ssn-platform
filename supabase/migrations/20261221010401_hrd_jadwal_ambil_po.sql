-- NULL adalah Manual untuk tugas lama. Rencana draf lama tidak perlu ditulis ulang.
alter table hrd.ambil_barang add column mode_jadwal text
  constraint ambil_barang_mode_jadwal_po check (mode_jadwal is null or (po_id is not null and mode_jadwal in ('manual','otomatis')));
alter table hrd.ambil_barang_riwayat add column laporan_lama jsonb;
create index ambil_barang_riwayat_foto on hrd.ambil_barang_riwayat ((laporan_lama->>'foto'))
  where laporan_lama->>'foto' is not null;

create function hrd.tanggal_rencana_ambil(mode_jadwal text, tanggal date) returns date
language plpgsql stable set search_path='' as $$
begin
  if mode_jadwal='otomatis' then
    tanggal:=hrd.rute_ambil_berikutnya((statement_timestamp() at time zone 'Asia/Jakarta')::date);
    if tanggal is null then raise exception 'Jadwal rute Logistik kosong. Atur rute terlebih dahulu.'; end if;
  elsif mode_jadwal<>'manual' then
    raise exception 'Pilih cara menjadwalkan pengambilan.';
  else
    perform hrd.periksa_tanggal_ambil(tanggal);
  end if;
  return tanggal;
end $$;

-- P98, keputusan sementara PM A. Hanya tugas Otomatis yang belum dilaporkan
-- dapat bergeser. Laporan P91, termasuk hasil Tolak, menyelesaikan percobaan.
create function hrd.tertunda_dari_ambil(ambil hrd.ambil_barang, hari_ini date) returns date
language sql stable set search_path='' as $$
  select case when ambil.mode_jadwal='otomatis' and ambil.status='Menunggu'
    and ambil.hasil is null and ambil.dilaporkan_pada is null and ambil.koreksi is null
    and (ambil.tanggal<hari_ini or not exists(
      select from hrd.rute_logistik(ambil.tanggal) r where cardinality(r.outlet)>0
    )) then ambil.tanggal end
$$;

create function hrd.tanggal_efektif_ambil(ambil hrd.ambil_barang, hari_ini date) returns date
language sql stable set search_path='' as $$
  select case when hrd.tertunda_dari_ambil(ambil,hari_ini) is null then ambil.tanggal
    else hrd.rute_ambil_berikutnya(greatest(ambil.tanggal,hari_ini)) end
$$;

create or replace function hrd.status_ambil(ambil hrd.ambil_barang, status_faktur text, sekarang timestamptz)
returns text language sql stable set search_path='' as $$
  select case
    when status_faktur='Void' then 'Dibatalkan'
    when ambil.koreksi is not null then ambil.koreksi
    when ambil.status='Dibatalkan' then ambil.status
    when hrd.tertunda_dari_ambil(ambil,wib.hari_ini) is not null then 'Tertunda'
    when ambil.po_id is not null and ambil.status='Menunggu' and ambil.tanggal<wib.hari_ini then 'Terlewat'
    when ambil.perlu_atur_ulang then 'Perlu atur ulang'
    when ambil.po_id is not null and ambil.status='Menunggu' and not exists(
      select from hrd.rute_logistik(ambil.tanggal) r where cardinality(r.outlet)>0) then 'Perlu atur ulang'
    when ambil.po_id is null and exists(
      select from hrd.rute_pengecualian e where e.tanggal=ambil.tanggal and e.jenis in ('Tidak jalan','Diganti')) then 'Dikecualikan'
    when ambil.status='Menunggu' and ambil.tanggal<wib.hari_ini then 'Tidak terambil'
    when ambil.status='Menunggu konfirmasi' and ambil.dilaporkan_pada<=sekarang-interval '72 hours' then 'Dikecualikan'
    else ambil.status end
  from (select (sekarang at time zone 'Asia/Jakarta')::date hari_ini) wib
$$;

-- Aksi tersedia untuk pekerjaan yang masih terbuka atau percobaan PO yang
-- ditolak Purchasing. Percobaan yang ditolak hanya bisa dijadwalkan manual.
create function hrd.boleh_jadwal_ulang_ambil(ambil hrd.ambil_barang, d hrd.dokumen_ambil, sekarang timestamptz)
returns boolean language sql stable set search_path='' as $$
  select d.status='Diterima' and ambil.koreksi is null and
    (public.peran_saya()='owner' or (public.peran_saya()='purchasing' and d.dibuat_oleh=auth.uid())) and (
      (ambil.status='Menunggu' and hrd.status_ambil(ambil,d.status,sekarang) in ('Perlu atur ulang','Terlewat'))
      or (d.dari_po and ambil.status='Tidak terambil' and ambil.keputusan='Tolak')
    )
$$;

create or replace function public.ck_simpan_po(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  hasil jsonb;
  po ck.purchase_order;
  isian jsonb := data->'pengambilan';
  tanggal date;
  mode_jadwal text;
  hari_ini date := (statement_timestamp() at time zone 'Asia/Jakarta')::date;
  tujuan text;
  alamat text;
  catatan text;
begin
  perform ck.periksa_purchasing();
  hasil:=ck.dokumen('PO',data-'pengambilan',false);
  select * into strict po from ck.purchase_order where id=(hasil->>'id')::uuid;
  if data ? 'pengambilan' then
    if not (public.peran_saya()='owner' or (public.peran_saya()='purchasing' and po.dibuat_oleh=auth.uid())) then
      raise exception using errcode='42501',message='AKSES_DITOLAK';
    end if;
    if isian='null'::jsonb then
      update ck.purchase_order set pengambilan=null where id=po.id;
      return hasil;
    end if;
    if jsonb_typeof(isian) is distinct from 'object' then raise exception 'Pengambilan belum valid.'; end if;
    mode_jadwal:=coalesce(isian->>'mode','manual');
    tujuan:=isian->>'tujuan';
    alamat:=nullif(btrim(isian->>'alamat'),'');
    catatan:=coalesce(btrim(isian->>'catatan'),'');
    perform pg_advisory_xact_lock(hashtext('hrd.rute_logistik'));
    tanggal:=hrd.tanggal_rencana_ambil(mode_jadwal,case when mode_jadwal<>'otomatis' then nullif(isian->>'tanggal','')::date end);
    if tujuan='lain' then
      if alamat is null then raise exception 'Isi alamat tujuan pengambilan.'; end if;
    elsif exists(select from hrd.titik_logistik t join hrd.outlet o on o.id=t.outlet_id where o.id=tujuan and o.aktif) then
      alamat:=null;
    else
      raise exception 'Pilih tujuan pengantaran.';
    end if;
    if greatest(char_length(alamat),char_length(catatan))>500 then raise exception 'Alamat dan catatan maksimal 500 karakter.'; end if;
    po.pengambilan:=jsonb_build_object('tanggal',tanggal,'tujuan',tujuan,'alamat',alamat,'catatan',catatan);
    if isian ? 'mode' then
      po.pengambilan:=po.pengambilan||jsonb_build_object('mode',mode_jadwal);
    end if;
    update ck.purchase_order set pengambilan=po.pengambilan where id=po.id;
  end if;
  if po.status not in ('Draf','Void') and po.pengambilan is not null and
    not exists(select from hrd.ambil_barang a where a.po_id=po.id) then
    perform pg_advisory_xact_lock(hashtext('hrd.rute_logistik'));
    mode_jadwal:=po.pengambilan->>'mode';
    tanggal:=(po.pengambilan->>'tanggal')::date;
    if mode_jadwal='otomatis' then
      tanggal:=hrd.tanggal_rencana_ambil(mode_jadwal,null);
      po.pengambilan:=jsonb_set(po.pengambilan,'{tanggal}',to_jsonb(tanggal));
      update ck.purchase_order set pengambilan=po.pengambilan where id=po.id;
    end if;
    insert into hrd.ambil_barang(po_id,tanggal,outlet_id,alamat,catatan,perlu_atur_ulang,mode_jadwal)
    values(po.id,tanggal,nullif(po.pengambilan->>'tujuan','lain'),po.pengambilan->>'alamat',po.pengambilan->>'catatan',
      tanggal<hari_ini or not exists(select from hrd.rute_logistik(tanggal) r where cardinality(r.outlet)>0),mode_jadwal)
    on conflict (po_id) do nothing;
  end if;
  return hasil;
end $$;

create or replace function public.hrd_jadwalkan_ulang_ambil(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
<<ulang>>
declare
  faktur uuid := (data->>'id')::uuid;
  dokumen hrd.dokumen_ambil;
  dari_po boolean := coalesce((data->>'dari_po')::boolean,false);
  tanggal_baru date;
  mode_jadwal text := coalesce(data->>'mode','manual');
  laporan_lama jsonb;
  ambil hrd.ambil_barang;
  kini timestamptz := statement_timestamp();
begin
  perform hrd.periksa(array['owner','purchasing']::public.peran[]);
  dokumen:=hrd.kunci_dokumen_ambil(faktur,dari_po);
  if dokumen.id is null or dokumen.status<>'Diterima'
    or (public.peran_saya()<>'owner' and dokumen.dibuat_oleh<>auth.uid()) then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  perform pg_advisory_xact_lock(hashtext('hrd.rute_logistik'));
  select * into ambil from hrd.ambil_barang a where a.id=faktur for update;
  if not found or not coalesce(hrd.boleh_jadwal_ulang_ambil(ambil,dokumen,kini),false) then
    raise exception 'Pengambilan sudah tidak perlu diatur ulang.';
  end if;
  if mode_jadwal='otomatis' and (not dari_po or ambil.status='Tidak terambil') then
    raise exception 'Pilih tanggal baru untuk pengambilan ini.';
  end if;
  tanggal_baru:=hrd.tanggal_rencana_ambil(mode_jadwal,case when mode_jadwal<>'otomatis' then nullif(data->>'tanggal','')::date end);
  if ambil.status='Tidak terambil' then
    laporan_lama:=jsonb_build_object('hasil',ambil.hasil,'alasan',ambil.alasan,'keterangan',ambil.keterangan,
      'foto',ambil.foto,'lintang',ambil.lintang,'bujur',ambil.bujur,'alasan_lokasi',ambil.alasan_lokasi,
      'dilaporkan_oleh',ambil.dilaporkan_oleh,'dilaporkan_pada',ambil.dilaporkan_pada,
      'keputusan',ambil.keputusan,'diputuskan_pada',ambil.diputuskan_pada,'di_luar_jadwal',ambil.di_luar_jadwal);
  end if;
  update hrd.ambil_barang set tanggal=tanggal_baru,perlu_atur_ulang=false,
    mode_jadwal=case when dari_po then ulang.mode_jadwal end,
    status='Menunggu',hasil=null,alasan=null,keterangan=null,foto=null,lintang=null,bujur=null,alasan_lokasi=null,
    dilaporkan_oleh=null,dilaporkan_pada=null,keputusan=null,diputuskan_pada=null,di_luar_jadwal=false
  where id=ambil.id;
  insert into hrd.ambil_barang_riwayat(ambil_id,pelaku,waktu,aksi,tanggal_lama,tanggal_baru,laporan_lama)
    values(ambil.id,auth.uid(),kini,'Atur ulang',ambil.tanggal,tanggal_baru,laporan_lama);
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
  update hrd.ambil_barang a set tanggal=tanggal_efektif,status=status_baru, hasil=lapor.hasil, alasan=case when lapor.hasil='Tidak bisa diambil' then lapor.alasan end,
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

create or replace function public.hrd_koreksi_ambil(data jsonb) returns text
language plpgsql security definer set search_path='' as $$
declare
  faktur uuid := (data->>'id')::uuid;
  dokumen hrd.dokumen_ambil;
  dari_po boolean := coalesce((data->>'dari_po')::boolean,false);
  status_baru text := data->>'koreksi';
  sebab text := btrim(coalesce(data->>'alasan',''));
begin
  perform hrd.periksa(array['owner','manager']::public.peran[]);
  if coalesce(status_baru,'') not in ('Terambil','Tidak terambil','Dikecualikan','Dibatalkan')
    or char_length(sebab) not between 1 and 500 then raise exception 'Pilih status akhir dan isi alasan koreksi.'; end if;
  dokumen:=hrd.kunci_dokumen_ambil(faktur,dari_po);
  if dokumen.id is null or dokumen.status<>'Diterima' then raise exception 'Pengambilan belum tersedia.'; end if;
  update hrd.ambil_barang a set koreksi=status_baru,alasan_koreksi=sebab,
    dikoreksi_pada=statement_timestamp(),dikoreksi_oleh=auth.uid()
    where a.id=faktur and not a.perlu_atur_ulang and hrd.status_ambil(a,dokumen.status,statement_timestamp())<>'Perlu atur ulang';
  if not found then raise exception 'Pengambilan belum tersedia.'; end if;
  return status_baru;
end $$;

create or replace function hrd.isian_ambil(a hrd.ambil_barang, d hrd.dokumen_ambil) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object(
    'id',a.id,'faktur_id',a.faktur_id,'po_id',a.po_id,'nomor',d.nomor,'tanggal',j.tanggal,
    'mode',coalesce(a.mode_jadwal,'manual'),'tertunda_dari',hrd.tertunda_dari_ambil(a,wib.hari_ini),
    'boleh_jadwal_ulang',coalesce(hrd.boleh_jadwal_ulang_ambil(a,d,statement_timestamp()),false),
    'tujuan',coalesce(a.outlet_id,'lain'),'antar_ke',coalesce(o.nama,a.alamat),'alamat',a.alamat,'catatan',a.catatan,
    'supplier',s.nama,'status',hrd.status_ambil(a,d.status,statement_timestamp()),
    'status_sistem',hrd.status_ambil(jsonb_populate_record(a,'{"koreksi":null}'),d.status,statement_timestamp()),
    'barang',case when d.dari_po then hrd.barang_ambil_po(d.id) else hrd.barang_ambil(d.id) end,
    'boleh_koreksi',d.status='Diterima' and not a.perlu_atur_ulang and hrd.status_ambil(a,d.status,statement_timestamp())<>'Perlu atur ulang',
    'boleh_lapor',a.status='Menunggu' and a.koreksi is null and not a.perlu_atur_ulang and d.status='Diterima'
      and j.tanggal is not null
      and hrd.status_ambil(a,d.status,statement_timestamp()) in ('Menunggu','Tidak terambil','Tertunda','Terlewat'),
    'hasil',a.hasil,'alasan',a.alasan,'keterangan',a.keterangan,'dilaporkan_pada',a.dilaporkan_pada,
    'di_luar_jadwal',a.di_luar_jadwal,'foto',a.foto,'lintang',a.lintang,'bujur',a.bujur,
    'alasan_koreksi',a.alasan_koreksi,'alasan_lokasi',a.alasan_lokasi)
  from (select (statement_timestamp() at time zone 'Asia/Jakarta')::date hari_ini) wib
  cross join lateral (select hrd.tanggal_efektif_ambil(a,wib.hari_ini) tanggal) j
  left join ck.supplier s on s.id=d.supplier_id left join hrd.outlet o on o.id=a.outlet_id
$$;

create or replace function public.hrd_daftar_ambil(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform hrd.periksa(array['owner','manager','logistik']::public.peran[]);
  return jsonb_build_object('hari_ini',(statement_timestamp() at time zone 'Asia/Jakarta')::date,
    'koreksi',public.peran_saya() in ('owner','manager'),'lapor',public.peran_saya() in ('owner','logistik'),
    'daftar',(select coalesce(jsonb_agg(j.item order by j.item->>'tanggal' desc nulls last,d.nomor),'[]')
      from hrd.ambil_barang a join hrd.dokumen_ambil d on d.id=a.id and d.dari_po=(a.po_id is not null)
      cross join lateral (select hrd.isian_ambil(a,d) item) j where d.status<>'Draf'));
end $$;

create or replace function hrd.isian_ambil_dokumen(a hrd.ambil_barang, d hrd.dokumen_ambil) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object('perlu_dicek',a.alasan_lokasi is not null) ||
    case when hrd.boleh_baca_bukti_ambil(d.dibuat_oleh) then hrd.isian_ambil(a,d) ||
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

create or replace function public.hrd_boleh_baca_foto_logistik(data text) returns boolean
language sql stable security definer set search_path='' as $$
  select (
    public.peran_saya() in ('owner','manager','logistik') and exists (
      select from hrd.log_checkpoint c where c.foto=data and
        (public.peran_saya() in ('owner','manager') or c.pelaku=auth.uid()))
  ) or exists (
    select from hrd.ambil_barang a join hrd.dokumen_ambil d on d.id=a.id and d.dari_po=(a.po_id is not null)
    where hrd.boleh_baca_bukti_ambil(d.dibuat_oleh) and (a.foto=data or exists(
      select from hrd.ambil_barang_riwayat r where r.ambil_id=a.id and r.laporan_lama->>'foto'=data)))
$$;

revoke all on function hrd.tanggal_rencana_ambil(text,date),
  hrd.tertunda_dari_ambil(hrd.ambil_barang,date), hrd.tanggal_efektif_ambil(hrd.ambil_barang,date),
  hrd.boleh_jadwal_ulang_ambil(hrd.ambil_barang,hrd.dokumen_ambil,timestamptz) from public,anon,authenticated;
