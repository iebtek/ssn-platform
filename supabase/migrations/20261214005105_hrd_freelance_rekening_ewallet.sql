create function hrd.penyedia_dompet_freelance(nama text) returns boolean
language sql immutable strict set search_path='' as $$
  select lower(btrim(nama)) in ('dana','ovo','gopay','shopeepay','linkaja')
$$;

create function hrd.kunci_dompet_freelance(nomor text) returns text
language sql immutable strict set search_path='' as $$
  select case when nomor ~ '^628[0-9]{7,12}$' then '0'||substr(nomor,3) else nomor end
$$;

alter table hrd.freelance add column e_wallet boolean not null default false;
update hrd.freelance set e_wallet=true where hrd.penyedia_dompet_freelance(bank);
create index freelance_dompet_pencarian on hrd.freelance (hrd.kunci_dompet_freelance(nomor_rekening)) where e_wallet;

create or replace function public.hrd_daftar_freelance(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  pelaku hrd.karyawan := hrd.pelaku_absen();
  nama_baru text := btrim(regexp_replace(coalesce(data->>'nama',''), '[[:space:]]+', ' ', 'g'));
  wa_baru text := regexp_replace(regexp_replace(coalesce(data->>'nomor_whatsapp',''), '[[:space:].-]', '', 'g'), '^\+?62', '0');
  rek_baru text := regexp_replace(coalesce(data->>'nomor_rekening',''), '[[:space:].-]', '', 'g');
  bank_baru text := btrim(regexp_replace(coalesce(data->>'bank',''), '[[:space:]]+', ' ', 'g'));
  atas_baru text := btrim(regexp_replace(coalesce(data->>'atas_nama',''), '[[:space:]]+', ' ', 'g'));
  dompet boolean := coalesce((data->>'e_wallet')::boolean,false) or hrd.penyedia_dompet_freelance(bank_baru);
  kunci_rek text;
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
  if dompet and rek_baru ~ '^\+628[0-9]{7,12}$' then
    rek_baru:=substr(rek_baru,2);
  end if;
  if rek_baru !~ '^[0-9]{5,20}$' then
    raise exception 'Nomor rekening atau e-wallet harus terdiri dari 5–20 digit.';
  end if;
  if char_length(bank_baru) not between 2 and 30 or char_length(atas_baru) not between 2 and 40 then
    raise exception 'Isi bank atau e-wallet dan nama pemilik rekening.';
  end if;

  kunci_rek:=hrd.kunci_dompet_freelance(rek_baru);
  if dompet then
    -- Menyamakan format lama tanpa mengoreksi atau menghapus baris registri yang sudah ada.
    perform pg_advisory_xact_lock(5103,hashtext(kunci_rek));
  end if;
  if not dompet or not exists (select from hrd.freelance f
    where f.e_wallet and hrd.kunci_dompet_freelance(f.nomor_rekening)=kunci_rek) then
    insert into hrd.freelance(nama,outlet_daftar_id,pelaku_daftar_id,nomor_whatsapp,bank,nomor_rekening,atas_nama,e_wallet)
    values (nama_baru,pelaku.outlet_id,pelaku.id,wa_baru,bank_baru,rek_baru,atas_baru,dompet)
    on conflict do nothing returning id into id_baru;
  end if;
  if id_baru is not null then
    return jsonb_build_object('id', id_baru, 'nama', nama_baru);
  end if;

  duplikat := array_remove(array[
    case when exists(select from hrd.freelance where nomor_whatsapp=wa_baru) then 'nomor_whatsapp' end,
    case when exists(select from hrd.freelance f where f.nomor_rekening=rek_baru
      or (dompet and f.e_wallet and hrd.kunci_dompet_freelance(f.nomor_rekening)=kunci_rek)) then 'nomor_rekening' end
  ], null);
  if cardinality(duplikat)>0 then
    return jsonb_build_object('duplikat', duplikat);
  end if;
  raise exception 'Nama sudah terdaftar. Cari di daftar freelance.';
end $$;
