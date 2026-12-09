-- Pulihkan izin dari undangan sekarang. Snapshot lama belum selalu mencatat peran.
create or replace function hrd.pulihkan_cabut_lama(k hrd.karyawan) returns boolean
language plpgsql set search_path='' as $$
declare
  undangan_lama public.undangan;
  pemilik uuid;
  alamat_pemilik text;
  riwayat hrd.karyawan_riwayat;
begin
  if k.tampil_di_web then return false; end if;
  select r.* into riwayat from hrd.karyawan_riwayat r
    where r.karyawan_id=k.id and (r.aksi='cabut' or r.sesudah @> '{"pulihkan_cabut_lama":true}')
    order by r.id desc limit 1;
  if riwayat.aksi is distinct from 'cabut' then return false; end if;

  -- Null eksplisit berarti proyeksi saat itu tahu bahwa undangan belum ada.
  -- Kunci yang hilang berarti format riwayat lama dan tidak menghalangi pemulihan.
  if riwayat.sesudah->'peran' = 'null'::jsonb then return false; end if;

  select u.* into undangan_lama from public.undangan u
    where u.alamat=k.email and not u.aktif and u.dibuat_pada<=riwayat.waktu for update;
  if not found then return false; end if;

  -- profil.undangan_id unik untuk setiap undangan non-null.
  select p.id,lower(a.email) into pemilik,alamat_pemilik
    from public.profil p join auth.users a on a.id=p.id where p.undangan_id=undangan_lama.id;
  -- Profil yang sudah tertaut tetap mengikat, termasuk pada karyawan yang sudah resign.
  -- Gmail pada arsip lepas tidak menghalangi, tetapi Gmail karyawan aktif selalu diperiksa.
  if (k.akun_id is not null and k.akun_id is distinct from pemilik) or exists(
    select from hrd.karyawan lain where lain.id<>k.id
      and (lain.akun_id=pemilik or (lain.email=k.email
        and (lain.tanggal_keluar is null or lain.tanggal_keluar >= (now() at time zone 'Asia/Jakarta')::date)))
  ) then
    raise exception 'Undangan dipakai atau cocok dengan data karyawan lain.';
  end if;

  if pemilik is not null and alamat_pemilik is distinct from k.email then
    raise exception 'Gmail akun berbeda dari undangan karyawan.';
  end if;

  -- Cabut lama hanya mematikan undangan pengelola bila akun karyawan tertaut.
  -- Tidak ada waktu penonaktifan undangan untuk membuktikan sebaliknya.
  if undangan_lama.peran<>'crew' and k.akun_id is null then return false; end if;

  update public.undangan set aktif=true where id=undangan_lama.id;
  return true;
end $$;

-- Status akun pengelola memakai kecocokan Gmail/profil yang sama dengan pemeriksaan akses.
create or replace function hrd.proyeksi(k hrd.karyawan, admin boolean) returns jsonb
language sql stable set search_path='' as $$
  select (to_jsonb(k) - 'akun_id' - 'pilihan_pendaftar' - 'email' - 'telepon' - 'alamat' - 'tempat_lahir' - 'tanggal_lahir'
      - 'provinsi' - 'kota' - 'kode_pos' - 'jenis_kelamin' - 'ukuran_seragam' - 'bank' - 'jenis_rekening' - 'nama_pemilik_rekening' - 'foto')
    || case when admin then jsonb_build_object(
      'email', k.email, 'telepon', k.telepon, 'alamat', k.alamat, 'tempat_lahir', k.tempat_lahir,
      'tanggal_lahir', k.tanggal_lahir, 'provinsi', k.provinsi, 'kota', k.kota, 'kode_pos', k.kode_pos,
      'jenis_kelamin', k.jenis_kelamin, 'ukuran_seragam', k.ukuran_seragam, 'bank', k.bank, 'jenis_rekening', k.jenis_rekening,
      'nama_pemilik_rekening', k.nama_pemilik_rekening, 'foto', k.foto) else '{}'::jsonb end
    || jsonb_build_object('outlet',(select o.nama from hrd.outlet o where o.id=k.outlet_id), 'peran',u.peran,'akun',
      case
        when k.tanggal_keluar < (now() at time zone 'Asia/Jakarta')::date or u.aktif=false
          or (p.id is not null and lower(a.email) is distinct from u.alamat) then 'Nonaktif'
        when u.aktif and u.peran<>'crew'
          and exists(select from hrd.karyawan_untuk_undangan(u) cocok where cocok.id=k.id) then 'Aktif'
        when not k.tampil_di_web and (u.peran='crew' or k.akun_id is null) then 'Nonaktif'
        when k.akun_id is not null and u.id is not null and u.peran='crew' then 'Aktif'
        when u.peran='crew' then 'Undangan siap'
        else 'Perlu dicek HRD'
      end)
  from (select 1) s left join public.undangan u on u.alamat=k.email
    left join public.profil p on p.undangan_id=u.id
    left join auth.users a on a.id=p.id
$$;

-- Proyeksi membaca auth.users hanya melalui fungsi internal/RPC dengan definer.
revoke all on function hrd.proyeksi(hrd.karyawan, boolean) from public,anon,authenticated;

create or replace function public.hrd_akses_karyawan(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  k hrd.karyawan;
  tindakan text := data->>'aksi';
  tgl date;
  pulih_cabut_lama boolean:=false;
  alasan text:=nullif(btrim(data->>'alasan'),'');
  peran_pelaku public.peran;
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
        and not exists(select from hrd.karyawan_untuk_undangan(u) lain
          where lain.id<>k.id and lain.tanggal_keluar is null)
        and not hrd.ada_owner_tetap(u.id)
    ) then
      raise exception 'Owner terakhir tidak dapat di-resign.';
    end if;
    update hrd.karyawan set tanggal_keluar=tgl,jenis_resign=data->>'jenis_resign' where id=k.id;
  elsif tindakan='aktifkan_kembali' then
    peran_pelaku := public.peran_saya();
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
        then jsonb_build_object('alasan',alasan,'peran_pelaku',peran_pelaku) else '{}'::jsonb end || case when pulih_cabut_lama
        then '{"pulihkan_cabut_lama":true}'::jsonb else '{}'::jsonb end
    from hrd.karyawan l where id=k.id;
end $$;
