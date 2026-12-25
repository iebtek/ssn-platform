-- P149: Titipan di Pengantaran barang (PRD-LOGISTIK-TITIPAN-PENJUALAN §2, LOCK Owner 25 Des 2026).
-- Titipan mengikuti aturan PO (P139/P98); hanya Faktur lama yang memakai aturan lama.
-- Aturan rute (Perlu atur ulang, Dikecualikan) tidak berlaku: titipan belum punya layar atur ulang.
-- Bagian CK (Nota Penjualan) menunggu keputusan PM tentang outlet pembeli.

create table hrd.titipan (
  id uuid primary key,
  nomor text not null unique,
  asal_id text references hrd.outlet,
  asal_alamat text check (char_length(asal_alamat) between 1 and 200),
  foto text unique,
  dibuat_oleh uuid not null references auth.users,
  dibuat_pada timestamptz not null default now(),
  dibatalkan_oleh uuid references auth.users,
  dibatalkan_pada timestamptz,
  alasan_batal text check (char_length(alasan_batal) between 1 and 500),
  check ((asal_id is null) <> (asal_alamat is null))
);
create table hrd.titipan_barang (
  titipan_id uuid not null references hrd.titipan on delete cascade,
  urutan integer not null,
  nama text not null check (char_length(nama) between 1 and 120),
  jumlah text not null check (char_length(jumlah) between 1 and 40),
  primary key (titipan_id,urutan)
);
alter table hrd.titipan enable row level security;
alter table hrd.titipan_barang enable row level security;
revoke all on hrd.titipan,hrd.titipan_barang from public,anon,authenticated;

-- id tugas = id dokumen sumber. Rumus kolom generated tidak bisa diubah, jadi diisi trigger.
alter table hrd.ambil_barang alter column id drop expression;
alter table hrd.ambil_barang
  add column titipan_id uuid unique references hrd.titipan on delete cascade,
  drop constraint ambil_satu_sumber,
  add constraint ambil_satu_sumber check (num_nonnulls(faktur_id,po_id,titipan_id)=1),
  -- Head Office boleh jadi tujuan walau tidak punya titik GPS.
  drop constraint ambil_barang_outlet_id_fkey,
  add constraint ambil_barang_outlet_id_fkey foreign key (outlet_id) references hrd.outlet,
  drop constraint ambil_barang_alasan_check,
  add constraint ambil_barang_alasan_check
    check (alasan in ('Supplier tutup','Tempat ambil tutup','Barang belum siap','Lainnya'));

create function hrd.isi_id_ambil() returns trigger
language plpgsql set search_path='' as $$
begin
  new.id:=coalesce(new.po_id,new.faktur_id,new.titipan_id);
  return new;
end $$;
create trigger isi_id_ambil before insert or update of po_id,faktur_id,titipan_id on hrd.ambil_barang
for each row execute function hrd.isi_id_ambil();

-- Foto titipan tidak boleh dipakai ulang sebagai bukti. Kunci yang sama dipakai hrd_buat_titipan untuk arah sebaliknya.
create function hrd.tolak_foto_titipan() returns trigger
language plpgsql set search_path='' as $$
declare
  jalur text[] := array[new.foto,to_jsonb(new)->>'foto_serah'];
begin
  perform pg_advisory_xact_lock(hashtextextended(j,149)) from unnest(jalur) j where j is not null;
  if exists(select from hrd.titipan t where t.foto=any(jalur)) then
    raise exception 'Foto sudah dipakai pada titipan. Ambil foto baru.';
  end if;
  return new;
end $$;
create trigger tolak_foto_titipan before insert or update of foto,foto_serah on hrd.ambil_barang
for each row execute function hrd.tolak_foto_titipan();
create trigger tolak_foto_titipan before insert or update of foto on hrd.log_checkpoint
for each row execute function hrd.tolak_foto_titipan();

-- Foto titipan disimpan 60 hari sejak titipan dibuat.
create or replace function public.hrd_foto_logistik_kedaluwarsa() returns setof text
language sql stable security definer set search_path='' as $$
  select o.name from storage.objects o
  where o.bucket_id='hrd-logistik' and o.created_at<=statement_timestamp()-interval '60 days'
    and not exists(select from hrd.log_checkpoint c where c.foto=o.name and c.jam_server>statement_timestamp()-interval '60 days')
    and not exists(select from hrd.ambil_barang a where a.foto=o.name and a.dilaporkan_pada>statement_timestamp()-interval '60 days')
    and not exists(select from hrd.ambil_barang a where a.foto_serah=o.name and a.diserahkan_pada>statement_timestamp()-interval '60 days')
    and not exists(select from hrd.titipan t where t.foto=o.name and t.dibuat_pada>statement_timestamp()-interval '60 days')
  order by o.created_at,o.name limit 500
$$;

create or replace view hrd.dokumen_ambil as
select f.id, f.nomor::text, f.supplier_id, f.status, f.dibuat_oleh, false as dari_po,
  'Supplier'::text as jenis, null::text as asal
from ck.faktur f
union all
select p.id, p.nomor::text, p.supplier_id,
  case when p.status in ('Draf','Void') then p.status else 'Diterima' end, p.dibuat_oleh, true, 'Supplier', null
from ck.purchase_order p
union all
select t.id, t.nomor, null, case when t.dibatalkan_pada is null then 'Diterima' else 'Void' end,
  t.dibuat_oleh, false, 'Titipan', coalesce(o.nama,t.asal_alamat)
from hrd.titipan t left join hrd.outlet o on o.id=t.asal_id;

create or replace function hrd.barang_ambil(id uuid) returns jsonb
language sql stable set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object('nama',x.nama,'jumlah',x.jumlah,'satuan',x.satuan)
    order by x.urutan),'[]')
  from (
    select b.nama::text as nama,to_jsonb(l.qty_diterima) as jumlah,l.satuan::text as satuan,l.urutan::integer as urutan
    from ck.faktur_baris l join ck.bahan b on b.id=l.bahan_id
    where l.faktur_id=barang_ambil.id and coalesce(l.qty_diterima,0)>0
    union all
    select t.nama,to_jsonb(t.jumlah),'',t.urutan from hrd.titipan_barang t where t.titipan_id=barang_ambil.id
  ) x
$$;

create or replace function hrd.kunci_dokumen_ambil(id uuid, dari_po boolean) returns hrd.dokumen_ambil
language plpgsql set search_path='' as $$
declare d hrd.dokumen_ambil;
begin
  if dari_po then
    perform 1 from ck.purchase_order p where p.id=kunci_dokumen_ambil.id for share;
  else
    perform 1 from ck.faktur f where f.id=kunci_dokumen_ambil.id for share;
    perform 1 from hrd.titipan t where t.id=kunci_dokumen_ambil.id for share;
  end if;
  select * into d from hrd.dokumen_ambil v where v.id=kunci_dokumen_ambil.id and v.dari_po=kunci_dokumen_ambil.dari_po;
  return d;
end $$;

create or replace function hrd.laporan_po_lewat_72_jam(ambil hrd.ambil_barang, kini timestamptz) returns boolean
language sql immutable set search_path='' as $$
  select ambil.faktur_id is null and ambil.status='Menunggu konfirmasi' and ambil.hasil='Tidak bisa diambil'
    and ambil.keputusan is null and ambil.koreksi is null and ambil.dilaporkan_pada<=kini-interval '72 hours'
$$;

create or replace function hrd.status_ambil_dengan_rute(ambil hrd.ambil_barang, status_faktur text, kini timestamptz,
  asal_tunda date, ada_rute boolean, jenis_rute text)
returns text language sql stable as $$
  select case
    when status_faktur='Void' then 'Dibatalkan'
    when ambil.koreksi is not null then ambil.koreksi
    when ambil.status='Dibatalkan' then ambil.status
    when ambil.status in ('Dalam perjalanan','Diserahkan') then ambil.status
    when asal_tunda is not null then 'Tertunda'
    when ambil.faktur_id is null and ambil.status='Menunggu' and ambil.tanggal<wib.hari_ini then 'Terlewat'
    when ambil.perlu_atur_ulang then 'Perlu atur ulang'
    when ambil.po_id is not null and ambil.status='Menunggu' and not ada_rute then 'Perlu atur ulang'
    when ambil.faktur_id is not null and jenis_rute in ('Tidak jalan','Diganti') then 'Dikecualikan'
    when ambil.status='Menunggu' and ambil.tanggal<wib.hari_ini then 'Tidak terambil'
    when ambil.faktur_id is not null and ambil.status='Menunggu konfirmasi'
      and ambil.dilaporkan_pada<=kini-interval '72 hours' then 'Dikecualikan'
    else ambil.status end
  from (select (kini at time zone 'Asia/Jakarta')::date hari_ini) wib
$$;

create or replace function hrd.boleh_lapor_ambil(ambil hrd.ambil_barang, status_dokumen text,
  status_efektif text, tanggal_efektif date, lewat_72_jam boolean, sukses boolean)
returns boolean language sql immutable as $$
  select status_dokumen='Diterima' and case
    when sukses and ambil.faktur_id is null then status_efektif not in ('Terambil','Dalam perjalanan','Diserahkan')
    when lewat_72_jam then tanggal_efektif is not null
    else ambil.status='Menunggu' and ambil.koreksi is null and not ambil.perlu_atur_ulang
      and status_efektif in ('Menunggu','Tidak terambil','Tertunda','Terlewat') and tanggal_efektif is not null
  end
$$;

create or replace function hrd.isian_ambil(a hrd.ambil_barang, d hrd.dokumen_ambil,
  tanggal date, tertunda_dari date, status_efektif text, status_sistem text,
  lewat_72_jam boolean, boleh_atur boolean)
returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object(
    'id',a.id,'faktur_id',a.faktur_id,'po_id',a.po_id,'nomor',d.nomor,'jenis',d.jenis,'tanggal',tanggal,
    'mode',coalesce(a.mode_jadwal,'manual'),'tertunda_dari',tertunda_dari,
    'versi_alur',case when a.versi_alur=2 or (a.status='Menunggu' and a.hasil is null and a.koreksi is null) then 2 else 1 end,
    'boleh_jadwal_ulang',coalesce(hrd.boleh_jadwal_ulang_ambil(a,d,status_efektif,boleh_atur),false),
    'tujuan',coalesce(a.outlet_id,'lain'),'antar_ke',coalesce(o.nama,a.alamat),'alamat',a.alamat,'catatan',a.catatan,
    'supplier',coalesce(d.asal,s.nama),'status',status_efektif,'status_sistem',status_sistem,
    'barang',case when d.dari_po then hrd.barang_ambil_po(d.id) else hrd.barang_ambil(d.id) end,
    'boleh_koreksi',d.status='Diterima' and not a.perlu_atur_ulang and status_efektif<>'Perlu atur ulang',
    'boleh_lapor',hrd.boleh_lapor_ambil(a,d.status,status_efektif,tanggal,lewat_72_jam,true),
    'boleh_lapor_gagal',hrd.boleh_lapor_ambil(a,d.status,status_efektif,tanggal,lewat_72_jam,false),
    'boleh_serah',d.status='Diterima' and status_efektif='Dalam perjalanan',
    'boleh_konfirmasi',d.status='Diterima' and status_efektif='Menunggu konfirmasi' and a.dilaporkan_oleh is distinct from auth.uid(),
    'hasil',a.hasil,'alasan',a.alasan,'keterangan',a.keterangan,
    'dilaporkan_oleh',a.dilaporkan_oleh,'nama_lapor',case when a.dilaporkan_oleh is not null then hrd.nama_akun(a.dilaporkan_oleh) end,
    'peran_lapor',a.peran_lapor,'dilaporkan_pada',a.dilaporkan_pada,
    'di_luar_jadwal',a.di_luar_jadwal,'foto',a.foto,'lintang',a.lintang,'bujur',a.bujur,
    'alasan_koreksi',a.alasan_koreksi,'alasan_lokasi',a.alasan_lokasi,
    'checkpoint_id',a.checkpoint_id,'foto_serah',a.foto_serah,
    'lintang_serah',a.lintang_serah,'bujur_serah',a.bujur_serah,
    'alasan_lokasi_serah',a.alasan_lokasi_serah,'keterangan_serah',a.keterangan_serah,
    'diserahkan_oleh',a.diserahkan_oleh,'nama_serah',case when a.diserahkan_oleh is not null then hrd.nama_akun(a.diserahkan_oleh) end,
    'peran_serah',a.peran_serah,'diserahkan_pada',a.diserahkan_pada,
    'alasan_belum_serah',a.alasan_belum_serah,'tanpa_bukti_serah',a.tanpa_bukti_serah,
    'perlu_dicek',a.alasan_lokasi is not null or a.alasan_lokasi_serah is not null,
    'riwayat',hrd.riwayat_ambil_json(a.id) || case when lewat_72_jam and a.dilaporkan_pada is not null then
      jsonb_build_array(jsonb_build_object(
        'pelaku',null,'nama_pelaku','Sistem','peran_pelaku',null,
        'waktu',a.dilaporkan_pada + interval '72 hours','aksi','Tutup percobaan','keputusan',null,
        'tanggal_lama',a.tanggal,'tanggal_baru',tanggal,
        'laporan_lama',jsonb_build_object('penutup','72 jam tanpa konfirmasi Purchasing',
          'hasil',a.hasil,'dilaporkan_pada',a.dilaporkan_pada)))
      else '[]'::jsonb end)
    -- Objek kedua: jsonb_build_object di atas sudah mencapai batas 100 argumen.
    || jsonb_build_object(
      'boleh_batal',d.jenis='Titipan' and d.status='Diterima'
        and status_efektif not in ('Dalam perjalanan','Diserahkan','Terambil')
        and (public.peran_saya()='owner' or (public.peran_saya() in ('manager','purchasing') and d.dibuat_oleh=auth.uid())),
      'foto_titipan',(select t.foto from hrd.titipan t where t.id=a.id))
    || jsonb_build_object('alasan_batal',(select t.alasan_batal from hrd.titipan t where t.id=a.id))
  from (values (1)) seed
  left join ck.supplier s on s.id=d.supplier_id left join hrd.outlet o on o.id=a.outlet_id
$$;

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
  foto text := case when nullif(data->>'foto_id','') is not null then auth.uid()::text||'/'||(data->>'foto_id')::uuid::text||'.jpg' end;
  lintang double precision := (data->>'lintang')::double precision;
  bujur double precision := (data->>'bujur')::double precision;
  peran public.peran := public.peran_saya();
  status_baru text;
begin
  perform hrd.periksa(array['owner','manager','purchasing','logistik']::public.peran[]);
  dokumen:=hrd.kunci_dokumen_ambil(faktur,dari_po);
  if dokumen.id is null or dokumen.status<>'Diterima' then raise exception 'Pengambilan belum tersedia.'; end if;
  perform pg_advisory_xact_lock(hashtext('hrd.rute_logistik'));
  select * into ambil from hrd.ambil_barang a where a.id=faktur for update;
  if not found or not hrd.boleh_lapor_ambil(ambil,dokumen.status,sekarang,hasil='Sudah diambil') then
    raise exception 'Pengambilan sudah berubah. Muat ulang daftar.';
  end if;
  tanggal_efektif:=hrd.tanggal_efektif_ambil(ambil,sekarang);
  beda_hari:=tanggal_efektif is distinct from (sekarang at time zone 'Asia/Jakarta')::date;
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
  if foto is not null and (foto=ambil.foto or foto=ambil.foto_serah or exists(
    select from hrd.ambil_barang_riwayat r where r.laporan_lama->>'foto'=foto or r.laporan_lama->>'foto_serah'=foto)) then
    raise exception 'Foto bukti sudah dipakai pada laporan sebelumnya.';
  end if;
  if hasil='Sudah diambil' and foto is null then
    raise exception 'Tambahkan foto bukti.';
  end if;
  if lintang is null and alasan_lokasi is null then
    raise exception 'Isi alasan saat GPS tidak terbaca.';
  end if;
  if hasil='Tidak bisa diambil' and coalesce(alasan,'') not in (case when dokumen.jenis='Titipan' then 'Tempat ambil tutup' else 'Supplier tutup' end,'Barang belum siap','Lainnya') then
    raise exception 'Pilih alasan pengambilan gagal.';
  end if;
  if greatest(char_length(catatan),coalesce(char_length(alasan_lokasi),0))>500 then
    raise exception 'Keterangan maksimal 500 karakter.';
  end if;
  status_baru:=case when hasil='Sudah diambil' then 'Dalam perjalanan' else 'Menunggu konfirmasi' end;
  if ambil.faktur_id is null and (ambil.dilaporkan_pada is not null or ambil.koreksi is not null) then
    perform hrd.arsipkan_percobaan_ambil(ambil,sekarang,auth.uid(),
      hrd.status_ambil(ambil,dokumen.status,sekarang),'Pengambilan berikutnya tercatat');
  end if;
  update hrd.ambil_barang a set tanggal=coalesce(tanggal_efektif,ambil.tanggal),
    status=status_baru,versi_alur=2,perlu_atur_ulang=false,
    keputusan=null,diputuskan_pada=null,koreksi=null,dikoreksi_oleh=null,dikoreksi_pada=null,alasan_koreksi=null,
    asal_tunda=coalesce(ambil.asal_tunda,hrd.tertunda_dari_ambil(ambil,sekarang)),
    hasil=lapor.hasil,alasan=case when lapor.hasil='Tidak bisa diambil' then lapor.alasan end,
    keterangan=lapor.catatan,dilaporkan_oleh=auth.uid(),peran_lapor=lapor.peran,dilaporkan_pada=sekarang,
    di_luar_jadwal=beda_hari,alasan_lokasi=case when lapor.lintang is null then lapor.alasan_lokasi end,
    foto=lapor.foto,lintang=lapor.lintang,bujur=lapor.bujur,
    checkpoint_id=null,foto_serah=null,lintang_serah=null,bujur_serah=null,alasan_lokasi_serah=null,
    keterangan_serah=null,diserahkan_oleh=null,peran_serah=null,diserahkan_pada=null,
    alasan_belum_serah=null,tanpa_bukti_serah=false
  where a.id=faktur;
  if status_baru='Menunggu konfirmasi' then
    perform hrd.buat_pemberitahuan('Tidak bisa diambil',
      case when dokumen.jenis='Titipan' then 'Konfirmasi laporan pengambilan titipan.'
        when dari_po then 'Konfirmasi laporan pengambilan pada Purchase Order.' else 'Konfirmasi laporan pengambilan pada Faktur.' end,
      case when dokumen.jenis='Titipan' then '/head-office/pengantaran-barang/'
        when dari_po then '/central-kitchen/purchase-order/' else '/central-kitchen/faktur-pembelian/' end||'?id='||faktur::text,
      akun=>dokumen.dibuat_oleh);
  end if;
  return status_baru;
end $$;

create or replace function public.hrd_boleh_baca_foto_logistik(data text) returns boolean
language sql stable security definer set search_path='' as $$
  select (
    public.peran_saya() in ('owner','manager','logistik') and exists (
      select from hrd.log_checkpoint c where c.foto=data and
        (public.peran_saya() in ('owner','manager') or c.pelaku=auth.uid()))
  ) or (
    public.peran_saya() in ('owner','manager','purchasing','logistik') and exists (
      select from hrd.ambil_barang a join hrd.dokumen_ambil d on d.id=a.id and d.dari_po=(a.po_id is not null)
      where a.foto=data or a.foto_serah=data or exists(
        select from hrd.ambil_barang_riwayat r where r.ambil_id=a.id
          and (r.laporan_lama->>'foto'=data or r.laporan_lama->>'foto_serah'=data)))
  ) or (
    public.peran_saya() in ('owner','manager','purchasing','logistik')
      and exists(select from hrd.titipan t where t.foto=data)
  )
$$;

create or replace function public.hrd_checkpoint_hari(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  kini timestamptz := statement_timestamp();
  wib date := (kini at time zone 'Asia/Jakarta')::date;
begin
  perform hrd.periksa(array['owner','manager','logistik']::public.peran[]);
  return jsonb_build_object('sekarang',kini,'tanggal',wib,'boleh_catat',public.peran_saya() in ('owner','logistik'),
    'jadwal_berikutnya',(
      select jsonb_build_object('tanggal',j.tanggal,'jumlah',cardinality(r.outlet)) from (
        select wib+d.hari as tanggal from generate_series(1,7*(1+(
          select count(*)::int from hrd.rute_pengecualian e where e.tanggal>wib and e.jenis in ('Tidak jalan','Diganti')
        ))) d(hari) union select e.tanggal from hrd.rute_pengecualian e where e.tanggal>wib and e.jenis='Tambah rute'
      ) j cross join lateral hrd.rute_logistik(j.tanggal) r
      where cardinality(r.outlet)>0 order by j.tanggal limit 1
    ),
    'alasan_jadwal',(select nullif(e.keterangan,'') from hrd.rute_pengecualian e where e.tanggal=wib),
    'rute',(select to_jsonb(r)-'berangkat' from hrd.rute_logistik(wib) r),
    'lokasi',(select coalesce(jsonb_agg(jsonb_build_object('id',o.id,'nama',o.nama,'lintang',t.lintang,
      'bujur',t.bujur,'radius_meter',t.radius_meter) order by o.id),'[]')
      from hrd.titik_logistik t join hrd.outlet o on o.id=t.outlet_id where o.aktif and o.id<>'00'),
    'catatan',(select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'jenis',c.jenis,'outlet_id',c.outlet_id,
      'waktu',c.waktu,'urutan',c.urutan,'batas',c.batas,'status',hrd.status_checkpoint(c),
      'status_waktu',c.status_waktu) order by c.waktu,c.id),'[]')
      from hrd.log_checkpoint c where c.tanggal=wib and c.jenis='Tiba'),
    'dokumen_jalan',(select coalesce(jsonb_agg(jsonb_build_object(
      'id',a.id,'po_id',a.po_id,'faktur_id',a.faktur_id,'nomor',d.nomor,
      'outlet_id',a.outlet_id,'supplier',coalesce(d.asal,s.nama),'tanggal',a.tanggal,
      'status',hrd.status_ambil(a,d.status,kini),
      'alasan_belum_serah',a.alasan_belum_serah,
      'barang',case when d.dari_po then hrd.barang_ambil_po(d.id) else hrd.barang_ambil(d.id) end) order by d.nomor),'[]')
      from hrd.ambil_barang a
      join hrd.dokumen_ambil d on d.id=a.id and d.dari_po=(a.po_id is not null)
      left join ck.supplier s on s.id=d.supplier_id
      where a.outlet_id is not null and d.status='Diterima'
        and coalesce(a.koreksi,a.status)='Dalam perjalanan'
        and hrd.status_ambil(a,d.status,kini)='Dalam perjalanan'));
end $$;

create or replace function public.hrd_detail_checkpoint(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare c hrd.log_checkpoint;
begin
  perform hrd.periksa(array['owner','manager','logistik']::public.peran[]);
  select * into c from hrd.log_checkpoint l where l.id=(data->>'id')::uuid and l.jenis='Tiba';
  if not found then raise exception 'Catatan tiba tidak ditemukan.'; end if;
  return jsonb_build_object(
    'waktu',c.waktu,'batas',c.batas,'status',hrd.status_checkpoint(c),'offline',c.offline,
    'pencatat',hrd.nama_akun(c.pelaku),'peran',hrd.peran_akun(c.pelaku),
    'dokumen',(select coalesce(jsonb_agg(jsonb_build_object(
      'id',a.id,'nomor',d.nomor,'po_id',a.po_id,'faktur_id',a.faktur_id,
      'supplier',coalesce(d.asal,s.nama),'status',hrd.status_ambil(a,d.status,statement_timestamp()),
      'diserahkan_pada',a.diserahkan_pada,'tanpa_bukti_serah',a.tanpa_bukti_serah) order by d.nomor),'[]'::jsonb)
      from hrd.ambil_barang a
      join hrd.dokumen_ambil d on d.id=a.id and d.dari_po=(a.po_id is not null)
      left join ck.supplier s on s.id=d.supplier_id
      where a.checkpoint_id=c.id))
    || case when public.peran_saya() in ('owner','manager') or c.pelaku=auth.uid() then
      jsonb_build_object('foto',c.foto,'alasan_lokasi',c.alasan_lokasi,'penyebab_telat',c.penyebab_telat,
        'keterangan',c.keterangan,'lintang',c.lintang,'bujur',c.bujur,
        'akurasi',c.akurasi,'jarak_meter',c.jarak_meter,'radius_meter',c.radius_meter)
      else '{}'::jsonb end;
end $$;

-- 244 A: rute terdekat yang memuat tujuan; tujuan di luar rute (bukan outlet) hari ini.
create function hrd.tanggal_antar(tujuan text, kini timestamptz) returns date
language sql stable set search_path='' as $$
  -- shortcut: mencari 60 hari ke depan; perlebar bila ada outlet yang rutenya lebih jarang.
  select coalesce((
    select min(wib.hari+n)
    from generate_series(0,60) n
    cross join lateral hrd.rute_logistik(wib.hari+n) r
    where tujuan=any(r.outlet) and (n>0 or wib.jam<=r.tiba[array_position(r.outlet,tujuan)])
  ),wib.hari)
  from (select (kini at time zone 'Asia/Jakarta')::date as hari,(kini at time zone 'Asia/Jakarta')::time as jam) wib
$$;

create function public.hrd_opsi_titipan(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform hrd.periksa(array['owner','manager','purchasing']::public.peran[]);
  return jsonb_build_object(
    'hari_ini',(statement_timestamp() at time zone 'Asia/Jakarta')::date,
    'lokasi',(select coalesce(jsonb_agg(jsonb_build_object('id',o.id,'nama',o.nama,
      'tanggal',hrd.tanggal_antar(o.id,statement_timestamp())) order by o.id),'[]')
      from hrd.outlet o where o.aktif));
end $$;

create function public.hrd_buat_titipan(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  kunci uuid := (data->>'id')::uuid;
  lama hrd.titipan;
  hari_ini date := (statement_timestamp() at time zone 'Asia/Jakarta')::date;
  asal text := data->>'asal';
  alamat_asal text := nullif(btrim(data->>'asal_alamat'),'');
  tujuan text := data->>'tujuan';
  alamat_tujuan text := nullif(btrim(data->>'alamat'),'');
  isi_catatan text := btrim(coalesce(data->>'catatan',''));
  tanggal_ambil date := nullif(data->>'tanggal','')::date;
  jalur_foto text := case when nullif(data->>'foto_id','') is not null
    then auth.uid()::text||'/'||(data->>'foto_id')::uuid::text||'.jpg' end;
  nomor_baru text;
begin
  perform hrd.periksa(array['owner','manager','purchasing']::public.peran[]);
  if kunci is null then raise exception 'Titipan belum valid.'; end if;
  perform pg_advisory_xact_lock(hashtextextended(kunci::text,149));
  -- Kirim ulang dari akun yang sama tidak membuat tugas kedua.
  select * into lama from hrd.titipan t where t.id=kunci;
  if found then
    if lama.dibuat_oleh<>auth.uid() then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
    return jsonb_build_object('id',lama.id,'nomor',lama.nomor);
  end if;
  if jsonb_typeof(data->'barang') is distinct from 'array' then raise exception 'Isi nama dan jumlah setiap barang.'; end if;
  if jsonb_array_length(data->'barang') not between 1 and 50 or exists(
    select from jsonb_array_elements(data->'barang') b
    where coalesce(char_length(btrim(b->>'nama')),0) not between 1 and 120
      or coalesce(char_length(btrim(b->>'jumlah')),0) not between 1 and 40) then
    raise exception 'Isi nama dan jumlah setiap barang.';
  end if;
  if asal='lain' and alamat_asal is not null then
    asal:=null;
  elsif exists(select from hrd.outlet o where o.id=asal and o.aktif) then
    alamat_asal:=null;
  else
    raise exception 'Isi Ambil di.';
  end if;
  if tujuan='lain' and alamat_tujuan is not null then
    tujuan:=null;
  elsif exists(select from hrd.outlet o where o.id=tujuan and o.aktif) then
    alamat_tujuan:=null;
  else
    raise exception 'Isi Antar ke.';
  end if;
  if greatest(char_length(alamat_asal),char_length(alamat_tujuan))>200 then raise exception 'Alamat maksimal 200 karakter.'; end if;
  if char_length(isi_catatan)>500 then raise exception 'Catatan maksimal 500 karakter.'; end if;
  if jalur_foto is not null and not exists(select from storage.objects o where o.bucket_id='hrd-logistik'
    and o.name=jalur_foto and o.created_at>=statement_timestamp()-interval '72 hours') then
    raise exception 'Unggah kembali foto barang.';
  end if;
  if jalur_foto is not null then
    perform pg_advisory_xact_lock(hashtextextended(jalur_foto,149));
    if exists(select from hrd.titipan t where t.foto=jalur_foto)
      or exists(select from hrd.log_checkpoint c where c.foto=jalur_foto)
      or exists(select from hrd.ambil_barang a where jalur_foto in (a.foto,a.foto_serah))
      or exists(select from hrd.ambil_barang_riwayat r
        where jalur_foto in (r.laporan_lama->>'foto',r.laporan_lama->>'foto_serah')) then
      raise exception 'Foto sudah dipakai. Ambil foto baru.';
    end if;
  end if;
  if tanggal_ambil is null then
    tanggal_ambil:=hrd.tanggal_antar(tujuan,statement_timestamp());
  elsif tanggal_ambil<hari_ini then
    raise exception 'Ambil kapan sudah lewat.';
  end if;
  nomor_baru:=ck.nomor('TT',hari_ini);
  insert into hrd.titipan(id,nomor,asal_id,asal_alamat,foto,dibuat_oleh)
    values(kunci,nomor_baru,asal,alamat_asal,jalur_foto,auth.uid());
  insert into hrd.titipan_barang(titipan_id,urutan,nama,jumlah)
    select kunci,b.urutan,btrim(b.isi->>'nama'),btrim(b.isi->>'jumlah')
    from jsonb_array_elements(data->'barang') with ordinality b(isi,urutan);
  insert into hrd.ambil_barang(titipan_id,tanggal,outlet_id,alamat,catatan)
    values(kunci,tanggal_ambil,tujuan,alamat_tujuan,isi_catatan);
  return jsonb_build_object('id',kunci,'nomor',nomor_baru);
end $$;

create function public.hrd_batalkan_titipan(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  titip hrd.titipan;
  ambil hrd.ambil_barang;
  sebab text := btrim(coalesce(data->>'alasan',''));
begin
  perform hrd.periksa(array['owner','manager','purchasing']::public.peran[]);
  select * into titip from hrd.titipan t where t.id=(data->>'id')::uuid for update;
  if not found or (public.peran_saya()<>'owner' and titip.dibuat_oleh<>auth.uid()) then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  select * into ambil from hrd.ambil_barang a where a.id=titip.id for update;
  if coalesce(ambil.koreksi,ambil.status) in ('Dalam perjalanan','Diserahkan','Terambil') then
    raise exception 'Barang sudah diambil. Titipan tidak bisa dibatalkan.';
  end if;
  if char_length(sebab) not between 1 and 500 then raise exception 'Isi alasan Void, maksimal 500 karakter.'; end if;
  update hrd.titipan t set dibatalkan_oleh=auth.uid(),dibatalkan_pada=statement_timestamp(),alasan_batal=sebab
    where t.id=titip.id and t.dibatalkan_pada is null;
end $$;

revoke all on function hrd.isi_id_ambil(),hrd.tolak_foto_titipan(),hrd.tanggal_antar(text,timestamptz),
  public.hrd_opsi_titipan(jsonb),public.hrd_buat_titipan(jsonb),public.hrd_batalkan_titipan(jsonb)
  from public,anon,authenticated;
grant execute on function public.hrd_opsi_titipan(jsonb),public.hrd_buat_titipan(jsonb),
  public.hrd_batalkan_titipan(jsonb) to authenticated;
