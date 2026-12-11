-- Denda berdiri sendiri agar ruang lingkup Outlet dapat ditambahkan tanpa mengubah tangga.
create table hrd.jadwal_denda (
  revisi bigint generated always as identity primary key,
  berlaku_mulai date not null,
  aturan jsonb not null,
  dibuat_pada timestamptz not null default clock_timestamp(),
  pelaku uuid default auth.uid()
);
create index jadwal_denda_efektif on hrd.jadwal_denda (berlaku_mulai desc, revisi desc);

create table hrd.jadwal_kebutuhan (
  revisi bigint generated always as identity primary key,
  berlaku_mulai date not null,
  aturan jsonb not null,
  dibuat_pada timestamptz not null default clock_timestamp(),
  pelaku uuid default auth.uid()
);
create index jadwal_kebutuhan_efektif on hrd.jadwal_kebutuhan (berlaku_mulai desc, revisi desc);

insert into hrd.jadwal_denda (berlaku_mulai, aturan) values (date '1900-01-01',
  '{"jenjang":[{"menit":6,"nominal":5000},{"menit":21,"nominal":25000}],"lebih_dari":5,"pengali":2}');
insert into hrd.jadwal_kebutuhan (berlaku_mulai, aturan) values (date '1900-01-01',
  '{"tangga":[{"omzet":0,"orang":3},{"omzet":1700000,"orang":4},{"omzet":2400000,"orang":5},{"omzet":3200000,"orang":6},{"omzet":4000000,"orang":7},{"omzet":4900000,"orang":8},{"omzet":7100000,"orang":9}],"pengali_merah":1.3,"libur_berurutan":true,"cek_kasir":false}');

create table hrd.jadwal_omzet (
  tanggal date not null,
  outlet_id text not null references hrd.outlet(id) check (outlet_id not in ('00','HO')),
  omzet numeric(16,2) not null check (abs(omzet) <= 9999999999999.99),
  transaksi integer not null check (transaksi > 0),
  diubah_pada timestamptz not null default clock_timestamp(),
  pelaku uuid default auth.uid(),
  primary key (tanggal,outlet_id)
);
create table hrd.jadwal_omzet_abaikan (
  tanggal date primary key,
  abaikan boolean not null,
  diubah_pada timestamptz not null default clock_timestamp(),
  pelaku uuid default auth.uid()
);
create table hrd.jadwal_merah_google (
  tanggal date primary key,
  keterangan text not null check (length(btrim(keterangan)) between 1 and 120)
);
create table hrd.jadwal_merah_manual (
  tanggal date primary key,
  keterangan text check (length(btrim(keterangan)) between 1 and 120),
  diubah_pada timestamptz not null default clock_timestamp(),
  pelaku uuid default auth.uid()
);
comment on column hrd.jadwal_merah_manual.keterangan is 'NULL berarti HRD menghapus tanggal dan sinkron tidak boleh mengaktifkannya kembali.';

alter table hrd.jadwal_denda enable row level security;
alter table hrd.jadwal_kebutuhan enable row level security;
alter table hrd.jadwal_omzet enable row level security;
alter table hrd.jadwal_omzet_abaikan enable row level security;
alter table hrd.jadwal_merah_google enable row level security;
alter table hrd.jadwal_merah_manual enable row level security;
revoke all on hrd.jadwal_denda, hrd.jadwal_kebutuhan, hrd.jadwal_omzet, hrd.jadwal_omzet_abaikan,
  hrd.jadwal_merah_google, hrd.jadwal_merah_manual from public, anon, authenticated;

create function hrd.hari_pengaturan_jadwal() returns date
language sql stable set search_path='' as $$
  select (statement_timestamp() at time zone 'Asia/Jakarta')::date
$$;

create function hrd.denda_jadwal_efektif(p_tanggal date) returns hrd.jadwal_denda
language sql stable set search_path='' as $$
  select d.* from hrd.jadwal_denda d where d.berlaku_mulai <= p_tanggal
  order by d.berlaku_mulai desc,d.revisi desc limit 1
$$;

create function hrd.kebutuhan_jadwal_efektif(p_tanggal date) returns hrd.jadwal_kebutuhan
language sql stable set search_path='' as $$
  select k.* from hrd.jadwal_kebutuhan k where k.berlaku_mulai <= p_tanggal
  order by k.berlaku_mulai desc,k.revisi desc limit 1
$$;

create function hrd.tanggal_merah_jadwal(p_bulan date)
returns table (tanggal date, keterangan text, sumber text)
language sql stable set search_path='' as $$
  select pilih.tanggal,pilih.keterangan,pilih.sumber
  from (
    select m.tanggal,m.keterangan,'hrd' as sumber
    from hrd.jadwal_merah_manual m
    where m.keterangan is not null and m.tanggal >= p_bulan and m.tanggal < p_bulan+interval '1 month'
    union all
    select g.tanggal,g.keterangan,'google' as sumber
    from hrd.jadwal_merah_google g
    where g.tanggal >= p_bulan and g.tanggal < p_bulan+interval '1 month'
      and not exists (select from hrd.jadwal_merah_manual m where m.tanggal=g.tanggal)
    order by sumber desc,tanggal
    limit 10
  ) pilih order by pilih.tanggal
$$;

-- Dipakai halaman konfigurasi dan pembaca terotorisasi P49/P47/P53.
create function public.hrd_baca_pengaturan_jadwal(p_tanggal date default null) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare tgl date := coalesce(p_tanggal,hrd.hari_pengaturan_jadwal());
begin
  perform hrd.periksa(array['owner','hrd','manager']::public.peran[]);
  if tgl not between date '1900-01-01' and date '2100-12-31' then
    raise exception 'Tanggal pengaturan di luar rentang yang didukung.';
  end if;
  return jsonb_build_object(
    'hari_ini',hrd.hari_pengaturan_jadwal(),
    'boleh_ubah',public.peran_saya() in ('owner','hrd'),
    'denda',(select to_jsonb(d)-array['pelaku','dibuat_pada'] from hrd.denda_jadwal_efektif(tgl) d),
    'kebutuhan',(select to_jsonb(k)-array['pelaku','dibuat_pada'] from hrd.kebutuhan_jadwal_efektif(tgl) k),
    'bulan_omzet',coalesce((select jsonb_agg(bulan order by bulan desc) from (
      select distinct date_trunc('month',o.tanggal::timestamp)::date as bulan from hrd.jadwal_omzet o
    ) riwayat),'[]'::jsonb),
    'outlet',coalesce((select jsonb_agg(jsonb_build_object('id',o.id,'nama',o.nama) order by o.id)
      from hrd.outlet o where o.id not in ('00','HO') and o.aktif),'[]'::jsonb)
  );
end $$;

create function public.hrd_baca_bulan_jadwal(p_bulan date) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare awal date := (p_bulan-interval '1 month')::date;
declare akhir date := (p_bulan+interval '1 month')::date;
begin
  perform hrd.periksa(array['owner','hrd','manager']::public.peran[]);
  if p_bulan is null or p_bulan not between date '2000-01-01' and date '2100-12-01'
    or extract(day from p_bulan) <> 1 then
    raise exception 'Pilih tanggal pertama dari bulan jadwal.';
  end if;
  return jsonb_build_object(
    'bulan',p_bulan,
    'omzet',coalesce((select jsonb_agg(to_jsonb(o)-'pelaku' order by o.tanggal desc,o.outlet_id)
      from hrd.jadwal_omzet o where o.tanggal >= awal and o.tanggal < akhir),'[]'::jsonb),
    'abaikan',coalesce((select jsonb_agg(a.tanggal order by a.tanggal)
      from hrd.jadwal_omzet_abaikan a where a.tanggal >= awal and a.tanggal < akhir and a.abaikan),'[]'::jsonb),
    'tanggal_merah',coalesce((select jsonb_agg(to_jsonb(m) order by tanggal)
      from (select * from hrd.tanggal_merah_jadwal(awal) union all select * from hrd.tanggal_merah_jadwal(p_bulan)) m),'[]'::jsonb)
  );
end $$;

create function hrd.jadwal_angka(p_nilai jsonb, p_min numeric, p_maks numeric, p_desimal integer default 0)
returns numeric language plpgsql immutable set search_path='' as $$
declare n numeric;
begin
  if jsonb_typeof(p_nilai) is distinct from 'number' then
    raise exception 'Isi pengaturan dengan angka yang valid.';
  end if;
  n := (p_nilai::text)::numeric;
  if n not between p_min and p_maks or n <> round(n,p_desimal) then
    raise exception 'Angka pengaturan di luar rentang yang bisa disimpan.';
  end if;
  return n;
end $$;

create function hrd.jadwal_validasi_jenjang(p_daftar jsonb, p_kebutuhan boolean) returns void
language plpgsql immutable set search_path='' as $$
declare baris jsonb;
declare ambang numeric;
declare nilai numeric;
declare batas_sebelumnya numeric := -1;
declare nilai_sebelumnya numeric := 0;
begin
  if jsonb_typeof(p_daftar) is distinct from 'array' then
    raise exception 'Lengkapi baris pengaturan.';
  end if;
  if jsonb_array_length(p_daftar) not between 1 and 10 then
    raise exception 'Masukkan 1 sampai 10 baris pengaturan.';
  end if;
  for baris in select value from jsonb_array_elements(p_daftar) loop
    if p_kebutuhan then
      ambang := hrd.jadwal_angka(baris->'omzet',0,9007199254740991);
      nilai := hrd.jadwal_angka(baris->'orang',1,9);
      if batas_sebelumnya=-1 and ambang<>0 then raise exception 'Ambang pertama harus Rp0.'; end if;
    else
      ambang := hrd.jadwal_angka(baris->'menit',1,1439);
      nilai := hrd.jadwal_angka(baris->'nominal',0,2147483647);
    end if;
    if ambang<=batas_sebelumnya or nilai<nilai_sebelumnya then
      raise exception 'Urutkan ambang dari yang terkecil tanpa duplikat dan nilai yang tidak turun.';
    end if;
    batas_sebelumnya := ambang;
    nilai_sebelumnya := nilai;
  end loop;
end $$;

create function public.hrd_simpan_pengaturan_jadwal(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare tab text := data->>'tab';
declare baru jsonb := data->'aturan';
declare hari date := hrd.hari_pengaturan_jadwal();
declare revisi_lama bigint;
declare aturan_lama jsonb;
begin
  perform hrd.periksa(array['owner','hrd']::public.peran[]);
  if tab is null or tab not in ('denda','kebutuhan') or jsonb_typeof(baru) is distinct from 'object' then
    raise exception 'Lengkapi pengaturan sebelum menyimpan.';
  end if;
  if data->>'hari_ini' is distinct from hari::text then
    raise exception 'Tanggal sudah berganti. Muat ulang sebelum menyimpan.';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('hrd.jadwal_'||tab,0));
  if tab='denda' then
    perform hrd.jadwal_validasi_jenjang(baru->'jenjang',false);
    perform hrd.jadwal_angka(baru->'lebih_dari',0,31);
    perform hrd.jadwal_angka(baru->'pengali',1,10,2);
    select d.revisi,d.aturan into revisi_lama,aturan_lama from hrd.denda_jadwal_efektif(hari) d;
  else
    perform hrd.jadwal_validasi_jenjang(baru->'tangga',true);
    perform hrd.jadwal_angka(baru->'pengali_merah',1,10,2);
    if jsonb_typeof(baru->'libur_berurutan') is distinct from 'boolean'
      or jsonb_typeof(baru->'cek_kasir') is distinct from 'boolean' then
      raise exception 'Lengkapi saklar peringatan.';
    end if;
    select k.revisi,k.aturan into revisi_lama,aturan_lama from hrd.kebutuhan_jadwal_efektif(hari) k;
  end if;
  if baru=aturan_lama then return; end if;
  if data->>'revisi' is distinct from revisi_lama::text then
    raise exception 'Pengaturan sudah diubah. Muat ulang sebelum menyimpan.';
  end if;
  if tab='denda' then
    insert into hrd.jadwal_denda(berlaku_mulai,aturan) values (hari,baru);
  else
    insert into hrd.jadwal_kebutuhan(berlaku_mulai,aturan) values (hari,baru);
  end if;
end $$;

-- Simpan hanya tanggal yang dibawa file. Abaikan berada di tabel terpisah dan tetap berlaku pada impor ulang.
create function public.hrd_impor_omzet_jadwal(data jsonb) returns integer
language plpgsql security definer set search_path='' as $$
declare berkas jsonb;
declare baris jsonb;
declare id_outlet text;
declare outlet_terpakai text[] := '{}';
declare tanggal_baris date;
declare tanggal_terpakai date[];
declare omzet_baris numeric;
declare transaksi_baris integer;
declare total_omzet numeric;
declare total_transaksi bigint;
declare jumlah integer := 0;
begin
  perform hrd.periksa(array['owner','hrd']::public.peran[]);
  if jsonb_typeof(data) is distinct from 'array' then raise exception 'Pilih berkas Majoo.'; end if;
  if jsonb_array_length(data) not between 1 and 20 then raise exception 'Pilih 1 sampai 20 berkas.'; end if;
  perform pg_advisory_xact_lock(hashtextextended('hrd.jadwal_omzet',0));
  for berkas in select value from jsonb_array_elements(data) loop
    id_outlet := berkas->>'outlet_id';
    if not exists (select from hrd.outlet o where o.id=id_outlet and o.aktif and o.id not in ('00','HO'))
      or id_outlet=any(outlet_terpakai) then
      raise exception 'Pilih tepat satu berkas untuk setiap Outlet yang aktif.';
    end if;
    outlet_terpakai := array_append(outlet_terpakai,id_outlet);
    if jsonb_typeof(berkas->'hari') is distinct from 'array' then raise exception 'Rincian harian Majoo belum lengkap.'; end if;
    if jsonb_array_length(berkas->'hari') not between 1 and 366 then
      raise exception 'Impor 1 sampai 366 hari per Outlet.';
    end if;
    total_omzet := 0;
    total_transaksi := 0;
    tanggal_terpakai := '{}';
    for baris in select value from jsonb_array_elements(berkas->'hari') loop
      if coalesce(baris->>'tanggal','') !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Tanggal omzet tidak valid.'; end if;
      tanggal_baris := (baris->>'tanggal')::date;
      if tanggal_baris < date '2000-01-01' or tanggal_baris >= hrd.hari_pengaturan_jadwal()
        or tanggal_baris=any(tanggal_terpakai) then
        raise exception 'Gunakan tanggal omzet yang sudah lengkap dan tidak berulang.';
      end if;
      tanggal_terpakai := array_append(tanggal_terpakai,tanggal_baris);
      omzet_baris := hrd.jadwal_angka(baris->'omzet',-9999999999999.99,9999999999999.99,2);
      transaksi_baris := hrd.jadwal_angka(baris->'transaksi',1,2147483647);
      total_omzet := total_omzet + omzet_baris;
      total_transaksi := total_transaksi + transaksi_baris;
      insert into hrd.jadwal_omzet as o (tanggal,outlet_id,omzet,transaksi)
      values (tanggal_baris,id_outlet,omzet_baris,transaksi_baris)
      on conflict (tanggal,outlet_id) do update set omzet=excluded.omzet,transaksi=excluded.transaksi,
        diubah_pada=excluded.diubah_pada,pelaku=excluded.pelaku
      where (o.omzet,o.transaksi) is distinct from (excluded.omzet,excluded.transaksi);
    end loop;
    if total_omzet <> hrd.jadwal_angka(berkas->'omzet',-9999999999999999.99,9999999999999999.99,2)
      or total_transaksi <> hrd.jadwal_angka(berkas->'transaksi',1,9007199254740991) then
      raise exception 'Total impor tidak cocok dengan rincian harian.';
    end if;
    jumlah := jumlah + cardinality(tanggal_terpakai);
  end loop;
  return jumlah;
end $$;

create function public.hrd_abaikan_omzet_jadwal(p_tanggal date,p_abaikan boolean) returns void
language plpgsql security definer set search_path='' as $$
begin
  perform hrd.periksa(array['owner','hrd']::public.peran[]);
  if p_tanggal is null or p_abaikan is null or not exists (select from hrd.jadwal_omzet where tanggal=p_tanggal) then
    raise exception 'Pilih tanggal yang memiliki omzet.';
  end if;
  insert into hrd.jadwal_omzet_abaikan as a(tanggal,abaikan) values (p_tanggal,p_abaikan)
  on conflict (tanggal) do update set abaikan=excluded.abaikan,diubah_pada=excluded.diubah_pada,pelaku=excluded.pelaku
  where a.abaikan is distinct from excluded.abaikan;
end $$;

create function public.hrd_ubah_tanggal_merah_jadwal(p_tanggal date,p_keterangan text default null) returns void
language plpgsql security definer set search_path='' as $$
declare bulan date := date_trunc('month',p_tanggal::timestamp)::date;
declare catatan text := btrim(p_keterangan);
begin
  perform hrd.periksa(array['owner','hrd']::public.peran[]);
  if p_tanggal is null or p_tanggal not between date '2000-01-01' and date '2100-12-31'
    or (catatan is not null and length(catatan) not between 1 and 120) then
    raise exception 'Isi tanggal dan keterangan hingga 120 karakter.';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('hrd.jadwal_merah',0));
  if catatan is not null and (
    select count(*) from hrd.jadwal_merah_manual m
    where m.keterangan is not null and m.tanggal<>p_tanggal and m.tanggal>=bulan and m.tanggal<bulan+interval '1 month'
  ) >= 10 then
    raise exception 'Tanggal merah maksimal 10 per bulan.';
  end if;
  insert into hrd.jadwal_merah_manual as m(tanggal,keterangan) values (p_tanggal,catatan)
  on conflict (tanggal) do update set keterangan=excluded.keterangan,diubah_pada=excluded.diubah_pada,pelaku=excluded.pelaku
  where m.keterangan is distinct from excluded.keterangan;
end $$;

revoke all on function hrd.hari_pengaturan_jadwal(),hrd.denda_jadwal_efektif(date),
  hrd.kebutuhan_jadwal_efektif(date),hrd.tanggal_merah_jadwal(date),hrd.jadwal_angka(jsonb,numeric,numeric,integer),
  hrd.jadwal_validasi_jenjang(jsonb,boolean) from public,anon,authenticated;
revoke all on function public.hrd_baca_pengaturan_jadwal(date),public.hrd_baca_bulan_jadwal(date),
  public.hrd_simpan_pengaturan_jadwal(jsonb),public.hrd_impor_omzet_jadwal(jsonb),
  public.hrd_abaikan_omzet_jadwal(date,boolean),public.hrd_ubah_tanggal_merah_jadwal(date,text) from public,anon,authenticated;
grant execute on function public.hrd_baca_pengaturan_jadwal(date),public.hrd_baca_bulan_jadwal(date),
  public.hrd_simpan_pengaturan_jadwal(jsonb),public.hrd_impor_omzet_jadwal(jsonb),
  public.hrd_abaikan_omzet_jadwal(date,boolean),public.hrd_ubah_tanggal_merah_jadwal(date,text) to authenticated;
