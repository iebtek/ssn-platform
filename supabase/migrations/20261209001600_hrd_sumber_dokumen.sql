create table hrd.kategori_dokumen (
  id uuid primary key default gen_random_uuid(),
  nama text not null check (length(btrim(nama)) between 1 and 80),
  urutan bigint generated always as identity,
  nama_lama text unique,
  target text default 'semua' check (target in ('semua','team_outlet','central_kitchen','head_office')),
  wajib boolean not null default false,
  langkah smallint check (langkah in (2,3)),
  template_spk boolean not null default false,
  aktif boolean not null default true,
  drive_id text unique check (drive_id ~ '^[A-Za-z0-9_-]+$'),
  sync_pada timestamptz,
  hasil_sinkron jsonb,
  check (case when template_spk then aktif and target is null and not wajib and langkah is null else target is not null end)
);
create unique index kategori_dokumen_nama_unik on hrd.kategori_dokumen(lower(btrim(nama)));
create unique index kategori_dokumen_template_tunggal on hrd.kategori_dokumen(template_spk) where aktif and template_spk;
create table hrd.kategori_dokumen_riwayat (
  id bigint generated always as identity primary key,
  kategori_id uuid not null references hrd.kategori_dokumen,
  pelaku uuid references auth.users on delete set null,
  waktu timestamptz not null default statement_timestamp(),
  sebelum jsonb,
  sesudah jsonb not null
);
alter table hrd.kategori_dokumen enable row level security;
alter table hrd.kategori_dokumen_riwayat enable row level security;
revoke all on table hrd.kategori_dokumen,hrd.kategori_dokumen_riwayat from public,anon,authenticated;

insert into hrd.kategori_dokumen(nama,target,langkah,template_spk) values
  ('Peraturan SN','semua',2,false),('SOP Outlet','team_outlet',3,false),
  ('SOP CK','central_kitchen',3,false),('SOP HO','head_office',3,false),
  ('Panduan aplikasi','semua',null,false),('Template',null,null,true);

update hrd.kategori_dokumen set nama_lama=nama;

alter table hrd.dokumen add column kategori_id uuid references hrd.kategori_dokumen,
  add column dikecualikan boolean not null default false,
  add column tidak_ada_di_drive boolean not null default false;
update hrd.dokumen d set kategori_id=k.id,
  dikecualikan=d.versi_tampil_id is not null and
    (d.target,d.wajib,d.ikut_onboarding) is distinct from (coalesce(k.target,'semua'),k.wajib,k.langkah is not null),
  target=case when d.versi_tampil_id is null then coalesce(k.target,'semua') else d.target end,
  wajib=case when d.versi_tampil_id is null then k.wajib else d.wajib end,
  ikut_onboarding=case when d.versi_tampil_id is null then k.langkah is not null else d.ikut_onboarding end,
  versi_tampil_id=case when not k.template_spk then coalesce(d.versi_tampil_id,d.versi_terbaru_id) else d.versi_tampil_id end,
  versi_konfirmasi_id=case when not k.template_spk then coalesce(d.versi_konfirmasi_id,d.versi_terbaru_id) else d.versi_konfirmasi_id end
  from hrd.kategori_dokumen k where k.nama=d.kategori;
alter table hrd.dokumen alter column kategori_id set not null;
create index dokumen_kategori_id on hrd.dokumen(kategori_id);

create function public.hrd_sumber_dokumen(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if auth.role() is distinct from 'service_role' then
    perform hrd.periksa_komunikasi(array['owner','hrd','manager']);
  end if;
  return (select coalesce(jsonb_agg(to_jsonb(k) order by urutan),'[]') from hrd.kategori_dokumen k);
end $$;

-- Konfirmasi lama tetap menjadi riwayat walau bacaan yang sama kembali diminta.
create function hrd.versi_minta_konfirmasi(versi uuid) returns uuid
language plpgsql volatile strict set search_path='' as $$
declare baru uuid;
begin
  if not exists(select from hrd.dokumen_konfirmasi where versi_id=versi) then return versi; end if;
  insert into hrd.dokumen_versi(dokumen_id,isi,sidik,sinkron_pada,jenis_perubahan,catatan_perubahan)
    select dokumen_id,isi,sidik,sinkron_pada,jenis_perubahan,catatan_perubahan
    from hrd.dokumen_versi where id=versi returning id into baru;
  return baru;
end $$;
revoke all on function hrd.versi_minta_konfirmasi(uuid) from public,anon,authenticated;

-- Hanya Edge yang dapat menyimpan link karena pohon folder diverifikasi di Drive.
create function public.hrd_simpan_sumber_dokumen(data jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare
  id_lama uuid := (data->>'id')::uuid;
  pelaku uuid := (data->>'pelaku')::uuid;
  lama hrd.kategori_dokumen;
  baru hrd.kategori_dokumen;
  nama_baru text := btrim(data->>'nama');
  target_baru text := data->>'target';
  wajib_baru boolean := coalesce((data->>'wajib')::boolean,false);
  langkah_baru smallint := (data->>'langkah')::smallint;
  id_drive text := nullif(data->>'drive_id','');
  aktif_baru boolean := coalesce((data->>'aktif')::boolean,true);
begin
  if not exists(select from public.profil p join public.undangan u on u.id=p.undangan_id
    join auth.users a on a.id=p.id and lower(a.email)=u.alamat
    where p.id=pelaku and u.aktif and hrd.akun_belum_keluar(p.id) and u.peran::text in ('owner','hrd','manager')) then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  perform pg_advisory_xact_lock(hashtext('hrd.kategori_dokumen'));
  if id_drive is not null and (select coalesce(jsonb_agg(jsonb_build_object('id',k.id,'drive_id',k.drive_id,
    'aktif',k.aktif,'template_spk',k.template_spk) order by k.urutan),'[]') from hrd.kategori_dokumen k)
    is distinct from data->'kategori_diperiksa' then
    raise exception 'Sumber dokumen berubah. Uji link lagi.';
  end if;
  if id_lama is not null then
    select * into strict lama from hrd.kategori_dokumen where id=id_lama for update;
    if lama.template_spk and not aktif_baru then raise exception 'Sumber Template SPK masih dipakai dan tidak bisa dinonaktifkan.'; end if;
    if lama.template_spk then target_baru:=null; wajib_baru:=false; langkah_baru:=null; end if;
  end if;
  if not aktif_baru then id_drive:=null; end if;
  if id_lama is null then
    insert into hrd.kategori_dokumen(nama,target,wajib,langkah,drive_id)
      values(nama_baru,target_baru,wajib_baru,langkah_baru,id_drive) returning * into baru;
  else
    update hrd.kategori_dokumen set nama=nama_baru,target=target_baru,wajib=wajib_baru,
      langkah=langkah_baru,drive_id=id_drive,aktif=aktif_baru,
      hasil_sinkron=case when drive_id is distinct from id_drive then null else hasil_sinkron end,
      sync_pada=case when drive_id is distinct from id_drive then null else sync_pada end where id=id_lama returning * into baru;
    with sumber as materialized (
      select d.id,d.versi_tampil_id,case when baru.wajib and not d.wajib
        then hrd.versi_minta_konfirmasi(d.versi_tampil_id) else d.versi_konfirmasi_id end as konfirmasi
      from hrd.dokumen d where d.kategori_id=id_lama and not d.dikecualikan and not baru.template_spk
      order by d.id for update
    )
    update hrd.dokumen d set target=baru.target,wajib=baru.wajib,ikut_onboarding=baru.langkah is not null,
      versi_konfirmasi_id=sumber.konfirmasi,
      versi_tampil_id=case when baru.wajib and not d.wajib then sumber.konfirmasi else d.versi_tampil_id end,
      versi_terbaru_id=case when baru.wajib and not d.wajib and d.versi_terbaru_id=d.versi_tampil_id
        then sumber.konfirmasi else d.versi_terbaru_id end
    from sumber where d.id=sumber.id;
  end if;
  insert into hrd.kategori_dokumen_riwayat(kategori_id,pelaku,sebelum,sesudah)
    values(baru.id,pelaku,case when id_lama is not null then to_jsonb(lama) end,to_jsonb(baru));
  return baru.id;
exception when unique_violation then
  raise exception 'Nama kategori atau link sudah dipakai.';
end $$;

create or replace function public.hrd_simpan_sinkron_dokumen(data jsonb) returns boolean
language plpgsql security definer set search_path='' as $$
declare
  dok hrd.dokumen;
  kat hrd.kategori_dokumen;
  blok jsonb:=data->'isi';
  sidik_isi bytea;
  versi uuid;
  pindah boolean;
  aman boolean;
  item jsonb;
  berubah boolean := false;
  template_gagal boolean := false;
begin
  if data ? 'folder_url' and not data ? 'drive_id' then
    insert into hrd.sumber_sinkron_dokumen(tunggal,folder_url) values(true,data->>'folder_url')
      on conflict(tunggal) do update set folder_url=excluded.folder_url;
    return false;
  end if;
  if data ? 'kategori_id' then
    select * into strict kat from hrd.kategori_dokumen where id=(data->>'kategori_id')::uuid and aktif for update;
    if data ? 'sumber_drive_id' and kat.drive_id is distinct from data->>'sumber_drive_id' then
      raise exception 'Sumber kategori sudah berubah.';
    end if;
  else
    select * into strict kat from hrd.kategori_dokumen where nama_lama=data->>'kategori' and aktif for update;
  end if;
  if data ? 'belum_diisi' then
    update hrd.kategori_dokumen set hasil_sinkron='{"belum_diisi":true}' where id=kat.id;
    return false;
  end if;
  if data ? 'galat' then
    update hrd.kategori_dokumen set hasil_sinkron=jsonb_build_object('galat',left(data->>'galat',240))
      where id=kat.id;
    return false;
  end if;
  if data ? 'berkas' then
    if jsonb_typeof(data->'berkas') <> 'array' or jsonb_array_length(data->'berkas') > 200 then
      raise exception 'Maksimal 200 Google Docs per kategori.';
    end if;
    for item in select value from jsonb_array_elements(data->'berkas') loop
      template_gagal := kat.template_spk and not hrd.template_dikenal(item->'isi');
      berubah := public.hrd_simpan_sinkron_dokumen(item || jsonb_build_object('kategori_id',kat.id)) or berubah;
    end loop;
    if not template_gagal and not coalesce((data->>'contoh')::boolean,false) then
      perform public.hrd_simpan_sinkron_dokumen(jsonb_build_object('kategori_id',kat.id,
        'ditemukan',(select coalesce(jsonb_agg(value->>'drive_id'),'[]') from jsonb_array_elements(data->'berkas'))));
    end if;
    update hrd.kategori_dokumen set sync_pada=statement_timestamp(),hasil_sinkron=jsonb_build_object(
      'jumlah',jsonb_array_length(data->'berkas'),'dilewati',coalesce((data->>'dilewati')::integer,0))
      where id=kat.id;
    return berubah;
  end if;
  if data ? 'ditemukan' then
    if jsonb_typeof(data->'ditemukan') <> 'array' or jsonb_array_length(data->'ditemukan') > 200 then
      raise exception 'Daftar dokumen tidak lengkap.';
    end if;
    update hrd.dokumen set tidak_ada_di_drive=not (data->'ditemukan' ? drive_id) where kategori_id=kat.id;
    update hrd.kategori_dokumen set sync_pada=statement_timestamp() where id=kat.id;
    return false;
  end if;
  if blok is null or jsonb_typeof(blok)<>'array' then raise exception 'ISI_DOKUMEN_TIDAK_VALID'; end if;
  if kat.template_spk and blok::text ~ '([0-9][[:blank:]–-]*){15}[0-9]' then
    raise exception 'Template memuat nomor pribadi. Ganti dengan kolom isian.';
  end if;
  aman:=not kat.template_spk or hrd.template_dikenal(blok);
  sidik_isi:=sha256(convert_to(blok::text,'UTF8'));
  insert into hrd.dokumen(drive_id,kategori_id,judul,target,wajib,ikut_onboarding)
    values(data->>'drive_id',kat.id,data->>'judul',coalesce(kat.target,'semua'),kat.wajib,kat.langkah is not null)
    on conflict(drive_id) do nothing;
  select * into strict dok from hrd.dokumen where drive_id=data->>'drive_id' for update;
  pindah:=dok.kategori_id<>kat.id;
  if exists(select from hrd.dokumen_versi where id=dok.versi_terbaru_id and sidik=sidik_isi) then
    versi:=dok.versi_terbaru_id;
  else
    insert into hrd.dokumen_versi(dokumen_id,isi,sidik) values(dok.id,blok,sidik_isi) returning id into versi;
  end if;
  update hrd.dokumen set judul=data->>'judul',kategori_id=kat.id,versi_terbaru_id=versi,
    target=case when pindah then coalesce(kat.target,'semua') else dok.target end,
    wajib=case when pindah then kat.wajib else dok.wajib end,
    ikut_onboarding=case when pindah then kat.langkah is not null else dok.ikut_onboarding end,
    dikecualikan=dok.dikecualikan and not pindah,tidak_ada_di_drive=false,
    versi_tampil_id=case when aman and (pindah or not dok.wajib or dok.versi_tampil_id is null or kat.template_spk) then versi else dok.versi_tampil_id end,
    versi_konfirmasi_id=case when aman then coalesce(dok.versi_konfirmasi_id,versi) else dok.versi_konfirmasi_id end,
    sinkron_pada=statement_timestamp() where id=dok.id;
  return pindah or dok.judul is distinct from data->>'judul' or dok.versi_terbaru_id is distinct from versi;
end $$;

revoke all on function public.hrd_sumber_dokumen(jsonb),public.hrd_simpan_sumber_dokumen(jsonb) from public,anon,authenticated;
grant execute on function public.hrd_sumber_dokumen(jsonb) to authenticated;
grant execute on function public.hrd_simpan_sumber_dokumen(jsonb), public.hrd_sumber_dokumen(jsonb) to service_role;

create or replace function hrd.panduan_karyawan(karyawan text) returns setof hrd.dokumen
language sql stable set search_path = '' as $$
  select d.* from hrd.dokumen d join hrd.kategori_dokumen kat on kat.id=d.kategori_id
  join hrd.karyawan k on k.id = karyawan
  where d.versi_tampil_id is not null and kat.aktif and not kat.template_spk and not d.tidak_ada_di_drive
    and d.target in ('semua',hrd.kelompok_karyawan(k.outlet_id))
$$;
create or replace function public.hrd_atur_dokumen(data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  dok hrd.dokumen;
  kat hrd.kategori_dokumen;
  target_baru text := data->>'target';
  sasaran_baru text[] := array(select distinct jsonb_array_elements_text(coalesce(data->'sasaran','[]')));
  wajib_baru boolean := coalesce((data->>'wajib')::boolean, false);
  ikut boolean := coalesce((data->>'ikut_onboarding')::boolean, false);
  perubahan text := nullif(data->>'perubahan','');
  catatan text := nullif(btrim(data->>'catatan_perubahan'),'');
  versi_baru uuid;
begin
  perform hrd.periksa_komunikasi(array['owner','hrd','manager']);
  if target_baru is null or target_baru not in ('semua','team_outlet','central_kitchen','head_office')
    or cardinality(sasaran_baru) <> 0 then
    raise exception 'SASARAN_TIDAK_VALID';
  end if;
  select * into dok from hrd.dokumen where id = (data->>'id')::uuid for update;
  if not found or dok.versi_terbaru_id is null then raise exception 'DOKUMEN_TIDAK_DITEMUKAN'; end if;
  if dok.versi_terbaru_id is distinct from (data->>'versi_terbaru_id')::uuid then
    raise exception 'DOKUMEN_SUDAH_BERUBAH';
  end if;
  select * into strict kat from hrd.kategori_dokumen where id=dok.kategori_id;
  if kat.template_spk and (target_baru <> 'semua' or wajib_baru or ikut) then
    raise exception 'PENGATURAN_TEMPLATE_TIDAK_VALID';
  end if;
  if kat.template_spk
    and exists(select from hrd.dokumen_versi where id=dok.versi_terbaru_id and not hrd.template_dikenal(isi)) then
    raise exception 'Template memuat kolom yang tidak dikenal.';
  end if;
  if dok.wajib and dok.versi_tampil_id is not null and dok.versi_tampil_id <> dok.versi_terbaru_id then
    if perubahan is null or perubahan not in ('kecil','penting') or catatan is null then
      raise exception 'ISI_JENIS_DAN_CATATAN_PERUBAHAN';
    end if;
    update hrd.dokumen_versi set jenis_perubahan = perubahan, catatan_perubahan = catatan where id = dok.versi_terbaru_id;
  end if;
  versi_baru := case when wajib_baru and not dok.wajib then hrd.versi_minta_konfirmasi(dok.versi_terbaru_id)
    else dok.versi_terbaru_id end;
  update hrd.dokumen set dikecualikan=(target_baru,wajib_baru,ikut)
      is distinct from (coalesce(kat.target,'semua'),kat.wajib,kat.langkah is not null), target=target_baru, sasaran=sasaran_baru, wajib=wajib_baru, ikut_onboarding=ikut,
    versi_terbaru_id=versi_baru, versi_tampil_id=versi_baru,
    versi_konfirmasi_id=case when dok.versi_konfirmasi_id is null or perubahan='penting'
      or (wajib_baru and not dok.wajib) then versi_baru else dok.versi_konfirmasi_id end
    where id = dok.id;
end $$;
create or replace function hrd.langkah_onboarding(karyawan text)
returns table (langkah smallint, mulai timestamptz, selesai timestamptz, tuntas boolean, dibaca integer, total integer)
language sql stable set search_path = '' as $$
  with panduan as (
    select kat.langkah, c.versi_id, c.dikonfirmasi
    from hrd.panduan_karyawan(karyawan) d join hrd.kategori_dokumen kat on kat.id=d.kategori_id
    left join hrd.dokumen_konfirmasi c on c.karyawan_id = karyawan and c.versi_id = d.versi_konfirmasi_id
    where d.ikut_onboarding and kat.langkah is not null
  ), bacaan as (
    select panduan.langkah,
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
    'id',d.id,'judul',d.judul,'kategori',kat.nama,'wajib',d.wajib,'ikut_onboarding',d.ikut_onboarding,
    'versi_id',v.id,'isi',v.isi,'diperbarui',v.sinkron_pada,'catatan_perubahan',v.catatan_perubahan,
    'dikonfirmasi',k.dikonfirmasi,'target',d.target,
    'perlu_konfirmasi',k.dikonfirmasi is null and (d.wajib or (
      d.ikut_onboarding and kat.langkah is not null and exists(select from hrd.langkah_onboarding(karyawan) l where not l.tuntas)))) order by kat.urutan,d.judul,d.id)
    from hrd.panduan_karyawan(karyawan) d join hrd.kategori_dokumen kat on kat.id=d.kategori_id join hrd.dokumen_versi v on v.id = d.versi_tampil_id
    left join hrd.dokumen_konfirmasi k on k.karyawan_id = karyawan and k.versi_id = d.versi_konfirmasi_id
    where data->>'id' is null or d.id = (data->>'id')::uuid), '[]');
end $$;
create or replace function public.hrd_baca_gambar_dokumen(berkas text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.peran_saya()::text in ('owner','hrd','manager') or exists (
    select from hrd.panduan_karyawan(hrd.karyawan_komunikasi()) d
      join hrd.dokumen_versi v on v.id = d.versi_tampil_id
    where v.isi @> jsonb_build_array(jsonb_build_object('jenis','gambar','berkas',berkas)))
  or (hrd.karyawan_komunikasi() is not null and exists (
    select from (
      select v.isi from hrd.dokumen d join hrd.kategori_dokumen k on k.id=d.kategori_id
      join hrd.dokumen_versi v on v.id=d.versi_tampil_id
      where k.template_spk and k.aktif and not d.tidak_ada_di_drive
      and exists(select from hrd.onboarding_langkah where karyawan_id=hrd.karyawan_komunikasi() and langkah=4)
      union all
      select s.isi from hrd.spk s where s.karyawan_id = hrd.karyawan_komunikasi()
    ) t where t.isi @> jsonb_build_array(jsonb_build_object('jenis','gambar','berkas',berkas))));
$$;

alter table hrd.dokumen drop column kategori;
create or replace function hrd.isi_template_spk(blok jsonb, kolom jsonb) returns jsonb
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
      select string_agg(coalesce(kolom->>(m[1]),m[2],'{{'||m[1]||'}}'), '' order by n)
      from regexp_matches(blok #>> '{}', '\{\{(nama|jabatan|outlet|tgl_mulai|id|no_ktp|tempat_lahir|tanggal_lahir|alamat|tgl_surat)\}\}|([^\{]+|\{)', 'g')
        with ordinality r(m,n)
    ), ''))
    else blok end
$$;
create or replace function public.hrd_tandatangani_spk(data jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  karyawan text := hrd.karyawan_komunikasi();
  template record;
  isi_final jsonb;
  png bytea;
  perangkat_baru text := left(btrim(coalesce(data->>'perangkat','')),512);
  hasil uuid;
begin
  perform hrd.periksa_team_outlet();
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
    then raise exception 'SPK_SUDAH_BERUBAH'; end if;
  isi_final := hrd.isi_template_spk(template.isi,template.kolom || jsonb_build_object('tgl_mulai',hrd.tanggal_surat((template.kolom->>'tgl_mulai')::date)));
  insert into hrd.spk(karyawan_id,versi_template_id,isi,tanda_tangan,ditandatangani,akun,perangkat,sidik)
  values (karyawan,template.versi_id,isi_final,png,statement_timestamp(),auth.uid(),
    coalesce(nullif(perangkat_baru,''),'Tidak tersedia'),extensions.digest(convert_to(isi_final::text,'UTF8') || png,'sha256'))
  returning id into hasil;
  return hasil;
end $$;

create function hrd.template_dikenal(isi jsonb) returns boolean
language sql immutable set search_path='' as $$
  select not exists(select from regexp_matches(isi::text,'\{\{[^{}]+\}\}','g') r
    where r[1] not in ('{{nama}}','{{id}}','{{jabatan}}','{{outlet}}','{{tgl_mulai}}',
      '{{no_ktp}}','{{tempat_lahir}}','{{tanggal_lahir}}','{{alamat}}','{{tgl_surat}}'));
$$;

create function hrd.tanggal_surat(hari date) returns text
language sql immutable strict set search_path='' as $$
  select extract(day from hari)::int || ' ' ||
    (array['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'])[extract(month from hari)::int]
    || ' ' || extract(year from hari)::int
$$;

create or replace function hrd.template_spk(karyawan text)
returns table (versi_id uuid, isi jsonb, kolom jsonb)
language plpgsql stable set search_path='' as $$
begin
  if not exists(select from hrd.onboarding_langkah l where l.karyawan_id=karyawan and l.langkah=4)
     or exists(select from hrd.spk s where s.karyawan_id=karyawan) then return; end if;
  if not exists(select from hrd.karyawan k join hrd.karyawan_rahasia r on r.karyawan_id=k.id
    where k.id=karyawan and nullif(btrim(r.nik),'') is not null and nullif(btrim(k.tempat_lahir),'') is not null
    and k.tanggal_lahir is not null and nullif(btrim(k.alamat),'') is not null) then
    raise exception 'Lengkapi Data diri sebelum menandatangani SPK.';
  end if;
  if exists(select from hrd.dokumen d join hrd.kategori_dokumen kat on kat.id=d.kategori_id
    where kat.template_spk and d.tidak_ada_di_drive)
    and not exists(select from hrd.dokumen d join hrd.kategori_dokumen kat on kat.id=d.kategori_id
      where kat.template_spk and not d.tidak_ada_di_drive and d.versi_tampil_id is not null) then
    raise exception 'Template SPK tidak ada di Drive. Hubungi HRD.';
  end if;
  return query with template as (
    select d.versi_tampil_id from hrd.dokumen d join hrd.kategori_dokumen kat on kat.id=d.kategori_id
    where kat.aktif and kat.template_spk and not d.tidak_ada_di_drive and d.versi_tampil_id is not null
  )
  select v.id,v.isi,jsonb_build_object(
    'nama',k.nama_lengkap,'id',k.id,'jabatan',k.jabatan,'outlet',o.nama,
    'tgl_mulai',coalesce(k.tanggal_tercatat,(l.mulai at time zone 'Asia/Jakarta')::date),
    'no_ktp',r.nik,'tempat_lahir',k.tempat_lahir,'tanggal_lahir',hrd.tanggal_surat(k.tanggal_lahir),
    'alamat',k.alamat,'tgl_surat',hrd.tanggal_surat((statement_timestamp() at time zone 'Asia/Jakarta')::date))
  from hrd.karyawan k join hrd.karyawan_rahasia r on r.karyawan_id=k.id
  join hrd.outlet o on o.id=k.outlet_id
  join hrd.onboarding_langkah l on l.karyawan_id=k.id and l.langkah=4
  join template t on (select count(*) from template)=1
  join hrd.dokumen_versi v on v.id=t.versi_tampil_id
  where k.id=karyawan and hrd.template_dikenal(v.isi);
end $$;

create or replace function public.hrd_daftar_dokumen(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform hrd.periksa_komunikasi(array['owner','hrd','manager']);
  return jsonb_build_object('folder_url',(select folder_url from hrd.sumber_sinkron_dokumen where tunggal),'dokumen',coalesce((
    select jsonb_agg(jsonb_build_object('id',d.id,'judul',d.judul,'kategori',k.nama,'kategori_id',k.id,
      'template_spk',k.template_spk,'langkah',k.langkah,'target',d.target,'sasaran',d.sasaran,'wajib',d.wajib,
      'ikut_onboarding',d.ikut_onboarding,'dikecualikan',d.dikecualikan,'sinkron_pada',d.sinkron_pada,
      'versi_terbaru_id',d.versi_terbaru_id,'berubah',d.versi_tampil_id is distinct from d.versi_terbaru_id,
      'status',case when not k.aktif then 'Diarsipkan' when d.tidak_ada_di_drive then 'Tidak ada di Drive'
        when k.template_spk and not hrd.template_dikenal(v.isi) then 'Kolom tidak dikenal'
        when d.versi_tampil_id is null then 'Belum tampil' else 'Tampil' end)
      order by k.urutan,d.judul,d.id)
    from hrd.dokumen d join hrd.kategori_dokumen k on k.id=d.kategori_id
    left join hrd.dokumen_versi v on v.id=d.versi_terbaru_id
    where data->>'target' is null or d.target=data->>'target'),'[]'));
end $$;

create function public.hrd_lihat_dokumen(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform hrd.periksa_komunikasi(array['owner','hrd','manager']);
  return (select jsonb_build_object('isi',v.isi,'diperbarui',v.sinkron_pada,'konfirmasi',
    case when d.wajib then (
      select jsonb_build_object('jumlah',count(c.karyawan_id),'total',count(*))
      from hrd.karyawan p left join hrd.dokumen_konfirmasi c
        on c.karyawan_id=p.id and c.versi_id=d.versi_konfirmasi_id
      where (p.tanggal_keluar is null or p.tanggal_keluar>(now() at time zone 'Asia/Jakarta')::date)
        and d.target in ('semua',hrd.kelompok_karyawan(p.outlet_id))
    ) end)
    from hrd.dokumen d join hrd.kategori_dokumen k on k.id=d.kategori_id
    join hrd.dokumen_versi v on v.id=case when k.template_spk then d.versi_terbaru_id
      else coalesce(d.versi_tampil_id,d.versi_terbaru_id) end
    where d.id=(data->>'id')::uuid);
end $$;
revoke all on function public.hrd_lihat_dokumen(jsonb),hrd.template_dikenal(jsonb),hrd.tanggal_surat(date) from public,anon,authenticated;
grant execute on function public.hrd_lihat_dokumen(jsonb) to authenticated;


create function hrd.nama_kategori_onboarding(kelompok text, nomor integer) returns text
language sql stable set search_path='' as $$
  select string_agg(nama,', ' order by urutan) from hrd.kategori_dokumen k
  where k.aktif and k.langkah=nomor and k.target in ('semua',kelompok);
$$;
revoke all on function hrd.nama_kategori_onboarding(text,integer) from public,anon,authenticated;
create or replace function hrd.ringkasan_onboarding(karyawan text) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'mulai',min(l.mulai),'jumlah',count(*) filter(where l.tuntas),
    'selesai',case when count(*) filter(where l.tuntas)=7 then max(l.selesai) end,
    'langkah',jsonb_agg(to_jsonb(l) || jsonb_build_object(
      'nama_kategori',hrd.nama_kategori_onboarding(hrd.kelompok_karyawan(k.outlet_id),l.langkah)) order by l.langkah),
    'spk',(select id from hrd.spk s where s.karyawan_id=karyawan),
    'kelompok',hrd.kelompok_karyawan(k.outlet_id))
  from hrd.karyawan k cross join lateral hrd.langkah_onboarding(k.id) l
  where k.id=karyawan group by k.outlet_id
$$;
create or replace function public.hrd_ringkasan_onboarding(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform hrd.periksa(array['owner','manager','hrd']::public.peran[]);
  return (with berjalan as materialized (
    select k.id,k.nama_lengkap as nama,k.outlet_id,o.nama as outlet,
      p->>'kelompok' as kelompok,(p->>'mulai')::timestamptz as mulai,(p->>'jumlah')::int as jumlah,
      case when now() > (p->>'mulai')::timestamptz + interval '5 days' then 'lewat_5_hari'
        when not exists (select from jsonb_array_elements(p->'langkah') l
                         where (l->>'langkah')::int <= 4 and not (l->>'tuntas')::boolean) then 'menunggu_hrd'
        else 'menunggu_karyawan' end as yang_ditunggu,
      exists (select from jsonb_array_elements(p->'langkah') l
              where (l->>'langkah')::int = 3 and (l->>'total')::int = 0) as sop_kosong,
      p->'langkah' as langkah
    from hrd.karyawan k join hrd.outlet o on o.id=k.outlet_id
    cross join lateral hrd.ringkasan_onboarding(k.id) progres(p)
    where (k.tanggal_keluar is null or k.tanggal_keluar >= (now() at time zone 'Asia/Jakarta')::date)
      and (p->>'jumlah')::int < 7)
  select jsonb_build_object(
    'berjalan',coalesce((select jsonb_agg(to_jsonb(b)-'sop_kosong'-'langkah' order by mulai,id) from berjalan b),'[]'),
    'kelompok_tanpa_sop',coalesce((select jsonb_agg(kelompok order by kelompok)
      from (select distinct kelompok from berjalan where sop_kosong) g),'[]'),
    'bacaan_kosong',coalesce((select jsonb_agg(to_jsonb(kosong) order by kelompok,langkah) from (
      select distinct b.kelompok,(l->>'langkah')::int as langkah,l->>'nama_kategori' as nama_kategori
      from berjalan b cross join lateral jsonb_array_elements(b.langkah) l
      where (l->>'langkah')::int in (2,3) and (l->>'total')::int=0
    ) kosong),'[]')));
end $$;
create or replace function public.hrd_pengingat_onboarding(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare id_karyawan_aktif text;
begin
  perform hrd.periksa_team_outlet();
  id_karyawan_aktif := hrd.karyawan_komunikasi();
  if not exists(select from hrd.langkah_onboarding(id_karyawan_aktif) l where not l.tuntas) then
    return jsonb_build_object('spk_belum',false,'panduan_belum',0);
  end if;
  return jsonb_build_object(
    'spk_belum',exists(select from hrd.langkah_onboarding(id_karyawan_aktif) l where l.langkah=4 and not l.tuntas),
    'nama_kategori',(select coalesce(jsonb_agg(nama order by urutan),'[]') from hrd.kategori_dokumen
      where aktif and langkah in (2,3) and target in ('semua',(select hrd.kelompok_karyawan(outlet_id) from hrd.karyawan k where k.id=id_karyawan_aktif))),
    'panduan_belum',(select count(*) from hrd.panduan_karyawan(id_karyawan_aktif) d
      join hrd.kategori_dokumen kat on kat.id=d.kategori_id
      where d.ikut_onboarding and kat.langkah is not null and not exists(select from hrd.dokumen_konfirmasi c
        where c.karyawan_id=id_karyawan_aktif and c.versi_id=d.versi_konfirmasi_id)));
end $$;
