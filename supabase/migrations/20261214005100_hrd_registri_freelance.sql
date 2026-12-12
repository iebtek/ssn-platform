create table hrd.freelance (
  id uuid primary key default gen_random_uuid(),
  nama text not null check (char_length(nama) between 4 and 40),
  outlet_daftar_id text not null references hrd.outlet(id),
  pelaku_daftar_id text not null references hrd.karyawan(id),
  dibuat_pada timestamptz not null default statement_timestamp(),
  nomor_whatsapp text not null check (nomor_whatsapp ~ '^08[0-9]{7,12}$'),
  bank text not null check (char_length(bank) between 2 and 30),
  nomor_rekening text not null check (nomor_rekening ~ '^[0-9]{5,20}$'),
  atas_nama text not null check (char_length(atas_nama) between 2 and 40),
  constraint freelance_whatsapp_unik unique (nomor_whatsapp),
  constraint freelance_rekening_unik unique (nomor_rekening)
);

-- Apps Script juga mensyaratkan nama lengkap yang unik di registri freelance.
create unique index freelance_nama_unik on hrd.freelance (lower(nama));

alter table hrd.freelance enable row level security;
revoke all on hrd.freelance from public, anon, authenticated;

create function public.hrd_daftar_freelance(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  pelaku hrd.karyawan := hrd.pelaku_absen();
  nama_baru text := btrim(regexp_replace(coalesce(data->>'nama',''), '[[:space:]]+', ' ', 'g'));
  wa_baru text := regexp_replace(regexp_replace(coalesce(data->>'nomor_whatsapp',''), '[[:space:].-]', '', 'g'), '^\+?62', '0');
  rek_baru text := regexp_replace(coalesce(data->>'nomor_rekening',''), '[[:space:].-]', '', 'g');
  bank_baru text := btrim(regexp_replace(coalesce(data->>'bank',''), '[[:space:]]+', ' ', 'g'));
  atas_baru text := btrim(regexp_replace(coalesce(data->>'atas_nama',''), '[[:space:]]+', ' ', 'g'));
  id_baru uuid;
  duplikat text[];
begin
  if nama_baru !~ '^[[:alpha:]][[:alpha:]''.-]*( [[:alpha:]][[:alpha:]''.-]*)+$'
    or char_length(nama_baru) not between 4 and 40 then
    raise exception 'Isi nama lengkap freelance (2 kata atau lebih, maksimal 40 karakter).';
  end if;
  if wa_baru !~ '^08[0-9]{7,12}$' then
    raise exception 'Isi nomor WhatsApp yang valid.';
  end if;
  if rek_baru !~ '^[0-9]{5,20}$' then
    raise exception 'Nomor rekening atau e-wallet harus terdiri dari 5–20 digit.';
  end if;
  if char_length(bank_baru) not between 2 and 30 or char_length(atas_baru) not between 2 and 40 then
    raise exception 'Isi bank atau e-wallet dan nama pemilik rekening.';
  end if;

  insert into hrd.freelance(nama, outlet_daftar_id, pelaku_daftar_id, nomor_whatsapp, bank, nomor_rekening, atas_nama)
  values (nama_baru, pelaku.outlet_id, pelaku.id, wa_baru, bank_baru, rek_baru, atas_baru)
  on conflict do nothing returning id into id_baru;
  if id_baru is not null then
    return jsonb_build_object('id', id_baru, 'nama', nama_baru);
  end if;

  duplikat := array_remove(array[
    case when exists(select from hrd.freelance where nomor_whatsapp=wa_baru) then 'nomor_whatsapp' end,
    case when exists(select from hrd.freelance where nomor_rekening=rek_baru) then 'nomor_rekening' end
  ], null);
  if cardinality(duplikat)>0 then
    return jsonb_build_object('duplikat', duplikat);
  end if;
  raise exception 'Nama sudah terdaftar. Cari di daftar freelance.';
end $$;

create function public.hrd_cari_freelance() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  hasil jsonb;
begin
  perform hrd.pelaku_absen();
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', f.id,
    'nama', f.nama,
    'outlet_daftar_id', o.id,
    'outlet_daftar', o.nama,
    'tanggal_daftar', (f.dibuat_pada at time zone 'Asia/Jakarta')::date
  ) order by lower(f.nama), f.id), '[]'::jsonb)
  into hasil
  from hrd.freelance f join hrd.outlet o on o.id=f.outlet_daftar_id;
  return hasil;
end $$;

revoke all on function public.hrd_daftar_freelance(jsonb), public.hrd_cari_freelance() from public, anon;
grant execute on function public.hrd_daftar_freelance(jsonb), public.hrd_cari_freelance() to authenticated;
