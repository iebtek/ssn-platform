-- Bukti finansial dikelola alur pembayaran. Retensi ini hanya untuk selfie dan bukti pengajuan.
create function public.hrd_p54_foto_kedaluwarsa() returns table(bucket text,jalur text)
language sql stable security definer set search_path='' as $$
  with tutup as (
    select p.bulan from hrd.p54_periode_tutup p
    where (p.ditutup_pada at time zone 'Asia/Jakarta')+interval '3 months'
      <= statement_timestamp() at time zone 'Asia/Jakarta'
  ), kandidat as (
    select 'hrd-absensi'::text bucket,a.foto jalur
    from tutup join hrd.absen_kejadian a on a.tanggal>=tutup.bulan and a.tanggal<tutup.bulan+interval '1 month'
    union
    select 'hrd-absensi',a.foto from tutup join hrd.foto_shift_freelance a
      on a.tanggal>=tutup.bulan and a.tanggal<tutup.bulan+interval '1 month'
    union
    select 'hrd-bukti-pengajuan',b.berkas from tutup join hrd.pengajuan a
      on a.tanggal>=tutup.bulan and a.tanggal<tutup.bulan+interval '1 month'
    join hrd.pengajuan_bukti b on b.pengajuan_id=a.id
    where not exists (
      select from hrd.pengajuan_bukti pemakai join hrd.pengajuan lain on lain.id=pemakai.pengajuan_id
      where pemakai.berkas=b.berkas and not exists (select from tutup t where t.bulan=hrd.p54_bulan(lain.tanggal))
    )
  )
  select k.bucket,k.jalur from kandidat k join storage.objects o on (o.bucket_id,o.name)=(k.bucket,k.jalur)
  order by o.created_at,k.bucket,k.jalur limit 100
$$;
revoke all on function public.hrd_p54_foto_kedaluwarsa() from public,anon,authenticated;
grant execute on function public.hrd_p54_foto_kedaluwarsa() to service_role;

create function hrd.p54_jalankan_retensi() returns void
language plpgsql security definer set search_path='' as $$
declare alamat text; jwt text; otorisasi text;
begin
  if to_regnamespace('net') is null or to_regnamespace('vault') is null then return; end if;
  if not exists (select from public.hrd_p54_foto_kedaluwarsa()) then return; end if;
  select decrypted_secret into alamat from vault.decrypted_secrets where name='p54_project_url';
  select decrypted_secret into jwt from vault.decrypted_secrets where name='p54_retensi_anon_jwt';
  select decrypted_secret into otorisasi from vault.decrypted_secrets where name='p54_retensi_scheduler';
  if nullif(alamat,'') is null or nullif(jwt,'') is null or nullif(otorisasi,'') is null then return; end if;
  perform net.http_post(url:=rtrim(alamat,'/')||'/functions/v1/periode-gaji?aksi=retensi',
    headers:=jsonb_build_object('authorization','Bearer '||jwt,'content-type','application/json','x-p54-retensi',otorisasi),
    body:='{}',timeout_milliseconds:=30000);
end $$;
revoke all on function hrd.p54_jalankan_retensi() from public,anon,authenticated;

do $$
begin
  if current_database()='postgres' and to_regnamespace('cron') is not null then
    perform cron.schedule('hrd-p54-retensi-foto','35 * * * *','select hrd.p54_jalankan_retensi()');
  end if;
end $$;

-- Satu foto pengajuan boleh dipakai pada beberapa tanggal. Jaga tautan pada periode tertutup
-- supaya kandidat penghapusan tetap sesuai periode yang memakai berkas tersebut.
create function hrd.p54_jaga_bukti_pengajuan() returns trigger
language plpgsql security definer set search_path='' as $$
declare awal date; akhir date;
begin
  if tg_op<>'INSERT' then
    select a.tanggal into awal from hrd.pengajuan a where a.id=old.pengajuan_id;
  end if;
  if tg_op<>'DELETE' then
    select a.tanggal into akhir from hrd.pengajuan a where a.id=new.pengajuan_id;
  end if;
  perform hrd.p54_periode_terbuka(least(awal,akhir));
  if hrd.p54_bulan(awal)<>hrd.p54_bulan(akhir) then perform hrd.p54_periode_terbuka(greatest(awal,akhir)); end if;
  if tg_op='DELETE' then return old; end if;
  return new;
end $$;
revoke all on function hrd.p54_jaga_bukti_pengajuan() from public,anon,authenticated;
create trigger p54_kunci_bukti_pengajuan before insert or update or delete on hrd.pengajuan_bukti
for each row execute function hrd.p54_jaga_bukti_pengajuan();
