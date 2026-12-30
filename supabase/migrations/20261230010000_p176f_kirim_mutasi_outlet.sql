-- P176-F: Kirim Mutasi antar Outlet.
-- Saldo, snapshot harga, dan tugas Logistik ditulis atomik oleh RPC Final/Void.
create table outlet.kirim_mutasi (
  id uuid primary key default gen_random_uuid(),
  nomor text not null unique,
  asal_id text not null references hrd.outlet(id) on delete restrict,
  tujuan_id text not null references hrd.outlet(id) on delete restrict,
  tanggal date not null check (isfinite(tanggal)),
  status text not null check (status in ('Draf','Final','Void')),
  catatan text not null default '' check (char_length(catatan)<=500),
  revisi integer not null default 1,
  dibuat_oleh uuid references auth.users(id) on delete set null default auth.uid(),
  dibuat_pada timestamptz not null default clock_timestamp(),
  diubah_oleh uuid references auth.users(id) on delete set null,
  diubah_pada timestamptz,
  final_oleh uuid references auth.users(id) on delete set null,
  final_pada timestamptz,
  void_oleh uuid references auth.users(id) on delete set null,
  void_pada timestamptz,
  alasan_void text,
  check (asal_id<>tujuan_id),
  check (alasan_void is null or char_length(btrim(alasan_void)) between 1 and 500)
);
create index kirim_mutasi_asal_tanggal on outlet.kirim_mutasi(asal_id,tanggal desc,nomor desc);
create index kirim_mutasi_tujuan_tanggal on outlet.kirim_mutasi(tujuan_id,tanggal desc,nomor desc);

create table outlet.kirim_mutasi_baris (
  id uuid primary key default gen_random_uuid(),
  kirim_id uuid not null references outlet.kirim_mutasi(id) on delete cascade,
  bahan_id uuid not null references outlet.bahan(id) on delete restrict,
  urutan integer not null,
  nama text not null,
  sku text not null,
  satuan_id uuid not null references outlet.bahan_satuan(id) on delete restrict,
  satuan text not null,
  konversi numeric not null,
  qty numeric not null check (qty>0 and qty=round(qty,3) and qty<1e15),
  qty_dasar numeric not null check (qty_dasar>0 and qty_dasar=round(qty_dasar,3) and qty_dasar<1e15),
  harga_modal numeric check (harga_modal is null or (harga_modal>=0 and harga_modal<'Infinity')),
  unique (kirim_id,bahan_id)
);
create index kirim_mutasi_baris_bahan on outlet.kirim_mutasi_baris(bahan_id,kirim_id);

create table outlet.kirim_mutasi_riwayat (
  id bigint generated always as identity primary key,
  kirim_id uuid not null references outlet.kirim_mutasi(id) on delete cascade,
  aksi text not null check (aksi in ('Draf','Final','Void')),
  alasan text,
  pelaku uuid references auth.users(id) on delete set null default auth.uid(),
  waktu timestamptz not null default clock_timestamp()
);
create table outlet.nomor_kirim_mutasi (
  asal_id text not null,
  bulan date not null,
  urut integer not null,
  primary key (asal_id,bulan)
);
create table outlet.aksi_kirim_mutasi (
  pelaku uuid not null references auth.users(id) on delete cascade,
  permintaan uuid not null,
  aksi text not null check (aksi in ('simpan','hapus','void')),
  kirim_id uuid not null,
  muatan jsonb not null,
  hasil jsonb not null,
  primary key (pelaku,permintaan)
);

alter table outlet.kirim_mutasi enable row level security;
alter table outlet.kirim_mutasi_baris enable row level security;
alter table outlet.kirim_mutasi_riwayat enable row level security;
alter table outlet.nomor_kirim_mutasi enable row level security;
alter table outlet.aksi_kirim_mutasi enable row level security;
revoke all on outlet.kirim_mutasi,outlet.kirim_mutasi_baris,outlet.kirim_mutasi_riwayat,outlet.nomor_kirim_mutasi,outlet.aksi_kirim_mutasi from public,anon,authenticated;

-- Satukan Kirim Mutasi dengan sumber tugas P139 tanpa mengubah ID tugas lama.
alter table hrd.ambil_barang add column kirim_mutasi_id uuid unique references outlet.kirim_mutasi(id) on delete restrict;
alter table hrd.ambil_barang drop constraint if exists ambil_satu_sumber;
alter table hrd.ambil_barang add constraint ambil_satu_sumber check (num_nonnulls(po_id,po_outlet_id,kirim_mutasi_id,faktur_id,titipan_id,nota_id)=1);
alter table hrd.ambil_barang drop constraint if exists ambil_barang_mode_jadwal_po;
alter table hrd.ambil_barang add constraint ambil_barang_mode_jadwal_po check (
  mode_jadwal is null or (num_nonnulls(po_id,po_outlet_id,kirim_mutasi_id)=1 and mode_jadwal in ('manual','otomatis'))
);
create or replace function hrd.isi_id_ambil() returns trigger language plpgsql set search_path='' as $$
begin
  new.id:=coalesce(new.po_id,new.po_outlet_id,new.kirim_mutasi_id,new.faktur_id,new.titipan_id,new.nota_id);
  return new;
end $$;
drop trigger if exists isi_id_ambil on hrd.ambil_barang;
create trigger isi_id_ambil before insert or update of po_id,po_outlet_id,kirim_mutasi_id,faktur_id,titipan_id,nota_id on hrd.ambil_barang for each row execute function hrd.isi_id_ambil();
create or replace function hrd.ambil_dari_po(a hrd.ambil_barang) returns boolean language sql immutable set search_path='' as $$
  select a.po_id is not null or a.po_outlet_id is not null or a.kirim_mutasi_id is not null
$$;

create or replace view hrd.dokumen_ambil as
select f.id,f.nomor::text,f.supplier_id,f.status,f.dibuat_oleh,false as dari_po,'Supplier'::text as jenis,null::text as asal,'/central-kitchen/faktur-pembelian/'::text as rute from ck.faktur f
union all select p.id,p.nomor::text,p.supplier_id,case when p.status in ('Draf','Void') then p.status else 'Diterima' end,p.dibuat_oleh,true,'Supplier',null,'/central-kitchen/purchase-order/' from ck.purchase_order p
union all select t.id,t.nomor,null,case when t.dibatalkan_pada is null then 'Diterima' else 'Void' end,t.dibuat_oleh,false,'Titipan',coalesce(o.nama,t.asal_alamat),'/head-office/pengantaran-barang/' from hrd.titipan t left join hrd.outlet o on o.id=t.asal_id
union all select n.id,n.nomor::text,null,case when n.status='Void' and not a.nota_void then 'Void' else 'Diterima' end,n.dibuat_oleh,false,'CK','Central Kitchen','/head-office/pengantaran-barang/' from ck.penjualan n join hrd.ambil_barang a on a.nota_id=n.id
union all select p.id,p.nomor,p.supplier_id,case when p.status in ('Draf','Void') then p.status else 'Diterima' end,p.dibuat_oleh,true,'Supplier',p.supplier_nama,'/outlet/purchase-order/' from outlet.purchase_order p where p.sumber='supplier_luar'
union all select k.id,k.nomor,null,case when k.status in ('Draf','Void') then k.status else 'Diterima' end,k.dibuat_oleh,true,'Mutasi',o.nama,'/outlet/kirim-mutasi/' from outlet.kirim_mutasi k join hrd.outlet o on o.id=k.asal_id;

create or replace function hrd.kunci_dokumen_ambil(id uuid,dari_po boolean) returns hrd.dokumen_ambil language plpgsql set search_path='' as $$
declare a hrd.ambil_barang; d hrd.dokumen_ambil; rute_sumber text;
begin
  select * into a from hrd.ambil_barang b where b.id=kunci_dokumen_ambil.id;
  if not found or hrd.ambil_dari_po(a) is distinct from dari_po then return null; end if;
  if a.kirim_mutasi_id is not null then
    perform from outlet.kirim_mutasi k where k.id=a.kirim_mutasi_id for share;
    rute_sumber:='/outlet/kirim-mutasi/';
  elsif a.po_outlet_id is not null then
    perform from outlet.purchase_order p where p.id=a.po_outlet_id for share;
    rute_sumber:='/outlet/purchase-order/';
  elsif a.po_id is not null then
    perform from ck.purchase_order p where p.id=a.po_id for share;
    rute_sumber:='/central-kitchen/purchase-order/';
  elsif a.faktur_id is not null then
    perform from ck.faktur f where f.id=a.faktur_id for share;
    rute_sumber:='/central-kitchen/faktur-pembelian/';
  elsif a.titipan_id is not null then
    perform from hrd.titipan t where t.id=a.titipan_id for share;
    rute_sumber:='/head-office/pengantaran-barang/';
  else
    perform from ck.penjualan n where n.id=a.nota_id for share;
    rute_sumber:='/head-office/pengantaran-barang/';
  end if;
  select * into d from hrd.dokumen_ambil v where v.id=a.id and v.rute=rute_sumber;
  return d;
end $$;

create or replace function hrd.barang_ambil_po(id uuid) returns jsonb language sql stable set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object('nama',x.nama,'jumlah',x.qty,'satuan',x.satuan,'sku',x.sku) order by x.urutan),'[]') from (
    select b.nama::text,l.qty::numeric,b.sku::text,l.satuan::text,l.urutan from ck.purchase_order_baris l join ck.bahan b on b.id=l.bahan_id where l.po_id=$1 and not exists(select from hrd.ambil_barang a where a.po_outlet_id=$1 or a.kirim_mutasi_id=$1)
    union all select l.nama,l.qty,b.sku,l.satuan,l.urutan from outlet.purchase_order_baris l join outlet.bahan b on b.id=l.bahan_id where l.po_id=$1 and exists(select from hrd.ambil_barang a where a.po_outlet_id=$1)
    union all select l.nama,l.qty,l.sku,l.satuan,l.urutan from outlet.kirim_mutasi_baris l where l.kirim_id=$1 and exists(select from hrd.ambil_barang a where a.kirim_mutasi_id=$1)
  ) x
$$;

-- P139 functions on main use po_id to distinguish PO and non-PO. Kirim Mutasi
-- is a PO-like source, so update the known P139 functions explicitly.
do $$
declare f regprocedure; asli text; baru text;
begin
  f:='hrd.isian_ambil(hrd.ambil_barang,hrd.dokumen_ambil,date,date,text,text,boolean,boolean)'::regprocedure;
  asli:=pg_get_functiondef(f);
  baru:=replace(asli,'''po_outlet_id'',a.po_outlet_id','''po_outlet_id'',a.po_outlet_id,''kirim_mutasi_id'',a.kirim_mutasi_id');
  if baru=asli then raise exception 'Isian sumber tugas tidak ditemukan'; end if;
  execute baru;

  f:='hrd.isian_ambil_dokumen(hrd.ambil_barang,hrd.dokumen_ambil)'::regprocedure;
  asli:=pg_get_functiondef(f);
  baru:=replace(asli,'''po_id'',a.po_id','''po_id'',a.po_id,''po_outlet_id'',a.po_outlet_id,''kirim_mutasi_id'',a.kirim_mutasi_id');
  if baru=asli then raise exception 'Isian ringkas sumber tugas tidak ditemukan'; end if;
  execute baru;

  f:='public.hrd_daftar_ambil(jsonb)'::regprocedure;
  asli:=pg_get_functiondef(f);
  baru:=replace(asli,'((j.a).po_outlet_id is not null and peran=''purchasing''','(((j.a).po_outlet_id is not null or (j.a).kirim_mutasi_id is not null) and peran=''purchasing''');
  if baru=asli then raise exception 'Hak jadwal ulang Kirim Mutasi tidak ditemukan'; end if;
  execute baru;

  foreach f in array ARRAY[
    'public.hrd_checkpoint_hari(jsonb)', 'public.hrd_detail_checkpoint(jsonb)'
  ]::regprocedure[] loop
    asli:=pg_get_functiondef(f);
    baru:=replace(asli,'''po_outlet_id'',a.po_outlet_id','''po_outlet_id'',a.po_outlet_id,''kirim_mutasi_id'',a.kirim_mutasi_id');
    if baru=asli then raise exception 'Rincian Checkpoint sumber tugas tidak ditemukan pada %',f; end if;
    execute baru;
  end loop;
end $$;

create function outlet.periksa_kirim_mutasi(p_outlet text,p_tulis boolean,p_void boolean default false) returns text language plpgsql stable set search_path='' as $$
declare peran public.peran:=public.peran_saya(); tujuan text:=nullif(btrim(coalesce(p_outlet,'')),'');
begin
  if tujuan='semua' then tujuan:=null; end if;
  if peran is null or peran not in ('owner','manager','purchasing','finance') or (p_tulis and peran='finance') or (p_void and peran not in ('owner','manager','purchasing')) then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
  if tujuan in ('00','HO') then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
  return tujuan;
end $$;
create function outlet.nomor_kirim(p_asal text,p_tanggal date) returns text language plpgsql set search_path='' as $$
declare v_bulan date:=date_trunc('month',p_tanggal::timestamp)::date; n integer;
begin
  insert into outlet.nomor_kirim_mutasi as x values(p_asal,v_bulan,1) on conflict(asal_id,bulan) do update set urut=x.urut+1 returning urut into n;
  return 'KM-'||p_asal||'-'||to_char(v_bulan,'YYMM')||'-'||lpad(n::text,greatest(3,length(n::text)),'0');
end $$;
create function outlet.ulangi_kirim_mutasi(data jsonb,p_aksi text) returns outlet.aksi_kirim_mutasi language plpgsql set search_path='' as $$
declare hasil outlet.aksi_kirim_mutasi; token uuid:=(data->>'permintaan')::uuid;
begin
  if token is null then raise exception 'Permintaan tidak valid.'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text||':kirim-mutasi:'||token::text,176));
  select * into hasil from outlet.aksi_kirim_mutasi where pelaku=auth.uid() and permintaan=token;
  if found then
    if hasil.muatan is distinct from jsonb_build_object('aksi',p_aksi,'data',data) then raise exception 'Permintaan sudah dipakai untuk aksi lain.'; end if;
    return hasil;
  end if;
  return null;
end $$;

create function public.outlet_opsi_kirim_mutasi(data jsonb default '{}') returns jsonb language plpgsql stable security definer set search_path='' as $$
declare asal text:=outlet.periksa_kirim_mutasi(data->>'asal_id',false); tujuan text:=nullif(data->>'tujuan_id','');
begin
  return jsonb_build_object(
    'asal',(select coalesce(jsonb_agg(jsonb_build_object('id',o.id,'nama',o.nama,'status',hrd.outlet_snapshot(o)->>'status') order by o.id),'[]') from hrd.outlet o where o.id not in ('00','HO') and not o.ditutup),
    'tujuan',(select coalesce(jsonb_agg(jsonb_build_object('id',o.id,'nama',o.nama,'status',hrd.outlet_snapshot(o)->>'status') order by o.id),'[]') from hrd.outlet o where o.id not in ('00','HO') and o.id is distinct from asal and not o.ditutup),
    'barang',(select coalesce(jsonb_agg(jsonb_build_object('id',b.id,'nama',b.nama,'sku',b.sku,'satuan',(select coalesce(jsonb_agg(jsonb_build_object('id',s.id,'nama',s.satuan,'faktor',s.konversi_ke_dasar) order by s.urutan),'[]') from outlet.bahan_satuan s where s.bahan_id=b.id and s.status='aktif'),'saldo',coalesce(st.saldo,0),'harga_modal',st.harga_modal) order by lower(b.nama),b.id),'[]') from outlet.bahan b join outlet.bahan_outlet bo on bo.bahan_id=b.id and bo.outlet_id=asal and bo.berlaku left join outlet.stok_saldo st on st.outlet_id=asal and st.bahan_id=b.id where asal is not null and tujuan is not null and b.status='aktif' and b.dihapus_pada is null and exists(select from outlet.bahan_outlet bt where bt.bahan_id=b.id and bt.outlet_id=tujuan and bt.berlaku))
  );
end $$;

create function public.outlet_daftar_kirim_mutasi(data jsonb default '{}') returns jsonb language plpgsql stable security definer set search_path='' as $$
declare cakupan text:=outlet.periksa_kirim_mutasi(data->>'outlet_id',false); cari text:=lower(btrim(coalesce(data->>'cari',''))); awal date:=nullif(data->>'awal','')::date; akhir date:=nullif(data->>'akhir','')::date; halaman integer:=greatest(1,coalesce((data->>'halaman')::int,1)); ukuran integer:=least(greatest(coalesce((data->>'ukuran')::int,25),1),100); hasil jsonb;
begin
  with cocok as materialized (select k.*,a.status as status_tugas,o1.nama asal_nama,o2.nama tujuan_nama,coalesce((select jsonb_agg(b.nama order by b.urutan) from outlet.kirim_mutasi_baris b where b.kirim_id=k.id),'[]') barang,(select count(*)::int from outlet.kirim_mutasi_baris b where b.kirim_id=k.id) total_barang from outlet.kirim_mutasi k join hrd.outlet o1 on o1.id=k.asal_id join hrd.outlet o2 on o2.id=k.tujuan_id left join hrd.ambil_barang a on a.kirim_mutasi_id=k.id where (cakupan is null or k.asal_id=cakupan or k.tujuan_id=cakupan) and (awal is null or k.tanggal>=awal) and (akhir is null or k.tanggal<=akhir) and (coalesce(jsonb_array_length(data->'status'),0)=0 or (data->'status') ? k.status) and (cari='' or strpos(lower(k.nomor||' '||o1.nama||' '||o2.nama),cari)>0 or exists(select from outlet.kirim_mutasi_baris b where b.kirim_id=k.id and strpos(lower(b.nama||' '||b.sku),cari)>0))), jumlah as (select count(*)::int total from cocok), halaman_data as (select * from cocok order by tanggal desc,nomor desc limit ukuran offset ((halaman-1)*ukuran)) select jsonb_build_object('total',(select total from jumlah),'daftar',coalesce((select jsonb_agg(to_jsonb(h) order by h.tanggal desc,h.nomor desc) from halaman_data h),'[]')) into hasil;
  return hasil;
end $$;

create function public.outlet_detail_kirim_mutasi(data jsonb) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare cakupan text:=outlet.periksa_kirim_mutasi(null,false); k outlet.kirim_mutasi; tugas hrd.ambil_barang; hasil jsonb;
begin
  select * into k from outlet.kirim_mutasi where id=(data->>'id')::uuid and (cakupan is null or asal_id=cakupan or tujuan_id=cakupan); if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  if coalesce((data->>'cetak')::boolean,false) and k.status<>'Final' then raise exception 'CETAK_TIDAK_TERSEDIA'; end if;
  select * into tugas from hrd.ambil_barang where kirim_mutasi_id=k.id;
  select jsonb_build_object('id',k.id,'nomor',k.nomor,'asal_id',k.asal_id,'tujuan_id',k.tujuan_id,'tanggal',k.tanggal,'status',k.status,'catatan',k.catatan,'revisi',k.revisi,'asal_nama',oa.nama,'tujuan_nama',ot.nama,'tugas',case when tugas.id is null then null else jsonb_build_object('id',tugas.id,'status',hrd.status_ambil(tugas,case when k.status='Final' then 'Diterima' else k.status end,statement_timestamp())) end,'baris',(select coalesce(jsonb_agg(to_jsonb(b) order by b.urutan),'[]') from outlet.kirim_mutasi_baris b where b.kirim_id=k.id),'riwayat',(select coalesce(jsonb_agg(jsonb_build_object('aksi',r.aksi,'alasan',r.alasan,'waktu',r.waktu,'pelaku',hrd.nama_akun(r.pelaku)) order by r.id),'[]') from outlet.kirim_mutasi_riwayat r where r.kirim_id=k.id)) into hasil from hrd.outlet oa join hrd.outlet ot on ot.id=k.tujuan_id where oa.id=k.asal_id;
  return hasil;
end $$;

create function public.outlet_simpan_kirim_mutasi(data jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare asal text:=outlet.periksa_kirim_mutasi(data->>'asal_id',true); tujuan text:=nullif(data->>'tujuan_id',''); id_dok uuid:=nullif(data->>'id','')::uuid; permintaan uuid:=(data->>'permintaan')::uuid; final boolean:=coalesce((data->>'final')::boolean,false); dok outlet.kirim_mutasi; lama outlet.aksi_kirim_mutasi; baris record; bahan outlet.bahan; satuan outlet.bahan_satuan; dipilih uuid[]:='{}'; dikunci uuid[]:='{}'; v_bahan_id uuid; pesan text; galat jsonb:='[]'; qty numeric; dasar numeric; harga numeric; tanggal_dok date:=(data->>'tanggal')::date; hasil jsonb; hari_ini date:=(statement_timestamp() at time zone 'Asia/Jakarta')::date; rute date;
begin
  lama:=outlet.ulangi_kirim_mutasi(data,'simpan');
  if lama.kirim_id is not null then return lama.hasil; end if;
  if permintaan is null then raise exception 'Permintaan tidak valid.'; end if;
  if tujuan is null or tujuan in ('00','HO') or tujuan=asal then raise exception 'Pilih outlet tujuan yang berbeda.'; end if;
  perform from hrd.outlet o where o.id=asal and not o.ditutup and hrd.outlet_snapshot(o)->>'status'<>'Tutup' for share;
  if not found then raise exception 'Outlet asal tidak tersedia atau sudah Tutup.'; end if;
  perform from hrd.outlet o where o.id=tujuan and not o.ditutup and hrd.outlet_snapshot(o)->>'status'<>'Tutup' for share;
  if not found then raise exception 'Outlet tujuan tidak tersedia atau sudah Tutup.'; end if;
  if tanggal_dok is null or not isfinite(tanggal_dok) then raise exception 'Tanggal dokumen wajib diisi.'; end if;
  if jsonb_typeof(data->'baris') is distinct from 'array' then raise exception 'Daftar barang tidak valid.'; end if;
  if id_dok is not null then
    select * into dok from outlet.kirim_mutasi where id=id_dok for update;
    if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
    if dok.status<>'Draf' then raise exception 'DOKUMEN_TERKUNCI'; end if;
    if dok.asal_id<>asal then raise exception 'Outlet asal dokumen bernomor tidak bisa diubah.'; end if;
    if dok.revisi is distinct from (data->>'revisi')::integer then raise exception 'Kirim Mutasi sudah berubah. Muat ulang detail.'; end if;
  else
    insert into outlet.kirim_mutasi(nomor,asal_id,tujuan_id,tanggal,status) values(outlet.nomor_kirim(asal,tanggal_dok),asal,tujuan,tanggal_dok,'Draf') returning * into dok;
  end if;
  update outlet.kirim_mutasi set asal_id=asal,tujuan_id=tujuan,tanggal=tanggal_dok,catatan=btrim(coalesce(data->>'catatan','')),
    revisi=case when id_dok is null then revisi else revisi+1 end,diubah_oleh=auth.uid(),diubah_pada=clock_timestamp() where id=dok.id returning * into dok;
  delete from outlet.kirim_mutasi_baris where kirim_id=dok.id;
  select coalesce(array_agg(u order by u),'{}') into dikunci
    from (
      select case
        when coalesce(x->>'bahan_id','') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        then (x->>'bahan_id')::uuid
      end as u
      from jsonb_array_elements(data->'baris') x
    ) s where u is not null;
  perform from outlet.bahan b where b.id=any(dikunci) order by b.id for share;
  if final then
    perform from outlet.stok_saldo s where s.outlet_id=asal and s.bahan_id=any(dikunci) order by s.bahan_id for update;
  end if;
  for baris in select * from jsonb_array_elements(data->'baris') with ordinality loop
    v_bahan_id:=null;
    begin
      v_bahan_id:=(baris.value->>'bahan_id')::uuid;
      if v_bahan_id is null then raise exception 'Barang tidak sah.'; end if;
      if v_bahan_id=any(dipilih) then raise exception 'Barang yang sama hanya boleh satu baris.'; end if;
      dipilih:=array_append(dipilih,v_bahan_id);
      select b.* into bahan from outlet.bahan b join outlet.bahan_outlet bo on bo.bahan_id=b.id and bo.outlet_id=asal and bo.berlaku
        where b.id=v_bahan_id and b.status='aktif' and b.dihapus_pada is null
        and exists(select from outlet.bahan_outlet bt where bt.bahan_id=b.id and bt.outlet_id=tujuan and bt.berlaku);
      if not found then raise exception 'Barang tidak aktif atau tidak berlaku pada asal dan tujuan.'; end if;
      select * into satuan from outlet.bahan_satuan where id=(baris.value->>'satuan_id')::uuid and bahan_id=bahan.id and status='aktif';
      if not found or satuan.satuan is distinct from baris.value->>'satuan' or satuan.konversi_ke_dasar is distinct from (baris.value->>'konversi')::numeric then
        raise exception 'Satuan sudah berubah. Pilih ulang satuan dan periksa jumlahnya.';
      end if;
      qty:=(nullif(baris.value->>'qty',''))::numeric; dasar:=qty*satuan.konversi_ke_dasar;
      if qty is null or qty<=0 or qty<>round(qty,3) or dasar>=1e15 or dasar<>round(dasar,3) then
        raise exception 'Jumlah tidak sah. Gunakan maksimal tiga desimal.';
      end if;
      harga:=null;
      if final then select s.harga_modal into harga from outlet.stok_saldo s where s.outlet_id=asal and s.bahan_id=bahan.id; end if;
      insert into outlet.kirim_mutasi_baris(kirim_id,bahan_id,urutan,nama,sku,satuan_id,satuan,konversi,qty,qty_dasar,harga_modal)
        values(dok.id,bahan.id,baris.ordinality,bahan.nama,bahan.sku,satuan.id,satuan.satuan,satuan.konversi_ke_dasar,qty,dasar,harga);
    exception when raise_exception or check_violation or numeric_value_out_of_range or invalid_text_representation then
      pesan:=case when sqlstate='P0001' then sqlerrm else 'Isian barang tidak sah.' end;
      galat:=galat||jsonb_build_object('bahan_id',coalesce(v_bahan_id::text,baris.value->>'bahan_id'),'pesan',pesan);
    end;
  end loop;
  if galat<>'[]' then raise exception using message='Periksa barang yang ditandai.',detail=galat::text; end if;
  if final and jsonb_array_length(data->'baris')=0 then raise exception 'Pilih minimal satu barang.'; end if;
  if final then
    update outlet.kirim_mutasi set status='Final',final_oleh=auth.uid(),final_pada=clock_timestamp() where id=dok.id returning * into dok;
    for baris in select * from outlet.kirim_mutasi_baris where kirim_id=dok.id order by bahan_id loop
      begin
        perform outlet.terapkan_gerakan_stok(asal,baris.bahan_id,dok.tanggal,'Kirim Mutasi',dok.nomor,dok.id,-baris.qty_dasar,'Kirim Mutasi',dok.id,false,null);
      exception when raise_exception then
        galat:=galat||jsonb_build_object('bahan_id',baris.bahan_id,'pesan',sqlerrm);
      end;
    end loop;
    if galat<>'[]' then raise exception using message='Periksa barang yang ditandai.',detail=galat::text; end if;
    rute:=hrd.rute_ambil_berikutnya(greatest(dok.tanggal,hari_ini));
    insert into hrd.ambil_barang(kirim_mutasi_id,tanggal,outlet_id,catatan,mode_jadwal,versi_alur,perlu_atur_ulang)
      values(dok.id,coalesce(rute,greatest(dok.tanggal,hari_ini)),tujuan,'Kirim Mutasi '||dok.nomor,case when rute is null then 'manual' else 'otomatis' end,2,rute is null);
  end if;
  insert into outlet.kirim_mutasi_riwayat(kirim_id,aksi) values(dok.id,case when final then 'Final' else 'Draf' end);
  hasil:=jsonb_build_object('id',dok.id,'nomor',dok.nomor,'status',dok.status,'revisi',dok.revisi);
  insert into outlet.aksi_kirim_mutasi values(auth.uid(),permintaan,'simpan',dok.id,jsonb_build_object('aksi','simpan','data',data),hasil);
  return hasil;
end $$;

create function public.outlet_aksi_kirim_mutasi(data jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare aksi text:=data->>'aksi'; id_dok uuid:=(data->>'id')::uuid; permintaan uuid:=(data->>'permintaan')::uuid; alasan text:=nullif(btrim(data->>'alasan'),''); dok outlet.kirim_mutasi; baris record; hasil jsonb; lama outlet.aksi_kirim_mutasi; ada_terima boolean;
begin
  perform outlet.periksa_kirim_mutasi(null,true,aksi='void');
  if aksi not in ('hapus','void') then raise exception 'Aksi tidak valid.'; end if;
  lama:=outlet.ulangi_kirim_mutasi(data,aksi);
  if lama.kirim_id is not null then return lama.hasil; end if;
  select * into dok from outlet.kirim_mutasi where id=id_dok for update;
  if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  if dok.revisi is distinct from (data->>'revisi')::integer then raise exception 'Kirim Mutasi sudah berubah. Muat ulang detail.'; end if;
  if aksi='hapus' then
    if dok.status<>'Draf' then raise exception 'DOKUMEN_TERKUNCI'; end if;
    delete from outlet.kirim_mutasi where id=dok.id;
    hasil:=jsonb_build_object('id',dok.id,'status','Draf','revisi',dok.revisi);
  else
    if dok.status<>'Final' then raise exception 'DOKUMEN_TERKUNCI'; end if;
    if alasan is null then raise exception 'Alasan Void wajib diisi.'; end if;
    if to_regclass('outlet.terima_mutasi') is not null then
      execute 'select exists(select from outlet.terima_mutasi where kirim_id=$1 and status in (''Draf'',''Final''))'
        into ada_terima using dok.id;
      if ada_terima then raise exception 'Kirim Mutasi masih memiliki Terima Mutasi atau sisa yang terbuka.'; end if;
    end if;
    perform from hrd.ambil_barang a where a.kirim_mutasi_id=dok.id for update;
    if exists(select from hrd.ambil_barang a where a.kirim_mutasi_id=dok.id and coalesce(a.koreksi,a.status) in ('Terambil','Dalam perjalanan','Diserahkan')) then
      raise exception 'Pengantaran sudah diambil atau diserahkan. Minta koreksi Pengantaran oleh Owner atau Manager terlebih dahulu.';
    end if;
    perform from outlet.bahan b where b.id in (select bahan_id from outlet.kirim_mutasi_baris where kirim_id=dok.id) order by b.id for share;
    update outlet.kirim_mutasi set status='Void',revisi=revisi+1,void_oleh=auth.uid(),void_pada=clock_timestamp(),alasan_void=alasan where id=dok.id returning * into dok;
    for baris in select * from outlet.kirim_mutasi_baris where kirim_id=dok.id order by bahan_id loop
      perform outlet.terapkan_gerakan_stok(dok.asal_id,baris.bahan_id,dok.tanggal,'Kirim Mutasi',dok.nomor,dok.id,baris.qty_dasar,'Kirim Mutasi',dok.id,true,alasan);
    end loop;
    update hrd.ambil_barang set status='Dibatalkan' where kirim_mutasi_id=dok.id;
    insert into outlet.kirim_mutasi_riwayat(kirim_id,aksi,alasan) values(dok.id,'Void',alasan);
    hasil:=jsonb_build_object('id',dok.id,'status',dok.status,'revisi',dok.revisi);
  end if;
  insert into outlet.aksi_kirim_mutasi values(auth.uid(),permintaan,aksi,dok.id,jsonb_build_object('aksi',aksi,'data',data),hasil);
  return hasil;
end $$;

create function public.outlet_cetak_kirim_mutasi(data jsonb) returns jsonb language sql security definer set search_path='' as $$
  select public.outlet_detail_kirim_mutasi(data||jsonb_build_object('cetak',true))
$$;

create or replace function public.outlet_hapus_bahan(data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := nullif(btrim(coalesce(data->>'id', '')), '')::uuid;
  v_daftar jsonb;
  v_daftar_resep jsonb;
  v_dasar text;
  v_pakai_resep text;
begin
  perform outlet.periksa_tulis_bahan(true);
  perform pg_advisory_xact_lock(hashtext('outlet.produk'));
  perform pg_advisory_xact_lock(hashtext('outlet.bahan_simpan'));

  if v_id is null then
    raise exception 'TIDAK_DITEMUKAN';
  end if;
  perform 1 from outlet.bahan where id = v_id and dihapus_pada is null for update;
  if not found then
    raise exception 'TIDAK_DITEMUKAN';
  end if;

  select u.satuan into v_dasar
  from outlet.bahan_satuan u
  where u.bahan_id = v_id and u.urutan = 1;

  select jsonb_agg(jsonb_build_object(
    'jenis', 'Saldo',
    'id', s.outlet_id,
    'nomor', s.saldo::text,
    'label', s.outlet_id || ' ' || o.nama,
    'satuan', coalesce(v_dasar, '')
  ) order by s.outlet_id)
  into v_daftar
  from outlet.stok_saldo s
  join hrd.outlet o on o.id = s.outlet_id
  where s.bahan_id = v_id and s.saldo <> 0;

  v_pakai_resep := outlet.bahan_dipakai_resep(v_id);
  if v_pakai_resep is not null then
    v_daftar_resep := jsonb_build_array(jsonb_build_object(
      'jenis', 'Resep',
      'id', v_id::text,
      'nomor', '',
      'label', v_pakai_resep
    ));
    v_daftar := coalesce(v_daftar, '[]'::jsonb) || v_daftar_resep;
  end if;

  v_daftar := coalesce(v_daftar,'[]') || coalesce((
    select jsonb_agg(jsonb_build_object('jenis','PO Outlet','id',p.id,'nomor',p.nomor) order by p.nomor)
    from outlet.purchase_order p join outlet.purchase_order_baris l on l.po_id=p.id
    where p.status='Draf' and l.bahan_id=v_id
  ), '[]');
  v_daftar := v_daftar || coalesce((
    select jsonb_agg(jsonb_build_object('jenis','Stok Opname','id',o.id,'nomor',o.nomor) order by o.nomor)
    from outlet.stok_opname o join outlet.stok_opname_baris l on l.opname_id = o.id
    where o.status = 'Draf' and l.bahan_id = v_id
  ), '[]');
  v_daftar := v_daftar || coalesce((
    select jsonb_agg(jsonb_build_object('jenis','Kirim Mutasi','id',k.id,'nomor',k.nomor) order by k.nomor)
    from outlet.kirim_mutasi k join outlet.kirim_mutasi_baris l on l.kirim_id = k.id
    where k.status = 'Draf' and l.bahan_id = v_id
  ), '[]');
  if jsonb_array_length(v_daftar)>0 then
    raise exception using message = 'MASIH_DIPAKAI', detail = v_daftar::text;
  end if;

  update outlet.bahan
  set dihapus_pada = now(),
      tautan_ck_jenis = null,
      tautan_ck_item_id = null,
      diubah_oleh = auth.uid(),
      diubah_pada = now()
  where id = v_id;
end $$;

create or replace function hrd.outlet_dipakai(p_outlet text) returns boolean
language sql stable set search_path = '' as $$
  select
    exists(select 1 from hrd.karyawan where outlet_id = p_outlet)
    or exists(select 1 from hrd.pengajuan_data where outlet_id = p_outlet)
    or exists(select 1 from hrd.pengajuan where outlet_id = p_outlet)
    or exists(select 1 from hrd.kerusakan where outlet_id = p_outlet)
    or exists(select 1 from hrd.absen_kejadian where outlet_id = p_outlet)
    or exists(select 1 from hrd.jam_kerja_outlet where outlet_id = p_outlet)
    or exists(select 1 from hrd.wallet_outlet where outlet_id = p_outlet)
    or exists(select 1 from hrd.log_checkpoint where outlet_id = p_outlet)
    or exists(select 1 from hrd.ambil_barang where outlet_id = p_outlet)
    or exists(select 1 from hrd.titipan where asal_id = p_outlet)
    or exists(select 1 from hrd.freelance where outlet_daftar_id = p_outlet)
    or exists(select 1 from hrd.freelance_shift where outlet_id = p_outlet)
    or exists(select 1 from hrd.jadwal_omzet where outlet_id = p_outlet)
    or exists(select 1 from hrd.jadwal_outlet_versi where outlet_id = p_outlet)
    or exists(select 1 from hrd.berkah_outlet where outlet_id = p_outlet)
    or exists(select 1 from hrd.berkah_hasil where outlet_id = p_outlet)
    or exists(select 1 from hrd.p55_pembagian where outlet_id = p_outlet)
    or exists(select 1 from hrd.p57_transfer where outlet_id = p_outlet)
    or exists(select 1 from ck.pembeli where outlet_id = p_outlet)
    or exists(select 1 from hrd.rute_param where p_outlet = any(outlet))
    or exists(select 1 from hrd.rute_pengecualian where p_outlet = any(outlet))
    or exists(select 1 from outlet.stok_saldo where outlet_id = p_outlet and saldo <> 0)
    or exists(select 1 from outlet.kartu_stok where outlet_id = p_outlet)
    or exists(select 1 from outlet.purchase_order where outlet_id = p_outlet)
    or exists(select 1 from outlet.stok_opname where outlet_id = p_outlet)
    or exists(select 1 from outlet.kirim_mutasi where asal_id = p_outlet or tujuan_id = p_outlet)
$$;

revoke all on function outlet.periksa_kirim_mutasi(text,boolean,boolean),outlet.nomor_kirim(text,date),outlet.ulangi_kirim_mutasi(jsonb,text) from public,anon,authenticated;
revoke all on function public.outlet_opsi_kirim_mutasi(jsonb),public.outlet_daftar_kirim_mutasi(jsonb),public.outlet_detail_kirim_mutasi(jsonb),public.outlet_simpan_kirim_mutasi(jsonb),public.outlet_aksi_kirim_mutasi(jsonb),public.outlet_cetak_kirim_mutasi(jsonb) from public,anon,authenticated;
grant execute on function public.outlet_opsi_kirim_mutasi(jsonb),public.outlet_daftar_kirim_mutasi(jsonb),public.outlet_detail_kirim_mutasi(jsonb),public.outlet_simpan_kirim_mutasi(jsonb),public.outlet_aksi_kirim_mutasi(jsonb),public.outlet_cetak_kirim_mutasi(jsonb) to authenticated;
