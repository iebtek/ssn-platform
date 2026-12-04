-- Penyimpanan privat M1. Akses aplikasi diberikan melalui RPC dengan pemeriksaan per aksi.
create table hrd.broadcast (
  id uuid primary key default gen_random_uuid(),
  judul text not null check (length(btrim(judul)) between 1 and 160),
  isi text not null check (length(btrim(isi)) between 1 and 30000),
  lampiran text unique,
  lampiran_nama text,
  lampiran_mime text check (lampiran_mime in ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')),
  target text not null check (target in ('semua', 'outlet', 'jabatan')),
  sasaran text[] not null default '{}',
  wajib boolean not null default false,
  batas date,
  pengirim uuid references auth.users(id) on delete set null,
  pengirim_peran public.peran not null,
  dikirim timestamptz not null default now(),
  check ((target = 'semua') = (cardinality(sasaran) = 0)),
  check (wajib = (batas is not null)),
  check ((lampiran is null) = (lampiran_nama is null) and (lampiran is null) = (lampiran_mime is null))
);

create table hrd.broadcast_penerima (
  broadcast_id uuid not null references hrd.broadcast(id),
  karyawan_id text not null references hrd.karyawan(id),
  dibaca timestamptz,
  dikonfirmasi timestamptz,
  diingatkan timestamptz,
  primary key (broadcast_id, karyawan_id)
);

create index hrd_broadcast_kotak_masuk on hrd.broadcast_penerima (karyawan_id, broadcast_id);

create table hrd.dokumen (
  id uuid primary key default gen_random_uuid(),
  drive_id text not null unique check (length(btrim(drive_id)) > 0),
  kategori text not null check (kategori in ('Peraturan SN', 'SOP Outlet', 'SOP CK', 'Panduan aplikasi', 'Template')),
  judul text not null check (length(btrim(judul)) between 1 and 250),
  target text not null default 'semua' check (target in ('semua', 'outlet', 'jabatan')),
  sasaran text[] not null default '{}',
  wajib boolean not null default false,
  ikut_onboarding boolean not null default false,
  versi_terbaru_id uuid,
  versi_tampil_id uuid,
  versi_konfirmasi_id uuid,
  sinkron_pada timestamptz not null default now(),
  check ((target = 'semua') = (cardinality(sasaran) = 0)),
  check ((versi_tampil_id is null) = (versi_konfirmasi_id is null))
);

create table hrd.dokumen_versi (
  id uuid primary key default gen_random_uuid(),
  dokumen_id uuid not null references hrd.dokumen(id),
  isi jsonb not null check (jsonb_typeof(isi) = 'array'),
  sidik bytea not null check (octet_length(sidik) = 32),
  sinkron_pada timestamptz not null default now(),
  jenis_perubahan text check (jenis_perubahan in ('kecil', 'penting')),
  catatan_perubahan text,
  unique (dokumen_id, id)
);

alter table hrd.dokumen
  add foreign key (id, versi_terbaru_id) references hrd.dokumen_versi (dokumen_id, id),
  add foreign key (id, versi_tampil_id) references hrd.dokumen_versi (dokumen_id, id),
  add foreign key (id, versi_konfirmasi_id) references hrd.dokumen_versi (dokumen_id, id);

create table hrd.dokumen_konfirmasi (
  karyawan_id text not null references hrd.karyawan(id),
  versi_id uuid not null references hrd.dokumen_versi(id),
  dikonfirmasi timestamptz not null default now(),
  primary key (karyawan_id, versi_id)
);

create table hrd.onboarding_langkah (
  karyawan_id text not null references hrd.karyawan(id),
  langkah smallint not null check (langkah between 1 and 7),
  mulai timestamptz not null default now(),
  selesai timestamptz,
  pelaku uuid references auth.users(id) on delete set null,
  primary key (karyawan_id, langkah)
);

create table hrd.spk (
  id uuid primary key default gen_random_uuid(),
  karyawan_id text not null unique references hrd.karyawan(id),
  versi_template_id uuid not null references hrd.dokumen_versi(id),
  isi jsonb not null check (jsonb_typeof(isi) = 'array'),
  tanda_tangan text not null unique,
  ditandatangani timestamptz not null default now(),
  akun uuid not null,
  perangkat text not null check (length(perangkat) between 1 and 512),
  sidik bytea not null check (octet_length(sidik) = 32)
);

alter table hrd.broadcast enable row level security;
alter table hrd.broadcast_penerima enable row level security;
alter table hrd.dokumen enable row level security;
alter table hrd.dokumen_versi enable row level security;
alter table hrd.dokumen_konfirmasi enable row level security;
alter table hrd.onboarding_langkah enable row level security;
alter table hrd.spk enable row level security;

revoke all on hrd.broadcast, hrd.broadcast_penerima, hrd.dokumen, hrd.dokumen_versi,
  hrd.dokumen_konfirmasi, hrd.onboarding_langkah, hrd.spk from public, anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('hrd-broadcast', 'hrd-broadcast', false, 8388608, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
  ('hrd-dokumen', 'hrd-dokumen', false, 8388608, array['image/jpeg', 'image/png', 'image/webp']),
  ('hrd-spk', 'hrd-spk', false, 1048576, array['image/png']);

create function hrd.karyawan_komunikasi() returns text
language sql stable set search_path = '' as $$
  select id from hrd.karyawan where akun_id = auth.uid()
    and (tanggal_keluar is null or tanggal_keluar > (now() at time zone 'Asia/Jakarta')::date)
$$;

create function hrd.periksa_komunikasi(peran text[]) returns void
language plpgsql stable set search_path = '' as $$
begin
  if not coalesce(public.peran_saya()::text = any(peran), false) then
    raise exception using errcode = '42501', message = 'AKSES_DITOLAK';
  end if;
end $$;

create function hrd.cocok_sasaran(target text, sasaran text[], outlet text, jabatan text) returns boolean
language sql immutable set search_path = '' as $$
  select case target when 'semua' then true when 'outlet' then outlet = any(sasaran)
    when 'jabatan' then jabatan = any(sasaran) else false end
$$;

create function hrd.periksa_sasaran(target text, sasaran text[]) returns void
language plpgsql stable set search_path = '' as $$
begin
  if target is null or sasaran is null or array_position(sasaran, null) is not null or
    (case target
      when 'semua' then cardinality(sasaran) <> 0
      when 'outlet' then cardinality(sasaran) = 0 or exists (
        select from unnest(sasaran) s where not exists (select from hrd.outlet where id = s and aktif))
      when 'jabatan' then cardinality(sasaran) = 0 or
        not sasaran <@ array['Staff', 'SPV', 'Wakil SPV', 'Kasir']
      else true
    end)
  then raise exception 'SASARAN_TIDAK_VALID'; end if;
end $$;

create function public.hrd_broadcast_sasaran(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  target text := data->>'target';
  sasaran text[] := array(select jsonb_array_elements_text(coalesce(data->'sasaran', '[]')));
begin
  perform hrd.periksa_komunikasi(array['owner','manager','hrd']);
  perform hrd.periksa_sasaran(target, sasaran);
  return jsonb_build_object(
    'outlet', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'nama', nama) order by id)
      from hrd.outlet where aktif), '[]'),
    'jumlah', (select count(*) from hrd.karyawan k
      where (k.tanggal_keluar is null or k.tanggal_keluar > (now() at time zone 'Asia/Jakarta')::date)
        and hrd.cocok_sasaran(target, sasaran, k.outlet_id, k.jabatan))
  );
end $$;

create function public.hrd_kirim_broadcast(data jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  hasil uuid;
  target text := data->>'target';
  sasaran text[] := array(select distinct jsonb_array_elements_text(coalesce(data->'sasaran', '[]')));
  berkas text := nullif(data->>'lampiran','');
  mime text;
  wajib boolean := coalesce((data->>'wajib')::boolean, false);
  batas date := nullif(data->>'batas','')::date;
begin
  perform hrd.periksa_komunikasi(array['owner','manager','hrd']);
  perform hrd.periksa_sasaran(target, sasaran);
  if wajib and (batas is null or batas < (now() at time zone 'Asia/Jakarta')::date) then
    raise exception 'BATAS_KONFIRMASI_TIDAK_VALID';
  end if;
  if berkas is not null then
    select metadata->>'mimetype' into mime from storage.objects
      where bucket_id = 'hrd-broadcast' and name = berkas
        and split_part(name,'/',1) = auth.uid()::text;
    if not found or mime not in ('image/jpeg','image/png','image/webp','application/pdf') then
      raise exception 'LAMPIRAN_TIDAK_VALID';
    end if;
  end if;
  insert into hrd.broadcast (judul, isi, lampiran, lampiran_nama, lampiran_mime, target, sasaran, wajib, batas, pengirim, pengirim_peran)
    values (btrim(data->>'judul'), btrim(data->>'isi'), berkas,
      case when berkas is not null then left(data->>'lampiran_nama',250) end, mime,
      target, sasaran, wajib, case when wajib then batas end, auth.uid(), public.peran_saya())
    returning id into hasil;
  insert into hrd.broadcast_penerima (broadcast_id, karyawan_id)
    select hasil, k.id from hrd.karyawan k
      where (k.tanggal_keluar is null or k.tanggal_keluar > (now() at time zone 'Asia/Jakarta')::date)
        and hrd.cocok_sasaran(target, sasaran, k.outlet_id, k.jabatan);
  if not found then raise exception 'TIDAK_ADA_PENERIMA'; end if;
  return hasil;
end $$;

create function public.hrd_daftar_broadcast(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform hrd.periksa_komunikasi(array['owner','manager','hrd']);
  return coalesce((select jsonb_agg(to_jsonb(x) order by x.dikirim desc, x.id) from (
    select b.id, b.judul, b.target, b.sasaran, b.wajib, b.dikirim,
      count(p.karyawan_id) as total, count(p.dikonfirmasi) as konfirmasi
    from hrd.broadcast b join hrd.broadcast_penerima p on p.broadcast_id = b.id
    group by b.id
  ) x), '[]');
end $$;

create function public.hrd_pengingat_broadcast(data jsonb) returns integer
language plpgsql security definer set search_path = '' as $$
declare jumlah integer;
begin
  perform hrd.periksa_komunikasi(array['owner','manager','hrd']);
  update hrd.broadcast_penerima p set diingatkan = statement_timestamp() from hrd.broadcast b
    where b.id = (data->>'id')::uuid and b.id = p.broadcast_id and b.wajib and p.dikonfirmasi is null;
  get diagnostics jumlah = row_count;
  return jumlah;
end $$;

create function public.hrd_pengumuman(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare karyawan text := hrd.karyawan_komunikasi();
begin
  perform hrd.periksa_komunikasi(array['owner','manager','hrd','crew']);
  return coalesce((select jsonb_agg(
    jsonb_build_object('id',b.id,'judul',b.judul,'isi',b.isi,'lampiran',b.lampiran,'lampiran_nama',b.lampiran_nama,
      'lampiran_mime',b.lampiran_mime,'wajib',b.wajib,'batas',b.batas,'pengirim_peran',b.pengirim_peran,
      'dikirim',b.dikirim,'dibaca',p.dibaca,'dikonfirmasi',p.dikonfirmasi,'diingatkan',p.diingatkan)
    order by b.dikirim desc, b.id)
    from hrd.broadcast_penerima p join hrd.broadcast b on b.id = p.broadcast_id
    where p.karyawan_id = karyawan and (data->>'id' is null or b.id = (data->>'id')::uuid)), '[]');
end $$;

create function public.hrd_baca_broadcast(data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare konfirmasi boolean := coalesce((data->>'konfirmasi')::boolean, false);
begin
  perform hrd.periksa_komunikasi(array['owner','manager','hrd','crew']);
  update hrd.broadcast_penerima p set dibaca = coalesce(p.dibaca, statement_timestamp()),
    dikonfirmasi = case when konfirmasi then coalesce(p.dikonfirmasi, statement_timestamp()) else p.dikonfirmasi end
    from hrd.broadcast b
    where b.id = (data->>'id')::uuid and b.id = p.broadcast_id
      and p.karyawan_id = hrd.karyawan_komunikasi() and (not konfirmasi or b.wajib);
  if not found then raise exception using errcode = '42501', message = 'AKSES_DITOLAK'; end if;
end $$;

create function public.hrd_baca_lampiran_broadcast(berkas text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from hrd.broadcast b join hrd.broadcast_penerima p on p.broadcast_id = b.id
    where b.lampiran = berkas and p.karyawan_id = hrd.karyawan_komunikasi()
      and public.peran_saya()::text in ('owner','manager','hrd','crew'))
$$;

create policy hrd_broadcast_baca on storage.objects for select to authenticated
  using (bucket_id = 'hrd-broadcast' and public.hrd_baca_lampiran_broadcast(name));

create policy hrd_broadcast_unggah on storage.objects for insert to authenticated
  with check (bucket_id = 'hrd-broadcast' and split_part(name,'/',1) = auth.uid()::text
    and public.peran_saya()::text in ('owner','manager','hrd'));

revoke all on function hrd.karyawan_komunikasi(), hrd.periksa_komunikasi(text[]), hrd.cocok_sasaran(text,text[],text,text),
  hrd.periksa_sasaran(text,text[]) from public, anon, authenticated;
revoke all on function public.hrd_broadcast_sasaran(jsonb), public.hrd_kirim_broadcast(jsonb), public.hrd_daftar_broadcast(jsonb),
  public.hrd_pengingat_broadcast(jsonb), public.hrd_pengumuman(jsonb), public.hrd_baca_broadcast(jsonb),
  public.hrd_baca_lampiran_broadcast(text) from public, anon;
grant execute on function public.hrd_broadcast_sasaran(jsonb), public.hrd_kirim_broadcast(jsonb), public.hrd_daftar_broadcast(jsonb),
  public.hrd_pengingat_broadcast(jsonb), public.hrd_pengumuman(jsonb), public.hrd_baca_broadcast(jsonb),
  public.hrd_baca_lampiran_broadcast(text) to authenticated;
