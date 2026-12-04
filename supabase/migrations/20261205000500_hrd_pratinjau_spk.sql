create function hrd.template_spk(karyawan text)
returns table (versi_id uuid, isi jsonb, kolom jsonb)
language sql stable set search_path = '' as $$
  with template as (
    select d.versi_tampil_id
    from hrd.dokumen d
    where d.kategori = 'Template' and d.versi_tampil_id is not null
  )
  select v.id, v.isi, jsonb_build_object(
    'nama', k.nama_lengkap, 'id', k.id, 'jabatan', k.jabatan,
    'outlet', o.nama, 'tgl_mulai', coalesce(k.tanggal_tercatat, (l.mulai at time zone 'Asia/Jakarta')::date)
  )
  from hrd.karyawan k
  join hrd.outlet o on o.id = k.outlet_id
  join hrd.onboarding_langkah l on l.karyawan_id = k.id and l.langkah = 4
  join template t on (select count(*) from template) = 1
  join hrd.dokumen_versi v on v.id = t.versi_tampil_id
  where k.id = karyawan and not exists (select from hrd.spk s where s.karyawan_id = k.id)
$$;

create function public.hrd_pratinjau_spk(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform hrd.periksa_komunikasi(array['crew']);
  return (select to_jsonb(t) from hrd.template_spk(hrd.karyawan_komunikasi()) t);
end $$;

create or replace function public.hrd_baca_gambar_dokumen(berkas text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.peran_saya()::text in ('owner','hrd') or exists (
    select from hrd.panduan_karyawan(hrd.karyawan_komunikasi()) d
      join hrd.dokumen_versi v on v.id = d.versi_tampil_id
    where v.isi @> jsonb_build_array(jsonb_build_object('jenis','gambar','berkas',berkas))
    and public.peran_saya()::text in ('owner','manager','hrd','crew'))
  or (public.peran_saya()::text = 'crew' and exists (
    select from hrd.template_spk(hrd.karyawan_komunikasi()) t
    where t.isi @> jsonb_build_array(jsonb_build_object('jenis','gambar','berkas',berkas))));
$$;

revoke all on function hrd.template_spk(text), public.hrd_pratinjau_spk(jsonb) from public, anon, authenticated;
grant execute on function public.hrd_pratinjau_spk(jsonb) to authenticated;
