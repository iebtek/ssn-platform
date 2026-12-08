-- Akses mengikuti akhir hari tanggal keluar di WIB, tanpa mengubah undangan.
create or replace function privat.jaga_undangan() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.alamat := lower(trim(new.alamat));
    return new;
  end if;
  -- Profil Crew baru ditautkan saat masuk pertama kali. Mengubah peran
  -- sebelum itu akan melewati penautan dan membuat akun pengelola mandiri.
  if tg_op='UPDATE' and old.peran='crew' and new.peran is distinct from old.peran
    and exists(select from hrd.karyawan k where k.akun_id is null and k.tampil_di_web and k.email=old.alamat)
    and not exists(select from public.profil p join hrd.karyawan k on k.akun_id=p.id
      where p.undangan_id=old.id) then
    raise exception 'Karyawan harus menautkan akun sebelum mengganti peran.';
  end if;
  if exists(select from public.profil p join hrd.karyawan k on k.akun_id=p.id
    where p.undangan_id=old.id) then
    if tg_op='DELETE' or (old.aktif and not new.aktif) then
      raise exception 'Gunakan Resign / dikeluarkan untuk menutup akses karyawan.';
    end if;
    if tg_op='UPDATE' and new.peran is distinct from old.peran and not exists(
      select from public.profil p where p.undangan_id=old.id and hrd.akun_belum_keluar(p.id)
    ) then
      raise exception 'Aktifkan kembali karyawan sebelum mengubah akses.';
    end if;
  end if;
  if old.peran = 'owner' and old.aktif and
     (tg_op = 'DELETE' or new.peran <> 'owner' or not new.aktif) then
    -- Serialisasi dua penurunan Owner di transaksi terpisah.
    perform pg_advisory_xact_lock(260111, 1);
    if not hrd.ada_owner_tetap(old.id) then
      raise exception 'OWNER_TERAKHIR';
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end
$$;

create or replace function privat.buat_profil() returns trigger
language plpgsql security definer set search_path='' as $$
declare
  alamat_baru text := lower(new.email);
  undangan public.undangan%rowtype;
begin
  if new.raw_app_meta_data->>'provider' is distinct from 'google' then raise exception 'BELUM_DIUNDANG'; end if;
  select * into undangan from public.undangan where alamat=alamat_baru for update;
  if undangan.aktif is false then raise exception 'AKSES_DICABUT'; end if;
  if undangan.id is null and not hrd.gmail(alamat_baru) then raise exception 'BELUM_DIUNDANG'; end if;
  if undangan.peran='crew' then
    update hrd.karyawan k set akun_id=new.id where k.email=alamat_baru and k.akun_id is null and k.tampil_di_web
      and (k.tanggal_keluar is null or k.tanggal_keluar >= (now() at time zone 'Asia/Jakarta')::date);
    -- Tetap tautkan satu karyawan yang cocok meski masa kerjanya berakhir.
    -- Hook token menolak akses hingga karyawan diaktifkan kembali.
    if not found then
      update hrd.karyawan k set akun_id=new.id where k.akun_id is null and k.id=(
        select min(l.id) from hrd.karyawan l where l.email=alamat_baru and l.tampil_di_web
        having count(*)=1
      );
    end if;
  end if;
  insert into public.profil (id,undangan_id,alamat_pendaftar,nama) values (
    new.id,undangan.id,case when undangan.id is null then alamat_baru end,
    coalesce(nullif(new.raw_user_meta_data->>'full_name',''),'Pengguna'));
  return new;
end
$$;

create or replace function public.hrd_akses_karyawan(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  k hrd.karyawan;
  tindakan text := data->>'aksi';
  tgl date;
  alasan text:=nullif(btrim(data->>'alasan'),'');
  undangan uuid;
begin
  perform hrd.periksa(array['owner','hrd']::public.peran[]);
  select * into strict k from hrd.karyawan where id=data->>'id' for update;
  if (tindakan='resign' and k.tanggal_keluar is not null) or
    (tindakan='kirim_ulang' and k.tanggal_keluar < (now() at time zone 'Asia/Jakarta')::date) then
    raise exception 'Aktifkan kembali karyawan sebelum mengubah akses.';
  end if;
  if tindakan='resign' then
    tgl := (data->>'tanggal_keluar')::date;
    if tgl is null or not coalesce(data->>'jenis_resign' in ('baik-baik','mendadak','dikeluarkan'),false) then
      raise exception 'Pilih jenis resign dan isi tanggal keluar.';
    end if;
    if tgl < (now() at time zone 'Asia/Jakarta')::date then
      raise exception 'Tanggal keluar paling awal hari ini.';
    end if;
    perform pg_advisory_xact_lock(260111,1);
    select u.id into undangan from public.profil p join public.undangan u on u.id=p.undangan_id
    where p.id=k.akun_id and u.peran='owner' and u.aktif;
    if undangan is not null and not hrd.ada_owner_tetap(undangan) then
      raise exception 'Owner terakhir tidak dapat di-resign.';
    end if;
    update hrd.karyawan set tanggal_keluar=tgl,jenis_resign=data->>'jenis_resign' where id=k.id;
  elsif tindakan='aktifkan_kembali' then
    if k.tanggal_keluar is null then raise exception 'Karyawan belum resign.'; end if;
    if alasan is null then raise exception 'Isi alasan aktifkan kembali.'; end if;
    update hrd.karyawan set tanggal_keluar=null,jenis_resign=null where id=k.id;
    -- Masuk pertama kali sesudah resign dapat membuat profil Crew tanpa tautan.
    if k.akun_id is null and k.tampil_di_web then
      update hrd.karyawan set akun_id=(
        select p.id from public.profil p join public.undangan u on u.id=p.undangan_id
        join auth.users a on a.id=p.id and lower(a.email)=u.alamat
        where u.alamat=k.email and u.aktif and u.peran='crew'
          and not exists(select from hrd.karyawan l where l.akun_id=p.id)
      ) where id=k.id and not exists(
        select from hrd.karyawan l where l.id<>k.id and l.email=k.email and l.tampil_di_web
          and (l.tanggal_keluar is null or l.tanggal_keluar >= (now() at time zone 'Asia/Jakarta')::date)
      );
    end if;
  elsif tindakan='kirim_ulang' then
    if k.akun_id is not null then raise exception 'Karyawan sudah memiliki akun aktif.'; end if;
    perform hrd.aktifkan_crew(k.id,null,k.email);
  else raise exception 'Aksi akun belum dikenal.';
  end if;
  insert into hrd.karyawan_riwayat(karyawan_id,aksi,sebelum,sesudah)
    select k.id,case when tindakan='aktifkan_kembali' then 'Aktifkan kembali' else tindakan end,
      hrd.proyeksi(k,false), hrd.proyeksi(l,false) || case when tindakan='aktifkan_kembali'
        then jsonb_build_object('alasan',alasan) else '{}'::jsonb end from hrd.karyawan l where id=k.id;
end $$;

create or replace function public.hrd_ganti_peran_karyawan(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  k hrd.karyawan;
  id_undangan uuid;
  peran_baru public.peran;
begin
  perform hrd.periksa(array['owner']::public.peran[]);
  peran_baru:=(data->>'peran')::public.peran;
  select * into strict k from hrd.karyawan where id=data->>'id' for update;
  if k.tanggal_keluar < (now() at time zone 'Asia/Jakarta')::date then raise exception 'Aktifkan kembali karyawan sebelum mengganti peran.'; end if;
  select u.id into id_undangan from public.undangan u where u.alamat=k.email;
  if id_undangan is null or peran_baru is null then raise exception 'Undangan karyawan tidak ditemukan.'; end if;
  update public.undangan set peran=peran_baru where id=id_undangan;
  insert into hrd.karyawan_riwayat(karyawan_id,aksi,sesudah)
    values(k.id,'Ganti peran',jsonb_build_object('peran_baru',peran_baru));
end $$;

create or replace function public.hrd_broadcast_sasaran(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  target text := data->>'target';
  sasaran text[] := array(select jsonb_array_elements_text(coalesce(data->'sasaran', '[]')));
begin
  perform hrd.periksa_komunikasi(array['owner','manager','hrd']);
  perform hrd.periksa_sasaran(target, sasaran);
  return jsonb_build_object(
    'outlet', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'nama', nama) order by id)
      from hrd.outlet where aktif), '[]'),
    'jumlah', (select count(*) from hrd.karyawan k
      where (k.tanggal_keluar is null or k.tanggal_keluar >= (now() at time zone 'Asia/Jakarta')::date)
        and hrd.cocok_sasaran(target, sasaran, k.outlet_id, k.jabatan))
  );
end $$;

create or replace function public.hrd_kirim_broadcast(data jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  hasil uuid;
  target text := data->>'target';
  sasaran text[] := array(select distinct jsonb_array_elements_text(coalesce(data->'sasaran', '[]')));
  berkas text := nullif(data->>'lampiran','');
  mime text;
  wajib boolean := coalesce((data->>'wajib')::boolean, false);
  batas date := nullif(data->>'batas','')::date;
begin
  perform hrd.periksa_komunikasi(array['owner','manager','hrd']);
  perform hrd.periksa_sasaran(target, sasaran);
  if wajib and (batas is null or batas < (now() at time zone 'Asia/Jakarta')::date) then
    raise exception 'BATAS_KONFIRMASI_TIDAK_VALID';
  end if;
  if berkas is not null then
    select metadata->>'mimetype' into mime from storage.objects
      where bucket_id = 'hrd-broadcast' and name = berkas
        and split_part(name,'/',1) = auth.uid()::text;
    if not found or mime not in ('image/jpeg','image/png','image/webp','application/pdf') then
      raise exception 'LAMPIRAN_TIDAK_VALID';
    end if;
  end if;
  insert into hrd.broadcast (judul, isi, lampiran, lampiran_nama, lampiran_mime, target, sasaran, wajib, batas, pengirim, pengirim_peran)
    values (btrim(data->>'judul'), btrim(data->>'isi'), berkas,
      case when berkas is not null then left(data->>'lampiran_nama',250) end, mime,
      target, sasaran, wajib, case when wajib then batas end, auth.uid(), public.peran_saya())
    returning id into hasil;
  insert into hrd.broadcast_penerima (broadcast_id, karyawan_id)
    select hasil, k.id from hrd.karyawan k
      where (k.tanggal_keluar is null or k.tanggal_keluar >= (now() at time zone 'Asia/Jakarta')::date)
        and hrd.cocok_sasaran(target, sasaran, k.outlet_id, k.jabatan);
  if not found then raise exception 'TIDAK_ADA_PENERIMA'; end if;
  return hasil;
end $$;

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
              where (l->>'langkah')::int = 3 and (l->>'total')::int = 0) as sop_kosong
    from hrd.karyawan k join hrd.outlet o on o.id=k.outlet_id
    cross join lateral hrd.ringkasan_onboarding(k.id) progres(p)
    where (k.tanggal_keluar is null or k.tanggal_keluar >= (now() at time zone 'Asia/Jakarta')::date)
      and (p->>'jumlah')::int < 7)
  select jsonb_build_object(
    'berjalan',coalesce((select jsonb_agg(to_jsonb(b)-'sop_kosong' order by mulai,id) from berjalan b),'[]'),
    'kelompok_tanpa_sop',coalesce((select jsonb_agg(kelompok order by kelompok)
      from (select distinct kelompok from berjalan where sop_kosong) g),'[]')));
end $$;

create or replace function hrd.perlu_pengganti(outlet text)
returns table(id text,nama text,outlet_id text,outlet_nama text,tanggal_keluar date,status text)
language sql stable set search_path = '' as $$
  select k.id,k.nama_lengkap,k.outlet_id,o.nama,k.tanggal_keluar,
    case when k.tanggal_keluar < (now() at time zone 'Asia/Jakarta')::date then 'Sudah keluar' else 'Segera keluar' end
  from hrd.karyawan k join hrd.outlet o on o.id=k.outlet_id
  where (outlet is null or k.outlet_id=outlet)
    and k.tanggal_keluar between date '2026-11-01' and (now() at time zone 'Asia/Jakarta')::date + 30
    and k.tanggal_keluar is distinct from k.tanggal_keluar_tanpa_pengganti
    and not exists(select from hrd.karyawan g where g.menggantikan_id=k.id and g.id<>k.id)
$$;
