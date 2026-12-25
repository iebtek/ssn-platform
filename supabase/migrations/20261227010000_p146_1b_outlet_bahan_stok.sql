-- P146 tahap 1b: skema outlet untuk master Bahan Baku Outlet, satuan konversi,
-- aturan berlaku & harga modal awal per outlet, tautan barang jual CK, saldo stok, dan kartu stok hanya-tambah.
-- Tidak menyentuh skema ck.* maupun data hrd.outlet, jam kerja, titik lokasi, dan hrd.wallet_outlet.

create schema if not exists outlet;
revoke all on schema outlet from public, anon, authenticated;
alter default privileges in schema outlet revoke execute on functions from public;

-- Kontrak tabel lintas pekerjaan (dipakai P146-produk).
create table outlet.bahan (
  id uuid primary key default gen_random_uuid(),
  sku text not null check (btrim(sku) <> ''),
  nama text not null check (btrim(nama) <> ''),
  status text not null default 'aktif' check (status in ('aktif', 'nonaktif')),
  monitor boolean not null default false,
  min_stok numeric not null default 0 check (min_stok >= 0 and min_stok = round(min_stok, 3) and min_stok < 'Infinity'),
  frekuensi_opname jsonb,
  tautan_ck_jenis ck.jenis_item,
  tautan_ck_item_id uuid,
  dihapus_pada timestamptz,
  dibuat_oleh uuid references auth.users(id) on delete set null default auth.uid(),
  dibuat_pada timestamptz not null default now(),
  diubah_oleh uuid references auth.users(id) on delete set null,
  diubah_pada timestamptz,
  check ((tautan_ck_jenis is null) = (tautan_ck_item_id is null))
);

create unique index outlet_bahan_sku_unik
  on outlet.bahan (lower(btrim(sku)))
  where dihapus_pada is null;

create unique index outlet_bahan_tautan_ck_unik
  on outlet.bahan (tautan_ck_jenis, tautan_ck_item_id)
  where dihapus_pada is null and tautan_ck_item_id is not null;

create index outlet_bahan_nama_idx
  on outlet.bahan (lower(btrim(nama)))
  where dihapus_pada is null;

create table outlet.bahan_satuan (
  id uuid primary key default gen_random_uuid(),
  bahan_id uuid not null references outlet.bahan(id) on delete cascade,
  urutan smallint not null check (urutan between 1 and 3),
  satuan text not null check (btrim(satuan) <> ''),
  konversi_ke_dasar numeric not null check (
    konversi_ke_dasar > 0
    and konversi_ke_dasar < 'Infinity'
    and (urutan <> 1 or konversi_ke_dasar = 1)
  ),
  sku text check (sku is null or btrim(sku) <> ''),
  harga_beli numeric check (harga_beli is null or (harga_beli >= 0 and harga_beli < 'Infinity')),
  status text not null default 'aktif' check (status in ('aktif', 'nonaktif')),
  constraint outlet_bahan_satuan_urutan_unik unique (bahan_id, urutan) deferrable initially deferred,
  unique (bahan_id, satuan)
);

create unique index outlet_bahan_satuan_nama_unik
  on outlet.bahan_satuan (bahan_id, lower(btrim(satuan)));

create table outlet.bahan_outlet (
  bahan_id uuid not null references outlet.bahan(id) on delete cascade,
  outlet_id text not null references hrd.outlet(id) on update cascade on delete restrict check (outlet_id not in ('00', 'HO')),
  berlaku boolean not null default true,
  min_stok numeric check (min_stok is null or (min_stok >= 0 and min_stok = round(min_stok, 3) and min_stok < 'Infinity')),
  harga_modal_awal numeric check (harga_modal_awal is null or (harga_modal_awal >= 0 and harga_modal_awal < 'Infinity')),
  primary key (bahan_id, outlet_id)
);

create table outlet.stok_saldo (
  outlet_id text not null references hrd.outlet(id) on update cascade on delete restrict check (outlet_id not in ('00', 'HO')),
  bahan_id uuid not null references outlet.bahan(id) on delete restrict,
  saldo numeric not null default 0 check (saldo = round(saldo, 3) and abs(saldo) < 1e15),
  harga_modal numeric check (harga_modal is null or (harga_modal >= 0 and harga_modal < 'Infinity')),
  status_stok text not null default 'Normal' check (status_stok in ('Normal', 'Di bawah Min', 'Minus')),
  terakhir_opname date,
  diperbarui_pada timestamptz,
  primary key (outlet_id, bahan_id)
);

create table outlet.kartu_stok (
  urutan_simpan bigint generated always as identity primary key,
  outlet_id text not null check (outlet_id not in ('00', 'HO')),
  bahan_id uuid not null,
  tanggal date not null,
  jenis_mutasi text not null,
  kolom_daftar text not null check (
    kolom_daftar in ('Awal', 'Faktur', 'Terima Mutasi', 'Terbuang', 'Kirim Mutasi', 'Selisih Hitung', 'Telat Input')
  ),
  perubahan numeric not null check (perubahan = round(perubahan, 3) and abs(perubahan) < 1e15),
  stok_setelah numeric not null check (stok_setelah = round(stok_setelah, 3) and abs(stok_setelah) < 1e15),
  jenis_dokumen text not null,
  dokumen_id uuid not null,
  catatan text,
  dibuat_oleh uuid not null references auth.users(id),
  dibuat_pada timestamptz not null default now(),
  foreign key (outlet_id, bahan_id) references outlet.stok_saldo(outlet_id, bahan_id)
);

create index outlet_kartu_stok_periode
  on outlet.kartu_stok (outlet_id, bahan_id, tanggal, urutan_simpan);

create function outlet.tolak_ubah_kartu() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'KARTU_HANYA_TAMBAH';
end $$;

create trigger jaga_kartu
  before update or delete or truncate on outlet.kartu_stok
  for each statement execute function outlet.tolak_ubah_kartu();

revoke all on all tables in schema outlet from public, anon, authenticated;
revoke all on all sequences in schema outlet from public, anon, authenticated;
do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname = 'outlet' loop
    execute format('alter table outlet.%I enable row level security', t.tablename);
  end loop;
end $$;

-- Helper hak akses & perhitungan privat di skema outlet.
create function outlet.periksa_baca_bahan() returns void
language plpgsql stable set search_path = '' as $$
begin
  if coalesce(public.peran_saya() in ('owner', 'manager', 'purchasing', 'finance'), false) is not true then
    raise exception using errcode = '42501', message = 'AKSES_DITOLAK';
  end if;
end $$;

create function outlet.periksa_tulis_bahan(p_hapus boolean default false) returns void
language plpgsql stable set search_path = '' as $$
begin
  if p_hapus then
    if coalesce(public.peran_saya() in ('owner', 'manager'), false) is not true then
      raise exception using errcode = '42501', message = 'AKSES_DITOLAK';
    end if;
  elsif coalesce(public.peran_saya() in ('owner', 'manager', 'purchasing'), false) is not true then
    raise exception using errcode = '42501', message = 'AKSES_DITOLAK';
  end if;
end $$;

create function outlet.outlet_crew_aktif() returns text
language plpgsql stable set search_path = '' as $$
declare
  v_outlet text;
begin
  if public.peran_saya() is distinct from 'crew' then
    return null;
  end if;
  select k.outlet_id into v_outlet
  from hrd.karyawan k
  where k.id = hrd.karyawan_komunikasi()
    and k.jabatan in ('Staff', 'Kasir', 'Wakil SPV', 'SPV');
  if v_outlet is null or v_outlet in ('00', 'HO') then
    return null;
  end if;
  return v_outlet;
end $$;

create function outlet.periksa_outlet_stok(p_outlet text, p_wajib_outlet boolean default false) returns text
language plpgsql stable set search_path = '' as $$
declare
  v_peran public.peran := public.peran_saya();
  v_diminta text := nullif(btrim(coalesce(p_outlet, '')), '');
  v_crew text;
begin
  if v_diminta = 'semua' then
    v_diminta := null;
  end if;
  if v_diminta in ('00', 'HO') then
    raise exception using errcode = '42501', message = 'AKSES_DITOLAK';
  end if;

  if v_peran in ('owner', 'manager', 'purchasing', 'finance') then
    if p_wajib_outlet and v_diminta is null then
      raise exception 'Pilih outlet terlebih dahulu.';
    end if;
    return v_diminta;
  end if;

  if v_peran = 'crew' then
    v_crew := outlet.outlet_crew_aktif();
    if v_crew is null then
      raise exception using errcode = '42501', message = 'AKSES_DITOLAK';
    end if;
    if v_diminta is not null and v_diminta <> v_crew then
      raise exception using errcode = '42501', message = 'AKSES_DITOLAK';
    end if;
    return v_crew;
  end if;

  raise exception using errcode = '42501', message = 'AKSES_DITOLAK';
end $$;

create function outlet.hitung_status_stok(p_saldo numeric, p_monitor boolean, p_min numeric) returns text
language sql immutable set search_path = '' as $$
  select case
    when p_saldo < 0 then 'Minus'
    when p_monitor and p_saldo < coalesce(p_min, 0) then 'Di bawah Min'
    else 'Normal'
  end
$$;

create function outlet.sinkron_status_saldo(p_bahan_id uuid) returns void
language sql set search_path = '' as $$
  update outlet.stok_saldo s
  set status_stok = outlet.hitung_status_stok(
    s.saldo,
    b.monitor,
    coalesce(
      (select bo.min_stok from outlet.bahan_outlet bo where bo.bahan_id = b.id and bo.outlet_id = s.outlet_id),
      b.min_stok
    )
  )
  from outlet.bahan b
  where b.id = p_bahan_id
    and s.bahan_id = b.id
$$;

revoke all on function outlet.tolak_ubah_kartu(), outlet.periksa_baca_bahan(),
  outlet.periksa_tulis_bahan(boolean), outlet.outlet_crew_aktif(),
  outlet.periksa_outlet_stok(text, boolean), outlet.hitung_status_stok(numeric, boolean, numeric),
  outlet.sinkron_status_saldo(uuid)
  from public, anon, authenticated;

-- Daftar barang CK yang bisa dipilih di popup Sumber Bahan (baca saja lewat public.ck_harga_produk).
create function public.outlet_pilihan_ck() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform outlet.periksa_baca_bahan();
  return coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'jenis_item', h.jenis_item,
        'item_id', h.item_id,
        'sku', h.sku,
        'nama', h.nama,
        'nama_varian', h.nama_varian,
        'satuan', h.satuan,
        'harga_jual', h.harga_jual,
        'dipakai_oleh_id', b.id,
        'dipakai_oleh_nama', b.nama,
        'dipakai_oleh_status', b.status
      )
      order by (b.id is not null), lower(h.nama), h.item_id
    )
    from public.ck_harga_produk h
    left join outlet.bahan b
      on b.tautan_ck_jenis = h.jenis_item
     and b.tautan_ck_item_id = h.item_id
     and b.dihapus_pada is null
  ), '[]'::jsonb);
end $$;

-- Daftar master Bahan Baku Outlet (termasuk satuan, pengaturan tiap outlet, dan tautan CK).
create function public.outlet_daftar_bahan() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform outlet.periksa_baca_bahan();
  return coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'id', b.id,
        'sku', b.sku,
        'nama', b.nama,
        'status', b.status,
        'monitor', b.monitor,
        'min_stok', b.min_stok,
        'frekuensi_opname', b.frekuensi_opname,
        'sumber', case when b.tautan_ck_item_id is not null then 'CK' else 'Supplier luar' end,
        'tautan_ck_jenis', b.tautan_ck_jenis,
        'tautan_ck_item_id', b.tautan_ck_item_id,
        'tautan_ck', case when b.tautan_ck_item_id is not null then jsonb_build_object(
          'jenis_item', b.tautan_ck_jenis,
          'item_id', b.tautan_ck_item_id,
          'sku', ck.sku,
          'nama', ck.nama,
          'nama_varian', ck.nama_varian,
          'satuan', ck.satuan,
          'harga_jual', ck.harga_jual
        ) else null end,
        'satuan', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', u.id,
            'urutan', u.urutan,
            'satuan', u.satuan,
            'konversi_ke_dasar', u.konversi_ke_dasar,
            'sku', u.sku,
            'harga_beli', u.harga_beli,
            'status', u.status
          ) order by u.urutan)
          from outlet.bahan_satuan u
          where u.bahan_id = b.id
        ), '[]'::jsonb),
        'outlet', coalesce((
          select jsonb_agg(jsonb_build_object(
            'outlet_id', o.id,
            'outlet_nama', o.nama,
            'berlaku', coalesce(bo.berlaku, false),
            'min_stok', bo.min_stok,
            'harga_modal_awal', bo.harga_modal_awal,
            'saldo', coalesce(s.saldo, 0),
            'harga_modal', s.harga_modal,
            'punya_faktur', exists(
              select 1 from outlet.kartu_stok k
              where k.outlet_id = o.id and k.bahan_id = b.id
            )
          ) order by o.id)
          from hrd.outlet o
          left join outlet.bahan_outlet bo on bo.bahan_id = b.id and bo.outlet_id = o.id
          left join outlet.stok_saldo s on s.bahan_id = b.id and s.outlet_id = o.id
          where o.id not in ('00', 'HO')
        ), '[]'::jsonb)
      )
      order by lower(b.nama), b.id
    )
    from outlet.bahan b
    left join public.ck_harga_produk ck
      on ck.jenis_item = b.tautan_ck_jenis and ck.item_id = b.tautan_ck_item_id
    where b.dihapus_pada is null
  ), '[]'::jsonb);
end $$;

-- Tambah atau ubah Bahan Baku Outlet beserta satuan, berlaku per outlet, dan tautan CK.
create function public.outlet_simpan_bahan(data jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := nullif(btrim(coalesce(data->>'id', '')), '')::uuid;
  v_lama outlet.bahan;
  v_sku text := btrim(coalesce(data->>'sku', ''));
  v_nama text := btrim(coalesce(data->>'nama', ''));
  v_status text := coalesce(nullif(btrim(coalesce(data->>'status', '')), ''), 'aktif');
  v_monitor boolean := coalesce((data->>'monitor')::boolean, false);
  v_min numeric;
  v_frekuensi jsonb;
  v_sumber text := coalesce(nullif(btrim(coalesce(data->>'sumber', '')), ''), 'Supplier luar');
  v_ck_jenis ck.jenis_item;
  v_ck_id uuid;
  v_ck record;
  v_pemakai text;
  v_satuan_dasar_lama text;
  v_satuan_dasar_baru text;
  v_unit record;
  v_unit_seen text[] := array[]::text[];
  v_kept_ids uuid[] := array[]::uuid[];
  v_satuan_map jsonb := '[]'::jsonb;
  v_unit_row record;
  v_unit_raw_id uuid;
  v_match_id uuid;
  v_unit_nama text;
  v_konversi numeric;
  v_harga_beli numeric;
  v_outlet_item record;
  v_outlet_id text;
  v_berlaku boolean;
  v_min_outlet numeric;
  v_modal_awal numeric;
  v_saldo numeric;
  v_punya_kartu boolean;
  v_ck_satuan_ada boolean := false;
  v_tautan_tetap boolean := false;
begin
  perform outlet.periksa_tulis_bahan(false);
  perform pg_advisory_xact_lock(hashtext('outlet.bahan_simpan'));

  if v_nama = '' then
    raise exception 'Nama bahan wajib diisi.';
  end if;
  if v_sku = '' then
    raise exception 'SKU bahan wajib diisi.';
  end if;
  if v_status not in ('aktif', 'nonaktif') then
    raise exception 'Status bahan tidak valid.';
  end if;
  if v_sumber not in ('Supplier luar', 'CK') then
    raise exception 'Sumber bahan tidak valid.';
  end if;

  if v_id is not null then
    select * into v_lama
    from outlet.bahan
    where id = v_id and dihapus_pada is null
    for update;
    if v_lama.id is null then
      raise exception 'TIDAK_DITEMUKAN';
    end if;
  end if;

  if char_length(v_nama) > 30 and (v_id is null or v_nama is distinct from v_lama.nama) then
    raise exception 'Nama lebih dari 30 karakter';
  end if;

  if exists (
    select 1 from outlet.bahan b
    where b.dihapus_pada is null
      and lower(btrim(b.sku)) = lower(v_sku)
      and (v_id is null or b.id <> v_id)
  ) then
    raise exception 'SKU sudah dipakai bahan outlet lain.';
  end if;

  if jsonb_typeof(data->'satuan') is distinct from 'array'
     or jsonb_array_length(data->'satuan') not between 1 and 3 then
    raise exception 'Satuan bahan harus 1 sampai 3 baris.';
  end if;

  v_satuan_dasar_baru := btrim(coalesce(data#>>'{satuan,0,satuan}', ''));
  if v_satuan_dasar_baru = '' then
    raise exception 'Satuan dasar wajib diisi.';
  end if;
  if v_id is not null then
    select u.satuan into v_satuan_dasar_lama
    from outlet.bahan_satuan u
    where u.bahan_id = v_id and u.urutan = 1;
    if v_satuan_dasar_lama is not null and v_satuan_dasar_lama is distinct from v_satuan_dasar_baru then
      raise exception 'SATUAN_DASAR_TERKUNCI';
    end if;
  end if;

  -- Validasi semua baris satuan.
  for v_unit in select value, ordinality from jsonb_array_elements(data->'satuan') with ordinality loop
    v_unit_nama := btrim(coalesce(v_unit.value->>'satuan', ''));
    if v_unit_nama = '' then
      raise exception 'Nama satuan wajib diisi.';
    end if;
    if lower(v_unit_nama) = any(v_unit_seen) then
      raise exception 'Nama satuan tidak boleh sama.';
    end if;
    v_unit_seen := array_append(v_unit_seen, lower(v_unit_nama));

    v_konversi := nullif(btrim(coalesce(v_unit.value->>'konversi_ke_dasar', '')), '')::numeric;
    if v_unit.ordinality = 1 then
      if v_konversi is distinct from 1 then
        raise exception 'Konversi satuan dasar harus 1.';
      end if;
    elsif v_konversi is null or v_konversi <= 0 or v_konversi = 'Infinity' then
      raise exception 'Konversi satuan harus lebih dari 0.';
    end if;

    v_harga_beli := nullif(btrim(coalesce(v_unit.value->>'harga_beli', '')), '')::numeric;
    if v_harga_beli is not null and (v_harga_beli < 0 or v_harga_beli = 'Infinity') then
      raise exception 'Harga beli satuan harus nol atau positif.';
    end if;
  end loop;

  -- Validasi tautan barang CK (baca dari public.ck_harga_produk).
  if v_sumber = 'CK' then
    v_ck_jenis := nullif(btrim(coalesce(data->>'tautan_ck_jenis', '')), '')::ck.jenis_item;
    v_ck_id := nullif(btrim(coalesce(data->>'tautan_ck_item_id', '')), '')::uuid;
    if v_ck_jenis is null or v_ck_id is null then
      raise exception 'Pilih barang CK sebelum menyimpan.';
    end if;

    v_tautan_tetap := v_id is not null and v_lama.tautan_ck_jenis = v_ck_jenis and v_lama.tautan_ck_item_id = v_ck_id;

    select h.jenis_item, h.item_id, h.nama, h.satuan into v_ck
    from public.ck_harga_produk h
    where h.jenis_item = v_ck_jenis and h.item_id = v_ck_id;
    if not found and not v_tautan_tetap then
      raise exception 'Barang CK tidak ditemukan atau sudah tidak dijual.';
    end if;

    select b.nama into v_pemakai
    from outlet.bahan b
    where b.dihapus_pada is null
      and b.tautan_ck_jenis = v_ck_jenis
      and b.tautan_ck_item_id = v_ck_id
      and (v_id is null or b.id <> v_id)
    limit 1;
    if v_pemakai is not null then
      raise exception 'Barang CK sudah dipakai bahan %. Pilih barang lain.', v_pemakai;
    end if;

    if v_ck.satuan is not null then
      v_ck_satuan_ada := lower(btrim(v_ck.satuan)) = any(v_unit_seen);
      if not v_ck_satuan_ada then
        if v_tautan_tetap then
          raise exception 'Satuan % masih tertaut ke barang CK %. Nama satuan tidak bisa diubah atau dihapus.', v_ck.satuan, v_ck.nama;
        end if;
        raise exception 'Satuan % belum ada di bahan ini. Tambahkan di tabel Satuan bahan atau pilih barang CK lain.', v_ck.satuan;
      end if;
    end if;
  else
    v_ck_jenis := null;
    v_ck_id := null;
  end if;

  -- Pertahankan min_stok dan frekuensi_opname lama saat Monitor dimatikan.
  if v_id is not null and not v_monitor then
    v_min := coalesce(v_lama.min_stok, 0);
    v_frekuensi := v_lama.frekuensi_opname;
  else
    v_min := coalesce(nullif(btrim(coalesce(data->>'min_stok', '')), '')::numeric, case when v_id is not null then v_lama.min_stok else 0 end, 0);
    if v_min < 0 or v_min <> round(v_min, 3) then
      raise exception 'Stok minimum harus nol atau positif (maksimal 3 desimal).';
    end if;
    if data ? 'frekuensi_opname' then
      v_frekuensi := case when jsonb_typeof(data->'frekuensi_opname') = 'null' then null else data->'frekuensi_opname' end;
    else
      v_frekuensi := v_lama.frekuensi_opname;
    end if;
  end if;

  if v_id is null then
    insert into outlet.bahan (
      sku, nama, status, monitor, min_stok, frekuensi_opname,
      tautan_ck_jenis, tautan_ck_item_id, dibuat_oleh, dibuat_pada
    )
    values (
      v_sku, v_nama, v_status, v_monitor, v_min, v_frekuensi,
      v_ck_jenis, v_ck_id, auth.uid(), now()
    )
    returning id into v_id;
  else
    update outlet.bahan
    set sku = v_sku,
        nama = v_nama,
        status = v_status,
        monitor = v_monitor,
        min_stok = v_min,
        frekuensi_opname = v_frekuensi,
        tautan_ck_jenis = v_ck_jenis,
        tautan_ck_item_id = v_ck_id,
        diubah_oleh = auth.uid(),
        diubah_pada = now()
    where id = v_id;
  end if;

  -- Perbarui baris satuan di tempat agar id tetap stabil untuk rujukan resep Produk.
  for v_unit in select value, ordinality from jsonb_array_elements(data->'satuan') with ordinality loop
    v_match_id := null;
    if v_unit.ordinality = 1 then
      select u.id into v_match_id
      from outlet.bahan_satuan u
      where u.bahan_id = v_id and u.urutan = 1
      limit 1;
    else
      v_unit_raw_id := nullif(btrim(coalesce(v_unit.value->>'id', '')), '')::uuid;
      if v_unit_raw_id is not null then
        select u.id into v_match_id
        from outlet.bahan_satuan u
        where u.bahan_id = v_id and u.id = v_unit_raw_id and u.urutan > 1 and not (u.id = any(v_kept_ids))
        limit 1;
      end if;
      if v_match_id is null then
        select u.id into v_match_id
        from outlet.bahan_satuan u
        where u.bahan_id = v_id and u.urutan > 1
          and lower(btrim(u.satuan)) = lower(btrim(v_unit.value->>'satuan'))
          and not (u.id = any(v_kept_ids))
        limit 1;
      end if;
    end if;
    if v_match_id is not null then
      v_kept_ids := array_append(v_kept_ids, v_match_id);
    end if;
    v_satuan_map := v_satuan_map || jsonb_build_array(jsonb_build_object(
      'id', v_match_id,
      'urutan', v_unit.ordinality,
      'satuan', btrim(v_unit.value->>'satuan'),
      'konversi_ke_dasar', (v_unit.value->>'konversi_ke_dasar')::numeric,
      'sku', nullif(btrim(coalesce(v_unit.value->>'sku', '')), ''),
      'harga_beli', nullif(btrim(coalesce(v_unit.value->>'harga_beli', '')), '')::numeric,
      'status', case when coalesce(v_unit.value->>'status', 'aktif') = 'nonaktif' then 'nonaktif' else 'aktif' end
    ));
  end loop;

  delete from outlet.bahan_satuan
  where bahan_id = v_id and not (id = any(v_kept_ids));

  -- Hindari bentrok nama unik sementara saat satuan 2 dan 3 bertukar nama.
  if cardinality(v_kept_ids) > 1 then
    update outlet.bahan_satuan
    set satuan = '__tmp_' || id::text
    where bahan_id = v_id and urutan > 1 and id = any(v_kept_ids);
  end if;

  for v_unit_row in select value from jsonb_array_elements(v_satuan_map) loop
    v_match_id := nullif(v_unit_row.value->>'id', '')::uuid;
    if v_match_id is not null then
      update outlet.bahan_satuan
      set urutan = (v_unit_row.value->>'urutan')::smallint,
          satuan = v_unit_row.value->>'satuan',
          konversi_ke_dasar = (v_unit_row.value->>'konversi_ke_dasar')::numeric,
          sku = nullif(v_unit_row.value->>'sku', ''),
          harga_beli = nullif(v_unit_row.value->>'harga_beli', '')::numeric,
          status = v_unit_row.value->>'status'
      where id = v_match_id and bahan_id = v_id;
    else
      insert into outlet.bahan_satuan (bahan_id, urutan, satuan, konversi_ke_dasar, sku, harga_beli, status)
      values (
        v_id,
        (v_unit_row.value->>'urutan')::smallint,
        v_unit_row.value->>'satuan',
        (v_unit_row.value->>'konversi_ke_dasar')::numeric,
        nullif(v_unit_row.value->>'sku', ''),
        nullif(v_unit_row.value->>'harga_beli', '')::numeric,
        v_unit_row.value->>'status'
      );
    end if;
  end loop;

  -- Validasi & simpan pengaturan berlaku, minimum, dan harga modal awal per outlet.
  if data ? 'outlet' then
    if jsonb_typeof(data->'outlet') is distinct from 'array' then
      raise exception 'Data pengaturan outlet tidak valid.';
    end if;

    for v_outlet_item in select value from jsonb_array_elements(data->'outlet') loop
      v_outlet_id := btrim(coalesce(v_outlet_item.value->>'outlet_id', ''));
      if v_outlet_id = '' or v_outlet_id in ('00', 'HO') then
        raise exception 'Outlet % tidak bisa dipakai untuk bahan outlet.', coalesce(nullif(v_outlet_id, ''), '(kosong)');
      end if;
      if not exists (select 1 from hrd.outlet where id = v_outlet_id) then
        raise exception 'Outlet % tidak ditemukan.', v_outlet_id;
      end if;

      v_berlaku := coalesce((v_outlet_item.value->>'berlaku')::boolean, false);
      select coalesce(s.saldo, 0) into v_saldo
      from outlet.stok_saldo s
      where s.outlet_id = v_outlet_id and s.bahan_id = v_id;
      v_saldo := coalesce(v_saldo, 0);

      if not v_berlaku and v_saldo <> 0 then
        raise exception 'Outlet % hanya bisa dilepas saat stoknya 0 (stok sekarang %).', v_outlet_id, v_saldo;
      end if;

      -- Pertahankan min_stok per outlet lama saat Monitor dimatikan.
      if not v_monitor and v_berlaku then
        select bo.min_stok into v_min_outlet
        from outlet.bahan_outlet bo
        where bo.bahan_id = v_id and bo.outlet_id = v_outlet_id;
      elsif not v_berlaku then
        v_min_outlet := null;
      else
        v_min_outlet := nullif(btrim(coalesce(v_outlet_item.value->>'min_stok', '')), '')::numeric;
        if v_min_outlet is not null and (v_min_outlet < 0 or v_min_outlet <> round(v_min_outlet, 3)) then
          raise exception 'Stok minimum outlet % tidak valid.', v_outlet_id;
        end if;
      end if;

      v_punya_kartu := exists (
        select 1 from outlet.kartu_stok k
        where k.outlet_id = v_outlet_id and k.bahan_id = v_id
      );
      if not v_berlaku then
        v_modal_awal := null;
      elsif v_punya_kartu then
        select bo.harga_modal_awal into v_modal_awal
        from outlet.bahan_outlet bo
        where bo.bahan_id = v_id and bo.outlet_id = v_outlet_id;
      else
        v_modal_awal := nullif(btrim(coalesce(v_outlet_item.value->>'harga_modal_awal', '')), '')::numeric;
        if v_modal_awal is not null and (v_modal_awal < 0 or v_modal_awal = 'Infinity') then
          raise exception 'Harga modal awal outlet % tidak valid.', v_outlet_id;
        end if;
      end if;

      insert into outlet.bahan_outlet (bahan_id, outlet_id, berlaku, min_stok, harga_modal_awal)
      values (v_id, v_outlet_id, v_berlaku, v_min_outlet, v_modal_awal)
      on conflict (bahan_id, outlet_id) do update
        set berlaku = excluded.berlaku,
            min_stok = excluded.min_stok,
            harga_modal_awal = excluded.harga_modal_awal;

      if v_berlaku then
        insert into outlet.stok_saldo (outlet_id, bahan_id, saldo, harga_modal, status_stok)
        values (
          v_outlet_id, v_id, 0, v_modal_awal,
          outlet.hitung_status_stok(0, v_monitor, coalesce(v_min_outlet, v_min))
        )
        on conflict (outlet_id, bahan_id) do update
          set harga_modal = case when v_punya_kartu then outlet.stok_saldo.harga_modal else excluded.harga_modal end;
      end if;
    end loop;
  end if;

  perform outlet.sinkron_status_saldo(v_id);

  return (
    select item
    from jsonb_array_elements(public.outlet_daftar_bahan()) item
    where item->>'id' = v_id::text
    limit 1
  );
end $$;

-- Hapus lunak Bahan Baku Outlet (khusus Owner dan Manager). Melepas pasangan CK saat berhasil.
create function public.outlet_hapus_bahan(data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := nullif(btrim(coalesce(data->>'id', '')), '')::uuid;
  v_daftar jsonb;
  v_dasar text;
begin
  perform outlet.periksa_tulis_bahan(true);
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

  if v_daftar is not null then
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

-- Rekap Inventori Stok Outlet (satu baris per pasangan outlet & bahan aktif yang berlaku).
create function public.outlet_rekap_stok(data jsonb default '{}'::jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_outlet text;
  v_mulai date := coalesce(nullif(btrim(coalesce(data->>'mulai', '')), '')::date, date_trunc('month', (now() at time zone 'Asia/Jakarta')::date)::date);
  v_akhir date := coalesce(nullif(btrim(coalesce(data->>'akhir', '')), '')::date, (date_trunc('month', (now() at time zone 'Asia/Jakarta')::date) + interval '1 month - 1 day')::date);
begin
  v_outlet := outlet.periksa_outlet_stok(data->>'outlet_id', false);
  if v_mulai > v_akhir then
    raise exception 'PERIODE_TERBALIK';
  end if;

  return coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'id', o.id || ':' || b.id::text,
        'outlet_id', o.id,
        'outlet_nama', o.nama,
        'bahan_id', b.id,
        'sku', b.sku,
        'nama', b.nama,
        'satuan_dasar', u.satuan,
        'sumber', case when b.tautan_ck_item_id is not null then 'CK' else 'Supplier luar' end,
        'monitor', b.monitor,
        'min_stok', case when b.monitor then coalesce(bo.min_stok, b.min_stok) else null end,
        'awal', r.awal,
        'faktur', r.faktur,
        'terima_mutasi', r.terima_mutasi,
        'masuk', r.faktur + r.terima_mutasi,
        'terbuang', r.terbuang,
        'kirim_mutasi', r.kirim_mutasi,
        'keluar', r.terbuang + r.kirim_mutasi,
        'selisih_hitung', r.selisih_hitung,
        'telat_input', r.telat_input,
        'selisih_opname', r.selisih_hitung + r.telat_input,
        'saldo_akhir', r.akhir,
        'status_stok', outlet.hitung_status_stok(r.akhir, b.monitor, coalesce(bo.min_stok, b.min_stok))
      )
      order by lower(b.nama), o.id, b.id
    )
    from outlet.bahan_outlet bo
    join outlet.bahan b on b.id = bo.bahan_id and b.dihapus_pada is null and b.status = 'aktif'
    join hrd.outlet o on o.id = bo.outlet_id and o.id not in ('00', 'HO')
    left join outlet.bahan_satuan u on u.bahan_id = b.id and u.urutan = 1
    cross join lateral (
      select
        coalesce(sum(k.perubahan) filter (where k.tanggal < v_mulai or k.kolom_daftar = 'Awal'), 0) as awal,
        coalesce(sum(k.perubahan) filter (where k.tanggal >= v_mulai and k.kolom_daftar = 'Faktur'), 0) as faktur,
        coalesce(sum(k.perubahan) filter (where k.tanggal >= v_mulai and k.kolom_daftar = 'Terima Mutasi'), 0) as terima_mutasi,
        coalesce(-sum(k.perubahan) filter (where k.tanggal >= v_mulai and k.kolom_daftar = 'Terbuang'), 0) as terbuang,
        coalesce(-sum(k.perubahan) filter (where k.tanggal >= v_mulai and k.kolom_daftar = 'Kirim Mutasi'), 0) as kirim_mutasi,
        coalesce(sum(k.perubahan) filter (where k.tanggal >= v_mulai and k.kolom_daftar = 'Selisih Hitung'), 0) as selisih_hitung,
        coalesce(sum(k.perubahan) filter (where k.tanggal >= v_mulai and k.kolom_daftar = 'Telat Input'), 0) as telat_input,
        coalesce(sum(k.perubahan), 0) as akhir
      from outlet.kartu_stok k
      where k.outlet_id = o.id
        and k.bahan_id = b.id
        and k.tanggal <= v_akhir
    ) r
    where bo.berlaku
      and (v_outlet is null or o.id = v_outlet)
  ), '[]'::jsonb);
end $$;

-- Detail Stok per pasangan outlet & bahan (kartu stok hanya baca & Riwayat Harga Beli).
create function public.outlet_detail_stok(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_outlet text;
  v_bahan_id uuid := nullif(btrim(coalesce(data->>'bahan_id', '')), '')::uuid;
  v_hasil jsonb;
begin
  v_outlet := outlet.periksa_outlet_stok(data->>'outlet_id', true);
  if v_bahan_id is null then
    raise exception 'TIDAK_DITEMUKAN';
  end if;

  select jsonb_build_object(
    'outlet_id', o.id,
    'outlet_nama', o.nama,
    'bahan_id', b.id,
    'sku', b.sku,
    'nama', b.nama,
    'satuan_dasar', u.satuan,
    'sumber', case when b.tautan_ck_item_id is not null then 'CK' else 'Supplier luar' end,
    'monitor', b.monitor,
    'min_stok', case when b.monitor then coalesce(bo.min_stok, b.min_stok) else null end,
    'saldo', coalesce(s.saldo, 0),
    'harga_modal', coalesce(s.harga_modal, bo.harga_modal_awal),
    'status_stok', outlet.hitung_status_stok(coalesce(s.saldo, 0), b.monitor, coalesce(bo.min_stok, b.min_stok)),
    'terakhir_opname', s.terakhir_opname,
    'satuan', coalesce((
      select jsonb_agg(jsonb_build_object(
        'satuan', su.satuan,
        'konversi_ke_dasar', su.konversi_ke_dasar,
        'urutan', su.urutan
      ) order by su.urutan)
      from outlet.bahan_satuan su
      where su.bahan_id = b.id and (su.status = 'aktif' or su.urutan = 1)
    ), '[]'::jsonb),
    'kartu_stok', coalesce((
      select jsonb_agg(jsonb_build_object(
        'urutan_simpan', k.urutan_simpan,
        'tanggal', k.tanggal,
        'jenis_mutasi', k.jenis_mutasi,
        'kolom_daftar', k.kolom_daftar,
        'perubahan', k.perubahan,
        'stok_setelah', k.stok_setelah,
        'jenis_dokumen', k.jenis_dokumen,
        'dokumen_id', k.dokumen_id,
        'catatan', k.catatan,
        'dibuat_pada', k.dibuat_pada
      ) order by k.urutan_simpan desc)
      from outlet.kartu_stok k
      where k.outlet_id = o.id and k.bahan_id = b.id
    ), '[]'::jsonb),
    'riwayat_harga', '[]'::jsonb
  )
  into v_hasil
  from outlet.bahan_outlet bo
  join outlet.bahan b on b.id = bo.bahan_id and b.dihapus_pada is null
  join hrd.outlet o on o.id = bo.outlet_id and o.id not in ('00', 'HO')
  left join outlet.bahan_satuan u on u.bahan_id = b.id and u.urutan = 1
  left join outlet.stok_saldo s on s.outlet_id = o.id and s.bahan_id = b.id
  where bo.outlet_id = v_outlet
    and bo.bahan_id = v_bahan_id
    and bo.berlaku;

  if v_hasil is null then
    raise exception 'TIDAK_DITEMUKAN';
  end if;

  return v_hasil;
end $$;

revoke all on function public.outlet_pilihan_ck(), public.outlet_daftar_bahan(),
  public.outlet_simpan_bahan(jsonb), public.outlet_hapus_bahan(jsonb),
  public.outlet_rekap_stok(jsonb), public.outlet_detail_stok(jsonb)
  from public, anon, authenticated;

grant execute on function public.outlet_pilihan_ck(), public.outlet_daftar_bahan(),
  public.outlet_simpan_bahan(jsonb), public.outlet_hapus_bahan(jsonb),
  public.outlet_rekap_stok(jsonb), public.outlet_detail_stok(jsonb)
  to authenticated;

-- Perbarui pemeriksaan pakai dan hapus outlet agar saldo 0 tanpa kartu stok tidak menghalangi hapus outlet baru.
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
$$;
revoke all on function hrd.outlet_dipakai(text) from public, anon, authenticated;

create or replace function public.outlet_hapus(data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  kode text := btrim(coalesce(data->>'kode', ''));
  awal hrd.outlet;
  sebelum jsonb;
begin
  perform hrd.periksa(array['owner', 'manager']::public.peran[]);
  perform pg_advisory_xact_lock(hashtext('hrd.outlet_simpan'));
  perform pg_advisory_xact_lock(hashtext('outlet.bahan_simpan'));

  if kode = '' or kode in ('00', 'HO') then
    raise exception 'Outlet tidak bisa dihapus.';
  end if;

  select * into awal from hrd.outlet where id = kode for update;
  if awal.id is null then
    raise exception 'Outlet tidak ditemukan.';
  end if;

  if hrd.outlet_dipakai(awal.id) then
    raise exception 'Outlet sudah dipakai sehingga tidak bisa dihapus. Ubah status menjadi Tutup.';
  end if;

  sebelum := hrd.outlet_snapshot(awal) - 'dipakai';
  delete from outlet.stok_saldo
  where outlet_id = awal.id
    and saldo = 0
    and not exists (
      select 1 from outlet.kartu_stok k
      where k.outlet_id = awal.id and k.bahan_id = outlet.stok_saldo.bahan_id
    );
  delete from outlet.bahan_outlet where outlet_id = awal.id;
  delete from hrd.titik_logistik where outlet_id = awal.id;
  delete from hrd.outlet where id = awal.id;

  insert into hrd.outlet_riwayat(outlet_id, outlet_uid, aksi, sebelum, sesudah)
  values (awal.id, awal.outlet_uid, 'hapus', sebelum, null);
end $$;
revoke all on function public.outlet_hapus(jsonb) from public, anon, authenticated;
grant execute on function public.outlet_hapus(jsonb) to authenticated;
