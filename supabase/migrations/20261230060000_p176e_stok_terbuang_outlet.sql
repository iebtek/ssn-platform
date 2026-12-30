-- P176-E: Stok Terbuang Outlet.
-- Dokumen manual memakai buku stok Outlet P176-C. Pengajuan tidak menulis kartu.

create table outlet.stok_terbuang (
  id uuid primary key default gen_random_uuid(),
  outlet_id text not null references hrd.outlet(id) on update cascade on delete restrict
    check (outlet_id not in ('00', 'HO')),
  nomor text not null unique,
  tanggal date not null check (isfinite(tanggal)),
  status text not null check (status in ('Draf', 'Menunggu persetujuan', 'Disetujui', 'Ditolak', 'Void')),
  catatan text,
  revisi integer not null default 1,
  dibuat_oleh uuid references auth.users(id) on delete set null default auth.uid(),
  dibuat_pada timestamptz not null default clock_timestamp(),
  diubah_oleh uuid references auth.users(id) on delete set null,
  diubah_pada timestamptz,
  disetujui_oleh uuid references auth.users(id) on delete set null,
  disetujui_pada timestamptz,
  void_oleh uuid references auth.users(id) on delete set null,
  void_pada timestamptz,
  alasan_void text
);

create index stok_terbuang_outlet_tanggal
  on outlet.stok_terbuang(outlet_id, tanggal desc, nomor desc);

create table outlet.stok_terbuang_baris (
  id uuid primary key default gen_random_uuid(),
  terbuang_id uuid not null references outlet.stok_terbuang(id) on delete cascade,
  bahan_id uuid not null references outlet.bahan(id) on delete restrict,
  urutan integer not null,
  nama text not null,
  satuan_id uuid not null,
  satuan_dasar text not null,
  satuan text not null,
  konversi numeric not null check (konversi > 0 and konversi < 'Infinity'),
  qty numeric check (qty >= 0 and qty = round(qty, 3) and qty < 'Infinity'),
  qty_dasar numeric check (qty_dasar >= 0 and qty_dasar = round(qty_dasar, 3) and qty_dasar < 'Infinity'),
  alasan text,
  catatan text,
  foto_path text,
  unique (terbuang_id, bahan_id)
);

-- Foto per baris mengikuti kontrak P132, dengan bucket privat khusus Outlet.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('outlet-terbuang-foto','outlet-terbuang-foto',false,2097152,array['image/jpeg']);

create index stok_terbuang_baris_bahan on outlet.stok_terbuang_baris(bahan_id, terbuang_id);

create table outlet.stok_terbuang_riwayat (
  id bigint generated always as identity primary key,
  terbuang_id uuid not null references outlet.stok_terbuang(id) on delete cascade,
  status text not null check (status in ('Draf', 'Menunggu persetujuan', 'Disetujui', 'Ditolak', 'Void')),
  pelaku uuid references auth.users(id) on delete set null default auth.uid(),
  peran public.peran not null default public.peran_saya(),
  waktu timestamptz not null default clock_timestamp(),
  alasan text
);

create index stok_terbuang_riwayat_doc on outlet.stok_terbuang_riwayat(terbuang_id, id);

create table outlet.nomor_stok_terbuang (
  outlet_id text not null,
  bulan text not null,
  akhir bigint not null,
  primary key (outlet_id, bulan)
);

create table outlet.aksi_stok_terbuang (
  pelaku uuid not null references auth.users(id) on delete cascade,
  permintaan uuid not null,
  terbuang_id uuid not null,
  outlet_id text not null,
  muatan jsonb not null,
  hasil jsonb not null,
  primary key (pelaku, permintaan)
);

alter table outlet.stok_terbuang enable row level security;
alter table outlet.stok_terbuang_baris enable row level security;
alter table outlet.stok_terbuang_riwayat enable row level security;
alter table outlet.nomor_stok_terbuang enable row level security;
alter table outlet.aksi_stok_terbuang enable row level security;
revoke all on outlet.stok_terbuang, outlet.stok_terbuang_baris, outlet.stok_terbuang_riwayat,
  outlet.nomor_stok_terbuang, outlet.aksi_stok_terbuang from public, anon, authenticated;

create function outlet.nomor_terbuang(p_outlet text, p_tanggal date) returns text
language sql set search_path = '' as $$
  insert into outlet.nomor_stok_terbuang as n(outlet_id, bulan, akhir)
  values (p_outlet, to_char(p_tanggal, 'YYMM'), 1)
  on conflict (outlet_id, bulan) do update set akhir = n.akhir + 1
  returning 'TB-' || p_outlet || '-' || bulan || '-' || lpad(akhir::text, greatest(4, length(akhir::text)), '0')
$$;

create function outlet.ulangi_terbuang(data jsonb, p_aksi text)
returns outlet.aksi_stok_terbuang language plpgsql set search_path = '' as $$
declare
  token uuid := (data->>'permintaan')::uuid;
  catatan outlet.aksi_stok_terbuang;
begin
  if token is null then raise exception 'Permintaan tidak valid.'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text || ':stok-terbuang:' || token::text,176));
  select * into catatan from outlet.aksi_stok_terbuang a
    where a.pelaku = auth.uid() and a.permintaan = token;
  if found then
    perform outlet.periksa_opname(catatan.outlet_id,true,true);
    if catatan.muatan is distinct from jsonb_build_object('aksi',p_aksi,'data',data) then
      raise exception 'Permintaan sudah dipakai untuk aksi lain.';
    end if;
  end if;
  return catatan;
end $$;

-- Buku yang sama memeriksa Ajukan dan Setujui, dengan penyeimbang di patokan pertama.
create function outlet.stok_tersedia_terbuang(
  p_outlet text, p_bahan uuid, p_tanggal date, p_nomor text, p_id uuid
) returns numeric language sql stable set search_path = '' as $$
  with posisi as (
    select id,tanggal,nomor,kolom,perubahan
    from outlet.posisi_stok where outlet_id = p_outlet and bahan_id = p_bahan
    union all select p_id,p_tanggal,p_nomor,'Terbuang',0
  ), buku as (
    select p.*, outlet.urutan_posisi_stok(p.kolom) as urutan,
      sum(p.perubahan) over (order by p.tanggal,outlet.urutan_posisi_stok(p.kolom),p.nomor collate "C",p.id) as saldo
    from posisi p
  ), patokan as (
    select b.* from buku b join outlet.stok_opname o on o.id = b.id and o.status = 'Tersimpan'
    where b.kolom = 'Selisih Hitung' and (b.tanggal,b.urutan,b.nomor collate "C",b.id) > (p_tanggal,0,p_nomor collate "C",p_id)
    order by b.tanggal,b.urutan,b.nomor collate "C",b.id limit 1
  )
  select greatest(0::numeric,min(b.saldo)) from buku b
  where (b.tanggal,b.urutan,b.nomor collate "C",b.id) >= (p_tanggal,0,p_nomor collate "C",p_id)
    and not exists (select from patokan t where
      (b.tanggal,b.urutan,b.nomor collate "C",b.id) >= (t.tanggal,t.urutan,t.nomor collate "C",t.id))
$$;

create function public.outlet_opsi_terbuang(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_outlet text := outlet.periksa_opname(data->>'outlet_id',false,false);
begin
  if v_outlet is null then raise exception 'Pilih outlet terlebih dahulu.'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', b.id, 'nama', b.nama, 'sku', b.sku, 'satuan_dasar', dasar.satuan,
      'satuan', satuan.daftar
    ) order by lower(b.nama), b.id)
    from outlet.bahan b
    join outlet.bahan_outlet bo on bo.bahan_id = b.id and bo.outlet_id = v_outlet and bo.berlaku
    cross join lateral (
      select s.satuan from outlet.bahan_satuan s
      where s.bahan_id = b.id and s.urutan = 1 and s.status = 'aktif'
    ) dasar
    cross join lateral (
      select jsonb_agg(jsonb_build_object('id', s.id, 'nama', s.satuan, 'faktor', s.konversi_ke_dasar)
        order by s.konversi_ke_dasar desc, s.urutan) as daftar
      from outlet.bahan_satuan s where s.bahan_id = b.id and s.status = 'aktif'
    ) satuan
    where b.status = 'aktif' and b.dihapus_pada is null
  ), '[]'::jsonb);
end $$;

create function public.outlet_daftar_terbuang(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_outlet text := outlet.periksa_opname(data->>'outlet_id',false,false);
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', d.id, 'nomor', d.nomor, 'tanggal', d.tanggal, 'status', d.status,
      'outlet_id', d.outlet_id, 'outlet_nama', h.nama, 'revisi', d.revisi,
      'catatan', d.catatan, 'diubah_pada', d.diubah_pada,
      'pernah_ditolak', exists(select from outlet.stok_terbuang_riwayat r
        where r.terbuang_id = d.id and r.status = 'Ditolak'),
      'barang', b.barang, 'total_barang', b.jumlah
    ) order by d.tanggal desc, d.nomor desc)
    from outlet.stok_terbuang d join hrd.outlet h on h.id = d.outlet_id
    cross join lateral (
      select coalesce(jsonb_agg(l.nama order by l.urutan), '[]'::jsonb) as barang,
        count(*)::integer as jumlah
      from outlet.stok_terbuang_baris l where l.terbuang_id = d.id
    ) b
    where (v_outlet is null or d.outlet_id = v_outlet)
      and ((data->>'mulai') is null or d.tanggal >= (data->>'mulai')::date)
      and ((data->>'akhir') is null or d.tanggal <= (data->>'akhir')::date)
      and ((data->>'status') is null or d.status = data->>'status')
  ), '[]'::jsonb);
end $$;

create function public.outlet_detail_terbuang(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_outlet text := outlet.periksa_opname(null,false,false);
  d outlet.stok_terbuang;
begin
  select * into d from outlet.stok_terbuang x
  where x.id = (data->>'id')::uuid and (v_outlet is null or x.outlet_id = v_outlet);
  if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  if coalesce((data->>'cetak')::boolean, false) and d.status <> 'Disetujui' then
    raise exception using errcode = '42501', message = 'CETAK_TIDAK_TERSEDIA';
  end if;
  return jsonb_build_object(
    'id', d.id, 'nomor', d.nomor, 'tanggal', d.tanggal, 'status', d.status,
    'outlet_id', d.outlet_id, 'outlet_nama', (select nama from hrd.outlet where id = d.outlet_id),
    'revisi', d.revisi, 'catatan', d.catatan,
    'pernah_ditolak', exists(select from outlet.stok_terbuang_riwayat r where r.terbuang_id = d.id and r.status = 'Ditolak'),
    'baris', coalesce((select jsonb_agg(jsonb_build_object(
      'id', l.id, 'bahan_id', l.bahan_id, 'nama', l.nama, 'satuan_id', l.satuan_id, 'satuan_dasar', l.satuan_dasar, 'satuan', l.satuan,
      'konversi', l.konversi, 'qty', l.qty, 'qty_dasar', l.qty_dasar,
      'alasan', l.alasan, 'catatan', l.catatan, 'foto_path', l.foto_path) order by l.urutan)
      from outlet.stok_terbuang_baris l where l.terbuang_id = d.id), '[]'::jsonb),
    'riwayat', coalesce((select jsonb_agg(jsonb_build_object(
      'status', r.status, 'peran', r.peran, 'waktu', r.waktu, 'alasan', r.alasan)
      order by r.id) from outlet.stok_terbuang_riwayat r where r.terbuang_id = d.id), '[]'::jsonb)
  );
end $$;

create function outlet.proses_stok_terbuang(dok outlet.stok_terbuang, p_aksi text, p_alasan text default null)
returns void language plpgsql set search_path = '' as $$
declare
  baris outlet.stok_terbuang_baris;
  tersedia numeric;
  pesan text;
  galat jsonb := '[]';
begin
  perform from hrd.outlet where id = dok.outlet_id for share;
  perform from outlet.bahan b join outlet.stok_terbuang_baris l on l.bahan_id = b.id
    where l.terbuang_id = dok.id order by b.id for share of b;
  perform from outlet.stok_saldo s join outlet.stok_terbuang_baris l on l.bahan_id = s.bahan_id
    where l.terbuang_id = dok.id and s.outlet_id = dok.outlet_id order by s.bahan_id for update of s;
  for baris in select * from outlet.stok_terbuang_baris where terbuang_id = dok.id order by urutan loop
    pesan := null;
    if p_aksi <> 'void' then
      if not exists (select from outlet.bahan b join outlet.bahan_outlet bo on bo.bahan_id = b.id
        where b.id = baris.bahan_id and b.status = 'aktif' and b.dihapus_pada is null
          and bo.outlet_id = dok.outlet_id and bo.berlaku) then
        pesan := 'Barang sudah tidak aktif atau tidak berlaku di outlet.';
      elsif coalesce(baris.qty,0) <= 0 then
        pesan := 'Isi jumlah lebih dari nol.';
      elsif baris.alasan is null then
        pesan := 'Isi alasan barang terbuang.';
      else
        tersedia := outlet.stok_tersedia_terbuang(dok.outlet_id,baris.bahan_id,dok.tanggal,dok.nomor,dok.id);
        if tersedia < baris.qty_dasar then
          pesan := format('Stok tidak cukup pada tanggal dokumen atau sesudahnya. Tersedia %s %s, diminta %s %s.',
            replace(trim_scale(tersedia)::text,'.',','),baris.satuan_dasar,replace(trim_scale(baris.qty)::text,'.',','),baris.satuan);
        end if;
      end if;
    end if;
    if pesan is not null then
      galat := galat || jsonb_build_object('bahan_id',baris.bahan_id,'pesan',pesan);
    elsif p_aksi <> 'ajukan' then
      begin
        perform outlet.terapkan_gerakan_stok(dok.outlet_id,baris.bahan_id,dok.tanggal,'Terbuang',dok.nomor,dok.id,
          case when p_aksi = 'void' then baris.qty_dasar else -baris.qty_dasar end,
          'Terbuang',dok.id,p_aksi = 'void',coalesce(p_alasan,baris.catatan));
      exception when raise_exception or check_violation or numeric_value_out_of_range then
        galat := galat || jsonb_build_object('bahan_id',baris.bahan_id,
          'pesan',case when sqlstate = 'P0001' then sqlerrm else 'Jumlah di luar batas pencatatan stok.' end);
      end;
    end if;
  end loop;
  if galat <> '[]' then raise exception using message = 'Periksa barang yang ditandai.', detail = galat::text; end if;
end $$;

create function public.outlet_simpan_terbuang(data jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  cakupan text := outlet.periksa_opname(null,true,false);
  tujuan text := outlet.periksa_opname(data->>'outlet_id',true,true);
  id_dok uuid := (data->>'id')::uuid;
  tgl date := (data->>'tanggal')::date;
  draf boolean := coalesce((data->>'draf')::boolean,false);
  perbaiki boolean := coalesce((data->>'perbaiki')::boolean,false);
  berikut text := case when draf then 'Draf' else 'Menunggu persetujuan' end;
  ulangan outlet.aksi_stok_terbuang;
  dok outlet.stok_terbuang;
  baris record;
  bahan outlet.bahan;
  unit outlet.bahan_satuan;
  dasar text;
  qty numeric;
  qty_dasar numeric;
  dipilih uuid[] := '{}';
  v_bahan_id uuid;
  pesan text;
  galat jsonb := '[]';
  foto_lama jsonb := '[]';
  hasil jsonb;
begin
  ulangan := outlet.ulangi_terbuang(data,'simpan');
  if ulangan.permintaan is not null then return ulangan.hasil; end if;
  if tgl is null or not isfinite(tgl) then raise exception 'Tanggal dokumen wajib diisi.'; end if;
  if jsonb_typeof(data->'baris') is distinct from 'array' then raise exception 'Daftar barang tidak valid.'; end if;
  if not draf and jsonb_array_length(data->'baris') = 0 then raise exception 'Pilih barang dahulu.'; end if;
  if perbaiki and (id_dok is null or not draf) then raise exception 'DOKUMEN_TERKUNCI'; end if;

  if id_dok is not null then
    select * into dok from outlet.stok_terbuang d where d.id = id_dok
      and (cakupan is null or d.outlet_id = cakupan) for update;
    if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
    if dok.outlet_id <> tujuan then raise exception 'Outlet dokumen bernomor tidak bisa diubah.'; end if;
    if dok.revisi is distinct from (data->>'revisi')::integer then raise exception 'Status dokumen berubah. Muat ulang.'; end if;
    if dok.status <> (case when perbaiki then 'Ditolak' else 'Draf' end) then raise exception 'DOKUMEN_TERKUNCI'; end if;
    select coalesce(jsonb_agg(jsonb_build_object(
      'bahan_id', l.bahan_id, 'foto_path', coalesce(o.name, l.foto_path))
      order by l.urutan), '[]'::jsonb)
      into foto_lama
    from outlet.stok_terbuang_baris l
    left join storage.objects o on o.bucket_id='outlet-terbuang-foto'
      and o.name=dok.id||'/'||l.id||'.jpg'
    where l.terbuang_id=dok.id;
  end if;

  perform from hrd.outlet h where h.id = tujuan and (
    id_dok is not null or (not h.ditutup and hrd.outlet_snapshot(h)->>'status' <> 'Tutup')
  ) for share;
  if not found then raise exception 'Outlet tidak tersedia atau sudah Tutup.'; end if;
  if id_dok is null then
    insert into outlet.stok_terbuang(outlet_id,nomor,tanggal,status,catatan)
      values(tujuan,outlet.nomor_terbuang(tujuan,tgl),tgl,berikut,nullif(btrim(data->>'catatan'),''))
      returning * into dok;
  else
    update outlet.stok_terbuang as d set tanggal = tgl, status = berikut, catatan = nullif(btrim(data->>'catatan'),''),
      revisi = d.revisi + 1, diubah_oleh = auth.uid(), diubah_pada = clock_timestamp() where d.id = id_dok returning * into dok;
    delete from outlet.stok_terbuang_baris l where l.terbuang_id = id_dok;
  end if;

  perform from outlet.bahan b where b.id in (select (r->>'bahan_id')::uuid from jsonb_array_elements(data->'baris') r)
    order by b.id for share;
  for baris in select * from jsonb_array_elements(data->'baris') with ordinality loop
    v_bahan_id := (baris.value->>'bahan_id')::uuid;
    pesan := null;
    select b.* into bahan from outlet.bahan b join outlet.bahan_outlet bo on bo.bahan_id = b.id
      where b.id = v_bahan_id and bo.outlet_id = tujuan and bo.berlaku and b.status = 'aktif' and b.dihapus_pada is null;
    if v_bahan_id is null or v_bahan_id = any(dipilih) then
      pesan := 'Pilih setiap barang satu kali.';
    elsif bahan.id is null then
      pesan := 'Barang tidak aktif atau tidak berlaku untuk outlet.';
    else
      select s.satuan into dasar from outlet.bahan_satuan s where s.bahan_id = bahan.id and s.urutan = 1 and s.status = 'aktif';
      select * into unit from outlet.bahan_satuan s where s.bahan_id = bahan.id
        and s.id = (baris.value->>'satuan_id')::uuid and s.status = 'aktif';
      if dasar is null or unit.id is null or unit.konversi_ke_dasar is distinct from (baris.value->>'konversi')::numeric then
        pesan := 'Satuan sudah berubah. Pilih ulang satuan dan periksa jumlahnya.';
      else
        qty := nullif(baris.value->>'qty','')::numeric;
        qty_dasar := qty * unit.konversi_ke_dasar;
        if qty < 0 or qty >= 1e15 or qty <> round(qty,3) or qty_dasar >= 1e15 or qty_dasar <> round(qty_dasar,3) then
          pesan := 'Jumlah tidak sah. Gunakan maksimal tiga desimal.';
        end if;
      end if;
    end if;
    dipilih := array_append(dipilih,v_bahan_id);
    if pesan is not null then
      galat := galat || jsonb_build_object('bahan_id',v_bahan_id,'pesan',pesan);
    else
      insert into outlet.stok_terbuang_baris(terbuang_id,bahan_id,urutan,nama,satuan_id,satuan_dasar,satuan,konversi,qty,qty_dasar,alasan,catatan)
        values(dok.id,bahan.id,baris.ordinality,bahan.nama,unit.id,dasar,unit.satuan,unit.konversi_ke_dasar,
          qty,qty_dasar,nullif(regexp_replace(baris.value->>'alasan','^[[:space:]]+|[[:space:]]+$','','g'),''),
          nullif(btrim(baris.value->>'catatan'),''));
    end if;
  end loop;
  if galat <> '[]' then raise exception using message = 'Periksa barang yang ditandai.', detail = galat::text; end if;
  update outlet.stok_terbuang_baris l set foto_path = coalesce(
    (select o.name from storage.objects o
      where o.bucket_id='outlet-terbuang-foto' and o.name=dok.id||'/'||l.id||'.jpg'),
    (select f.foto_path from jsonb_to_recordset(foto_lama) f(bahan_id uuid, foto_path text)
      where f.bahan_id=l.bahan_id))
  where l.terbuang_id=dok.id;
  if not draf and exists(
    select from outlet.stok_terbuang_baris l
    where l.terbuang_id=dok.id and not exists(
      select from storage.objects o where o.bucket_id='outlet-terbuang-foto' and o.name=l.foto_path)) then
    raise exception using message='FOTO_TERBUANG_WAJIB', detail=(
      select string_agg(l.nama, ', ' order by l.urutan)
      from outlet.stok_terbuang_baris l
      where l.terbuang_id=dok.id and not exists(
        select from storage.objects o where o.bucket_id='outlet-terbuang-foto' and o.name=l.foto_path));
  end if;
  if not draf then perform outlet.proses_stok_terbuang(dok,'ajukan'); end if;
  if id_dok is null or perbaiki or not draf then
    insert into outlet.stok_terbuang_riwayat(terbuang_id,status) values(dok.id,dok.status);
  end if;
  hasil := jsonb_build_object('id',dok.id,'nomor',dok.nomor,'status',dok.status,'revisi',dok.revisi,'outlet_id',dok.outlet_id,
    'baris',coalesce((select jsonb_agg(jsonb_build_object('id',l.id,'bahan_id',l.bahan_id,'foto_path',l.foto_path) order by l.urutan)
      from outlet.stok_terbuang_baris l where l.terbuang_id=dok.id),'[]'::jsonb));
  insert into outlet.aksi_stok_terbuang values(auth.uid(),(data->>'permintaan')::uuid,dok.id,dok.outlet_id,
    jsonb_build_object('aksi','simpan','data',data),hasil);
  return hasil;
end $$;

create function public.outlet_aksi_terbuang(data jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  cakupan text := outlet.periksa_opname(null,true,false);
  tindakan text := data->>'aksi';
  alasan text := nullif(regexp_replace(data->>'alasan','^[[:space:]]+|[[:space:]]+$','','g'),'');
  dok outlet.stok_terbuang;
  ulangan outlet.aksi_stok_terbuang;
  berikut text;
  hasil jsonb;
begin
  if tindakan is null or tindakan not in ('setujui','tolak','hapus','void') then raise exception 'Aksi tidak valid.'; end if;
  if tindakan in ('setujui','tolak','void') and public.peran_saya() not in ('owner','manager','purchasing') then
    raise exception using errcode = '42501', message = 'AKSES_DITOLAK';
  end if;
  ulangan := outlet.ulangi_terbuang(data,'aksi');
  if ulangan.permintaan is not null then return ulangan.hasil; end if;

  select * into dok from outlet.stok_terbuang d where d.id = (data->>'id')::uuid
    and (cakupan is null or d.outlet_id = cakupan) for update;
  if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  if dok.revisi is distinct from (data->>'revisi')::integer then raise exception 'Status dokumen berubah. Muat ulang.'; end if;
  if tindakan = 'hapus' then
    if dok.status <> 'Draf' then raise exception 'DOKUMEN_TERKUNCI'; end if;
    if exists(select from outlet.stok_terbuang_riwayat r where r.terbuang_id = dok.id and r.status = 'Ditolak') then
      raise exception 'Draf pernah ditolak. Riwayat penolakan harus disimpan.';
    end if;
    delete from outlet.stok_terbuang where id = dok.id;
  else
    if tindakan = 'void' then
      if dok.status <> 'Disetujui' then raise exception 'VOID_HANYA_FINAL'; end if;
      if alasan is null then raise exception 'Alasan Void wajib diisi.'; end if;
      berikut := 'Void';
    else
      if dok.status <> 'Menunggu persetujuan' then raise exception 'Status dokumen berubah. Muat ulang.'; end if;
      berikut := case when tindakan = 'setujui' then 'Disetujui' else 'Ditolak' end;
      if tindakan = 'tolak' and alasan is null then raise exception 'Isi alasan penolakan.'; end if;
    end if;
    if tindakan in ('setujui','void') then
      perform outlet.proses_stok_terbuang(dok,tindakan,case when tindakan = 'void' then alasan end);
    end if;
    update outlet.stok_terbuang as d set status = berikut, revisi = d.revisi + 1,
      diubah_oleh = auth.uid(), diubah_pada = clock_timestamp(),
      disetujui_oleh = case when tindakan = 'setujui' then auth.uid() else d.disetujui_oleh end,
      disetujui_pada = case when tindakan = 'setujui' then clock_timestamp() else d.disetujui_pada end,
      void_oleh = case when tindakan = 'void' then auth.uid() end,
      void_pada = case when tindakan = 'void' then clock_timestamp() end,
      alasan_void = case when tindakan = 'void' then alasan end
    where d.id = dok.id returning * into dok;
    insert into outlet.stok_terbuang_riwayat(terbuang_id,status,alasan)
      values(dok.id,dok.status,case when tindakan <> 'setujui' then alasan end);
  end if;
  hasil := jsonb_build_object('id',dok.id,'nomor',dok.nomor,'status',dok.status,'revisi',dok.revisi,'outlet_id',dok.outlet_id);
  insert into outlet.aksi_stok_terbuang values(auth.uid(),(data->>'permintaan')::uuid,dok.id,dok.outlet_id,
    jsonb_build_object('aksi','aksi','data',data),hasil);
  return hasil;
end $$;

revoke all on function outlet.nomor_terbuang(text,date), outlet.ulangi_terbuang(jsonb,text),
  outlet.stok_tersedia_terbuang(text,uuid,date,text,uuid), outlet.proses_stok_terbuang(outlet.stok_terbuang,text,text)
  from public, anon, authenticated;

create function public.outlet_izin_foto_terbuang(p_nama text,p_unggah boolean) returns boolean
language plpgsql security definer set search_path='' as $$
declare
  dokumen uuid;
  baris uuid;
  tujuan text;
  status text;
begin
  if p_nama is null or p_nama !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.]jpg$' then
    return false;
  end if;
  dokumen := split_part(p_nama,'/',1)::uuid;
  baris := split_part(split_part(p_nama,'/',2),'.',1)::uuid;
  select d.outlet_id, d.status into tujuan, status from outlet.stok_terbuang d where d.id=dokumen;
  if tujuan is null then
    if p_unggah then return false; end if;
    select a.outlet_id into tujuan
    from outlet.aksi_stok_terbuang a
    where a.terbuang_id=dokumen and a.muatan->>'aksi'='aksi' and a.muatan->'data'->>'aksi'='hapus'
    limit 1;
    if tujuan is null then return false; end if;
    perform outlet.periksa_opname(tujuan,true,true);
    return true;
  end if;
  perform outlet.periksa_opname(tujuan,p_unggah,true);
  if p_unggah then
    return status='Draf' and exists(
      select from outlet.stok_terbuang_baris l where l.terbuang_id=dokumen and l.id=baris
    );
  end if;
  if exists(
    select from outlet.stok_terbuang_baris l
    where l.terbuang_id=dokumen and (l.foto_path=p_nama or (status='Draf' and l.id=baris))
  ) then
    return true;
  end if;
  if status='Draf' then
    perform outlet.periksa_opname(tujuan,true,true);
    return true;
  end if;
  return false;
exception when others then return false;
end $$;

create function public.outlet_izin_hapus_foto_terbuang(p_nama text) returns boolean
language plpgsql security definer set search_path='' as $$
declare
  dokumen uuid;
  baris uuid;
  tujuan text;
  status text;
begin
  if p_nama is null or p_nama !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.]jpg$' then
    return false;
  end if;
  dokumen := split_part(p_nama,'/',1)::uuid;
  baris := split_part(split_part(p_nama,'/',2),'.',1)::uuid;
  if exists(select from outlet.stok_terbuang_baris l where l.terbuang_id=dokumen and (l.foto_path=p_nama or l.id=baris)) then
    return false;
  end if;
  select d.outlet_id, d.status into tujuan, status from outlet.stok_terbuang d where d.id=dokumen;
  if tujuan is null then
    select a.outlet_id into tujuan
    from outlet.aksi_stok_terbuang a
    where a.terbuang_id=dokumen and a.muatan->>'aksi'='aksi' and a.muatan->'data'->>'aksi'='hapus'
    limit 1;
    if tujuan is null then return false; end if;
  elsif status<>'Draf' then
    return false;
  end if;
  perform outlet.periksa_opname(tujuan,true,true);
  return true;
exception when others then return false;
end $$;

revoke all on function public.outlet_izin_foto_terbuang(text,boolean) from public,anon,authenticated;
revoke all on function public.outlet_izin_hapus_foto_terbuang(text) from public,anon,authenticated;
grant execute on function public.outlet_izin_foto_terbuang(text,boolean) to authenticated;
grant execute on function public.outlet_izin_hapus_foto_terbuang(text) to authenticated;

create policy outlet_terbuang_foto_baca on storage.objects for select to authenticated
using(bucket_id='outlet-terbuang-foto' and public.outlet_izin_foto_terbuang(name,false));
create policy outlet_terbuang_foto_unggah on storage.objects for insert to authenticated
with check(bucket_id='outlet-terbuang-foto' and public.outlet_izin_foto_terbuang(name,true));
create policy outlet_terbuang_foto_ganti on storage.objects for update to authenticated
using(bucket_id='outlet-terbuang-foto' and public.outlet_izin_foto_terbuang(name,true))
with check(bucket_id='outlet-terbuang-foto' and public.outlet_izin_foto_terbuang(name,true));
create policy outlet_terbuang_foto_hapus on storage.objects for delete to authenticated
using(bucket_id='outlet-terbuang-foto' and public.outlet_izin_hapus_foto_terbuang(name));
revoke all on function public.outlet_opsi_terbuang(jsonb), public.outlet_daftar_terbuang(jsonb),
  public.outlet_detail_terbuang(jsonb), public.outlet_simpan_terbuang(jsonb),
  public.outlet_aksi_terbuang(jsonb)
  from public, anon, authenticated;
grant execute on function public.outlet_opsi_terbuang(jsonb), public.outlet_daftar_terbuang(jsonb),
  public.outlet_detail_terbuang(jsonb), public.outlet_simpan_terbuang(jsonb),
  public.outlet_aksi_terbuang(jsonb)
  to authenticated;

-- Draf Terbuang menahan hapus Bahan, dan seluruh riwayat menahan hapus Outlet.
create or replace function public.outlet_hapus_bahan(data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := nullif(btrim(coalesce(data->>'id', '')), '')::uuid;
  v_daftar jsonb; v_dasar text; v_pakai_resep text;
begin
  perform outlet.periksa_tulis_bahan(true);
  perform pg_advisory_xact_lock(hashtext('outlet.produk'));
  perform pg_advisory_xact_lock(hashtext('outlet.bahan_simpan'));
  if v_id is null then raise exception 'TIDAK_DITEMUKAN'; end if;
  perform 1 from outlet.bahan where id = v_id and dihapus_pada is null for update;
  if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  select u.satuan into v_dasar from outlet.bahan_satuan u where u.bahan_id = v_id and u.urutan = 1;
  select jsonb_agg(jsonb_build_object('jenis','Saldo','id',s.outlet_id,'nomor',s.saldo::text,
    'label',s.outlet_id || ' ' || o.nama,'satuan',coalesce(v_dasar,'')) order by s.outlet_id)
    into v_daftar from outlet.stok_saldo s join hrd.outlet o on o.id = s.outlet_id
    where s.bahan_id = v_id and s.saldo <> 0;
  v_pakai_resep := outlet.bahan_dipakai_resep(v_id);
  if v_pakai_resep is not null then
    v_daftar := coalesce(v_daftar,'[]') || jsonb_build_array(jsonb_build_object('jenis','Resep','id',v_id::text,'nomor','','label',v_pakai_resep));
  end if;
  v_daftar := coalesce(v_daftar,'[]') || coalesce((select jsonb_agg(jsonb_build_object('jenis','PO Outlet','id',p.id,'nomor',p.nomor) order by p.nomor)
    from outlet.purchase_order p join outlet.purchase_order_baris l on l.po_id=p.id where p.status='Draf' and l.bahan_id=v_id),'[]');
  v_daftar := v_daftar || coalesce((select jsonb_agg(jsonb_build_object('jenis','Stok Opname','id',o.id,'nomor',o.nomor) order by o.nomor)
    from outlet.stok_opname o join outlet.stok_opname_baris l on l.opname_id=o.id where o.status='Draf' and l.bahan_id=v_id),'[]');
  v_daftar := v_daftar || coalesce((select jsonb_agg(jsonb_build_object('jenis','Stok Terbuang','id',t.id,'nomor',t.nomor) order by t.nomor)
    from outlet.stok_terbuang t join outlet.stok_terbuang_baris l on l.terbuang_id=t.id
    where t.status='Draf' and l.bahan_id=v_id),'[]');
  if jsonb_array_length(v_daftar)>0 then raise exception using message='MASIH_DIPAKAI', detail=v_daftar::text; end if;
  update outlet.bahan set dihapus_pada=now(),tautan_ck_jenis=null,tautan_ck_item_id=null,
    diubah_oleh=auth.uid(),diubah_pada=now() where id=v_id;
end $$;

create or replace function hrd.outlet_dipakai(p_outlet text) returns boolean
language sql stable set search_path = '' as $$
  select exists(select 1 from hrd.karyawan where outlet_id=p_outlet)
    or exists(select 1 from hrd.pengajuan_data where outlet_id=p_outlet)
    or exists(select 1 from hrd.pengajuan where outlet_id=p_outlet)
    or exists(select 1 from hrd.kerusakan where outlet_id=p_outlet)
    or exists(select 1 from hrd.absen_kejadian where outlet_id=p_outlet)
    or exists(select 1 from hrd.jam_kerja_outlet where outlet_id=p_outlet)
    or exists(select 1 from hrd.wallet_outlet where outlet_id=p_outlet)
    or exists(select 1 from hrd.log_checkpoint where outlet_id=p_outlet)
    or exists(select 1 from hrd.ambil_barang where outlet_id=p_outlet)
    or exists(select 1 from hrd.titipan where asal_id=p_outlet)
    or exists(select 1 from hrd.freelance where outlet_daftar_id=p_outlet)
    or exists(select 1 from hrd.freelance_shift where outlet_id=p_outlet)
    or exists(select 1 from hrd.jadwal_omzet where outlet_id=p_outlet)
    or exists(select 1 from hrd.jadwal_outlet_versi where outlet_id=p_outlet)
    or exists(select 1 from hrd.berkah_outlet where outlet_id=p_outlet)
    or exists(select 1 from hrd.berkah_hasil where outlet_id=p_outlet)
    or exists(select 1 from hrd.p55_pembagian where outlet_id=p_outlet)
    or exists(select 1 from hrd.p57_transfer where outlet_id=p_outlet)
    or exists(select 1 from ck.pembeli where outlet_id=p_outlet)
    or exists(select 1 from hrd.rute_param where p_outlet=any(outlet))
    or exists(select 1 from hrd.rute_pengecualian where p_outlet=any(outlet))
    or exists(select 1 from outlet.stok_saldo where outlet_id=p_outlet and saldo<>0)
    or exists(select 1 from outlet.kartu_stok where outlet_id=p_outlet)
    or exists(select 1 from outlet.purchase_order where outlet_id=p_outlet)
    or exists(select 1 from outlet.stok_opname where outlet_id=p_outlet)
    or exists(select 1 from outlet.stok_terbuang where outlet_id=p_outlet)
$$;
