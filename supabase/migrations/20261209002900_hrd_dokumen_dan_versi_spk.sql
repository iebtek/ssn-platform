-- Berlakukan bawaan kategori pada dokumen yang dahulu menunggu pengaturan.
-- Versi wajib yang sudah pernah tampil tetap mengikuti alur keputusan perubahan.
update hrd.dokumen d set
  target=coalesce(k.target,'semua'), wajib=k.wajib, ikut_onboarding=k.langkah is not null,
  versi_tampil_id=d.versi_terbaru_id, versi_konfirmasi_id=d.versi_terbaru_id
from hrd.kategori_dokumen k
where k.id=d.kategori_id and d.menunggu_atur and d.versi_tampil_id is null
  and d.versi_terbaru_id is not null and not k.template_spk;

alter table hrd.dokumen drop column menunggu_atur;


create or replace function public.hrd_sumber_dokumen(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if auth.role() is distinct from 'service_role' then
    perform hrd.periksa_komunikasi(array['owner','hrd','manager']);
  end if;
  return (select coalesce(jsonb_agg(to_jsonb(k) || jsonb_build_object('jumlah_dokumen',
    (select count(*) from hrd.dokumen d where d.kategori_id=k.id)) order by urutan),'[]') from hrd.kategori_dokumen k);
end $$;

create or replace function public.hrd_simpan_sumber_dokumen(data jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare
  id_lama uuid := (data->>'id')::uuid;
  pelaku uuid := (data->>'pelaku')::uuid;
  lama hrd.kategori_dokumen;
  baru hrd.kategori_dokumen;
  template_lama hrd.kategori_dokumen;
  template_biasa hrd.kategori_dokumen;
  template_baru boolean;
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
  end if;
  template_baru:=coalesce((data->>'template_spk')::boolean,lama.template_spk,false);
  if lama.template_spk and not template_baru then
    raise exception 'Sumber Template SPK masih dipakai. Pilih kategori pengganti terlebih dahulu.';
  end if;
  if template_baru then
    target_baru:=null; wajib_baru:=false; langkah_baru:=null;
    if not coalesce(lama.template_spk,false) then
      if not aktif_baru or id_drive is null then raise exception 'Isi link dokumen Google Docs untuk sumber Template SPK.'; end if;
      select * into template_lama from hrd.kategori_dokumen where template_spk for update;
      if found then
        update hrd.kategori_dokumen set template_spk=false,target='semua',drive_id=null,nama_lama=null,
          hasil_sinkron=null,sync_pada=null where id=template_lama.id returning * into template_biasa;
        update hrd.dokumen set tidak_ada_di_drive=true
          where kategori_id=template_lama.id;
        insert into hrd.kategori_dokumen_riwayat(kategori_id,pelaku,sebelum,sesudah)
          values(template_lama.id,pelaku,to_jsonb(template_lama),to_jsonb(template_biasa));
      end if;
      update hrd.dokumen set tidak_ada_di_drive=true
        where kategori_id=id_lama;
    end if;
  end if;
  if not aktif_baru then id_drive:=null; end if;
  if id_lama is null then
    insert into hrd.kategori_dokumen(nama,target,wajib,langkah,drive_id,template_spk)
      values(nama_baru,target_baru,wajib_baru,langkah_baru,id_drive,template_baru) returning * into baru;
  else
    update hrd.kategori_dokumen set nama=nama_baru,target=target_baru,wajib=wajib_baru,
      langkah=langkah_baru,drive_id=id_drive,aktif=aktif_baru,template_spk=template_baru,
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
  if kat.template_spk and blok::text ~ '([0-9][[:blank:]./–-]*){15}[0-9]' then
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

create or replace function public.hrd_daftar_dokumen(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform hrd.periksa_komunikasi(array['owner','hrd','manager']);
  return jsonb_build_object('folder_url',(select folder_url from hrd.sumber_sinkron_dokumen where tunggal),'dokumen',coalesce((
    select jsonb_agg(jsonb_build_object('id',d.id,'judul',d.judul,'kategori',k.nama,'kategori_id',k.id,
      'template_spk',k.template_spk,'langkah',k.langkah,'target',d.target,'sasaran',d.sasaran,'wajib',d.wajib,
      'ikut_onboarding',d.ikut_onboarding,'dikecualikan',d.dikecualikan,'sinkron_pada',d.sinkron_pada,
      'versi_terbaru_id',d.versi_terbaru_id,
      'berubah',d.versi_tampil_id is not null and d.versi_tampil_id is distinct from d.versi_terbaru_id,
      'status',case when not k.aktif then 'Diarsipkan' when d.tidak_ada_di_drive then 'Tidak ada di Drive'
        when k.template_spk and not hrd.template_dikenal(v.isi) then 'Kolom tidak dikenal'
        else 'Tampil' end)
      order by k.urutan,d.judul,d.id)
    from hrd.dokumen d join hrd.kategori_dokumen k on k.id=d.kategori_id
    left join hrd.dokumen_versi v on v.id=d.versi_terbaru_id
    where data->>'target' is null or d.target=data->>'target'),'[]'));
end $$;

-- Dokumen yang sudah ditandatangani tetap utuh. Alur penandatanganan
-- onboarding hanya membuat versi pertama dan tetap menolak kirim ulang.
alter table hrd.spk
  add column versi integer not null default 1 check (versi > 0),
  drop constraint spk_karyawan_id_key,
  add unique (karyawan_id,versi);

create or replace function public.hrd_spk_saya(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform hrd.periksa_team_outlet();
  return (select jsonb_build_object('id', s.id, 'versi', s.versi, 'isi', s.isi, 'png', replace(encode(s.tanda_tangan,'base64'),chr(10),''),
    'ditandatangani', s.ditandatangani, 'sidik', encode(s.sidik,'hex'))
    from hrd.spk s where s.karyawan_id = hrd.karyawan_komunikasi() order by s.versi desc limit 1);
end $$;

create or replace function public.hrd_spk_karyawan(data jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  salinan hrd.spk;
begin
  perform hrd.periksa(array['owner','manager','hrd']::public.peran[]);
  select * into salinan from hrd.spk where karyawan_id = data->>'id' order by versi desc limit 1;
  if not found then return null; end if;

  insert into hrd.karyawan_riwayat(karyawan_id,aksi,waktu)
    values(salinan.karyawan_id,'Buka salinan SPK',statement_timestamp());

  return jsonb_build_object('id', salinan.id, 'versi', salinan.versi, 'isi', salinan.isi,
    'png', replace(encode(salinan.tanda_tangan,'base64'),chr(10),''),
    'ditandatangani', salinan.ditandatangani, 'sidik', encode(salinan.sidik,'hex'));
end $$;

create or replace function hrd.ringkasan_onboarding(karyawan text) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'mulai',min(l.mulai),'jumlah',count(*) filter(where l.tuntas),
    'selesai',case when count(*) filter(where l.tuntas)=7 then max(l.selesai) end,
    'langkah',jsonb_agg(to_jsonb(l) || jsonb_build_object(
      'nama_kategori',hrd.nama_kategori_onboarding(hrd.kelompok_karyawan(k.outlet_id),l.langkah)) order by l.langkah),
    'spk',(select id from hrd.spk s where s.karyawan_id=karyawan order by s.versi desc limit 1),
    'kelompok',hrd.kelompok_karyawan(k.outlet_id))
  from hrd.karyawan k cross join lateral hrd.langkah_onboarding(k.id) l
  where k.id=karyawan group by k.outlet_id
$$;
create or replace function public.hrd_onboarding_saya(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare karyawan text := hrd.karyawan_komunikasi();
begin
  perform hrd.periksa_team_outlet(array['owner','manager','hrd']);
  return (
    select jsonb_build_object('id', k.id, 'nama', coalesce(nullif(k.nama_panggilan, ''), k.nama_lengkap),
      'outlet', o.nama, 'jabatan', k.jabatan,
      'langkah', (select jsonb_agg(to_jsonb(l) order by l.langkah) from hrd.langkah_onboarding(k.id) l),
      'spk', (select id from hrd.spk where karyawan_id = k.id order by versi desc limit 1))
    from hrd.karyawan k join hrd.outlet o on o.id = k.outlet_id
    where k.id = karyawan and exists (select from hrd.onboarding_langkah l where l.karyawan_id = k.id));
end $$;
