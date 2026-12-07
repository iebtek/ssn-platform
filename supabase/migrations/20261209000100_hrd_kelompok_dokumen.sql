-- Perubahan target dokumen saja; sasaran Broadcast tetap memakai kontrak lama.
alter table hrd.dokumen drop constraint dokumen_target_check,
  drop constraint dokumen_check, drop constraint dokumen_kategori_check;
update hrd.dokumen set target = case
  when target = 'semua' then 'semua'
  when kategori = 'SOP CK' then 'central_kitchen'
  when kategori = 'SOP Outlet' then 'team_outlet'
  else 'semua' end, sasaran = '{}';
alter table hrd.dokumen
  add constraint dokumen_target_check check (target in ('semua','team_outlet','central_kitchen','head_office')),
  add constraint dokumen_sasaran_kosong check (cardinality(sasaran) = 0),
  add constraint dokumen_kategori_check check (kategori in ('Peraturan SN','SOP Outlet','SOP CK','SOP HO','Panduan aplikasi','Template'));

create function hrd.kelompok_karyawan(outlet text) returns text
language sql immutable strict set search_path = '' as $$
  select case outlet when '00' then 'central_kitchen' when 'HO' then 'head_office' else 'team_outlet' end
$$;

create or replace function hrd.panduan_karyawan(karyawan text) returns setof hrd.dokumen
language sql stable set search_path = '' as $$
  select d.* from hrd.dokumen d join hrd.karyawan k on k.id = karyawan
  where d.versi_tampil_id is not null and d.kategori <> 'Template'
    and d.target in ('semua',hrd.kelompok_karyawan(k.outlet_id))
$$;

create or replace function public.hrd_atur_dokumen(data jsonb) returns void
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
  if target_baru is null or target_baru not in ('semua','team_outlet','central_kitchen','head_office')
    or cardinality(sasaran_baru) <> 0 then
    raise exception 'SASARAN_TIDAK_VALID';
  end if;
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

create or replace function public.hrd_daftar_dokumen(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform hrd.periksa_komunikasi(array['owner','hrd']);
  return coalesce((select jsonb_agg(jsonb_build_object(
    'id',id,'judul',judul,'kategori',kategori,'target',target,'sasaran',sasaran,
    'wajib',wajib,'ikut_onboarding',ikut_onboarding,'sinkron_pada',sinkron_pada,'versi_terbaru_id',versi_terbaru_id,
    'berubah',versi_tampil_id is not null and versi_terbaru_id <> versi_tampil_id,
    'status',case when versi_tampil_id is null then 'Baru · belum diatur' else 'Tampil' end)
    order by kategori, judul, id) from hrd.dokumen where data->>'target' is null or target = data->>'target'), '[]');
end $$;

create or replace function hrd.langkah_onboarding(karyawan text)
returns table (langkah smallint, mulai timestamptz, selesai timestamptz, tuntas boolean, dibaca integer, total integer)
language sql stable set search_path = '' as $$
  with panduan as (
    select d.kategori, c.versi_id, c.dikonfirmasi
    from hrd.panduan_karyawan(karyawan) d
    left join hrd.dokumen_konfirmasi c on c.karyawan_id = karyawan and c.versi_id = d.versi_konfirmasi_id
    where d.ikut_onboarding and d.kategori in ('Peraturan SN','SOP Outlet','SOP CK','SOP HO')
  ), bacaan as (
    select (case when kategori = 'Peraturan SN' then 2 else 3 end)::smallint as langkah,
      count(*)::integer as total, count(versi_id)::integer as dibaca, max(dikonfirmasi) as terakhir
      from panduan group by 1
  ), progres as (
    select l.langkah, l.mulai, case
      when l.langkah = 1 and nullif(btrim(k.nama_lengkap),'') is not null
        and k.tempat_lahir is not null and k.tanggal_lahir is not null and nullif(btrim(k.alamat),'') is not null
        and k.jenis_kelamin is not null and k.ukuran_seragam is not null
        and nullif(btrim(r.nik),'') is not null then l.mulai
      when l.langkah in (2,3) then case when b.total = b.dibaca then b.terakhir end
      when l.langkah = 4 then s.ditandatangani
      else l.selesai end as selesai, b.dibaca, b.total
    from hrd.onboarding_langkah l join hrd.karyawan k on k.id = l.karyawan_id
    left join hrd.karyawan_rahasia r on r.karyawan_id = l.karyawan_id
    left join bacaan b on b.langkah = l.langkah
    left join hrd.spk s on s.karyawan_id = l.karyawan_id
    where l.karyawan_id = karyawan
  )
  select p.langkah,p.mulai,p.selesai,p.selesai is not null,case when p.langkah in (2,3) then coalesce(p.dibaca,0) end,
    case when p.langkah in (2,3) then coalesce(p.total,0) end from progres p order by p.langkah
$$;

create or replace function public.hrd_panduan(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare karyawan text := hrd.karyawan_komunikasi();
begin
  perform hrd.periksa_team_outlet(array['owner','manager','hrd']);
  return coalesce((select jsonb_agg(jsonb_build_object(
    'id',d.id,'judul',d.judul,'kategori',d.kategori,'wajib',d.wajib,'ikut_onboarding',d.ikut_onboarding,
    'versi_id',v.id,'isi',v.isi,'diperbarui',v.sinkron_pada,'catatan_perubahan',v.catatan_perubahan,
    'dikonfirmasi',k.dikonfirmasi,'target',d.target,
    'perlu_konfirmasi',k.dikonfirmasi is null and (d.wajib or (
      d.ikut_onboarding and exists(select from hrd.langkah_onboarding(karyawan) l where not l.tuntas)))) order by d.kategori,d.judul,d.id)
    from hrd.panduan_karyawan(karyawan) d join hrd.dokumen_versi v on v.id = d.versi_tampil_id
    left join hrd.dokumen_konfirmasi k on k.karyawan_id = karyawan and k.versi_id = d.versi_konfirmasi_id
    where data->>'id' is null or d.id = (data->>'id')::uuid), '[]');
end $$;
