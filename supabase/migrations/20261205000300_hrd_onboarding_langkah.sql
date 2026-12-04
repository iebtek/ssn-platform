create function hrd.mulai_onboarding() returns trigger
language plpgsql set search_path = '' as $$
declare karyawan text;
begin
  if new.jenis <> 'daftar_baru' or new.status <> 'Disetujui' or old.status = 'Disetujui' then return new; end if;
  karyawan := coalesce(new.karyawan_id, (select id from hrd.karyawan where akun_id = new.pengaju_id));
  if karyawan is null then raise exception 'KARYAWAN_ONBOARDING_TIDAK_DITEMUKAN'; end if;
  insert into hrd.onboarding_langkah (karyawan_id, langkah, mulai)
    select karyawan, n, coalesce(new.diperiksa_pada,statement_timestamp()) from generate_series(1,7) n
    on conflict do nothing;
  return new;
end $$;

create trigger hrd_mulai_onboarding after update of status on hrd.pengajuan_data
  for each row execute function hrd.mulai_onboarding();

create function hrd.langkah_onboarding(karyawan text)
returns table (langkah smallint, mulai timestamptz, selesai timestamptz, tuntas boolean, dibaca integer, total integer)
language sql stable set search_path = '' as $$
  with panduan as (
    select d.kategori, c.versi_id, c.dikonfirmasi
    from hrd.panduan_karyawan(karyawan) d
    left join hrd.dokumen_konfirmasi c on c.karyawan_id = karyawan and c.versi_id = d.versi_konfirmasi_id
    where d.ikut_onboarding and d.kategori in ('Peraturan SN','SOP Outlet','SOP CK')
  ), bacaan as (
    select (case when kategori = 'Peraturan SN' then 2 else 3 end)::smallint as langkah,
      count(*)::integer as total, count(versi_id)::integer as dibaca, max(dikonfirmasi) as terakhir
      from panduan group by 1
  ), progres as (
    select l.langkah, l.mulai, case
      when l.langkah = 1 and nullif(btrim(k.nama_lengkap),'') is not null
        and k.tempat_lahir is not null and k.tanggal_lahir is not null and nullif(btrim(k.alamat),'') is not null
        and k.jenis_kelamin is not null and k.ukuran_seragam is not null
        and nullif(btrim(r.nik),'') is not null and nullif(btrim(r.kk),'') is not null then l.mulai
      when l.langkah in (2,3) then case when b.total = b.dibaca then b.terakhir end
      when l.langkah = 4 then s.ditandatangani
      else l.selesai end as selesai, b.dibaca, b.total
    from hrd.onboarding_langkah l join hrd.karyawan k on k.id = l.karyawan_id
    left join hrd.karyawan_rahasia r on r.karyawan_id = l.karyawan_id
    left join bacaan b on b.langkah = l.langkah
    left join hrd.spk s on s.karyawan_id = l.karyawan_id
    where l.karyawan_id = karyawan
  )
  select p.langkah,p.mulai,p.selesai,p.selesai is not null,p.dibaca,p.total from progres p order by p.langkah
$$;

create function public.hrd_onboarding_saya(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare karyawan text := hrd.karyawan_komunikasi();
begin
  perform hrd.periksa_komunikasi(array['owner','manager','hrd','crew']);
  return (
    select jsonb_build_object('id', k.id, 'nama', coalesce(nullif(k.nama_panggilan, ''), k.nama_lengkap),
      'outlet', o.nama, 'jabatan', k.jabatan,
      'langkah', (select jsonb_agg(to_jsonb(l) order by l.langkah) from hrd.langkah_onboarding(k.id) l),
      'spk', (select id from hrd.spk where karyawan_id = k.id))
    from hrd.karyawan k join hrd.outlet o on o.id = k.outlet_id
    where k.id = karyawan and exists (select from hrd.onboarding_langkah l where l.karyawan_id = k.id));
end $$;

create function public.hrd_daftar_onboarding(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  peran text := public.peran_saya()::text;
  outlet_spv text;
begin
  perform hrd.periksa_komunikasi(array['owner','hrd','crew']);
  if peran = 'crew' then
    select outlet_id into outlet_spv from hrd.karyawan
      where id = hrd.karyawan_komunikasi() and jabatan in ('SPV','Wakil SPV');
    if not found then raise exception using errcode = '42501', message = 'AKSES_DITOLAK'; end if;
  end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id',k.id,'nama',k.nama_lengkap,'outlet',o.nama,
    'langkah', l.langkah, 'pengingat', l.jumlah < 7 and now() >= l.mulai + interval '5 days') order by l.mulai desc, k.id)
    from hrd.karyawan k join hrd.outlet o on o.id = k.outlet_id cross join lateral (
      select jsonb_agg(to_jsonb(x) order by x.langkah) langkah, min(x.mulai) mulai,
        count(*) filter (where x.tuntas) jumlah from hrd.langkah_onboarding(k.id) x
    ) l
    where l.langkah is not null and (outlet_spv is null or k.outlet_id = outlet_spv)), '[]');
end $$;

create function public.hrd_centang_onboarding(data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  peran text := public.peran_saya()::text;
  langkah_baru smallint := (data->>'langkah')::smallint;
  sasaran text := data->>'id';
begin
  perform hrd.periksa_komunikasi(array['owner','hrd','crew']);
  if langkah_baru is null or langkah_baru not between 5 and 7 or
    (peran = 'crew' and (langkah_baru <> 5 or not exists (
      select from hrd.karyawan petugas join hrd.karyawan k on k.outlet_id = petugas.outlet_id
        where petugas.id = hrd.karyawan_komunikasi() and petugas.jabatan in ('SPV','Wakil SPV') and k.id = sasaran)))
  then raise exception using errcode = '42501', message = 'AKSES_DITOLAK'; end if;

  update hrd.onboarding_langkah set selesai = coalesce(selesai,statement_timestamp()), pelaku = coalesce(pelaku,auth.uid())
    where karyawan_id = sasaran and langkah = langkah_baru;
  if not found then raise exception 'LANGKAH_TIDAK_DITEMUKAN'; end if;
end $$;

revoke all on function hrd.mulai_onboarding(), hrd.langkah_onboarding(text) from public, anon, authenticated;
revoke all on function public.hrd_onboarding_saya(jsonb), public.hrd_daftar_onboarding(jsonb),
  public.hrd_centang_onboarding(jsonb) from public, anon;
grant execute on function public.hrd_onboarding_saya(jsonb), public.hrd_daftar_onboarding(jsonb),
  public.hrd_centang_onboarding(jsonb) to authenticated;
