-- Pembacaan waktu masuk melalui auth.users dengan izin yang sama seperti riwayat.
-- Hasil memuat undangan tanpa sesi agar riwayat tetap dapat dibuka.
create function public.hrd_terakhir_masuk()
returns table (undangan_id uuid, karyawan_id text, alamat_samar text, terakhir_masuk timestamptz)
language plpgsql stable security definer set search_path='' as $$
declare
  pembaca public.peran := public.peran_saya();
begin
  perform hrd.periksa(array['owner','hrd']::public.peran[]);
  return query
    select u.id,k.id,hrd.samarkan_alamat(u.alamat),a.last_sign_in_at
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
