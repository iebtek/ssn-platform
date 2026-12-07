create table hrd.sumber_sinkron_dokumen (
  tunggal boolean primary key check (tunggal),
  folder_url text check (folder_url ~ '^https://drive[.]google[.]com/drive/folders/[A-Za-z0-9_-]+$')
);
alter table hrd.sumber_sinkron_dokumen enable row level security;
revoke all on table hrd.sumber_sinkron_dokumen from public, anon, authenticated;

-- Hanya fungsi sinkron server yang boleh mencatat isi hasil pembacaan Drive.
create or replace function public.hrd_simpan_sinkron_dokumen(data jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  dok hrd.dokumen;
  blok jsonb := data->'isi';
  sidik_isi bytea;
  versi uuid;
begin
  -- Catat sumber setelah seluruh sinkron berhasil, termasuk folder kosong.
  if data ? 'folder_url' and not (data ? 'drive_id') then
    insert into hrd.sumber_sinkron_dokumen(tunggal, folder_url) values (true, data->>'folder_url')
    on conflict (tunggal) do update set folder_url = excluded.folder_url;
    return false;
  end if;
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

create or replace function public.hrd_daftar_dokumen(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform hrd.periksa_komunikasi(array['owner','hrd']);
  return jsonb_build_object(
    'folder_url', (select folder_url from hrd.sumber_sinkron_dokumen where tunggal),
    'dokumen', coalesce((select jsonb_agg(jsonb_build_object(
    'id',id,'judul',judul,'kategori',kategori,'target',target,'sasaran',sasaran,
    'wajib',wajib,'ikut_onboarding',ikut_onboarding,'sinkron_pada',sinkron_pada,'versi_terbaru_id',versi_terbaru_id,
    'berubah',versi_tampil_id is not null and versi_terbaru_id <> versi_tampil_id,
    'status',case when versi_tampil_id is null then 'Baru · belum diatur' else 'Tampil' end)
    order by kategori, judul, id) from hrd.dokumen where data->>'target' is null or target = data->>'target'), '[]'));
end $$;

create or replace function public.hrd_daftar_karyawan() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare admin boolean := public.peran_saya() in ('owner','hrd');
begin
  perform hrd.periksa(array['owner','hrd','manager']::public.peran[]);
  return jsonb_build_object(
    'karyawan', coalesce((
      select jsonb_agg(hrd.proyeksi(k,false) || jsonb_build_object(
        'onboarding_jumlah', progres.jumlah,
        'onboarding_selesai', coalesce(progres.jumlah = 7,false)
      ) order by k.nama_lengkap,k.id)
      from hrd.karyawan k
      cross join lateral (
        select case when count(*) > 0 then count(*) filter (where l.tuntas) end as jumlah
        from hrd.langkah_onboarding(k.id) l
      ) progres
    ),'[]'),
    'pengajuan', case when admin then coalesce((
      select jsonb_agg(jsonb_build_object('id',p.id,'jenis',p.jenis,
        'nama_lengkap',coalesce(k.nama_lengkap,p.data->>'nama_lengkap'),'outlet_id',p.outlet_id,'jabatan',coalesce(k.jabatan,p.data->>'jabatan'),
        'dibuat_pada',p.dibuat_pada) order by p.dibuat_pada)
      from hrd.pengajuan_data p left join hrd.karyawan k on k.id=p.karyawan_id where p.status='Menunggu'
    ),'[]') else '[]'::jsonb end,
    'pengelola', case when public.peran_saya()='owner' then coalesce((
      select jsonb_agg(to_jsonb(u) order by u.alamat)
      from public.undangan u where u.peran<>'crew' and not exists(
        select from hrd.karyawan k left join public.profil p on p.id=k.akun_id
        where p.undangan_id=u.id or k.email=u.alamat)
    ),'[]'::jsonb) else '[]'::jsonb end,
    'sudah_impor', exists(select from hrd.impor_awal));
end $$;

create function public.hrd_spk_karyawan(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform hrd.periksa(array['owner','manager','hrd']::public.peran[]);
  return (select jsonb_build_object('id', s.id, 'isi', s.isi, 'png', replace(encode(s.tanda_tangan,'base64'),chr(10),''),
    'ditandatangani', s.ditandatangani, 'sidik', encode(s.sidik,'hex'))
    from hrd.spk s where s.karyawan_id = (data->>'id'));
end $$;

revoke all on function public.hrd_spk_karyawan(jsonb) from public, anon;
grant execute on function public.hrd_spk_karyawan(jsonb) to authenticated;
