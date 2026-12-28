create table outlet.faktur (
  id uuid primary key default gen_random_uuid(),
  outlet_id text not null references hrd.outlet(id),
  nomor text not null unique,
  tanggal date not null,
  po_id uuid references outlet.purchase_order(id),
  supplier_id uuid references ck.supplier(id),
  supplier_nama text not null,
  status text not null check (status in ('Draf','Diterima','Void')),
  nomor_nota text,
  alasan_tanpa_nota text,
  foto text[] not null default '{}',
  catatan text not null default '',
  total numeric not null default 0,
  cek text check (cek in ('Menunggu baca','Perlu cek harga','Harga sudah dicek')),
  hasil_nota jsonb,
  kecocokan jsonb,
  alasan_cek text,
  baca_id uuid,
  mulai_baca timestamptz,
  revisi integer not null default 1,
  dibuat_oleh uuid default auth.uid(),
  dibuat_pada timestamptz not null default clock_timestamp()
);
create index faktur_outlet_tanggal on outlet.faktur(outlet_id,tanggal desc,nomor desc);
create index faktur_po on outlet.faktur(po_id) where status<>'Void';
create unique index faktur_satu_draf_po on outlet.faktur(po_id) where status='Draf';

create table outlet.faktur_baris (
  id uuid primary key default gen_random_uuid(),
  faktur_id uuid not null references outlet.faktur(id) on delete cascade,
  po_baris_id uuid references outlet.purchase_order_baris(id),
  bahan_id uuid not null references outlet.bahan(id),
  satuan_id uuid not null references outlet.bahan_satuan(id),
  urutan integer not null,
  nama text not null,
  satuan text not null,
  konversi numeric not null,
  qty numeric,
  qty_dasar numeric,
  harga_awal numeric,
  harga_satuan numeric,
  subtotal numeric,
  alasan_harga text,
  unique(faktur_id,bahan_id)
);
create index faktur_baris_po on outlet.faktur_baris(po_baris_id);
create index faktur_baris_bahan on outlet.faktur_baris(bahan_id);

create table outlet.faktur_riwayat (
  id bigint generated always as identity primary key,
  faktur_id uuid not null references outlet.faktur(id) on delete cascade,
  aksi text not null,
  alasan text,
  perubahan jsonb,
  pelaku uuid default auth.uid(),
  waktu timestamptz not null default clock_timestamp()
);
create table outlet.nomor_faktur (
  outlet_id text not null,
  bulan date not null,
  urut integer not null,
  primary key (outlet_id,bulan)
);
create table outlet.aksi_faktur (
  pelaku uuid not null,
  permintaan uuid not null,
  aksi text not null,
  outlet_id text not null,
  faktur_id uuid not null,
  hasil jsonb not null,
  primary key (pelaku,permintaan)
);
create table outlet.harga_faktur_riwayat (
  baris_id uuid primary key references outlet.faktur_baris(id),
  harga_dasar numeric not null,
  modal_sebelum numeric,
  modal_sesudah numeric not null
);

alter table outlet.faktur enable row level security;
alter table outlet.faktur_baris enable row level security;
alter table outlet.faktur_riwayat enable row level security;
alter table outlet.nomor_faktur enable row level security;
alter table outlet.aksi_faktur enable row level security;
alter table outlet.harga_faktur_riwayat enable row level security;
revoke all on outlet.faktur,outlet.faktur_baris,outlet.faktur_riwayat,outlet.nomor_faktur,
  outlet.aksi_faktur,outlet.harga_faktur_riwayat from public,anon,authenticated;

create or replace view outlet.purchase_order_sisa as
select b.po_id,b.id po_baris_id,b.bahan_id,b.satuan,b.konversi,
  b.qty_dasar dipesan_dasar, coalesce(r.qty,0) diterima_dasar,b.qty_dasar-coalesce(r.qty,0) sisa_dasar
from outlet.purchase_order_baris b
join outlet.purchase_order p on p.id=b.po_id and p.status in ('Menunggu','Diproses','Diterima')
left join lateral (
  select sum(l.qty_dasar) qty
  from outlet.faktur_baris l join outlet.faktur f on f.id=l.faktur_id and f.status='Diterima'
  where l.po_baris_id=b.id
) r on true;

create or replace view outlet.purchase_order_terbuka as
select p.id,p.outlet_id,p.nomor,p.tanggal,p.sumber,p.supplier_id,p.supplier_nama,p.status,
  greatest(0,(statement_timestamp() at time zone 'Asia/Jakarta')::date-p.tanggal) umur_hari,
  count(s.po_baris_id)::integer jumlah_barang,
  count(s.po_baris_id) filter (where s.diterima_dasar>0)::integer barang_diterima,
  (select f.id from outlet.faktur f where f.po_id=p.id and f.status='Draf') faktur_draf_id
from outlet.purchase_order p join outlet.purchase_order_sisa s on s.po_id=p.id
where p.status in ('Menunggu','Diproses')
group by p.id;

create function outlet.sinkron_po_faktur(p_po uuid) returns void
language plpgsql set search_path='' as $$
declare baru text;
begin
  select case when bool_and(sisa_dasar=0) then 'Diterima'
    when bool_or(diterima_dasar>0) then 'Diproses' else 'Menunggu' end
  into baru from outlet.purchase_order_sisa where po_id=p_po;
  update outlet.purchase_order set status=baru,revisi=revisi+1
  where id=p_po and status is distinct from baru;
  if found then insert into outlet.purchase_order_riwayat(po_id,status) values(p_po,baru); end if;
end $$;

create function outlet.tahan_void_po_faktur() returns trigger
language plpgsql set search_path='' as $$
declare nomor_faktur text;
begin
  if new.status='Void' and old.status<>'Void' then
    select f.nomor into nomor_faktur from outlet.faktur f
    where f.po_id=old.id and f.status<>'Void' order by f.nomor limit 1;
    if found then raise exception 'PO masih dipakai oleh Faktur %.',nomor_faktur; end if;
  end if;
  return new;
end $$;
create trigger tahan_void_po_faktur before update of status on outlet.purchase_order
for each row execute function outlet.tahan_void_po_faktur();

create function outlet.nomor_fp(p_outlet text,p_tanggal date) returns text
language plpgsql set search_path='' as $$
declare bulan_dok date:=date_trunc('month',p_tanggal::timestamp)::date; n integer;
begin
  insert into outlet.nomor_faktur as a values(p_outlet,bulan_dok,1)
  on conflict(outlet_id,bulan) do update set urut=a.urut+1 returning urut into n;
  return 'FP-'||p_outlet||'-'||to_char(bulan_dok,'YYMM')||'-'||lpad(n::text,greatest(3,length(n::text)),'0');
end $$;

create function outlet.periksa_faktur(p_outlet text,p_aksi text default 'baca',p_wajib boolean default false)
returns text language plpgsql stable set search_path='' as $$
begin
  if auth.uid() is null or (p_aksi<>'baca' and public.peran_saya()='finance')
    or (p_aksi in ('cek','void') and public.peran_saya()='crew') then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  return outlet.periksa_outlet_stok(p_outlet,p_wajib);
end $$;

create function outlet.ulangi_faktur(data jsonb,p_aksi text) returns jsonb
language plpgsql set search_path='' as $$
declare k uuid:=(data->>'permintaan')::uuid; ada outlet.aksi_faktur;
begin
  if k is null then raise exception 'Permintaan tidak valid.'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text||':faktur-outlet:'||k::text,176));
  select * into ada from outlet.aksi_faktur where pelaku=auth.uid() and permintaan=k;
  if not found then return null; end if;
  perform outlet.periksa_faktur(ada.outlet_id,p_aksi,true);
  if ada.aksi<>p_aksi or ((data->>'id') is not null and ada.faktur_id::text<>data->>'id') then
    raise exception 'Permintaan sudah dipakai untuk aksi lain.';
  end if;
  return ada.hasil;
end $$;

-- Foto Faktur dipisah dari foto Pengambilan dan dari bucket Central Kitchen.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('outlet-nota','outlet-nota',false,2097152,array['image/jpeg','image/png']);

create function public.outlet_izin_foto_faktur(p_nama text,p_unggah boolean) returns boolean
language plpgsql stable security definer set search_path='' as $$
declare cakupan text; tujuan text:=split_part(p_nama,'/',1);
begin
  if p_nama !~ '^[^/]+/[0-9a-f-]{36}/[0-9a-f-]{36}[.](jpg|png)$' then return false; end if;
  if p_unggah and split_part(p_nama,'/',2) is distinct from auth.uid()::text then return false; end if;
  cakupan:=outlet.periksa_faktur(tujuan,case when p_unggah then 'simpan' else 'baca' end,true);
  return (not p_unggah and exists(select from outlet.faktur f where f.outlet_id=cakupan and p_nama=any(f.foto)))
    or (split_part(p_nama,'/',2)=auth.uid()::text and public.peran_saya()<>'finance');
exception when insufficient_privilege then return false;
end $$;
revoke all on function public.outlet_izin_foto_faktur(text,boolean) from public,anon,authenticated;
grant execute on function public.outlet_izin_foto_faktur(text,boolean) to authenticated;
create policy outlet_nota_baca on storage.objects for select to authenticated
using(bucket_id='outlet-nota' and public.outlet_izin_foto_faktur(name,false));
create policy outlet_nota_unggah on storage.objects for insert to authenticated
with check(bucket_id='outlet-nota' and public.outlet_izin_foto_faktur(name,true));

-- Nilai dan jumlah berbobot diputar ulang pada tanggal efektif dokumen.
create function outlet.hitung_modal_faktur(p_outlet text,p_bahan uuid) returns void
language plpgsql set search_path='' as $$
declare modal numeric; saldo numeric:=0; berbobot numeric:=0; r record; sebelum numeric;
begin
  select harga_modal_awal into modal from outlet.bahan_outlet where outlet_id=p_outlet and bahan_id=p_bahan;
  for r in
    select s.perubahan,s.kolom,l.id baris_id,
      l.harga_satuan/nullif(l.konversi,0) harga, f.id faktur_id
    from outlet.posisi_stok s
    left join outlet.faktur f on f.id=s.id and f.status='Diterima' and f.outlet_id=s.outlet_id
    left join outlet.faktur_baris l on l.faktur_id=f.id and l.bahan_id=s.bahan_id
    where s.outlet_id=p_outlet and s.bahan_id=p_bahan
    order by s.tanggal,outlet.urutan_posisi_stok(s.kolom),s.nomor collate "C",s.id
  loop
    if r.perubahan>0 and r.baris_id is null and modal is not null then
      -- Stok Awal dan Selisih Hitung memakai modal stok yang sudah bernilai.
      berbobot:=berbobot+r.perubahan;
    elsif r.perubahan>0 and r.baris_id is not null then
      if r.harga is not null then
        sebelum:=modal;
        modal:=ck.modal(berbobot,modal,r.perubahan,r.harga);
        berbobot:=berbobot+r.perubahan;
        insert into outlet.harga_faktur_riwayat values(r.baris_id,r.harga,sebelum,modal)
        on conflict(baris_id) do update set harga_dasar=excluded.harga_dasar,
          modal_sebelum=excluded.modal_sebelum,modal_sesudah=excluded.modal_sesudah;
      end if;
    elsif r.perubahan<0 and saldo>0 then
      berbobot:=berbobot*greatest(0,saldo+r.perubahan)/saldo;
    end if;
    saldo:=saldo+r.perubahan;
  end loop;
  update outlet.stok_saldo set harga_modal=modal where outlet_id=p_outlet and bahan_id=p_bahan;
end $$;

create function public.outlet_simpan_faktur(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  aksi text:=case when coalesce((data->>'final')::boolean,false) then 'final' else 'simpan' end;
  tujuan text:=outlet.periksa_faktur(data->>'outlet_id',aksi,true);
  id_dok uuid:=(nullif(data->>'id',''))::uuid;
  id_po uuid:=(nullif(data->>'po_id',''))::uuid;
  pemasok uuid:=(nullif(data->>'supplier_id',''))::uuid;
  sumber text:=data->>'sumber';
  nama_pemasok text:='Central Kitchen';
  tgl date:=(data->>'tanggal')::date;
  nota text:=nullif(btrim(data->>'nomor_nota'),'');
  tanpa text:=nullif(btrim(data->>'alasan_tanpa_nota'),'');
  foto_baru text[];
  dok outlet.faktur;
  po outlet.purchase_order;
  bahan outlet.bahan;
  satuan outlet.bahan_satuan;
  barang record;
  sisa outlet.purchase_order_sisa;
  id_bahan uuid;
  id_baris_po uuid;
  dipilih uuid[]:='{}';
  jumlah numeric;
  dasar numeric;
  harga numeric;
  alasan text;
  hasil jsonb;
begin
  hasil:=outlet.ulangi_faktur(data,aksi);
  if hasil is not null then return hasil; end if;
  if tgl is null or not isfinite(tgl) then raise exception 'Tanggal dokumen wajib diisi.'; end if;
  if jsonb_typeof(data->'baris') is distinct from 'array' then raise exception 'Daftar barang tidak valid.'; end if;
  if aksi='final' and jsonb_array_length(data->'baris')=0 then raise exception 'Pilih minimal satu barang.'; end if;

  if id_dok is not null then
    select * into dok from outlet.faktur where id=id_dok and outlet_id=tujuan for update;
    if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
    if dok.status<>'Draf' then raise exception 'DOKUMEN_TERKUNCI'; end if;
    if dok.revisi is distinct from (data->>'revisi')::integer then raise exception 'Faktur sudah berubah. Muat ulang detail.'; end if;
    if dok.po_id is distinct from id_po then raise exception 'PO dokumen bernomor tidak bisa diubah.'; end if;
  end if;

  perform from hrd.outlet o where o.id=tujuan and (id_dok is not null or (
    not o.ditutup and hrd.outlet_snapshot(o)->>'status'<>'Tutup')) for share;
  if not found then raise exception 'Outlet tidak tersedia atau sudah Tutup.'; end if;

  if id_po is not null then
    select * into po from outlet.purchase_order where id=id_po and outlet_id=tujuan for update;
    if not found or po.status not in ('Menunggu','Diproses') then raise exception 'PO tidak tersedia.'; end if;
    if po.supplier_id is distinct from pemasok or po.sumber is distinct from sumber then
      raise exception 'Supplier harus sama dengan PO.';
    end if;
    if exists(select from outlet.faktur f where f.po_id=id_po and f.status='Draf' and f.id is distinct from id_dok) then
      raise exception 'Lanjutkan Draf Faktur untuk PO ini.';
    end if;
  end if;

  if sumber='supplier_luar' and pemasok is not null then
    select nama into nama_pemasok from ck.supplier where id=pemasok and status='aktif' and dihapus_pada is null for share;
    if not found then raise exception 'Supplier tidak aktif atau sudah dihapus.'; end if;
  elsif sumber is distinct from 'CK' or pemasok is not null then
    raise exception 'Pilih supplier yang sah.';
  end if;

  if jsonb_typeof(coalesce(data->'foto','[]'::jsonb)) is distinct from 'array' then raise exception 'Foto tidak valid.'; end if;
  select array(select jsonb_array_elements_text(coalesce(data->'foto','[]'))) into foto_baru;
  if cardinality(foto_baru)>5 or cardinality(foto_baru)<>(select count(distinct f) from unnest(foto_baru) f) then
    raise exception 'Pilih maksimal lima foto yang berbeda.';
  end if;
  if exists(
    select from unnest(foto_baru) f
    where (split_part(f,'/',1)<>tujuan or (
      not coalesce(f=any(dok.foto),false) and not public.outlet_izin_foto_faktur(f,true)
    )) or not exists(select from storage.objects where bucket_id='outlet-nota' and name=f)
  ) then raise exception 'Foto tidak tersedia untuk Faktur ini.'; end if;
  if aksi='final' then
    if cardinality(foto_baru)=0 then
      raise exception '% wajib saat Simpan Final.',case when tanpa is null then 'Foto nota' else 'Foto barang' end;
    end if;
    if tanpa is null and data->>'tanpa_nota'='true' then raise exception 'Isi alasan tidak ada nota.'; end if;
    if pemasok is null and tanpa is null and nota is null then raise exception 'Nomor nota Central Kitchen wajib diisi.'; end if;
  end if;

  if id_dok is null then
    insert into outlet.faktur(outlet_id,nomor,tanggal,po_id,supplier_id,supplier_nama,status)
    values(tujuan,outlet.nomor_fp(tujuan,tgl),tgl,id_po,pemasok,nama_pemasok,'Draf') returning * into dok;
  end if;

  perform from outlet.bahan m where m.id in (
    select (v->>'bahan_id')::uuid from jsonb_array_elements(data->'baris') v
  ) order by m.id for share;

  for barang in select * from jsonb_array_elements(data->'baris') with ordinality loop
    id_bahan:=(barang.value->>'bahan_id')::uuid;
    id_baris_po:=(nullif(barang.value->>'po_baris_id',''))::uuid;
    if id_bahan=any(dipilih) then raise exception 'Barang yang sama hanya boleh satu baris.'; end if;
    dipilih:=array_append(dipilih,id_bahan);
    select b.* into bahan from outlet.bahan b join outlet.bahan_outlet bo on bo.bahan_id=b.id
    where b.id=id_bahan and b.status='aktif' and b.dihapus_pada is null and bo.outlet_id=tujuan and bo.berlaku;
    if not found then raise exception 'Barang tidak aktif atau tidak berlaku untuk outlet tujuan.'; end if;
    select * into satuan from outlet.bahan_satuan
    where id=(nullif(barang.value->>'satuan_id',''))::uuid and bahan_id=id_bahan and status='aktif';
    if not found then raise exception 'Satuan tidak sah untuk %.',bahan.nama; end if;
    if (barang.value->>'konversi')::numeric is distinct from satuan.konversi_ke_dasar then
      raise exception 'Konversi % berubah. Periksa jumlah dan satuan.',bahan.nama;
    end if;
    jumlah:=(nullif(barang.value->>'qty',''))::numeric;
    dasar:=jumlah*satuan.konversi_ke_dasar;
    if jumlah<0 or jumlah>=1e15 or jumlah<>round(jumlah,3) or dasar>=1e15 or dasar<>round(dasar,3)
      or (aksi='final' and coalesce(dasar,0)<=0) then
      raise exception 'Jumlah % tidak sah. Gunakan maksimal tiga desimal.',bahan.nama;
    end if;
    if id_po is not null then
      select * into sisa from outlet.purchase_order_sisa
      where po_id=id_po and po_baris_id=id_baris_po and bahan_id=id_bahan;
      if not found or dasar>sisa.sisa_dasar or sisa.sisa_dasar<=0 then
        raise exception 'Baris % tidak tersedia atau melebihi sisa PO. Catat tambahan lewat Faktur tanpa PO.',bahan.nama;
      end if;
    elsif id_baris_po is not null then raise exception 'Baris PO tidak sah.';
    end if;
    alasan:=null;
    if pemasok is null then
      select h.harga,h.alasan into harga,alasan from outlet.harga_po_ck(bahan,satuan.konversi_ke_dasar) h;
    else
      harga:=(nullif(barang.value->>'harga_satuan',''))::numeric;
      if (aksi='final' and harga is null) or harga<>round(harga,3) then raise exception 'Periksa harga %.',bahan.nama; end if;
    end if;
    if harga<0 or harga>=1e15 then raise exception 'Harga % tidak sah.',bahan.nama; end if;
    insert into outlet.faktur_baris(faktur_id,po_baris_id,bahan_id,satuan_id,urutan,nama,satuan,konversi,
      qty,qty_dasar,harga_awal,harga_satuan,subtotal,alasan_harga)
    values(dok.id,id_baris_po,id_bahan,satuan.id,barang.ordinality,bahan.nama,satuan.satuan,satuan.konversi_ke_dasar,
      jumlah,dasar,harga,harga,case when harga is not null then ck.subtotal(jumlah,harga) end,alasan)
    on conflict(faktur_id,bahan_id) do update set po_baris_id=excluded.po_baris_id,satuan_id=excluded.satuan_id,
      urutan=excluded.urutan,nama=excluded.nama,satuan=excluded.satuan,konversi=excluded.konversi,qty=excluded.qty,
      qty_dasar=excluded.qty_dasar,harga_awal=excluded.harga_awal,harga_satuan=excluded.harga_satuan,
      subtotal=excluded.subtotal,alasan_harga=excluded.alasan_harga;
  end loop;
  delete from outlet.faktur_baris where faktur_id=dok.id and not (bahan_id=any(dipilih));

  update outlet.faktur f set tanggal=tgl,supplier_id=pemasok,supplier_nama=nama_pemasok,
    nomor_nota=case when tanpa is null then nota end,alasan_tanpa_nota=tanpa,foto=foto_baru,
    catatan=btrim(coalesce(data->>'catatan','')),revisi=case when id_dok is null then 1 else f.revisi+1 end,
    total=(select coalesce(sum(subtotal),0) from outlet.faktur_baris where faktur_id=dok.id),
    status=case when aksi='final' then 'Diterima' else 'Draf' end,
    cek=case when aksi='final' then case when tanpa is null then 'Menunggu baca' else 'Perlu cek harga' end end
  where id=dok.id returning * into dok;

  if aksi='final' then
    for barang in select * from outlet.faktur_baris where faktur_id=dok.id order by bahan_id loop
      perform outlet.terapkan_gerakan_stok(tujuan,barang.bahan_id,tgl,'Faktur',dok.nomor,dok.id,
        barang.qty_dasar,'Faktur',dok.id,false,null);
      if barang.harga_satuan is not null then
        perform outlet.tandai_penerimaan_modal(barang.bahan_id,tujuan,'Faktur',dok.id);
      end if;
      perform outlet.hitung_modal_faktur(tujuan,barang.bahan_id);
    end loop;
    if id_po is not null then perform outlet.sinkron_po_faktur(id_po); end if;
  end if;
  insert into outlet.faktur_riwayat(faktur_id,aksi) values(dok.id,dok.status);
  hasil:=jsonb_build_object('id',dok.id,'nomor',dok.nomor,'status',dok.status,'revisi',dok.revisi,'cek',dok.cek);
  insert into outlet.aksi_faktur values(auth.uid(),(data->>'permintaan')::uuid,aksi,tujuan,dok.id,hasil);
  return hasil;
end $$;

create function public.outlet_aksi_faktur(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  aksi text:=data->>'aksi';
  cakupan text:=outlet.periksa_faktur(null,aksi);
  dok outlet.faktur;
  r outlet.faktur_baris;
  alasan text:=nullif(btrim(data->>'alasan'),'');
  daftar jsonb:=data->'harga';
  perubahan jsonb:='[]';
  harga numeric;
  hasil jsonb;
begin
  if aksi is null or aksi not in ('hapus','void','cek') then raise exception 'Aksi tidak valid.'; end if;
  hasil:=outlet.ulangi_faktur(data,aksi);
  if hasil is not null then return hasil; end if;
  select * into dok from outlet.faktur where id=(data->>'id')::uuid
    and (cakupan is null or outlet_id=cakupan) for update;
  if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  if dok.revisi is distinct from (data->>'revisi')::integer then raise exception 'Faktur sudah berubah. Muat ulang detail.'; end if;
  if aksi='hapus' then
    if dok.status<>'Draf' then raise exception 'DOKUMEN_TERKUNCI'; end if;
    if dok.po_id is not null then perform from outlet.purchase_order where id=dok.po_id for update; end if;
    delete from outlet.faktur where id=dok.id;
  else
    if dok.status<>'Diterima' then raise exception 'DOKUMEN_TERKUNCI'; end if;
    if aksi='void' and alasan is null then raise exception 'Alasan Void wajib diisi.'; end if;
    if aksi='cek' and dok.cek is distinct from 'Perlu cek harga'
      and not (dok.cek='Menunggu baca' and coalesce(dok.mulai_baca,dok.dibuat_pada)<clock_timestamp()-interval '2 minutes') then
      raise exception 'Faktur belum tersedia untuk Cek Harga.';
    end if;
    if aksi='cek' and (jsonb_typeof(daftar) is distinct from 'object' or
      (select count(*) from jsonb_object_keys(daftar))<>(select count(*) from outlet.faktur_baris where faktur_id=dok.id)) then
      raise exception 'Isi harga setiap barang.';
    end if;
    perform from hrd.outlet where id=dok.outlet_id for share;
    if dok.po_id is not null then perform from outlet.purchase_order where id=dok.po_id for update; end if;
    perform from outlet.bahan b where b.id in (select bahan_id from outlet.faktur_baris where faktur_id=dok.id)
      order by b.id for share;
    if aksi='void' then
      update outlet.faktur set status='Void',revisi=revisi+1 where id=dok.id returning * into dok;
    end if;
    for r in select * from outlet.faktur_baris where faktur_id=dok.id order by bahan_id loop
      if aksi='void' then
        perform outlet.terapkan_gerakan_stok(dok.outlet_id,r.bahan_id,dok.tanggal,'Faktur',
          dok.nomor,dok.id,-r.qty_dasar,'Faktur',dok.id,true,alasan);
      else
        harga:=(daftar->>r.id::text)::numeric;
        if harga is null or harga<0 or harga>=1e15 or harga<>round(harga,3) then
          raise exception 'Periksa harga %.',r.nama;
        end if;
        if harga is distinct from r.harga_satuan then
          if alasan is null then raise exception 'Isi alasan penyesuaian harga.'; end if;
          perubahan:=perubahan||jsonb_build_object('id',r.id,'sebelum',r.harga_satuan,'sesudah',harga);
        end if;
        if alasan is null and exists (
          select from jsonb_array_elements(coalesce(dok.kecocokan,'[]')) k where k->>'id'=r.id::text
            and (k->>'jumlahBeda'='true' or coalesce(k->>'hargaSatuanFaktur',k->>'hargaNota')::numeric<>harga)
        ) then raise exception 'Isi alasan selisih harga atau jumlah nota.'; end if;
        perform from outlet.stok_saldo where outlet_id=dok.outlet_id and bahan_id=r.bahan_id for update;
        update outlet.faktur_baris set harga_satuan=harga,subtotal=ck.subtotal(qty,harga) where id=r.id;
        perform outlet.tandai_penerimaan_modal(r.bahan_id,dok.outlet_id,'Faktur',dok.id);
      end if;
      perform outlet.hitung_modal_faktur(dok.outlet_id,r.bahan_id);
    end loop;
    if aksi='void' and dok.po_id is not null then perform outlet.sinkron_po_faktur(dok.po_id); end if;
    if aksi='cek' then
      update outlet.faktur set cek='Harga sudah dicek',alasan_cek=null,revisi=revisi+1,
        total=(select sum(subtotal) from outlet.faktur_baris where faktur_id=dok.id)
      where id=dok.id returning * into dok;
    end if;
    insert into outlet.faktur_riwayat(faktur_id,aksi,alasan,perubahan)
    values(dok.id,case when aksi='void' then 'Void' else 'Cek Harga' end,alasan,perubahan);
  end if;
  hasil:=jsonb_build_object('id',dok.id,'status',dok.status,'revisi',dok.revisi,'cek',dok.cek);
  insert into outlet.aksi_faktur values(auth.uid(),(data->>'permintaan')::uuid,aksi,dok.outlet_id,dok.id,hasil);
  return hasil;
end $$;

create function public.outlet_opsi_faktur(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  cakupan text:=outlet.periksa_faktur(data->>'outlet_id');
  id_po uuid:=(nullif(data->>'po_id',''))::uuid;
  pesanan jsonb;
begin
  if id_po is not null then
    select to_jsonb(p)||jsonb_build_object('baris',coalesce((
      select jsonb_agg(to_jsonb(s)||jsonb_build_object('nama',b.nama,'harga_satuan',b.harga_satuan) order by b.urutan)
      from outlet.purchase_order_sisa s join outlet.purchase_order_baris b on b.id=s.po_baris_id
      where s.po_id=p.id and s.sisa_dasar>0
    ),'[]')) into pesanan from outlet.purchase_order_terbuka p
    where p.id=id_po and (cakupan is null or p.outlet_id=cakupan);
    if not found then raise exception 'PO tidak tersedia.'; end if;
    cakupan:=pesanan->>'outlet_id';
  end if;
  return jsonb_build_object(
    'outlet',coalesce((select jsonb_agg(jsonb_build_object('id',o.id,'nama',o.nama) order by o.id)
      from hrd.outlet o where o.id not in ('00','HO') and
        (cakupan=o.id or (cakupan is null and not o.ditutup and hrd.outlet_snapshot(o)->>'status'<>'Tutup'))),'[]'),
    'supplier',coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'nama',s.nama,'status','aktif') order by s.nama)
      from ck.supplier s where s.status='aktif' and s.dihapus_pada is null),'[]'),
    'bahan',coalesce((select jsonb_agg(jsonb_build_object('id',b.id,'nama',b.nama,'sku',b.sku,'satuan',u.satuan)
      order by b.nama,b.id)
      from outlet.bahan_outlet bo join outlet.bahan b on b.id=bo.bahan_id
      cross join lateral (
        select jsonb_agg(jsonb_build_object('id',s.id,'nama',s.satuan,'sku',s.sku,'faktor',s.konversi_ke_dasar,
          'harga_luar',s.harga_beli,'harga_ck',h.harga,'alasan_harga',h.alasan) order by s.konversi_ke_dasar desc,s.urutan) satuan
        from outlet.bahan_satuan s cross join lateral outlet.harga_po_ck(b,s.konversi_ke_dasar) h
        where s.bahan_id=b.id and s.status='aktif'
      ) u
      where bo.outlet_id=cakupan and bo.berlaku and b.status='aktif' and b.dihapus_pada is null and u.satuan is not null
    ),'[]'),
    'po',pesanan,
    'daftar_po',coalesce((select jsonb_agg(to_jsonb(p) order by p.tanggal,p.nomor)
      from outlet.purchase_order_terbuka p where cakupan is null or p.outlet_id=cakupan),'[]')
  );
end $$;

create function public.outlet_daftar_faktur(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  cakupan text:=outlet.periksa_faktur(data->>'outlet_id');
  cari text:=lower(btrim(coalesce(data->>'cari','')));
  ukuran integer:=least(greatest(coalesce((data->>'ukuran')::integer,100),1),100);
  halaman integer:=greatest(coalesce((data->>'halaman')::integer,1),1);
  hasil jsonb;
begin
  with cocok as materialized (
    select f.id,f.outlet_id,o.nama outlet_nama,f.nomor,f.tanggal,f.supplier_id,f.supplier_nama,
      f.nomor_nota,f.alasan_tanpa_nota,f.status,f.cek,f.total,p.nomor nomor_po,
      coalesce((select jsonb_agg(b.nama order by b.urutan) from outlet.faktur_baris b where b.faktur_id=f.id),'[]') barang
    from outlet.faktur f join hrd.outlet o on o.id=f.outlet_id
    left join outlet.purchase_order p on p.id=f.po_id
    where (cakupan is null or f.outlet_id=cakupan)
      and (data->>'awal' is null or f.tanggal>=(data->>'awal')::date)
      and (data->>'akhir' is null or f.tanggal<=(data->>'akhir')::date)
      and (not coalesce((data->>'tanpa_nota')::boolean,false) or f.alasan_tanpa_nota is not null)
      and (coalesce(jsonb_array_length(data->'supplier'),0)=0 or (data->'supplier') ? coalesce(f.supplier_id::text,'CK'))
      and (coalesce(jsonb_array_length(data->'cek'),0)=0 or (data->'cek') ? f.cek)
      and (cari='' or strpos(lower(concat_ws(' ',f.nomor,f.supplier_nama,f.nomor_nota,p.nomor)),cari)>0 or exists(
        select from outlet.faktur_baris b where b.faktur_id=f.id and strpos(lower(b.nama),cari)>0))
  ), disaring as materialized (
    select * from cocok where coalesce(jsonb_array_length(data->'status'),0)=0 or (data->'status') ? status
  ), page as (
    select * from disaring order by tanggal desc,nomor desc limit ukuran offset ((halaman-1)::bigint*ukuran)
  )
  select jsonb_build_object(
    'daftar',coalesce((select jsonb_agg(to_jsonb(p) order by tanggal desc,nomor desc) from page p),'[]'),
    'total',(select count(*) from disaring),
    'status',(select coalesce(jsonb_object_agg(status,n),'{}') from (select status,count(*) n from cocok group by status) a),
    'perlu_cek',coalesce((select jsonb_agg(to_jsonb(c) order by tanggal,nomor) from (
      select f.id,f.nomor,f.tanggal,f.supplier_nama,f.outlet_id,f.alasan_cek
      from outlet.faktur f where (cakupan is null or f.outlet_id=cakupan) and f.status='Diterima'
        and (f.cek='Perlu cek harga' or (f.cek='Menunggu baca' and
          coalesce(f.mulai_baca,f.dibuat_pada)<statement_timestamp()-interval '2 minutes'))
      order by tanggal,nomor limit 100
    ) c),'[]')
  ) into hasil;
  return hasil;
end $$;

create function public.outlet_detail_faktur(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  cakupan text:=outlet.periksa_faktur(null);
  hasil jsonb;
begin
  select to_jsonb(f)-'dibuat_oleh'-'baca_id'-'hasil_nota'||jsonb_build_object(
    'outlet_nama',o.nama,'nomor_po',p.nomor,'pencatat',hrd.nama_akun(f.dibuat_oleh),
    'baris',coalesce((select jsonb_agg(to_jsonb(b) order by b.urutan) from outlet.faktur_baris b where b.faktur_id=f.id),'[]'),
    'riwayat',coalesce((select jsonb_agg(jsonb_build_object('aksi',r.aksi,'alasan',r.alasan,
      'waktu',r.waktu,'pelaku',hrd.nama_akun(r.pelaku),'perubahan',r.perubahan) order by r.id)
      from outlet.faktur_riwayat r where r.faktur_id=f.id),'[]'),
    'pengambilan',(
      select jsonb_build_object('tanggal',hrd.tanggal_efektif_ambil(a,statement_timestamp()),
        'status',hrd.status_ambil(a,d.status,statement_timestamp()),'tujuan',tujuan.nama)
      from hrd.ambil_barang a join hrd.dokumen_ambil d on d.id=a.id
      left join hrd.outlet tujuan on tujuan.id=a.outlet_id where a.po_outlet_id=f.po_id
    ),
    'boleh_cek', f.status='Diterima' and (f.cek='Perlu cek harga' or (f.cek='Menunggu baca'
      and coalesce(f.mulai_baca,f.dibuat_pada)<statement_timestamp()-interval '2 minutes'))
  ) into hasil
  from outlet.faktur f join hrd.outlet o on o.id=f.outlet_id
  left join outlet.purchase_order p on p.id=f.po_id
  where f.id=(data->>'id')::uuid and (cakupan is null or f.outlet_id=cakupan)
    and (not coalesce((data->>'cetak')::boolean,false) or f.status='Diterima');
  if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  return hasil;
end $$;

create function public.outlet_po_belum_difaktur(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare cakupan text:=outlet.periksa_faktur(data->>'outlet_id');
begin
  return jsonb_build_object('baris',coalesce((select jsonb_agg(jsonb_build_object(
    'id',p.id,'nomor',p.nomor,'tanggal',p.tanggal,'supplier_nama',p.supplier_nama,
    'status',p.status,'umur_hari',p.umur_hari,'barang_diterima',p.barang_diterima,
    'barang_total',p.jumlah_barang,'faktur_draf_id',p.faktur_draf_id
  ) order by p.tanggal,p.nomor) from outlet.purchase_order_terbuka p
  where cakupan is null or p.outlet_id=cakupan),'[]'::jsonb));
end $$;

revoke all on function outlet.sinkron_po_faktur(uuid),outlet.tahan_void_po_faktur(),outlet.nomor_fp(text,date),
  outlet.periksa_faktur(text,text,boolean),outlet.ulangi_faktur(jsonb,text),outlet.hitung_modal_faktur(text,uuid)
from public,anon,authenticated;
revoke all on function public.outlet_simpan_faktur(jsonb),public.outlet_aksi_faktur(jsonb),
  public.outlet_opsi_faktur(jsonb),public.outlet_daftar_faktur(jsonb),public.outlet_detail_faktur(jsonb),public.outlet_po_belum_difaktur(jsonb)
from public,anon,authenticated,service_role;
grant execute on function public.outlet_simpan_faktur(jsonb),public.outlet_aksi_faktur(jsonb),
  public.outlet_opsi_faktur(jsonb),public.outlet_daftar_faktur(jsonb),public.outlet_detail_faktur(jsonb),public.outlet_po_belum_difaktur(jsonb) to authenticated;
