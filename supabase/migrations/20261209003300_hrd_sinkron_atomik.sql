-- Satu transaksi kategori untuk versi, penandaan sumber, dan hasil sinkron.
-- CREATE OR REPLACE mempertahankan izin RPC yang sudah berlaku.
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
  siap jsonb := data->'template_siap';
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
    if id_drive is not null and (not coalesce(lama.template_spk,false) or lama.drive_id is distinct from id_drive) then
      if siap->>'drive_id' is distinct from id_drive
        or jsonb_typeof(siap->'isi') is distinct from 'array' or siap->'isi' = '[]'::jsonb
        or not coalesce(hrd.template_dikenal(siap->'isi'),false) then
        raise exception 'Template pengganti belum siap. Template lama tetap dipakai.';
      end if;
    else
      siap:=null;
    end if;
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
  if siap is not null then
    perform public.hrd_simpan_sinkron_dokumen(jsonb_build_object(
      'kategori_id',baru.id,'sumber_drive_id',id_drive,'berkas',jsonb_build_array(siap)));
  elsif baru.template_spk and lama.drive_id is not null and id_drive is null then
    -- Mengosongkan sumber secara eksplisit memutus template lama.
    update hrd.dokumen set tidak_ada_di_drive=true where kategori_id=baru.id;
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
  ditemukan jsonb := data->'ditemukan';
  rincian jsonb := coalesce(data->'dokumen_gagal','[]'::jsonb);
  jumlah integer;
  galat_sinkron text := data->>'galat';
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
  if data ? 'berkas' then
    if jsonb_typeof(data->'berkas') <> 'array' or jsonb_array_length(data->'berkas') > 200 then
      raise exception 'Maksimal 200 Google Docs per kategori.';
    end if;
    jumlah:=jsonb_array_length(data->'berkas');
    for item in select value from jsonb_array_elements(data->'berkas') loop
      if kat.template_spk and not coalesce(hrd.template_dikenal(item->'isi'),false) then
        template_gagal:=true;
        jumlah:=jumlah-1;
        galat_sinkron:=coalesce(galat_sinkron,'Template memuat kolom yang tidak dikenal.');
      end if;
      berubah := public.hrd_simpan_sinkron_dokumen(item || jsonb_build_object('kategori_id',kat.id)) or berubah;
    end loop;
    if not template_gagal and not coalesce((data->>'contoh')::boolean,false) then
      ditemukan:=coalesce(ditemukan,(select coalesce(jsonb_agg(value->>'drive_id'),'[]')
        from jsonb_array_elements(data->'berkas')));
    else
      ditemukan:=null;
    end if;
  end if;
  if ditemukan is not null then
    if jsonb_typeof(ditemukan) <> 'array' or jsonb_array_length(ditemukan) > 200 then
      raise exception 'Daftar dokumen tidak lengkap.';
    end if;
    -- Pada penggantian template yang belum bisa diterbitkan, yang lama tetap sah.
    if not (kat.template_spk and coalesce(jumlah,-1)=0 and galat_sinkron is not null) then
      update hrd.dokumen set tidak_ada_di_drive=not (ditemukan ? drive_id) where kategori_id=kat.id;
    end if;
  end if;
  if jumlah is not null or galat_sinkron is not null or ditemukan is not null then
    if jsonb_typeof(rincian) <> 'array' or jsonb_array_length(rincian) > 200 then
      raise exception 'Rincian sinkron tidak valid.';
    end if;
    update hrd.kategori_dokumen set
      sync_pada=case when jumlah>0 or (jumlah=0 and galat_sinkron is null) or (jumlah is null and ditemukan is not null)
        then statement_timestamp() else sync_pada end,
      hasil_sinkron=case when jumlah is null and galat_sinkron is null then hasil_sinkron else
        jsonb_strip_nulls(jsonb_build_object('jumlah',jumlah,
          'dilewati',case when jumlah is not null then coalesce((data->>'dilewati')::integer,0) end,
          'galat',left(galat_sinkron,240),'dokumen_gagal',case when data ? 'dokumen_gagal' then rincian end))
      end where id=kat.id;
    return berubah;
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

create or replace function public.hrd_daftar_dokumen(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform hrd.periksa_komunikasi(array['owner','hrd','manager']);
  return jsonb_build_object('folder_url',(select folder_url from hrd.sumber_sinkron_dokumen where tunggal),'dokumen',coalesce((
    select jsonb_agg(jsonb_build_object('id',d.id,'judul',d.judul,'kategori',k.nama,'kategori_id',k.id,
      'template_spk',k.template_spk,'langkah',k.langkah,'target',d.target,'sasaran',d.sasaran,'wajib',d.wajib,
      'ikut_onboarding',d.ikut_onboarding,'dikecualikan',d.dikecualikan,'sinkron_pada',d.sinkron_pada,'diperbarui',v.sinkron_pada,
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
