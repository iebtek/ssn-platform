-- Hanya fungsi sinkron server yang boleh mencatat isi hasil pembacaan Drive.
create function public.hrd_simpan_sinkron_dokumen(data jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  dok hrd.dokumen;
  blok jsonb := data->'isi';
  sidik_isi bytea;
  versi uuid;
begin
  if blok is null or jsonb_typeof(blok) <> 'array' then raise exception 'ISI_DOKUMEN_TIDAK_VALID'; end if;
  sidik_isi := sha256(convert_to(blok::text, 'UTF8'));
  insert into hrd.dokumen (drive_id, kategori, judul) values (data->>'drive_id', data->>'kategori', data->>'judul')
  on conflict (drive_id) do nothing;
  select * into strict dok from hrd.dokumen where drive_id = data->>'drive_id' for update;
  if exists (select from hrd.dokumen_versi where id = dok.versi_terbaru_id and sidik = sidik_isi)
    and (dok.judul, dok.kategori) is not distinct from (data->>'judul', data->>'kategori')
  then
    update hrd.dokumen set sinkron_pada = statement_timestamp() where id = dok.id;
    return false;
  end if;
  insert into hrd.dokumen_versi (dokumen_id, isi, sidik) values (dok.id, blok, sidik_isi) returning id into versi;
  update hrd.dokumen set
    judul = data->>'judul', kategori = data->>'kategori', versi_terbaru_id = versi,
    versi_tampil_id = case when kategori <> data->>'kategori' then null
      when not wajib and versi_tampil_id is not null then versi else versi_tampil_id end,
    versi_konfirmasi_id = case when kategori <> data->>'kategori' then null else versi_konfirmasi_id end,
    sinkron_pada = statement_timestamp()
    where id = dok.id;
  return true;
end $$;

create function public.hrd_daftar_dokumen(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform hrd.periksa_komunikasi(array['owner','hrd']);
  return coalesce((select jsonb_agg(jsonb_build_object(
    'id',id,'judul',judul,'kategori',kategori,'target',target,'sasaran',sasaran,
    'wajib',wajib,'ikut_onboarding',ikut_onboarding,'sinkron_pada',sinkron_pada,'versi_terbaru_id',versi_terbaru_id,
    'berubah',versi_tampil_id is not null and versi_terbaru_id <> versi_tampil_id,
    'status',case when versi_tampil_id is null then 'Baru · belum diatur' else 'Tampil' end)
    order by kategori, judul, id) from hrd.dokumen), '[]');
end $$;

create function public.hrd_atur_dokumen(data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  dok hrd.dokumen;
  target_baru text := data->>'target';
  sasaran_baru text[] := array(select distinct jsonb_array_elements_text(coalesce(data->'sasaran','[]')));
  wajib_baru boolean := coalesce((data->>'wajib')::boolean, false);
  ikut boolean := coalesce((data->>'ikut_onboarding')::boolean, false);
  perubahan text := nullif(data->>'perubahan','');
  catatan text := nullif(btrim(data->>'catatan_perubahan'),'');
begin
  perform hrd.periksa_komunikasi(array['owner','hrd']);
  perform hrd.periksa_sasaran(target_baru, sasaran_baru);
  select * into dok from hrd.dokumen where id = (data->>'id')::uuid for update;
  if not found or dok.versi_terbaru_id is null then raise exception 'DOKUMEN_TIDAK_DITEMUKAN'; end if;
  if dok.versi_terbaru_id is distinct from (data->>'versi_terbaru_id')::uuid then
    raise exception 'DOKUMEN_SUDAH_BERUBAH';
  end if;
  if dok.kategori = 'Template' and (target_baru <> 'semua' or wajib_baru or ikut) then
    raise exception 'PENGATURAN_TEMPLATE_TIDAK_VALID';
  end if;
  if dok.wajib and dok.versi_tampil_id is not null and dok.versi_tampil_id <> dok.versi_terbaru_id then
    if perubahan is null or perubahan not in ('kecil','penting') or catatan is null then
      raise exception 'ISI_JENIS_DAN_CATATAN_PERUBAHAN';
    end if;
    update hrd.dokumen_versi set jenis_perubahan = perubahan, catatan_perubahan = catatan where id = dok.versi_terbaru_id;
  end if;
  update hrd.dokumen set target = target_baru, sasaran = sasaran_baru, wajib = wajib_baru, ikut_onboarding = ikut,
    versi_tampil_id = dok.versi_terbaru_id,
    versi_konfirmasi_id = case when dok.versi_konfirmasi_id is null or perubahan = 'penting'
      or (wajib_baru and not dok.wajib) then dok.versi_terbaru_id else dok.versi_konfirmasi_id end
    where id = dok.id;
end $$;

create function hrd.panduan_karyawan(karyawan text) returns setof hrd.dokumen
language sql stable set search_path = '' as $$
  select d.* from hrd.dokumen d join hrd.karyawan k on k.id = karyawan
    where d.versi_tampil_id is not null and d.kategori <> 'Template'
      and hrd.cocok_sasaran(d.target, d.sasaran, k.outlet_id, k.jabatan)
$$;

create function public.hrd_panduan(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare karyawan text := hrd.karyawan_komunikasi();
begin
  perform hrd.periksa_komunikasi(array['owner','manager','hrd','crew']);
  return coalesce((select jsonb_agg(jsonb_build_object(
    'id',d.id,'judul',d.judul,'kategori',d.kategori,'wajib',d.wajib,'ikut_onboarding',d.ikut_onboarding,
    'versi_id',v.id,'isi',v.isi,'diperbarui',v.sinkron_pada,'catatan_perubahan',v.catatan_perubahan,
    'dikonfirmasi',k.dikonfirmasi) order by d.kategori,d.judul,d.id)
    from hrd.panduan_karyawan(karyawan) d join hrd.dokumen_versi v on v.id = d.versi_tampil_id
    left join hrd.dokumen_konfirmasi k on k.karyawan_id = karyawan and k.versi_id = d.versi_konfirmasi_id
    where data->>'id' is null or d.id = (data->>'id')::uuid), '[]');
end $$;

create function public.hrd_konfirmasi_panduan(data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  karyawan text := hrd.karyawan_komunikasi();
  dok hrd.dokumen;
begin
  perform hrd.periksa_komunikasi(array['owner','manager','hrd','crew']);
  perform from hrd.dokumen where id = (data->>'id')::uuid for update;
  select * into dok from hrd.panduan_karyawan(karyawan) where id = (data->>'id')::uuid;
  if not found then raise exception using errcode = '42501', message = 'AKSES_DITOLAK'; end if;
  if dok.versi_tampil_id is distinct from (data->>'versi_id')::uuid then raise exception 'DOKUMEN_SUDAH_BERUBAH'; end if;
  insert into hrd.dokumen_konfirmasi (karyawan_id, versi_id) values (karyawan,dok.versi_konfirmasi_id)
    on conflict do nothing;
end $$;

create function public.hrd_baca_gambar_dokumen(berkas text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.peran_saya()::text in ('owner','hrd') or exists (
    select from hrd.panduan_karyawan(hrd.karyawan_komunikasi()) d
      join hrd.dokumen_versi v on v.id = d.versi_tampil_id
    where v.isi @> jsonb_build_array(jsonb_build_object('jenis','gambar','berkas',berkas))
    and public.peran_saya()::text in ('owner','manager','hrd','crew'))
$$;

create policy hrd_dokumen_baca_gambar on storage.objects for select to authenticated
  using (bucket_id = 'hrd-dokumen' and public.hrd_baca_gambar_dokumen(name));

revoke all on function hrd.panduan_karyawan(text) from public, anon, authenticated;
revoke all on function public.hrd_simpan_sinkron_dokumen(jsonb) from public, anon, authenticated;
grant execute on function public.hrd_simpan_sinkron_dokumen(jsonb) to service_role;
revoke all on function public.hrd_daftar_dokumen(jsonb), public.hrd_atur_dokumen(jsonb), public.hrd_panduan(jsonb),
  public.hrd_konfirmasi_panduan(jsonb), public.hrd_baca_gambar_dokumen(text) from public, anon;
grant execute on function public.hrd_daftar_dokumen(jsonb), public.hrd_atur_dokumen(jsonb), public.hrd_panduan(jsonb),
  public.hrd_konfirmasi_panduan(jsonb), public.hrd_baca_gambar_dokumen(text) to authenticated;
