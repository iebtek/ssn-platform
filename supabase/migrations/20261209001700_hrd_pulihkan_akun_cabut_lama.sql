-- Pulihkan izin dari undangan sekarang. Snapshot lama belum selalu mencatat peran.
create or replace function hrd.pulihkan_cabut_lama(k hrd.karyawan) returns boolean
language plpgsql set search_path='' as $$
declare
  id_undangan uuid;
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

  select u.id into id_undangan from public.undangan u
    where u.alamat=k.email and not u.aktif and u.dibuat_pada<=riwayat.waktu for update;
  if not found then return false; end if;

  select p.id,lower(a.email) into pemilik,alamat_pemilik
    from public.profil p join auth.users a on a.id=p.id where p.undangan_id=id_undangan;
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

  update public.undangan set aktif=true where id=id_undangan;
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
