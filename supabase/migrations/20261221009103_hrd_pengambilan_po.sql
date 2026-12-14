-- P91.4: PO memiliki isian rencana. Tugas memakai ID sumber yang sama hingga PO dibatalkan.
alter table ck.purchase_order add column pengambilan jsonb;
alter table hrd.ambil_barang
  drop constraint ambil_barang_pkey,
  alter column faktur_id drop not null,
  add unique (faktur_id),
  add column po_id uuid unique references ck.purchase_order on delete cascade,
  add column alasan_lokasi text check (char_length(btrim(alasan_lokasi)) between 1 and 500),
  add constraint ambil_satu_sumber check ((faktur_id is null) <> (po_id is null)),
  add column id uuid generated always as (coalesce(po_id,faktur_id)) stored primary key;

create or replace function public.ck_simpan_po(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  hasil jsonb;
  po ck.purchase_order;
  isian jsonb := data->'pengambilan';
  tanggal date;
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
    tanggal:=nullif(isian->>'tanggal','')::date;
    tujuan:=isian->>'tujuan';
    alamat:=nullif(btrim(isian->>'alamat'),'');
    catatan:=coalesce(btrim(isian->>'catatan'),'');
    perform pg_advisory_xact_lock(hashtext('hrd.rute_logistik'));
    perform hrd.periksa_tanggal_ambil(tanggal);
    if tujuan='lain' then
      if alamat is null then raise exception 'Isi alamat tujuan pengambilan.'; end if;
    elsif exists(select from hrd.titik_logistik t join hrd.outlet o on o.id=t.outlet_id where o.id=tujuan and o.aktif) then
      alamat:=null;
    else
      raise exception 'Pilih tujuan pengantaran.';
    end if;
    if greatest(char_length(alamat),char_length(catatan))>500 then raise exception 'Alamat dan catatan maksimal 500 karakter.'; end if;
    po.pengambilan:=jsonb_build_object('tanggal',tanggal,'tujuan',tujuan,'alamat',alamat,'catatan',catatan);
    update ck.purchase_order set pengambilan=po.pengambilan where id=po.id;
  end if;
  if po.status not in ('Draf','Void') and po.pengambilan is not null then
    perform pg_advisory_xact_lock(hashtext('hrd.rute_logistik'));
    tanggal:=(po.pengambilan->>'tanggal')::date;
    insert into hrd.ambil_barang(po_id,tanggal,outlet_id,alamat,catatan,perlu_atur_ulang)
    values(po.id,tanggal,nullif(po.pengambilan->>'tujuan','lain'),po.pengambilan->>'alamat',po.pengambilan->>'catatan',
      tanggal<(statement_timestamp() at time zone 'Asia/Jakarta')::date or
      not exists(select from hrd.rute_logistik(tanggal) r where cardinality(r.outlet)>0))
    on conflict (po_id) do nothing;
  end if;
  return hasil;
end $$;

create function hrd.batalkan_ambil_po() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  update hrd.ambil_barang a set status='Dibatalkan' where a.po_id=new.id;
  return new;
end $$;
create trigger batalkan_ambil_po after update of status on ck.purchase_order
for each row when (new.status='Void' and old.status is distinct from new.status)
execute function hrd.batalkan_ambil_po();

-- Faktur baru tidak membuat tugas. Jadwal Faktur lama tetap dapat dilanjutkan.
create or replace function public.ck_simpan_faktur(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare hasil jsonb; id_faktur uuid;
begin
  if data ? 'pengambilan' then raise exception 'Atur pengambilan di Purchase Order.'; end if;
  hasil:=ck.simpan_faktur_pembelian(data);
  id_faktur:=(hasil->>'id')::uuid;
  if exists(select from hrd.ambil_barang a join ck.faktur f on f.id=a.faktur_id
    where a.faktur_id=id_faktur and f.status='Diterima') then
    perform pg_advisory_xact_lock(hashtext('hrd.rute_logistik'));
    update hrd.ambil_barang a set perlu_atur_ulang=true
    where a.faktur_id=id_faktur and (a.tanggal<(statement_timestamp() at time zone 'Asia/Jakarta')::date or
      not exists(select from hrd.rute_logistik(a.tanggal) r where cardinality(r.outlet)>0));
  end if;
  return hasil;
end $$;

create view hrd.dokumen_ambil as
select f.id, f.nomor::text, f.supplier_id, f.status, f.dibuat_oleh, false as dari_po
from ck.faktur f
union all
select p.id, p.nomor::text, p.supplier_id,
  case when p.status in ('Draf','Void') then p.status else 'Diterima' end, p.dibuat_oleh, true
from ck.purchase_order p;

create function hrd.barang_ambil_po(id uuid) returns jsonb
language sql stable set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object('nama',b.nama,'jumlah',l.qty,'satuan',l.satuan) order by l.urutan),'[]')
  from ck.purchase_order_baris l join ck.bahan b on b.id=l.bahan_id where l.po_id=$1
$$;

create function hrd.isian_ambil(a hrd.ambil_barang, d hrd.dokumen_ambil) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object(
    'id',a.id,'faktur_id',a.faktur_id,'po_id',a.po_id,'nomor',d.nomor,'tanggal',a.tanggal,
    'tujuan',coalesce(a.outlet_id,'lain'),'antar_ke',coalesce(o.nama,a.alamat),'alamat',a.alamat,'catatan',a.catatan,
    'supplier',s.nama,'status',hrd.status_ambil(a,d.status,statement_timestamp()),
    'status_sistem',hrd.status_ambil(jsonb_populate_record(a,'{"koreksi":null}'),d.status,statement_timestamp()),
    'barang',case when d.dari_po then hrd.barang_ambil_po(d.id) else hrd.barang_ambil(d.id) end,
    'boleh_koreksi',d.status='Diterima' and hrd.status_ambil(a,d.status,statement_timestamp())<>'Perlu atur ulang',
    'boleh_lapor',a.status='Menunggu' and a.koreksi is null and d.status='Diterima'
      and hrd.status_ambil(a,d.status,statement_timestamp()) in ('Menunggu','Tidak terambil'),
    'hasil',a.hasil,'alasan',a.alasan,'keterangan',a.keterangan,'dilaporkan_pada',a.dilaporkan_pada,
    'di_luar_jadwal',a.di_luar_jadwal,'foto',a.foto,'lintang',a.lintang,'bujur',a.bujur,
    'alasan_koreksi',a.alasan_koreksi,'alasan_lokasi',a.alasan_lokasi)
  from (values (1)) baris(x) left join ck.supplier s on s.id=d.supplier_id left join hrd.outlet o on o.id=a.outlet_id
$$;

create or replace function hrd.status_ambil(ambil hrd.ambil_barang, status_faktur text, sekarang timestamptz)
returns text language sql stable set search_path='' as $$
  select case
    when status_faktur='Void' then 'Dibatalkan'
    when ambil.koreksi is not null then ambil.koreksi
    when ambil.status='Dibatalkan' then ambil.status
    when ambil.perlu_atur_ulang or (ambil.po_id is not null and ambil.status='Menunggu' and not exists(
      select from hrd.rute_logistik(ambil.tanggal) r where cardinality(r.outlet)>0)) then 'Perlu atur ulang'
    when ambil.po_id is null and exists(
      select from hrd.rute_pengecualian e where e.tanggal=ambil.tanggal and e.jenis in ('Tidak jalan','Diganti')) then 'Dikecualikan'
    when ambil.status='Menunggu' and ambil.tanggal<(sekarang at time zone 'Asia/Jakarta')::date then 'Tidak terambil'
    when ambil.status='Menunggu konfirmasi' and ambil.dilaporkan_pada<=sekarang-interval '72 hours' then 'Dikecualikan'
    else ambil.status end
$$;

create or replace function public.hrd_daftar_ambil(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform hrd.periksa(array['owner','manager','logistik']::public.peran[]);
  return jsonb_build_object('hari_ini',(statement_timestamp() at time zone 'Asia/Jakarta')::date,
    'koreksi',public.peran_saya() in ('owner','manager'),'lapor',public.peran_saya() in ('owner','logistik'),
    'daftar',(select coalesce(jsonb_agg(hrd.isian_ambil(a,d) order by a.tanggal desc,d.nomor),'[]')
      from hrd.ambil_barang a join hrd.dokumen_ambil d on d.id=a.id and d.dari_po=(a.po_id is not null) where d.status<>'Draf'));
end $$;

create or replace function public.hrd_boleh_baca_foto_logistik(data text) returns boolean
language sql stable security definer set search_path='' as $$
  select (
    public.peran_saya() in ('owner','manager','logistik') and exists (
      select from hrd.log_checkpoint c where c.foto=data and
        (public.peran_saya() in ('owner','manager') or c.pelaku=auth.uid()))
  ) or exists (
    select from hrd.ambil_barang a join hrd.dokumen_ambil d on d.id=a.id and d.dari_po=(a.po_id is not null) where a.foto=data and (
      public.peran_saya() in ('owner','manager','logistik') or
      (public.peran_saya()='purchasing' and d.dibuat_oleh=auth.uid())
    ))
$$;

create function hrd.kunci_dokumen_ambil(id uuid, dari_po boolean) returns hrd.dokumen_ambil
language plpgsql set search_path='' as $$
declare d hrd.dokumen_ambil;
begin
  if dari_po then perform 1 from ck.purchase_order p where p.id=kunci_dokumen_ambil.id for share;
  else perform 1 from ck.faktur f where f.id=kunci_dokumen_ambil.id for share; end if;
  select * into d from hrd.dokumen_ambil v where v.id=kunci_dokumen_ambil.id and v.dari_po=kunci_dokumen_ambil.dari_po;
  return d;
end $$;

create function hrd.opsi_ambil(pengambilan jsonb, boleh_atur boolean, boleh_putus boolean) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object('pengambilan',pengambilan,'boleh_atur',boleh_atur,'boleh_putus',boleh_putus,
    'hari_ini',(statement_timestamp() at time zone 'Asia/Jakarta')::date,
    'hari',(select coalesce(jsonb_agg(p.hari order by p.hari),'[]') from hrd.rute_param p),
    'pengecualian',(select coalesce(jsonb_object_agg(e.tanggal,e.jenis),'{}') from hrd.rute_pengecualian e),
    'tujuan',(select coalesce(jsonb_agg(jsonb_build_object('id',o.id,'nama',o.nama) order by o.id),'[]')
      from hrd.titik_logistik t join hrd.outlet o on o.id=t.outlet_id where o.aktif))
$$;

create function public.hrd_pengambilan_po(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  id_po uuid := nullif(data->>'id','')::uuid;
  po ck.purchase_order;
  info jsonb;
  hak boolean;
begin
  perform hrd.periksa(array['owner','manager','purchasing','inventory']::public.peran[]);
  select * into po from ck.purchase_order p where p.id=id_po;
  if id_po is not null and po.status='Draf' and public.peran_saya()='purchasing'
    and po.dibuat_oleh is distinct from auth.uid() then
    return hrd.opsi_ambil(null,false,false);
  end if;
  hak:=public.peran_saya()='owner' or (public.peran_saya()='purchasing' and (id_po is null or po.dibuat_oleh=auth.uid()));
  select hrd.isian_ambil(a,d) into info from hrd.ambil_barang a
    join hrd.dokumen_ambil d on d.id=a.po_id and d.dari_po where a.po_id=id_po;
  return hrd.opsi_ambil(coalesce(info,po.pengambilan),coalesce(hak and (id_po is null or po.status='Draf'),false),
    coalesce(hak and po.status not in ('Draf','Void'),false));
end $$;

create or replace function public.hrd_pengambilan_faktur(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  faktur uuid := nullif(data->>'id','')::uuid;
  f ck.faktur;
  id_po uuid := nullif(data->>'po_id','')::uuid;
  info jsonb;
  hak boolean;
begin
  perform hrd.periksa(array['owner','manager','purchasing','inventory']::public.peran[]);
  select * into f from ck.faktur dok where dok.id=faktur;
  hak:=public.peran_saya()='owner' or (public.peran_saya()='purchasing' and f.dibuat_oleh=auth.uid());
  if faktur is not null then id_po:=f.po_id; end if;
  if hak then
    select hrd.isian_ambil(a,d) into info from hrd.ambil_barang a
      join hrd.dokumen_ambil d on d.id=a.faktur_id and not d.dari_po where a.faktur_id=f.id;
  end if;
  if info is null and id_po is not null then
    select hrd.isian_ambil(a,d) into info from hrd.ambil_barang a
      join hrd.dokumen_ambil d on d.id=a.po_id and d.dari_po where a.po_id=id_po;
    hak:=false;
  end if;
  return hrd.opsi_ambil(info,false,coalesce(hak and f.status='Diterima',false));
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
  select * into ambil from hrd.ambil_barang a where a.id=faktur for update;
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
  if hasil='Sudah diambil' and foto is null then
    if not dari_po and alasan_lokasi is null then raise exception 'Tambahkan foto dan lokasi.'; end if;
    raise exception 'Tambahkan foto bukti.';
  end if;
  if lintang is null and alasan_lokasi is null and (dari_po or hasil='Sudah diambil') then
    if not dari_po then raise exception 'Tambahkan foto dan lokasi.'; end if;
    raise exception 'Isi alasan saat GPS tidak terbaca.';
  end if;
  if hasil='Tidak bisa diambil' and coalesce(alasan,'') not in ('Supplier tutup','Barang belum siap','Lainnya') then
    raise exception 'Pilih alasan pengambilan gagal.';
  end if;
  if foto is null and lintang is null and alasan_lokasi is null then raise exception 'Tambahkan foto atau lokasi.'; end if;
  if greatest(char_length(catatan),char_length(alasan_lokasi))>500 then raise exception 'Keterangan maksimal 500 karakter.'; end if;
  status_baru:=case when hasil='Sudah diambil' then 'Terambil' else 'Menunggu konfirmasi' end;
  update hrd.ambil_barang a set status=status_baru, hasil=lapor.hasil, alasan=case when lapor.hasil='Tidak bisa diambil' then lapor.alasan end,
    keterangan=lapor.catatan,dilaporkan_oleh=auth.uid(),dilaporkan_pada=sekarang,
    di_luar_jadwal=beda_hari,alasan_lokasi=case when lapor.lintang is null then lapor.alasan_lokasi end,foto=lapor.foto,lintang=lapor.lintang,bujur=lapor.bujur
  where a.id=faktur;
  if status_baru='Menunggu konfirmasi' then
    perform hrd.buat_pemberitahuan('Tidak bisa diambil',
      case when dari_po then 'Konfirmasi laporan pengambilan pada Purchase Order.' else 'Konfirmasi laporan pengambilan pada Faktur.' end,
      '/central-kitchen/'||case when dari_po then 'purchase-order' else 'faktur-pembelian' end||'/?id='||faktur::text,
      akun=>dokumen.dibuat_oleh);
  end if;
  return status_baru;
end $$;

create or replace function public.hrd_jadwalkan_ulang_ambil(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  faktur uuid := (data->>'id')::uuid;
  dokumen hrd.dokumen_ambil;
  dari_po boolean := coalesce((data->>'dari_po')::boolean,false);
  tanggal_baru date := nullif(data->>'tanggal','')::date;
begin
  perform hrd.periksa(array['owner','purchasing']::public.peran[]);
  dokumen:=hrd.kunci_dokumen_ambil(faktur,dari_po);
  if dokumen.id is null or dokumen.status<>'Diterima'
    or (public.peran_saya()<>'owner' and dokumen.dibuat_oleh<>auth.uid()) then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  perform pg_advisory_xact_lock(hashtext('hrd.rute_logistik'));
  perform hrd.periksa_tanggal_ambil(tanggal_baru);
  update hrd.ambil_barang a set tanggal=tanggal_baru,perlu_atur_ulang=false
  where a.id=faktur and hrd.status_ambil(a,dokumen.status,statement_timestamp())='Perlu atur ulang' and a.status='Menunggu' and a.koreksi is null;
  if not found then raise exception 'Pengambilan sudah tidak perlu diatur ulang.'; end if;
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
begin
  perform hrd.periksa(array['owner','purchasing']::public.peran[]);
  dokumen:=hrd.kunci_dokumen_ambil(faktur,dari_po);
  if dokumen.id is null or (public.peran_saya()<>'owner' and dokumen.dibuat_oleh<>auth.uid()) then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  if coalesce(pilihan,'') not in ('Terima','Tolak') then raise exception 'Pilih Terima atau Tolak.'; end if;
  select * into ambil from hrd.ambil_barang a where a.id=faktur for update;
  if not found or dokumen.status<>'Diterima'
    or hrd.status_ambil(ambil,dokumen.status,statement_timestamp())<>'Menunggu konfirmasi' then
    raise exception 'Laporan sudah tidak menunggu konfirmasi.';
  end if;
  status_baru:=case when pilihan='Terima' then 'Dikecualikan' else 'Tidak terambil' end;
  update hrd.ambil_barang a set keputusan=pilihan,diputuskan_pada=statement_timestamp(),status=status_baru
    where a.id=faktur;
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
    where a.id=faktur and hrd.status_ambil(a,dokumen.status,statement_timestamp())<>'Perlu atur ulang';
  if not found then raise exception 'Pengambilan belum tersedia.'; end if;
  return status_baru;
end $$;

revoke all on hrd.dokumen_ambil from public,anon,authenticated;
revoke all on function hrd.batalkan_ambil_po(), hrd.barang_ambil_po(uuid),
  hrd.isian_ambil(hrd.ambil_barang,hrd.dokumen_ambil), hrd.kunci_dokumen_ambil(uuid,boolean),
  hrd.opsi_ambil(jsonb,boolean,boolean), public.hrd_pengambilan_po(jsonb) from public,anon,authenticated;
grant execute on function public.hrd_pengambilan_po(jsonb) to authenticated;
