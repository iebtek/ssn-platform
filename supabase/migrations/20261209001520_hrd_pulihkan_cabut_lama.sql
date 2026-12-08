-- Pulihkan undangan Cabut akses lama hanya lewat Aktifkan kembali.
create function hrd.pulihkan_cabut_lama(k hrd.karyawan) returns boolean
language plpgsql set search_path='' as $$
declare
  id_undangan uuid;
  peran_undangan public.peran;
  pemilik uuid;
  riwayat hrd.karyawan_riwayat;
begin
  if k.tampil_di_web then return false; end if;
  select r.* into riwayat from hrd.karyawan_riwayat r
    where r.karyawan_id=k.id and (r.aksi='cabut' or r.sesudah @> '{"pulihkan_cabut_lama":true}')
    order by r.id desc limit 1;
  if riwayat.aksi is distinct from 'cabut' then return false; end if;

  select u.id,u.peran into id_undangan,peran_undangan from public.undangan u
    where u.alamat=k.email and not u.aktif for update;
  if not found then return false; end if;

  select p.id into pemilik from public.profil p where p.undangan_id=id_undangan;
  -- Tautan profil menjadi bukti kepemilikan. Tanpa tautan, Gmail harus unik di data karyawan.
  if (k.akun_id is not null and k.akun_id is distinct from pemilik) or
    (k.akun_id is null and exists(
      select from hrd.karyawan lain where lain.id<>k.id and (lain.email=k.email or lain.akun_id=pemilik)
    )) then
    raise exception 'Undangan dipakai atau cocok dengan data karyawan lain.';
  end if;

  -- Cabut akses lama hanya menonaktifkan non-Crew bila profilnya tertaut.
  -- Riwayat versi awal belum mencatat peran dan hanya bisa mencabut Crew.
  if (k.akun_id is null and peran_undangan<>'crew')
    or (case when coalesce(riwayat.sesudah ? 'peran',false)
      then riwayat.sesudah->>'peran' is distinct from peran_undangan::text
      else peran_undangan<>'crew' end) then
    return false;
  end if;

  update public.undangan set aktif=true where id=id_undangan;
  return true;
end $$;
revoke all on function hrd.pulihkan_cabut_lama(hrd.karyawan) from public,anon,authenticated;

create or replace function public.hrd_akses_karyawan(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  k hrd.karyawan;
  tindakan text := data->>'aksi';
  tgl date;
  pulih_cabut_lama boolean:=false;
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
    pulih_cabut_lama := hrd.pulihkan_cabut_lama(k);
    update hrd.karyawan set tanggal_keluar=null,jenis_resign=null,
      tampil_di_web=k.tampil_di_web or pulih_cabut_lama where id=k.id;
    -- Masuk pertama kali sesudah resign dapat membuat profil Crew tanpa tautan.
    if k.akun_id is null and (k.tampil_di_web or pulih_cabut_lama) then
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
        then jsonb_build_object('alasan',alasan) else '{}'::jsonb end || case when pulih_cabut_lama
        then '{"pulihkan_cabut_lama":true}'::jsonb else '{}'::jsonb end
    from hrd.karyawan l where id=k.id;
end $$;
