create extension if not exists pgcrypto with schema extensions;

create function hrd.ada_wajib_belum_konfirmasi(karyawan text) returns boolean
language sql stable set search_path = '' as $$
  select exists (
    select from hrd.broadcast_penerima p join hrd.broadcast b on b.id = p.broadcast_id
    where p.karyawan_id = karyawan and b.wajib and p.dikonfirmasi is null
  ) or exists (
    select from hrd.panduan_karyawan(karyawan) d
    where d.wajib and not exists (
      select from hrd.dokumen_konfirmasi c
      where c.karyawan_id = karyawan and c.versi_id = d.versi_konfirmasi_id
    )
  )
$$;
revoke all on function hrd.ada_wajib_belum_konfirmasi(text) from public, anon, authenticated;

-- Basis awal belum pernah menerima tanda tangan. Simpan PNG bersama isi dalam satu transaksi.
alter table hrd.spk alter column tanda_tangan type bytea using decode(tanda_tangan, 'base64');
alter table hrd.spk drop constraint spk_tanda_tangan_key;
alter table hrd.spk add check (octet_length(tanda_tangan) between 45 and 204800);

create function hrd.isi_template_spk(blok jsonb, kolom jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select case jsonb_typeof(blok)
    when 'array' then coalesce((
      select jsonb_agg(hrd.isi_template_spk(value, kolom) order by n)
      from jsonb_array_elements(blok) with ordinality b(value,n)
    ), '[]')
    when 'object' then (
      select jsonb_object_agg(key, case when key in ('jenis','berkas') then value
        else hrd.isi_template_spk(value, kolom) end)
      from jsonb_each(blok)
    )
    when 'string' then to_jsonb(coalesce((
      select string_agg(coalesce(kolom->>(m[1]),m[2]), '' order by n)
      from regexp_matches(blok #>> '{}', '\{\{(nama|jabatan|outlet|tgl_mulai|id)\}\}|([^\{]+|\{)', 'g')
        with ordinality r(m,n)
    ), ''))
    else blok end
$$;

create function public.hrd_tandatangani_spk(data jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  karyawan text := hrd.karyawan_komunikasi();
  template record;
  isi_final jsonb;
  png bytea;
  perangkat_baru text := left(btrim(coalesce(data->>'perangkat','')),512);
  hasil uuid;
begin
  perform hrd.periksa_komunikasi(array['crew']);
  if karyawan is null then raise exception using errcode = '42501', message = 'AKSES_DITOLAK'; end if;
  if data->'dibaca' is distinct from 'true'::jsonb then raise exception 'SPK_BELUM_DIBACA'; end if;
  if coalesce(length(data->>'png'),0) not between 60 and 273068
    or data->>'png' !~ '^[A-Za-z0-9+/]+={0,2}$' then raise exception 'PNG_TIDAK_VALID'; end if;
  begin
    png := decode(data->>'png','base64');
  exception when invalid_parameter_value then
    raise exception 'PNG_TIDAK_VALID';
  end;
  if octet_length(png) not between 45 and 204800
    or substring(png from 1 for 16) <> decode('89504e470d0a1a0a0000000d49484452','hex')
    or substring(png from octet_length(png)-11) <> decode('0000000049454e44ae426082','hex')
    or substring(png from 17 for 4) not between decode('00000001','hex') and decode('00000800','hex')
    or substring(png from 21 for 4) not between decode('00000001','hex') and decode('00000800','hex')
    then raise exception 'PNG_TIDAK_VALID'; end if;
  perform from hrd.karyawan k where k.id = karyawan for update;
  if exists (select from hrd.spk where karyawan_id = karyawan) then raise exception 'SPK_SUDAH_DITANDATANGANI'; end if;
  select * into template from hrd.template_spk(karyawan);
  if not found then raise exception 'TEMPLATE_SPK_TIDAK_TERSEDIA'; end if;
  if template.versi_id::text is distinct from data->>'versi_id'
    or template.kolom is distinct from data->'kolom' then raise exception 'SPK_SUDAH_BERUBAH'; end if;
  isi_final := hrd.isi_template_spk(template.isi,template.kolom);
  insert into hrd.spk(karyawan_id,versi_template_id,isi,tanda_tangan,ditandatangani,akun,perangkat,sidik)
  values (karyawan,template.versi_id,isi_final,png,statement_timestamp(),auth.uid(),
    coalesce(nullif(perangkat_baru,''),'Tidak tersedia'),extensions.digest(convert_to(isi_final::text,'UTF8') || png,'sha256'))
  returning id into hasil;
  return hasil;
end $$;

create function public.hrd_spk_saya(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform hrd.periksa_komunikasi(array['crew']);
  return (select jsonb_build_object('id', s.id, 'isi', s.isi, 'png', replace(encode(s.tanda_tangan,'base64'),chr(10),''),
    'ditandatangani', s.ditandatangani, 'sidik', encode(s.sidik,'hex'))
    from hrd.spk s where s.karyawan_id = hrd.karyawan_komunikasi());
end $$;

create function public.hrd_menu_onboarding(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare karyawan text := hrd.karyawan_komunikasi();
begin
  perform hrd.periksa_komunikasi(array['crew']);
  return jsonb_build_object(
    'aktif', exists (select from hrd.langkah_onboarding(karyawan) l where not l.tuntas),
    'tim', exists (select from hrd.karyawan k where k.id = karyawan and k.jabatan in ('SPV','Wakil SPV'))
  );
end $$;

create or replace function public.hrd_baca_gambar_dokumen(berkas text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.peran_saya()::text in ('owner','hrd') or exists (
    select from hrd.panduan_karyawan(hrd.karyawan_komunikasi()) d
      join hrd.dokumen_versi v on v.id = d.versi_tampil_id
    where v.isi @> jsonb_build_array(jsonb_build_object('jenis','gambar','berkas',berkas))
    and public.peran_saya()::text in ('owner','manager','hrd','crew'))
  or (public.peran_saya()::text = 'crew' and exists (
    select from (
      select t.isi from hrd.template_spk(hrd.karyawan_komunikasi()) t
      union all
      select s.isi from hrd.spk s where s.karyawan_id = hrd.karyawan_komunikasi()
    ) t where t.isi @> jsonb_build_array(jsonb_build_object('jenis','gambar','berkas',berkas))));
$$;

revoke all on function hrd.isi_template_spk(jsonb,jsonb) from public, anon, authenticated;
revoke all on function public.hrd_tandatangani_spk(jsonb), public.hrd_spk_saya(jsonb),
  public.hrd_menu_onboarding(jsonb) from public, anon;
grant execute on function public.hrd_tandatangani_spk(jsonb), public.hrd_spk_saya(jsonb),
  public.hrd_menu_onboarding(jsonb) to authenticated;
