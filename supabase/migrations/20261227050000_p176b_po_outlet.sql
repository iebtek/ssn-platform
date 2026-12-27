-- P176-B · dokumen pesanan Outlet dan riwayatnya.
create table outlet.purchase_order (
  id uuid primary key default gen_random_uuid(),
  outlet_id text not null references hrd.outlet(id) on delete restrict check (outlet_id not in ('00','HO')),
  nomor text not null unique,
  tanggal date not null,
  sumber text not null check (sumber in ('CK','supplier_luar')),
  supplier_id uuid references ck.supplier(id) on delete restrict,
  supplier_nama text not null,
  status text not null check (status in ('Draf','Menunggu','Diproses','Diterima','Void')),
  catatan text not null default '',
  total numeric not null default 0,
  pengambilan jsonb,
  revisi integer not null default 1,
  dibuat_oleh uuid references auth.users(id) on delete set null default auth.uid(),
  dibuat_pada timestamptz not null default statement_timestamp(),
  diubah_oleh uuid references auth.users(id) on delete set null,
  diubah_pada timestamptz,
  final_oleh uuid references auth.users(id) on delete set null,
  final_pada timestamptz,
  void_oleh uuid references auth.users(id) on delete set null,
  void_pada timestamptz,
  alasan_void text,
  check ((sumber = 'supplier_luar') = (supplier_id is not null)),
  check (sumber = 'supplier_luar' or pengambilan is null)
);
create index purchase_order_outlet_tanggal on outlet.purchase_order (outlet_id, tanggal desc, nomor desc);
create index purchase_order_supplier_draf on outlet.purchase_order (supplier_id) where status='Draf';

create table outlet.purchase_order_baris (
  id uuid primary key default gen_random_uuid(),
  po_id uuid not null references outlet.purchase_order(id) on delete cascade,
  bahan_id uuid not null references outlet.bahan(id) on delete restrict,
  urutan integer not null,
  nama text not null,
  satuan text not null,
  konversi numeric not null,
  qty numeric,
  qty_dasar numeric,
  harga_satuan numeric,
  subtotal numeric,
  alasan_harga text,
  unique (po_id,bahan_id)
);
create index purchase_order_baris_bahan on outlet.purchase_order_baris (bahan_id);

create table outlet.purchase_order_riwayat (
  id bigint generated always as identity primary key,
  po_id uuid not null references outlet.purchase_order(id) on delete cascade,
  status text not null,
  pelaku uuid references auth.users(id) on delete set null default auth.uid(),
  waktu timestamptz not null default statement_timestamp(),
  alasan text
);
create index purchase_order_riwayat_po on outlet.purchase_order_riwayat (po_id,id);

create table outlet.nomor_purchase_order (
  outlet_id text not null,
  bulan date not null,
  urut integer not null,
  primary key (outlet_id,bulan)
);

create table outlet.simpan_purchase_order (
  pelaku uuid not null references auth.users(id) on delete cascade,
  permintaan uuid not null,
  po_id uuid not null references outlet.purchase_order(id) on delete cascade,
  hasil jsonb not null,
  primary key (pelaku,permintaan)
);

alter table outlet.purchase_order enable row level security;
alter table outlet.purchase_order_baris enable row level security;
alter table outlet.purchase_order_riwayat enable row level security;
alter table outlet.nomor_purchase_order enable row level security;
alter table outlet.simpan_purchase_order enable row level security;
revoke all on outlet.purchase_order, outlet.purchase_order_baris, outlet.purchase_order_riwayat,
  outlet.nomor_purchase_order, outlet.simpan_purchase_order from public, anon, authenticated;

create function outlet.nomor_po(tujuan text, tanggal date) returns text
language plpgsql set search_path='' as $$
declare
  bulan_dokumen date := date_trunc('month',tanggal::timestamp)::date;
  urut_baru integer;
begin
  insert into outlet.nomor_purchase_order as n(outlet_id,bulan,urut)
  values(tujuan,bulan_dokumen,1)
  on conflict (outlet_id,bulan) do update set urut=n.urut+1
  returning urut into urut_baru;
  return 'PO-'||tujuan||'-'||to_char(bulan_dokumen,'YYMM')||'-'||lpad(urut_baru::text,greatest(3,length(urut_baru::text)),'0');
end $$;

-- Satu aturan harga dipakai pada pemilih dan penyimpanan.
create function outlet.harga_po_ck(b outlet.bahan, faktor numeric)
returns table (harga numeric, alasan text)
language sql stable set search_path='' as $$
  select case when u.id is not null then ck.harga_po_faktur(h.harga_jual,u.konversi_ke_dasar,faktor) end,
    case
      when b.tautan_ck_item_id is null then 'Belum ditautkan ke Harga Produk CK.'
      when h.item_id is null or h.harga_jual is null then 'Harga Produk CK belum tersedia.'
      when u.id is null then 'Satuan Harga Produk CK belum aktif di bahan Outlet.'
    end
  from (values (1)) awal
  left join public.ck_harga_produk h
    on (h.jenis_item,h.item_id)=(b.tautan_ck_jenis,b.tautan_ck_item_id)
  left join outlet.bahan_satuan u on u.bahan_id=b.id and u.status='aktif'
    and lower(btrim(u.satuan))=lower(btrim(h.satuan))
$$;

create function public.outlet_opsi_po(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform outlet.periksa_baca_bahan();
  return jsonb_build_object(
    'supplier', (
      select jsonb_agg(to_jsonb(s) order by (s.id='CK') desc,s.nama,s.id)
      from (
        select id::text,nama::text,status::text from public.ck_supplier
        union all select 'CK','Central Kitchen','aktif'
      ) s
    ),
    'bahan', coalesce((
      select jsonb_agg(jsonb_build_object('id',b.id,'nama',b.nama,'sku',b.sku,'satuan',u.satuan)
        order by b.nama,b.id)
      from outlet.bahan_outlet bo
      join outlet.bahan b on b.id=bo.bahan_id
      cross join lateral (
        select jsonb_agg(jsonb_build_object('id',s.id,'nama',s.satuan,'sku',s.sku,'faktor',s.konversi_ke_dasar,
          'harga_luar',s.harga_beli,'harga_ck',h.harga,'alasan_harga',h.alasan) order by s.urutan) satuan
        from outlet.bahan_satuan s cross join lateral outlet.harga_po_ck(b,s.konversi_ke_dasar) h
        where s.bahan_id=b.id and s.status='aktif'
      ) u
      where bo.outlet_id=data->>'outlet_id' and bo.berlaku and b.status='aktif' and b.dihapus_pada is null
        and u.satuan is not null
    ), '[]'::jsonb)
  );
end $$;

create function public.outlet_daftar_po(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  hasil jsonb;
  cari text := lower(btrim(coalesce(data->>'cari','')));
  ukuran integer := least(greatest(coalesce((data->>'ukuran')::integer,10),1),100);
  halaman integer := greatest(coalesce((data->>'halaman')::integer,1),1);
begin
  perform outlet.periksa_baca_bahan();
  with cocok as materialized (
    select p.id,p.nomor,p.tanggal,p.outlet_id,o.nama outlet_nama,p.sumber,p.supplier_id,p.supplier_nama,
      p.status,p.total
    from outlet.purchase_order p join hrd.outlet o on o.id=p.outlet_id
    where (coalesce(data->>'outlet_id','semua')='semua' or p.outlet_id=data->>'outlet_id')
      and (data->>'awal' is null or p.tanggal>=(data->>'awal')::date)
      and (data->>'akhir' is null or p.tanggal<=(data->>'akhir')::date)
      and (coalesce(jsonb_array_length(data->'supplier'),0)=0 or (data->'supplier') ? coalesce(p.supplier_id::text,'CK'))
      and (cari='' or strpos(lower(p.nomor),cari)>0 or strpos(lower(p.supplier_nama),cari)>0 or exists(
        select from outlet.purchase_order_baris b where b.po_id=p.id and strpos(lower(b.nama),cari)>0))
  ), disaring as materialized (
    select * from cocok where coalesce(jsonb_array_length(data->'status'),0)=0 or (data->'status') ? status
  ), jumlah as (
    select count(*)::integer total from disaring
  ), halaman_po as (
    select p.* from disaring p order by tanggal desc,nomor desc limit ukuran
      offset ((least(halaman,greatest(1,(select ceil(total::numeric/ukuran)::integer from jumlah)))-1)::bigint*ukuran)
  )
  select jsonb_build_object(
    'total', (select total from jumlah),
    'status', (select coalesce(jsonb_object_agg(status,jumlah),'{}') from
      (select status,count(*) jumlah from cocok group by status) s),
    'daftar', coalesce(jsonb_agg(to_jsonb(p)||to_jsonb(b) order by p.tanggal desc,p.nomor desc),'[]')
  ) into hasil
  from halaman_po p cross join lateral (
    select coalesce(array_agg(l.nama order by l.urutan),array[]::text[]) barang,count(*)::integer total_barang
    from outlet.purchase_order_baris l where l.po_id=p.id
  ) b;
  return hasil;
end $$;

create function public.outlet_detail_po(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  hasil jsonb;
begin
  perform outlet.periksa_baca_bahan();
  select to_jsonb(p)||jsonb_build_object(
    'outlet_nama',o.nama,'pencatat',hrd.nama_akun(p.dibuat_oleh),
    'boleh_atur',coalesce(public.peran_saya()='owner' or
      (public.peran_saya()='purchasing' and p.dibuat_oleh=auth.uid()),false),
    'baris',coalesce((select jsonb_agg(to_jsonb(b) order by b.urutan)
      from outlet.purchase_order_baris b where b.po_id=p.id),'[]'),
    'riwayat',coalesce((select jsonb_agg(jsonb_build_object('status',r.status,'waktu',r.waktu,
      'pelaku',hrd.nama_akun(r.pelaku),'alasan',r.alasan) order by r.id)
      from outlet.purchase_order_riwayat r where r.po_id=p.id),'[]')
  ) - 'dibuat_oleh' - 'diubah_oleh' - 'final_oleh' - 'void_oleh'
  into hasil
  from outlet.purchase_order p join hrd.outlet o on o.id=p.outlet_id
  where p.id=(data->>'id')::uuid;
  if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  return hasil;
end $$;

create function public.outlet_izin_kirim_po(data jsonb) returns text
language plpgsql stable security definer set search_path='' as $$
declare nomor_tujuan text;
begin
  perform outlet.periksa_baca_bahan();
  select s.telepon into nomor_tujuan
  from outlet.purchase_order p join ck.supplier s on s.id=p.supplier_id
  where p.id=(data->>'id')::uuid and p.sumber='supplier_luar' and p.status in ('Menunggu','Diproses','Diterima');
  if not found then raise exception 'Kirim WhatsApp hanya untuk PO final pemasok luar.'; end if;
  if nullif(btrim(nomor_tujuan),'') is null then raise exception 'Supplier belum memiliki nomor WhatsApp.'; end if;
  return nomor_tujuan;
end $$;

-- Simpan memakai kunci permintaan yang sama saat respons hilang; revisi mengunci perubahan yang berbeda.
alter table outlet.simpan_purchase_order drop constraint simpan_purchase_order_po_id_fkey;
create function public.outlet_simpan_po(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  p outlet.purchase_order;
  master outlet.bahan;
  unit outlet.bahan_satuan;
  hasil jsonb;
  id_po uuid := (data->>'id')::uuid;
  permintaan_baru uuid := (data->>'permintaan')::uuid;
  tujuan text := nullif(btrim(data->>'outlet_id'),'');
  tanggal_dok date := (data->>'tanggal')::date;
  sumber_dok text := data->>'sumber';
  pemasok uuid := (data->>'supplier_id')::uuid;
  pemasok_nama text := 'Central Kitchen';
  final boolean := coalesce((data->>'final')::boolean,false);
  status_baru text := case when final then 'Menunggu' else 'Draf' end;
  isian_baris jsonb := data->'baris';
  r record;
  bahan uuid;
  dipilih uuid[] := '{}';
  qty numeric;
  dasar numeric;
  harga numeric;
  alasan text;
  sub numeric;
  total_baru numeric := 0;
  rencana jsonb;
begin
  perform outlet.periksa_tulis_bahan();
  if permintaan_baru is null then raise exception 'Permintaan simpan tidak valid.'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text||':'||permintaan_baru::text,176));
  select s.hasil into hasil from outlet.simpan_purchase_order s
    where s.pelaku=auth.uid() and s.permintaan=permintaan_baru;
  if found then return hasil; end if;

  if id_po is not null then
    select * into p from outlet.purchase_order where id=id_po for update;
    if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
    if p.status<>'Draf' then raise exception 'DOKUMEN_TERKUNCI'; end if;
    if p.revisi is distinct from (data->>'revisi')::integer then
      raise exception 'PO sudah berubah. Muat ulang detail.';
    end if;
    if tujuan is distinct from p.outlet_id then raise exception 'Outlet tujuan PO bernomor tidak bisa diubah.'; end if;
  end if;
  if tujuan is null then raise exception 'Pilih outlet tujuan.'; end if;
  perform from hrd.outlet o where o.id=tujuan and o.id not in ('00','HO')
    and ((id_po is not null and not final) or (not o.ditutup and hrd.outlet_snapshot(o)->>'status'<>'Tutup'))
    for share;
  if not found then raise exception 'Outlet tujuan tidak tersedia atau sudah Tutup.'; end if;
  if tanggal_dok is null or not isfinite(tanggal_dok) then raise exception 'Tanggal dokumen wajib diisi.'; end if;
  if sumber_dok='supplier_luar' and pemasok is not null then
    select s.nama into pemasok_nama from ck.supplier s
      where s.id=pemasok and s.status='aktif' and s.dihapus_pada is null for share;
    if not found then raise exception 'Supplier tidak aktif atau sudah dihapus.'; end if;
  elsif sumber_dok is distinct from 'CK' or pemasok is not null then
    raise exception 'Pilih supplier yang sah.';
  end if;
  if jsonb_typeof(isian_baris) is distinct from 'array' then raise exception 'Daftar barang tidak valid.'; end if;
  if final and jsonb_array_length(isian_baris)=0 then raise exception 'Final perlu minimal satu barang.'; end if;
  rencana:=p.pengambilan;
  if data ? 'pengambilan' then
    if not (public.peran_saya()='owner' or
      (public.peran_saya()='purchasing' and (id_po is null or p.dibuat_oleh=auth.uid()))) then
      raise exception using errcode='42501', message='AKSES_DITOLAK';
    end if;
    rencana:=nullif(data->'pengambilan','null'::jsonb);
    if rencana is not null and (sumber_dok='CK' or jsonb_typeof(rencana)<>'object') then
      raise exception 'Pengambilan hanya tersedia untuk pemasok luar.';
    end if;
  end if;
  if sumber_dok='CK' then rencana:=null; end if;

  if id_po is null then
    insert into outlet.purchase_order(outlet_id,nomor,tanggal,sumber,supplier_id,supplier_nama,status)
    values(tujuan,outlet.nomor_po(tujuan,tanggal_dok),tanggal_dok,sumber_dok,pemasok,pemasok_nama,status_baru)
    returning * into p;
  end if;

  -- Urutan kunci master konsisten meski pengguna mengurutkan barang berbeda.
  perform from outlet.bahan m where m.id in (
    select (v->>'bahan_id')::uuid from jsonb_array_elements(isian_baris) v
  ) order by m.id for share;
  for r in select * from jsonb_array_elements(isian_baris) with ordinality loop
    bahan:=(r.value->>'bahan_id')::uuid;
    if bahan=any(dipilih) then raise exception 'Barang yang sama hanya boleh satu baris.'; end if;
    select m.* into master from outlet.bahan m
      join outlet.bahan_outlet bo on bo.bahan_id=m.id and bo.outlet_id=tujuan
      where m.id=bahan and m.status='aktif' and m.dihapus_pada is null and bo.berlaku;
    if not found then raise exception 'Barang tidak aktif atau tidak berlaku untuk outlet tujuan.'; end if;
    select s.* into unit from outlet.bahan_satuan s
      where s.bahan_id=bahan and s.id=(r.value->>'satuan_id')::uuid and s.status='aktif';
    if not found then raise exception 'Satuan tidak aktif atau tidak sah untuk %.',master.nama; end if;
    qty:=(r.value->>'qty')::numeric;
    dasar:=qty*unit.konversi_ke_dasar;
    if qty<0 or qty>=1e15 or qty<>round(qty,3) or dasar>=1e15 or dasar<>round(dasar,3) then
      raise exception 'Jumlah % tidak sah. Gunakan maksimal tiga desimal.',master.nama;
    end if;
    if final and coalesce(qty,0)<=0 then raise exception 'Jumlah % wajib lebih besar dari nol.',master.nama; end if;
    alasan:=null;
    if sumber_dok='CK' then
      select h.harga,h.alasan into harga,alasan from outlet.harga_po_ck(master,unit.konversi_ke_dasar) h;
    else
      harga:=(r.value->>'harga_satuan')::numeric;
    end if;
    if harga<0 or harga>='Infinity'::numeric or (sumber_dok='supplier_luar' and harga<>round(harga,3)) then
      raise exception 'Harga % tidak sah.',master.nama;
    end if;
    if final and harga is null then raise exception '% · %',master.nama,coalesce(alasan,'Harga wajib diisi.'); end if;
    sub:=ck.subtotal(qty,harga);
    total_baru:=total_baru+coalesce(sub,0);
    insert into outlet.purchase_order_baris(po_id,bahan_id,urutan,nama,satuan,konversi,qty,qty_dasar,harga_satuan,subtotal,alasan_harga)
    values(p.id,bahan,r.ordinality,master.nama,unit.satuan,unit.konversi_ke_dasar,qty,dasar,harga,sub,alasan)
    on conflict (po_id,bahan_id) do update set urutan=excluded.urutan,nama=excluded.nama,satuan=excluded.satuan,
      konversi=excluded.konversi,qty=excluded.qty,qty_dasar=excluded.qty_dasar,harga_satuan=excluded.harga_satuan,
      subtotal=excluded.subtotal,alasan_harga=excluded.alasan_harga;
    dipilih:=array_append(dipilih,bahan);
  end loop;
  delete from outlet.purchase_order_baris b where b.po_id=p.id and not (b.bahan_id=any(dipilih));

  update outlet.purchase_order d set
    tanggal=tanggal_dok,sumber=sumber_dok,supplier_id=pemasok,supplier_nama=pemasok_nama,
    status=status_baru,catatan=btrim(coalesce(data->>'catatan','')),total=total_baru,pengambilan=rencana,
    revisi=case when id_po is null then 1 else d.revisi+1 end,
    diubah_oleh=case when id_po is not null then auth.uid() end,
    diubah_pada=case when id_po is not null then statement_timestamp() end,
    final_oleh=case when final then auth.uid() end,
    final_pada=case when final then statement_timestamp() end
  where d.id=p.id returning * into p;
  if id_po is null or final then insert into outlet.purchase_order_riwayat(po_id,status) values(p.id,p.status); end if;
  hasil:=jsonb_build_object('id',p.id,'nomor',p.nomor,'status',p.status,'revisi',p.revisi);
  insert into outlet.simpan_purchase_order(pelaku,permintaan,po_id,hasil)
  values(auth.uid(),permintaan_baru,p.id,hasil);
  return hasil;
end $$;

create function public.outlet_hapus_po(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare p outlet.purchase_order;
begin
  perform outlet.periksa_tulis_bahan();
  select * into p from outlet.purchase_order where id=(data->>'id')::uuid for update;
  if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  if p.status<>'Draf' then raise exception 'DOKUMEN_TERKUNCI'; end if;
  if p.revisi is distinct from (data->>'revisi')::integer then raise exception 'PO sudah berubah. Muat ulang detail.'; end if;
  delete from outlet.purchase_order where id=p.id;
end $$;

create function public.outlet_void_po(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  p outlet.purchase_order;
  alasan text := nullif(btrim(data->>'alasan'),'');
begin
  perform outlet.periksa_tulis_bahan();
  select * into p from outlet.purchase_order where id=(data->>'id')::uuid for update;
  if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  if p.status not in ('Menunggu','Diproses','Diterima') then raise exception 'DOKUMEN_TERKUNCI'; end if;
  if p.revisi is distinct from (data->>'revisi')::integer then raise exception 'PO sudah berubah. Muat ulang detail.'; end if;
  if alasan is null then raise exception 'Isi alasan Void.'; end if;
  update outlet.purchase_order set status='Void',alasan_void=alasan,void_oleh=auth.uid(),
    void_pada=statement_timestamp(),revisi=revisi+1 where id=p.id;
  insert into outlet.purchase_order_riwayat(po_id,status,alasan) values(p.id,'Void',alasan);
end $$;

revoke all on function public.outlet_opsi_po(jsonb), public.outlet_daftar_po(jsonb), public.outlet_detail_po(jsonb),
  public.outlet_izin_kirim_po(jsonb), public.outlet_simpan_po(jsonb), public.outlet_hapus_po(jsonb),
  public.outlet_void_po(jsonb) from public, anon, authenticated, service_role;
grant execute on function public.outlet_opsi_po(jsonb), public.outlet_daftar_po(jsonb), public.outlet_detail_po(jsonb),
  public.outlet_izin_kirim_po(jsonb), public.outlet_simpan_po(jsonb), public.outlet_hapus_po(jsonb),
  public.outlet_void_po(jsonb) to authenticated;

-- Penahan hapus memakai kunci baris master yang juga diambil saat simpan PO.
create or replace function public.ck_hapus_supplier(data jsonb) returns void language plpgsql security definer set search_path='' as $$
declare k uuid; daftar jsonb;
begin
 perform ck.periksa_akses(true); k:=(data->>'id')::uuid;
 perform 1 from ck.supplier where id=k and dihapus_pada is null for update;
 if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
 select jsonb_agg(to_jsonb(x)) into daftar from (
 select 'PO' jenis,id,nomor from ck.purchase_order where supplier_id=k and status='Draf'
 union all select 'FP',id,nomor from ck.faktur where supplier_id=k and status='Draf'
 union all select 'PO Outlet',id,nomor from outlet.purchase_order where supplier_id=k and status='Draf') x;
 if daftar is not null then raise exception using message='MASIH_DIPAKAI',detail=daftar::text; end if;
 update ck.supplier set dihapus_pada=now() where id=k;
end $$;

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
$$;

-- Bentuk ID lama tetap sama. PO Outlet juga memakai ID dokumen pada tugasnya.
alter table hrd.ambil_barang
  add column po_outlet_id uuid unique references outlet.purchase_order(id),
  drop constraint ambil_satu_sumber,
  add constraint ambil_satu_sumber check (num_nonnulls(po_id,po_outlet_id,faktur_id,titipan_id,nota_id)=1);

alter table hrd.ambil_barang
  drop constraint ambil_barang_mode_jadwal_po,
  add constraint ambil_barang_mode_jadwal_po check (
    mode_jadwal is null or (num_nonnulls(po_id,po_outlet_id)=1 and mode_jadwal in ('manual','otomatis'))
  );

create or replace function hrd.isi_id_ambil() returns trigger
language plpgsql set search_path='' as $$
begin
  new.id:=coalesce(new.po_id,new.po_outlet_id,new.faktur_id,new.titipan_id,new.nota_id);
  return new;
end $$;
drop trigger isi_id_ambil on hrd.ambil_barang;
create trigger isi_id_ambil before insert or update of po_id,po_outlet_id,faktur_id,titipan_id,nota_id on hrd.ambil_barang
for each row execute function hrd.isi_id_ambil();

create function hrd.ambil_dari_po(a hrd.ambil_barang) returns boolean
language sql immutable set search_path='' as $$
  select a.po_id is not null or a.po_outlet_id is not null
$$;

create or replace view hrd.dokumen_ambil as
select f.id, f.nomor::text, f.supplier_id, f.status, f.dibuat_oleh, false as dari_po,
  'Supplier'::text as jenis, null::text as asal, '/central-kitchen/faktur-pembelian/'::text as rute
from ck.faktur f
union all
select p.id, p.nomor::text, p.supplier_id,
  case when p.status in ('Draf','Void') then p.status else 'Diterima' end, p.dibuat_oleh, true, 'Supplier', null,
  '/central-kitchen/purchase-order/'
from ck.purchase_order p
union all
select t.id, t.nomor, null, case when t.dibatalkan_pada is null then 'Diterima' else 'Void' end,
  t.dibuat_oleh, false, 'Titipan', coalesce(o.nama,t.asal_alamat), '/head-office/pengantaran-barang/'
from hrd.titipan t left join hrd.outlet o on o.id=t.asal_id
union all
select n.id, n.nomor::text, null, case when n.status='Void' and not a.nota_void then 'Void' else 'Diterima' end,
  n.dibuat_oleh, false, 'CK', 'Central Kitchen', '/head-office/pengantaran-barang/'
from ck.penjualan n join hrd.ambil_barang a on a.nota_id=n.id
union all
select p.id,p.nomor,p.supplier_id,case when p.status in ('Draf','Void') then p.status else 'Diterima' end,
  p.dibuat_oleh,true,'Supplier',p.supplier_nama,'/outlet/purchase-order/'
from outlet.purchase_order p where p.sumber='supplier_luar';

create or replace function hrd.barang_ambil_po(id uuid) returns jsonb
language sql stable set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object('nama',l.nama,'jumlah',l.qty,'satuan',l.satuan) order by l.urutan),'[]')
  from (
    select b.nama::text,l.qty::numeric,l.satuan::text,l.urutan
    from ck.purchase_order_baris l join ck.bahan b on b.id=l.bahan_id where l.po_id=$1
      and not exists(select from hrd.ambil_barang a where a.po_outlet_id=$1)
    union all
    select l.nama,l.qty,l.satuan,l.urutan from outlet.purchase_order_baris l where l.po_id=$1
      and exists(select from hrd.ambil_barang a where a.po_outlet_id=$1)
  ) l
$$;

create or replace function hrd.kunci_dokumen_ambil(id uuid, dari_po boolean) returns hrd.dokumen_ambil
language plpgsql set search_path='' as $$
declare a hrd.ambil_barang; d hrd.dokumen_ambil; rute_sumber text;
begin
  select * into a from hrd.ambil_barang b where b.id=kunci_dokumen_ambil.id;
  if not found or hrd.ambil_dari_po(a) is distinct from dari_po then return null; end if;
  if a.po_outlet_id is not null then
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

create function outlet.cek_rencana_po() returns trigger
language plpgsql set search_path='' as $$
declare
  r jsonb := new.pengambilan;
  tujuan text := r->>'tujuan';
  alamat text := nullif(btrim(r->>'alamat'),'');
  catatan text := coalesce(btrim(r->>'catatan'),'');
  mode text := coalesce(r->>'mode','manual');
  tanggal date := nullif(r->>'tanggal','')::date;
begin
  if r is null or new.status='Void' then return new; end if;
  if r is not distinct from old.pengambilan and new.final_pada is not distinct from old.final_pada then return new; end if;
  perform pg_advisory_xact_lock(hashtext('hrd.rute_logistik'));
  if tujuan='lain' and alamat is not null then
    null;
  elsif exists(select from hrd.titik_logistik t join hrd.outlet o on o.id=t.outlet_id where o.id=tujuan and o.aktif) then
    alamat:=null;
  else
    raise exception 'Pilih tujuan pengantaran yang sah atau isi alamat tujuan lain.';
  end if;
  if greatest(char_length(alamat),char_length(catatan))>500 then
    raise exception 'Alamat dan catatan maksimal 500 karakter.';
  end if;
  if mode='otomatis' or r is distinct from old.pengambilan then
    tanggal:=hrd.tanggal_rencana_ambil(mode,case when mode='manual' then tanggal end);
  end if;
  new.pengambilan:=jsonb_build_object('mode',mode,'tanggal',tanggal,'tujuan',tujuan,'alamat',alamat,'catatan',catatan);
  return new;
end $$;
create trigger cek_rencana_po before update of status,pengambilan on outlet.purchase_order
  for each row execute function outlet.cek_rencana_po();

create function outlet.sinkron_tugas_po() returns trigger
language plpgsql set search_path='' as $$
declare
  r jsonb := new.pengambilan;
  tanggal date := (r->>'tanggal')::date;
begin
  if new.status='Void' and old.status<>'Void' then
    update hrd.ambil_barang set status='Dibatalkan' where po_outlet_id=new.id;
  elsif new.final_pada is not null and old.final_pada is null and r is not null then
    insert into hrd.ambil_barang(po_outlet_id,tanggal,outlet_id,alamat,catatan,mode_jadwal,versi_alur,perlu_atur_ulang)
    values(new.id,tanggal,nullif(r->>'tujuan','lain'),r->>'alamat',r->>'catatan',r->>'mode',2,
      tanggal<(statement_timestamp() at time zone 'Asia/Jakarta')::date
      or not exists(select from hrd.rute_logistik(tanggal) a where cardinality(a.outlet)>0));
  end if;
  return null;
end $$;
create trigger sinkron_tugas_po after update of status on outlet.purchase_order
  for each row execute function outlet.sinkron_tugas_po();

-- Tambah sumber PO pada daftar, bukti privat, Checkpoint dan tujuan notifikasi.
do $$
declare f regprocedure; asli text; baru text;
begin
  foreach f in array array[
    'public.hrd_daftar_ambil(jsonb)', 'public.hrd_boleh_baca_foto_logistik(text)',
    'public.hrd_checkpoint_hari(jsonb)', 'public.hrd_detail_checkpoint(jsonb)', 'public.hrd_catat_checkpoint(jsonb)',
    'hrd.status_ambil_dengan_rute(hrd.ambil_barang,text,timestamptz,date,boolean,text)'
  ]::regprocedure[] loop
    asli:=pg_get_functiondef(f);
    baru:=replace(replace(asli,'(a.po_id is not null)','hrd.ambil_dari_po(a)'),
      'ambil.po_id is not null','hrd.ambil_dari_po(ambil)');
    baru:=replace(baru,'''po_id'',a.po_id','''po_id'',a.po_id,''po_outlet_id'',a.po_outlet_id');
    if baru=asli then raise exception 'Sumber tugas tidak ditemukan pada %',f; end if;
    execute baru;
  end loop;

  f:='hrd.isian_ambil(hrd.ambil_barang,hrd.dokumen_ambil,date,date,text,text,boolean,boolean)'::regprocedure;
  asli:=pg_get_functiondef(f);
  baru:=replace(asli,'''nota_void'',a.nota_void','''po_outlet_id'',a.po_outlet_id,''nota_void'',a.nota_void');
  if baru=asli then raise exception 'Isian sumber tugas tidak ditemukan'; end if;
  execute baru;

  f:='public.hrd_daftar_ambil(jsonb)'::regprocedure;
  asli:=pg_get_functiondef(f);
  baru:=replace(asli,'j.lewat_72_jam,peran=''owner'')','j.lewat_72_jam,peran=''owner'' or
        ((j.a).po_outlet_id is not null and peran=''purchasing'' and (j.d).dibuat_oleh=auth.uid()))');
  if baru=asli then raise exception 'Hak jadwal ulang PO Outlet tidak ditemukan'; end if;
  execute baru;

  f:='public.hrd_lapor_ambil(jsonb)'::regprocedure;
  asli:=pg_get_functiondef(f);
  baru:=regexp_replace(asli,'case when dokumen.jenis<>''Supplier'' then ''/head-office/pengantaran-barang/''[[:space:]]*when dari_po then ''/central-kitchen/purchase-order/'' else ''/central-kitchen/faktur-pembelian/'' end','dokumen.rute');
  if baru=asli then raise exception 'Rute notifikasi tugas tidak ditemukan'; end if;
  execute baru;
end $$;

create function public.outlet_pengambilan_po(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  p outlet.purchase_order;
  d hrd.dokumen_ambil;
  a hrd.ambil_barang;
  info jsonb;
  boleh_atur boolean;
  peran public.peran := public.peran_saya();
  doc_id uuid := (data->>'id')::uuid;
begin
  perform outlet.periksa_baca_bahan();
  if doc_id is not null then
    select * into p from outlet.purchase_order where id=doc_id;
    if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  end if;
  boleh_atur:=peran='owner' or (peran='purchasing' and (doc_id is null or p.dibuat_oleh=auth.uid()));
  info:=p.pengambilan;
  select * into a from hrd.ambil_barang where po_outlet_id=p.id;
  if found then
    select * into strict d from hrd.dokumen_ambil where id=p.id and rute='/outlet/purchase-order/';
    info:=hrd.isian_ambil_dokumen(a,d);
    info:=info||jsonb_build_object('po_outlet_id',p.id,
      'boleh_konfirmasi',coalesce((info->>'boleh_konfirmasi')::boolean,false));
  end if;
  return hrd.opsi_ambil(info,coalesce(boleh_atur,false) and (doc_id is null or p.status='Draf'),peran<>'finance');
end $$;
revoke all on function hrd.ambil_dari_po(hrd.ambil_barang) from public, anon, authenticated;
revoke all on function public.outlet_pengambilan_po(jsonb) from public, anon, authenticated, service_role;
grant execute on function public.outlet_pengambilan_po(jsonb) to authenticated;

-- P176-D memperluas proyeksi ini dengan Faktur Diterima, FK baris dan penahan Void.
-- Penerimaan akan mengunci baris purchase_order sebelum membaca sisa. Hanya PO terbuka
-- dipilih, dan pencocokan outlet, sumber, supplier, PO/baris dan bahan dilakukan di D.
create view outlet.purchase_order_terbuka as
select p.id,p.outlet_id,p.nomor,p.tanggal,p.sumber,p.supplier_id,p.supplier_nama,p.status,
  greatest(0,(statement_timestamp() at time zone 'Asia/Jakarta')::date-p.tanggal) umur_hari,
  count(b.id)::integer jumlah_barang,0::integer barang_diterima,
  null::uuid faktur_draf_id
from outlet.purchase_order p join outlet.purchase_order_baris b on b.po_id=p.id
where p.status in ('Menunggu','Diproses')
group by p.id;

create view outlet.purchase_order_sisa as
select b.po_id,b.id as po_baris_id,b.bahan_id,b.satuan,b.konversi,
  b.qty_dasar as dipesan_dasar,0::numeric as diterima_dasar,b.qty_dasar as sisa_dasar
from outlet.purchase_order_baris b join outlet.purchase_order_terbuka p on p.id=b.po_id;

revoke all on outlet.purchase_order_terbuka, outlet.purchase_order_sisa from public, anon, authenticated;
