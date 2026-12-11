-- Pembacaan waktu masuk melalui auth.users dengan izin yang sama seperti riwayat.
-- Hasil memuat undangan tanpa sesi agar riwayat tetap dapat dibuka.
drop function public.hrd_terakhir_masuk();
create function public.hrd_terakhir_masuk()
returns table (undangan_id uuid, karyawan_id text, alamat_samar text, terakhir_masuk timestamptz, peran public.peran)
language plpgsql stable security definer set search_path='' as $$
declare
  pembaca public.peran := public.peran_saya();
begin
  perform hrd.periksa(array['owner','hrd']::public.peran[]);
  return query
    select u.id,k.id,hrd.samarkan_alamat(u.alamat),a.last_sign_in_at,u.peran
    from public.undangan u
    left join public.profil p on p.undangan_id=u.id
    left join auth.users a on a.id=p.id and lower(a.email)=u.alamat
    left join lateral (
      select terkait.id from hrd.karyawan_untuk_undangan(u) terkait
      union all
      select crew.id from hrd.karyawan crew
      where u.peran='crew' and crew.akun_id is null and crew.email=u.alamat and crew.tampil_di_web
        and not exists(select from hrd.karyawan tertaut where tertaut.akun_id=p.id)
    ) k on true
    where pembaca='owner' or u.peran='crew';
end $$;
revoke all on function public.hrd_terakhir_masuk() from public, anon, authenticated, service_role;
grant execute on function public.hrd_terakhir_masuk() to authenticated;

-- Mutasi peran memakai sumber akun yang sama dengan dialog.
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
  if k.akun_id is not null then
    select p.undangan_id into id_undangan from public.profil p where p.id=k.akun_id;
  else
    select u.id into id_undangan from public.undangan u where u.alamat=k.email;
  end if;
  if id_undangan is null or peran_baru is null then raise exception 'Undangan karyawan tidak ditemukan.'; end if;
  update public.undangan set peran=peran_baru where id=id_undangan;
  insert into hrd.karyawan_riwayat(karyawan_id,aksi,sesudah)
    values(k.id,'Ganti peran',jsonb_build_object('peran_baru',peran_baru));
end $$;
