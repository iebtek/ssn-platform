-- Undangan pengelola dapat cocok dengan Gmail karyawan sebelum ada tautan profil.
create function hrd.karyawan_untuk_undangan(u public.undangan) returns setof hrd.karyawan
language sql stable set search_path='' as $$
  with tertaut as (
    select k.id from public.profil p join hrd.karyawan k on k.akun_id=p.id
    where p.undangan_id=u.id
  )
  select k.* from hrd.karyawan k
  where k.id=(select id from tertaut)
    or (u.peran<>'crew' and k.akun_id is null and k.email=u.alamat and not exists(select from tertaut))
$$;
revoke all on function hrd.karyawan_untuk_undangan(public.undangan) from public,anon,authenticated;

create or replace function hrd.akun_belum_keluar(uid uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select not exists(
    select from public.profil p join public.undangan u on u.id=p.undangan_id
    cross join lateral hrd.karyawan_untuk_undangan(u) k
    where p.id=uid and k.tanggal_keluar < (now() at time zone 'Asia/Jakarta')::date
  )
$$;

create or replace function hrd.ada_owner_tetap(kecuali uuid) returns boolean
language sql stable set search_path='' as $$
  select exists(
    select from public.undangan u
    where u.id<>kecuali and u.aktif and u.peran='owner'
      and not exists(select from hrd.karyawan_untuk_undangan(u) k where k.tanggal_keluar is not null)
  )
$$;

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
  if exists(select from hrd.karyawan_untuk_undangan(old)) then
    if tg_op='DELETE' or (old.aktif and not new.aktif) then
      raise exception 'Gunakan Resign / dikeluarkan untuk menutup akses karyawan.';
    end if;
    if tg_op='UPDATE' and new.peran is distinct from old.peran and exists(
      select from hrd.karyawan_untuk_undangan(old) k
      where k.tanggal_keluar < (now() at time zone 'Asia/Jakarta')::date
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

create or replace function public.hrd_akses_karyawan(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  k hrd.karyawan;
  tindakan text := data->>'aksi';
  tgl date;
  alasan text:=nullif(btrim(data->>'alasan'),'');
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
    if exists(
      select from public.undangan u
      where u.peran='owner' and u.aktif
        and exists(select from hrd.karyawan_untuk_undangan(u) terkait where terkait.id=k.id)
        and not hrd.ada_owner_tetap(u.id)
    ) then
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
