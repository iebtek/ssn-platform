-- P176-G: Terima Mutasi Outlet.
-- Semua gerakan penerimaan memakai buku stok P176-C dan dikunci per kiriman.

create table outlet.terima_mutasi (
  id uuid primary key default gen_random_uuid(),
  nomor text not null unique,
  kirim_id uuid not null references outlet.kirim_mutasi(id) on delete restrict,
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
  check (alasan_void is null or char_length(btrim(alasan_void)) between 1 and 500)
);

create index terima_mutasi_tujuan_tanggal on outlet.terima_mutasi(tujuan_id,tanggal desc,nomor desc);
create index terima_mutasi_kirim on outlet.terima_mutasi(kirim_id,status);
create unique index terima_mutasi_satu_draf on outlet.terima_mutasi(kirim_id) where status='Draf';

create table outlet.terima_mutasi_baris (
  id uuid primary key default gen_random_uuid(),
  terima_id uuid not null references outlet.terima_mutasi(id) on delete cascade,
  kirim_baris_id uuid not null references outlet.kirim_mutasi_baris(id) on delete restrict,
  urutan integer not null,
  bahan_id uuid not null references outlet.bahan(id) on delete restrict,
  nama text not null,
  sku text not null,
  satuan_id uuid not null references outlet.bahan_satuan(id) on delete restrict,
  satuan text not null,
  konversi numeric not null,
  qty numeric check (qty is null or (qty>=0 and qty=round(qty,3) and qty<1e15)),
  qty_dasar numeric check (qty_dasar is null or (qty_dasar>=0 and qty_dasar=round(qty_dasar,3) and qty_dasar<1e15)),
  harga_modal numeric check (harga_modal is null or (harga_modal>=0 and harga_modal<'Infinity')),
  unique (terima_id,kirim_baris_id)
);

create table outlet.terima_mutasi_riwayat (
  id bigint generated always as identity primary key,
  terima_id uuid not null references outlet.terima_mutasi(id) on delete cascade,
  aksi text not null check (aksi in ('Draf','Final','Void')),
  alasan text,
  pelaku uuid references auth.users(id) on delete set null default auth.uid(),
  waktu timestamptz not null default clock_timestamp()
);

create table outlet.nomor_terima_mutasi (
  tujuan_id text not null,
  bulan date not null,
  urut integer not null,
  primary key (tujuan_id,bulan)
);

create table outlet.aksi_terima_mutasi (
  pelaku uuid not null references auth.users(id) on delete cascade,
  permintaan uuid not null,
  aksi text not null check (aksi in ('simpan','hapus','void')),
  terima_id uuid not null,
  muatan jsonb not null,
  hasil jsonb not null,
  primary key (pelaku,permintaan)
);

create table outlet.kirim_mutasi_sisa (
  id uuid primary key default gen_random_uuid(),
  kirim_id uuid not null unique references outlet.kirim_mutasi(id) on delete restrict,
  cara text not null check (cara in ('Kembali','Hilang','Rusak')),
  alasan text not null check (char_length(btrim(alasan)) between 1 and 500),
  tanggal date not null check (isfinite(tanggal)),
  dibuat_oleh uuid references auth.users(id) on delete set null default auth.uid(),
  dibuat_pada timestamptz not null default clock_timestamp()
);

create table outlet.kirim_mutasi_sisa_baris (
  id uuid primary key default gen_random_uuid(),
  sisa_id uuid not null references outlet.kirim_mutasi_sisa(id) on delete cascade,
  kirim_baris_id uuid not null references outlet.kirim_mutasi_baris(id) on delete restrict,
  bahan_id uuid not null references outlet.bahan(id) on delete restrict,
  qty numeric not null check (qty>0 and qty=round(qty,3) and qty<1e15),
  qty_dasar numeric not null check (qty_dasar>0 and qty_dasar=round(qty_dasar,3) and qty_dasar<1e15),
  unique (sisa_id,kirim_baris_id)
);

create table outlet.aksi_kirim_mutasi_sisa (
  pelaku uuid not null references auth.users(id) on delete cascade,
  permintaan uuid not null,
  kirim_id uuid not null,
  muatan jsonb not null,
  hasil jsonb not null,
  primary key (pelaku,permintaan)
);

alter table outlet.terima_mutasi enable row level security;
alter table outlet.terima_mutasi_baris enable row level security;
alter table outlet.terima_mutasi_riwayat enable row level security;
alter table outlet.nomor_terima_mutasi enable row level security;
alter table outlet.aksi_terima_mutasi enable row level security;
alter table outlet.kirim_mutasi_sisa enable row level security;
alter table outlet.kirim_mutasi_sisa_baris enable row level security;
alter table outlet.aksi_kirim_mutasi_sisa enable row level security;
revoke all on outlet.terima_mutasi,outlet.terima_mutasi_baris,outlet.terima_mutasi_riwayat,
  outlet.nomor_terima_mutasi,outlet.aksi_terima_mutasi,outlet.kirim_mutasi_sisa,
  outlet.kirim_mutasi_sisa_baris,outlet.aksi_kirim_mutasi_sisa from public,anon,authenticated;

create function outlet.periksa_terima_mutasi(p_outlet text,p_tulis boolean,p_void boolean default false)
returns text language plpgsql stable set search_path='' as $$
declare peran public.peran:=public.peran_saya(); tujuan text:=nullif(btrim(coalesce(p_outlet,'')),''); crew text;
begin
  if tujuan='semua' then tujuan:=null; end if;
  if p_void and peran not in ('owner','manager','purchasing','crew') then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  if peran in ('owner','manager','purchasing','finance') then return tujuan; end if;
  if peran='crew' then
    crew:=outlet.outlet_crew_aktif();
    if crew is null or (tujuan is not null and tujuan<>crew) then
      raise exception using errcode='42501',message='AKSES_DITOLAK';
    end if;
    return crew;
  end if;
  raise exception using errcode='42501',message='AKSES_DITOLAK';
end $$;

create function outlet.nomor_terima(p_tujuan text,p_tanggal date) returns text
language plpgsql set search_path='' as $$
declare bulan date:=date_trunc('month',p_tanggal::timestamp)::date; n integer;
begin
  insert into outlet.nomor_terima_mutasi as x values(p_tujuan,bulan,1)
    on conflict(tujuan_id,bulan) do update set urut=x.urut+1 returning urut into n;
  return 'TM-'||p_tujuan||'-'||to_char(bulan,'YYMM')||'-'||lpad(n::text,greatest(3,length(n::text)),'0');
end $$;

create function outlet.ulangi_terima_mutasi(data jsonb,p_aksi text) returns outlet.aksi_terima_mutasi
language plpgsql set search_path='' as $$
declare hasil outlet.aksi_terima_mutasi; token uuid:=(data->>'permintaan')::uuid;
begin
  if token is null then raise exception 'Permintaan tidak valid.'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text||':terima-mutasi:'||token::text,176));
  select * into hasil from outlet.aksi_terima_mutasi where pelaku=auth.uid() and permintaan=token;
  if found and hasil.muatan is distinct from jsonb_build_object('aksi',p_aksi,'data',data) then
    raise exception 'Permintaan sudah dipakai untuk aksi lain.';
  end if;
  return hasil;
end $$;

create function public.outlet_opsi_terima_mutasi(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare cakupan text:=outlet.periksa_terima_mutasi(data->>'tujuan_id',false);
begin
  return jsonb_build_object(
    'tujuan',(select coalesce(jsonb_agg(jsonb_build_object('id',o.id,'nama',o.nama,'status',hrd.outlet_snapshot(o)->>'status') order by o.id),'[]')
      from hrd.outlet o where o.id not in ('00','HO') and (cakupan is null or o.id=cakupan)),
    'kiriman',(select coalesce(jsonb_agg(jsonb_build_object('id',k.id,'nomor',k.nomor,'asal_id',k.asal_id,'asal_nama',oa.nama,
      'tujuan_id',k.tujuan_id,'tujuan_nama',ot.nama,'tanggal',k.tanggal,'baris',(select coalesce(jsonb_agg(to_jsonb(b) order by b.urutan),'[]') from outlet.kirim_mutasi_baris b where b.kirim_id=k.id)) order by k.tanggal,k.nomor),'[]')
      from outlet.kirim_mutasi k join hrd.outlet oa on oa.id=k.asal_id join hrd.outlet ot on ot.id=k.tujuan_id
      where k.status='Final' and (cakupan is null or k.tujuan_id=cakupan)
        and exists(select from outlet.kirim_mutasi_baris b where b.kirim_id=k.id and b.qty>coalesce((select sum(t.qty) from outlet.terima_mutasi_baris t join outlet.terima_mutasi x on x.id=t.terima_id where x.kirim_id=k.id and x.status='Final' and t.kirim_baris_id=b.id),0)))
  );
end $$;

create function public.outlet_daftar_terima_mutasi(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare cakupan text:=outlet.periksa_terima_mutasi(data->>'outlet_id',false); cari text:=lower(btrim(coalesce(data->>'cari','')));
  awal date:=nullif(data->>'awal','')::date; akhir date:=nullif(data->>'akhir','')::date;
  halaman integer:=greatest(1,coalesce((data->>'halaman')::int,1)); ukuran integer:=least(greatest(coalesce((data->>'ukuran')::int,25),1),100); hasil jsonb;
begin
  with cocok as materialized (
    select t.*,k.nomor kirim_nomor,k.asal_id,k.tujuan_id,oa.nama asal_nama,ot.nama tujuan_nama,
      coalesce((select jsonb_agg(x.nama order by x.urutan) from outlet.terima_mutasi_baris x where x.terima_id=t.id),'[]') barang,
      (select count(*)::int from outlet.terima_mutasi_baris x where x.terima_id=t.id and coalesce(x.qty,0)>0) total_barang
    from outlet.terima_mutasi t join outlet.kirim_mutasi k on k.id=t.kirim_id join hrd.outlet oa on oa.id=k.asal_id join hrd.outlet ot on ot.id=t.tujuan_id
    where (cakupan is null or t.tujuan_id=cakupan) and (awal is null or t.tanggal>=awal) and (akhir is null or t.tanggal<=akhir)
      and (coalesce(jsonb_array_length(data->'status'),0)=0 or (data->'status') ? t.status)
      and (cari='' or strpos(lower(t.nomor||' '||k.nomor||' '||oa.nama||' '||ot.nama),cari)>0
        or exists(select from outlet.terima_mutasi_baris x where x.terima_id=t.id and strpos(lower(x.nama||' '||x.sku),cari)>0))
  ), jumlah as (select count(*)::int total from cocok), halaman_data as (select * from cocok order by tanggal desc,nomor desc limit ukuran offset ((halaman-1)*ukuran))
  select jsonb_build_object('total',(select total from jumlah),'daftar',coalesce((select jsonb_agg(to_jsonb(h) order by h.tanggal desc,h.nomor desc) from halaman_data h),'[]')) into hasil;
  return hasil;
end $$;

create function public.outlet_detail_terima_mutasi(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare cakupan text:=outlet.periksa_terima_mutasi(null,false); t outlet.terima_mutasi; hasil jsonb;
begin
  select * into t from outlet.terima_mutasi where id=(data->>'id')::uuid and (cakupan is null or tujuan_id=cakupan);
  if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  if coalesce((data->>'cetak')::boolean,false) and t.status<>'Final' then raise exception 'CETAK_TIDAK_TERSEDIA'; end if;
  select jsonb_build_object('id',t.id,'nomor',t.nomor,'kirim_id',t.kirim_id,'kirim_nomor',k.nomor,'asal_id',k.asal_id,'tujuan_id',t.tujuan_id,
    'tanggal',t.tanggal,'tanggal_kirim',k.tanggal,'status',t.status,'catatan',t.catatan,'revisi',t.revisi,'asal_nama',oa.nama,'tujuan_nama',ot.nama,
    'tugas',case when a.id is null then null else jsonb_build_object('id',a.id,'status',hrd.status_ambil(a,'Diterima',statement_timestamp())) end,
    'sisa',case when s.id is null then null else jsonb_build_object('id',s.id,'cara',s.cara,'alasan',s.alasan,'tanggal',s.tanggal) end,
    'baris',(select coalesce(jsonb_agg(to_jsonb(b) order by b.urutan),'[]') from outlet.terima_mutasi_baris b where b.terima_id=t.id),
    'riwayat',(select coalesce(jsonb_agg(jsonb_build_object('aksi',r.aksi,'alasan',r.alasan,'waktu',r.waktu,'pelaku',hrd.nama_akun(r.pelaku)) order by r.id),'[]') from outlet.terima_mutasi_riwayat r where r.terima_id=t.id))
  into hasil from outlet.kirim_mutasi k join hrd.outlet oa on oa.id=k.asal_id join hrd.outlet ot on ot.id=t.tujuan_id
    left join hrd.ambil_barang a on a.kirim_mutasi_id=k.id left join outlet.kirim_mutasi_sisa s on s.kirim_id=k.id where k.id=t.kirim_id;
  return hasil;
end $$;

create function public.outlet_simpan_terima_mutasi(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare cakupan text:=outlet.periksa_terima_mutasi(data->>'tujuan_id',true); kirim outlet.kirim_mutasi; dok outlet.terima_mutasi; lama outlet.aksi_terima_mutasi;
  id_dok uuid:=nullif(data->>'id','')::uuid; permintaan uuid:=(data->>'permintaan')::uuid; final boolean:=coalesce((data->>'final')::boolean,false);
  tanggal_dok date:=(data->>'tanggal')::date; baris jsonb; sumber outlet.kirim_mutasi_baris; isi jsonb; qty numeric; dasar numeric; galat jsonb:='[]'; dipilih uuid[]:='{}'; hasil jsonb; sudah boolean:=false;
begin
  lama:=outlet.ulangi_terima_mutasi(data,'simpan'); if lama.terima_id is not null then return lama.hasil; end if;
  if permintaan is null or jsonb_typeof(data->'baris') is distinct from 'array' then raise exception 'Daftar barang tidak valid.'; end if;
  select * into kirim from outlet.kirim_mutasi where id=(data->>'kirim_id')::uuid and tujuan_id=cakupan and status='Final' for update;
  if not found then raise exception 'Kirim Mutasi Final tidak ditemukan atau outlet tujuan tidak sesuai.'; end if;
  if tanggal_dok is null or not isfinite(tanggal_dok) or tanggal_dok<kirim.tanggal then raise exception 'Tanggal terima tidak valid.'; end if;
  if id_dok is not null then
    select * into dok from outlet.terima_mutasi where id=id_dok for update;
    if not found or dok.kirim_id<>kirim.id then raise exception 'TIDAK_DITEMUKAN'; end if;
    if dok.status<>'Draf' then raise exception 'DOKUMEN_TERKUNCI'; end if;
    if dok.revisi is distinct from (data->>'revisi')::integer then raise exception 'Terima Mutasi sudah berubah. Muat ulang detail.'; end if;
  else
    if exists(select from outlet.terima_mutasi where kirim_id=kirim.id and status='Draf') then raise exception 'Kirim Mutasi sudah memiliki Draf Terima Mutasi.'; end if;
    insert into outlet.terima_mutasi(nomor,kirim_id,tujuan_id,tanggal,status) values(outlet.nomor_terima(kirim.tujuan_id,tanggal_dok),kirim.id,kirim.tujuan_id,tanggal_dok,'Draf') returning * into dok;
  end if;
  update outlet.terima_mutasi set tanggal=tanggal_dok,catatan=btrim(coalesce(data->>'catatan','')),diubah_oleh=auth.uid(),diubah_pada=clock_timestamp(),revisi=case when id_dok is null then revisi else revisi+1 end where id=dok.id returning * into dok;
  delete from outlet.terima_mutasi_baris where terima_id=dok.id;
  for sumber in select * from outlet.kirim_mutasi_baris where kirim_id=kirim.id order by urutan loop
    isi:=(select x from jsonb_array_elements(data->'baris') x where (x->>'kirim_baris_id')=sumber.id::text or (x->>'bahan_id')=sumber.bahan_id::text limit 1);
    qty:=nullif(isi->>'qty','')::numeric;
    if qty is not null and (qty<0 or qty<>round(qty,3) or qty>=1e15) then galat:=galat||jsonb_build_object('bahan_id',sumber.bahan_id,'pesan','Jumlah tidak sah. Gunakan maksimal tiga desimal.'); continue; end if;
    if qty is not null then dasar:=qty*sumber.konversi; if dasar>=1e15 or dasar<>round(dasar,3) then galat:=galat||jsonb_build_object('bahan_id',sumber.bahan_id,'pesan','Jumlah dasar tidak sah.'); continue; end if; end if;
    if final and qty is not null then
      if qty> sumber.qty-coalesce((select sum(x.qty) from outlet.terima_mutasi_baris x join outlet.terima_mutasi y on y.id=x.terima_id where y.kirim_id=kirim.id and y.status='Final' and x.kirim_baris_id=sumber.id and (id_dok is null or x.terima_id<>id_dok)),0) then
        galat:=galat||jsonb_build_object('bahan_id',sumber.bahan_id,'pesan','Jumlah melebihi sisa kiriman.'); continue;
      end if;
    end if;
    insert into outlet.terima_mutasi_baris(terima_id,kirim_baris_id,urutan,bahan_id,nama,sku,satuan_id,satuan,konversi,qty,qty_dasar,harga_modal)
      values(dok.id,sumber.id,sumber.urutan,sumber.bahan_id,sumber.nama,sumber.sku,sumber.satuan_id,sumber.satuan,sumber.konversi,qty,dasar,sumber.harga_modal);
    sudah:=sudah or coalesce(qty,0)>0;
  end loop;
  if galat<>'[]' then raise exception using message='Periksa barang yang ditandai.',detail=galat::text; end if;
  if final and not sudah then raise exception 'Isi jumlah diterima minimal satu barang lebih dari 0.'; end if;
  if final then
    perform from outlet.stok_saldo s join outlet.terima_mutasi_baris b on b.bahan_id=s.bahan_id where b.terima_id=dok.id and s.outlet_id=kirim.tujuan_id order by s.bahan_id for update;
    update outlet.terima_mutasi set status='Final',final_oleh=auth.uid(),final_pada=clock_timestamp() where id=dok.id returning * into dok;
    for baris in select * from outlet.terima_mutasi_baris where terima_id=dok.id and coalesce(qty_dasar,0)>0 order by bahan_id loop
      perform outlet.terapkan_gerakan_stok(kirim.tujuan_id,baris.bahan_id,dok.tanggal,'Terima Mutasi',dok.nomor,dok.id,baris.qty_dasar,'Terima Mutasi',dok.id,false,null);
    end loop;
    if not exists(select from outlet.terima_mutasi x where x.kirim_id=kirim.id and x.status='Final' and x.id<>dok.id) then
      update hrd.ambil_barang set status='Terambil',hasil='Sudah diambil',keterangan_serah='Terima Mutasi '||dok.nomor,diserahkan_oleh=auth.uid(),diserahkan_pada=clock_timestamp() where kirim_mutasi_id=kirim.id;
    end if;
  end if;
  insert into outlet.terima_mutasi_riwayat(terima_id,aksi) values(dok.id,case when final then 'Final' else 'Draf' end);
  hasil:=jsonb_build_object('id',dok.id,'nomor',dok.nomor,'status',dok.status,'revisi',dok.revisi);
  insert into outlet.aksi_terima_mutasi values(auth.uid(),permintaan,'simpan',dok.id,jsonb_build_object('aksi','simpan','data',data),hasil);
  return hasil;
end $$;

create function public.outlet_aksi_terima_mutasi(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare aksi text:=data->>'aksi'; id_dok uuid:=(data->>'id')::uuid; permintaan uuid:=(data->>'permintaan')::uuid; alasan text:=nullif(btrim(data->>'alasan'),''); dok outlet.terima_mutasi; kirim outlet.kirim_mutasi; baris record; hasil jsonb; lama outlet.aksi_terima_mutasi;
begin
  perform outlet.periksa_terima_mutasi(null,true,aksi='void'); if aksi not in ('hapus','void') then raise exception 'Aksi tidak valid.'; end if;
  lama:=outlet.ulangi_terima_mutasi(data,aksi); if lama.terima_id is not null then return lama.hasil; end if;
  select * into dok from outlet.terima_mutasi where id=id_dok for update; if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  if dok.revisi is distinct from (data->>'revisi')::integer then raise exception 'Terima Mutasi sudah berubah. Muat ulang detail.'; end if;
  select * into kirim from outlet.kirim_mutasi where id=dok.kirim_id for update;
  if aksi='hapus' then
    if dok.status<>'Draf' then raise exception 'DOKUMEN_TERKUNCI'; end if;
    delete from outlet.terima_mutasi where id=dok.id; hasil:=jsonb_build_object('id',dok.id,'status','Draf','revisi',dok.revisi);
  else
    if dok.status<>'Final' then raise exception 'DOKUMEN_TERKUNCI'; end if;
    if alasan is null then raise exception 'Alasan Void wajib diisi.'; end if;
    if exists(select from outlet.kirim_mutasi_sisa where kirim_id=kirim.id) then raise exception 'Void ditolak karena sisa kiriman sudah ditutup.'; end if;
    perform from hrd.ambil_barang a where a.kirim_mutasi_id=kirim.id for update;
    if exists(select from hrd.ambil_barang a where a.kirim_mutasi_id=kirim.id and (a.foto_serah is not null or a.checkpoint_id is not null or coalesce(a.koreksi,a.status)='Diserahkan')) then raise exception 'Void ditolak karena sudah ada bukti serah.'; end if;
    update outlet.terima_mutasi set status='Void',revisi=revisi+1,void_oleh=auth.uid(),void_pada=clock_timestamp(),alasan_void=alasan where id=dok.id returning * into dok;
    for baris in select * from outlet.terima_mutasi_baris where terima_id=dok.id and coalesce(qty_dasar,0)>0 order by bahan_id loop
      perform outlet.terapkan_gerakan_stok(kirim.tujuan_id,baris.bahan_id,dok.tanggal,'Terima Mutasi',dok.nomor,dok.id,-baris.qty_dasar,'Terima Mutasi',dok.id,true,alasan);
    end loop;
    if not exists(select from outlet.terima_mutasi x where x.kirim_id=kirim.id and x.status='Final') then
      update hrd.ambil_barang set status='Menunggu',hasil=null,keterangan_serah=null,diserahkan_oleh=null,diserahkan_pada=null where kirim_mutasi_id=kirim.id;
    end if;
    insert into outlet.terima_mutasi_riwayat(terima_id,aksi,alasan) values(dok.id,'Void',alasan); hasil:=jsonb_build_object('id',dok.id,'status',dok.status,'revisi',dok.revisi);
  end if;
  insert into outlet.aksi_terima_mutasi values(auth.uid(),permintaan,aksi,dok.id,jsonb_build_object('aksi',aksi,'data',data),hasil); return hasil;
end $$;

create function public.outlet_tutup_sisa_mutasi(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare cakupan text:=outlet.periksa_terima_mutasi(null,true,false); permintaan uuid:=(data->>'permintaan')::uuid; kirim outlet.kirim_mutasi; sisa outlet.kirim_mutasi_sisa; sumber record; sudah numeric; qty numeric; hasil jsonb;
begin
  if public.peran_saya() not in ('owner','manager','purchasing') then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
  if permintaan is null then raise exception 'Permintaan tidak valid.'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text||':tutup-sisa:'||permintaan::text,176));
  select a.hasil into hasil from outlet.aksi_kirim_mutasi_sisa a where a.pelaku=auth.uid() and a.permintaan=outlet_tutup_sisa_mutasi.permintaan;
  if hasil is not null then return hasil; end if;
  select * into kirim from outlet.kirim_mutasi where id=(data->>'kirim_id')::uuid and status='Final' for update; if not found then raise exception 'Kirim Mutasi Final tidak ditemukan.'; end if;
  if exists(select from outlet.kirim_mutasi_sisa where kirim_id=kirim.id) then raise exception 'Sisa kiriman sudah ditutup.'; end if;
  if nullif(btrim(data->>'alasan'),'') is null or data->>'cara' not in ('Kembali','Hilang','Rusak') then raise exception 'Pilih cara dan alasan penutupan sisa.'; end if;
  insert into outlet.kirim_mutasi_sisa(kirim_id,cara,alasan,tanggal) values(kirim.id,data->>'cara',btrim(data->>'alasan'),(statement_timestamp() at time zone 'Asia/Jakarta')::date) returning * into sisa;
  for sumber in select * from outlet.kirim_mutasi_baris where kirim_id=kirim.id order by urutan loop
    sudah:=coalesce((select sum(x.qty) from outlet.terima_mutasi_baris x join outlet.terima_mutasi y on y.id=x.terima_id where y.kirim_id=kirim.id and y.status='Final' and x.kirim_baris_id=sumber.id),0);
    qty:=sumber.qty-sudah;
    if qty>0 then
      insert into outlet.kirim_mutasi_sisa_baris(sisa_id,kirim_baris_id,bahan_id,qty,qty_dasar) values(sisa.id,sumber.id,sumber.bahan_id,qty,qty*sumber.konversi);
      if data->>'cara'='Kembali' then perform outlet.terapkan_gerakan_stok(kirim.asal_id,sumber.bahan_id,sisa.tanggal,'Kirim Mutasi',kirim.nomor,sisa.id,qty*sumber.konversi,'Tutup Sisa',sisa.id,false,btrim(data->>'alasan')); end if;
    end if;
  end loop;
  if not exists(select from outlet.kirim_mutasi_sisa_baris where sisa_id=sisa.id) then delete from outlet.kirim_mutasi_sisa where id=sisa.id; raise exception 'Tidak ada sisa kiriman yang dapat ditutup.'; end if;
  update hrd.ambil_barang set status='Dibatalkan',keterangan_serah='Sisa Kirim Mutasi ditutup: '||sisa.cara where kirim_mutasi_id=kirim.id;
  hasil:=jsonb_build_object('id',sisa.id,'kirim_id',kirim.id,'cara',sisa.cara); insert into outlet.aksi_kirim_mutasi_sisa values(auth.uid(),permintaan,kirim.id,jsonb_build_object('data',data),hasil); return hasil;
end $$;

create function public.outlet_cetak_terima_mutasi(data jsonb) returns jsonb language sql security definer set search_path='' as $$
  select public.outlet_detail_terima_mutasi(data||jsonb_build_object('cetak',true))
$$;

-- Integrasi kontrak P176-F. Fungsi bersama tetap memeriksa Stok Terbuang dan Kirim Mutasi.
create or replace function public.outlet_hapus_bahan(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare v_id uuid:=nullif(btrim(coalesce(data->>'id','')),'')::uuid; v_daftar jsonb; v_dasar text; v_pakai_resep text;
begin
  perform outlet.periksa_tulis_bahan(true); perform pg_advisory_xact_lock(hashtext('outlet.produk')); perform pg_advisory_xact_lock(hashtext('outlet.bahan_simpan'));
  if v_id is null then raise exception 'TIDAK_DITEMUKAN'; end if;
  perform 1 from outlet.bahan where id=v_id and dihapus_pada is null for update; if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  select u.satuan into v_dasar from outlet.bahan_satuan u where u.bahan_id=v_id and u.urutan=1;
  select jsonb_agg(jsonb_build_object('jenis','Saldo','id',s.outlet_id,'nomor',s.saldo::text,'label',s.outlet_id||' '||o.nama,'satuan',coalesce(v_dasar,'')) order by s.outlet_id) into v_daftar from outlet.stok_saldo s join hrd.outlet o on o.id=s.outlet_id where s.bahan_id=v_id and s.saldo<>0;
  v_pakai_resep:=outlet.bahan_dipakai_resep(v_id); if v_pakai_resep is not null then v_daftar:=coalesce(v_daftar,'[]')||jsonb_build_array(jsonb_build_object('jenis','Resep','id',v_id::text,'nomor','','label',v_pakai_resep)); end if;
  v_daftar:=coalesce(v_daftar,'[]')||coalesce((select jsonb_agg(jsonb_build_object('jenis','PO Outlet','id',p.id,'nomor',p.nomor) order by p.nomor) from outlet.purchase_order p join outlet.purchase_order_baris l on l.po_id=p.id where p.status='Draf' and l.bahan_id=v_id),'[]');
  v_daftar:=v_daftar||coalesce((select jsonb_agg(jsonb_build_object('jenis','Stok Opname','id',o.id,'nomor',o.nomor) order by o.nomor) from outlet.stok_opname o join outlet.stok_opname_baris l on l.opname_id=o.id where o.status='Draf' and l.bahan_id=v_id),'[]');
  v_daftar:=v_daftar||coalesce((select jsonb_agg(jsonb_build_object('jenis','Stok Terbuang','id',t.id,'nomor',t.nomor) order by t.nomor) from outlet.stok_terbuang t join outlet.stok_terbuang_baris l on l.terbuang_id=t.id where t.status='Draf' and l.bahan_id=v_id),'[]');
  v_daftar:=v_daftar||coalesce((select jsonb_agg(jsonb_build_object('jenis','Kirim Mutasi','id',k.id,'nomor',k.nomor) order by k.nomor) from outlet.kirim_mutasi k join outlet.kirim_mutasi_baris l on l.kirim_id=k.id where k.status='Draf' and l.bahan_id=v_id),'[]');
  v_daftar:=v_daftar||coalesce((select jsonb_agg(jsonb_build_object('jenis','Terima Mutasi','id',t.id,'nomor',t.nomor) order by t.nomor) from outlet.terima_mutasi t join outlet.terima_mutasi_baris l on l.terima_id=t.id where t.status='Draf' and l.bahan_id=v_id),'[]');
  if jsonb_array_length(v_daftar)>0 then raise exception using message='MASIH_DIPAKAI',detail=v_daftar::text; end if;
  update outlet.bahan set dihapus_pada=now(),tautan_ck_jenis=null,tautan_ck_item_id=null,diubah_oleh=auth.uid(),diubah_pada=now() where id=v_id;
end $$;

create or replace function hrd.outlet_dipakai(p_outlet text) returns boolean
language sql stable set search_path='' as $$
  select exists(select 1 from hrd.karyawan where outlet_id=p_outlet) or exists(select 1 from hrd.pengajuan_data where outlet_id=p_outlet)
    or exists(select 1 from hrd.pengajuan where outlet_id=p_outlet) or exists(select 1 from hrd.kerusakan where outlet_id=p_outlet)
    or exists(select 1 from hrd.absen_kejadian where outlet_id=p_outlet) or exists(select 1 from hrd.jam_kerja_outlet where outlet_id=p_outlet)
    or exists(select 1 from hrd.wallet_outlet where outlet_id=p_outlet) or exists(select 1 from hrd.log_checkpoint where outlet_id=p_outlet)
    or exists(select 1 from hrd.ambil_barang where outlet_id=p_outlet) or exists(select 1 from hrd.titipan where asal_id=p_outlet)
    or exists(select 1 from hrd.freelance where outlet_daftar_id=p_outlet) or exists(select 1 from hrd.freelance_shift where outlet_id=p_outlet)
    or exists(select 1 from hrd.jadwal_omzet where outlet_id=p_outlet) or exists(select 1 from hrd.jadwal_outlet_versi where outlet_id=p_outlet)
    or exists(select 1 from hrd.berkah_outlet where outlet_id=p_outlet) or exists(select 1 from hrd.berkah_hasil where outlet_id=p_outlet)
    or exists(select 1 from hrd.p55_pembagian where outlet_id=p_outlet) or exists(select 1 from hrd.p57_transfer where outlet_id=p_outlet)
    or exists(select 1 from ck.pembeli where outlet_id=p_outlet) or exists(select 1 from hrd.rute_param where p_outlet=any(outlet))
    or exists(select 1 from hrd.rute_pengecualian where p_outlet=any(outlet)) or exists(select 1 from outlet.stok_saldo where outlet_id=p_outlet and saldo<>0)
    or exists(select 1 from outlet.kartu_stok where outlet_id=p_outlet) or exists(select 1 from outlet.purchase_order where outlet_id=p_outlet)
    or exists(select 1 from outlet.stok_opname where outlet_id=p_outlet) or exists(select 1 from outlet.stok_terbuang where outlet_id=p_outlet)
    or exists(select 1 from outlet.kirim_mutasi where asal_id=p_outlet or tujuan_id=p_outlet)
    or exists(select 1 from outlet.terima_mutasi where tujuan_id=p_outlet)
$$;

-- Tambahan pengunci Void Kirim Mutasi untuk sisa yang sudah ditutup.
create or replace function public.outlet_aksi_kirim_mutasi(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare aksi text:=data->>'aksi'; id_dok uuid:=(data->>'id')::uuid; permintaan uuid:=(data->>'permintaan')::uuid; alasan text:=nullif(btrim(data->>'alasan'),''); dok outlet.kirim_mutasi; baris record; hasil jsonb; lama outlet.aksi_kirim_mutasi; ada_terima boolean;
begin
  perform outlet.periksa_kirim_mutasi(null,true,aksi='void'); if aksi not in ('hapus','void') then raise exception 'Aksi tidak valid.'; end if;
  lama:=outlet.ulangi_kirim_mutasi(data,aksi); if lama.kirim_id is not null then return lama.hasil; end if;
  select * into dok from outlet.kirim_mutasi where id=id_dok for update; if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  if dok.revisi is distinct from (data->>'revisi')::integer then raise exception 'Kirim Mutasi sudah berubah. Muat ulang detail.'; end if;
  if aksi='hapus' then if dok.status<>'Draf' then raise exception 'DOKUMEN_TERKUNCI'; end if; delete from outlet.kirim_mutasi where id=dok.id; hasil:=jsonb_build_object('id',dok.id,'status','Draf','revisi',dok.revisi);
  else
    if dok.status<>'Final' then raise exception 'DOKUMEN_TERKUNCI'; end if; if alasan is null then raise exception 'Alasan Void wajib diisi.'; end if;
    if exists(select from outlet.kirim_mutasi_sisa where kirim_id=dok.id) then raise exception 'Kirim Mutasi memiliki sisa yang sudah ditutup. Koreksi lewat Opname.'; end if;
    if exists(select from outlet.terima_mutasi where kirim_id=dok.id and status in ('Draf','Final')) then raise exception 'Kirim Mutasi masih memiliki Terima Mutasi atau sisa yang terbuka.'; end if;
    perform from hrd.ambil_barang a where a.kirim_mutasi_id=dok.id for update;
    if exists(select from hrd.ambil_barang a where a.kirim_mutasi_id=dok.id and coalesce(a.koreksi,a.status) in ('Terambil','Dalam perjalanan','Diserahkan')) then raise exception 'Pengantaran sudah diambil atau diserahkan. Minta koreksi Pengantaran oleh Owner atau Manager terlebih dahulu.'; end if;
    perform from outlet.bahan b where b.id in(select bahan_id from outlet.kirim_mutasi_baris where kirim_id=dok.id) order by b.id for share;
    update outlet.kirim_mutasi set status='Void',revisi=revisi+1,void_oleh=auth.uid(),void_pada=clock_timestamp(),alasan_void=alasan where id=dok.id returning * into dok;
    for baris in select * from outlet.kirim_mutasi_baris where kirim_id=dok.id order by bahan_id loop perform outlet.terapkan_gerakan_stok(dok.asal_id,baris.bahan_id,dok.tanggal,'Kirim Mutasi',dok.nomor,dok.id,baris.qty_dasar,'Kirim Mutasi',dok.id,true,alasan); end loop;
    update hrd.ambil_barang set status='Dibatalkan' where kirim_mutasi_id=dok.id; insert into outlet.kirim_mutasi_riwayat(kirim_id,aksi,alasan) values(dok.id,'Void',alasan); hasil:=jsonb_build_object('id',dok.id,'status',dok.status,'revisi',dok.revisi);
  end if;
  insert into outlet.aksi_kirim_mutasi values(auth.uid(),permintaan,aksi,dok.id,jsonb_build_object('aksi',aksi,'data',data),hasil); return hasil;
end $$;

revoke all on function outlet.periksa_terima_mutasi(text,boolean,boolean),outlet.nomor_terima(text,date),outlet.ulangi_terima_mutasi(jsonb,text) from public,anon,authenticated;
revoke all on function public.outlet_opsi_terima_mutasi(jsonb),public.outlet_daftar_terima_mutasi(jsonb),public.outlet_detail_terima_mutasi(jsonb),public.outlet_simpan_terima_mutasi(jsonb),public.outlet_aksi_terima_mutasi(jsonb),public.outlet_tutup_sisa_mutasi(jsonb),public.outlet_cetak_terima_mutasi(jsonb) from public,anon,authenticated;
grant execute on function public.outlet_opsi_terima_mutasi(jsonb),public.outlet_daftar_terima_mutasi(jsonb),public.outlet_detail_terima_mutasi(jsonb),public.outlet_simpan_terima_mutasi(jsonb),public.outlet_aksi_terima_mutasi(jsonb),public.outlet_tutup_sisa_mutasi(jsonb),public.outlet_cetak_terima_mutasi(jsonb) to authenticated;
