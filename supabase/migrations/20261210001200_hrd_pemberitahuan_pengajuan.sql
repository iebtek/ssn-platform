create index pengajuan_kelompok on hrd.pengajuan(kelompok);

create function hrd.m2_kabar_pengajuan() returns trigger
language plpgsql security definer set search_path='' as $$
declare
  akun_pengaju uuid;
  peran_tujuan public.peran;
begin
  -- P37 dapat dipasang pada cabangnya sebelum P35 masuk main.
  if to_regprocedure('hrd.buat_pemberitahuan(text,text,text,uuid,public.peran)') is null then return new; end if;
  if tg_op='INSERT' then
    if not exists(select from hrd.pengajuan a where a.kelompok=new.kelompok and a.id<>new.id) then
      foreach peran_tujuan in array array['owner','manager','hrd']::public.peran[] loop
        perform hrd.buat_pemberitahuan('Pengajuan baru','Pengajuan '||new.nomor||' menunggu verifikasi.',
          '/head-office/verifikasi-pengajuan/',peran=>peran_tujuan);
      end loop;
    end if;
  elsif old.status is distinct from new.status and new.status in ('Disetujui','Ditolak','Ditransfer') then
    select akun_id into akun_pengaju from hrd.karyawan where id=new.pengaju;
    if akun_pengaju is not null then
      perform hrd.buat_pemberitahuan('Hasil pengajuan','Pengajuan '||new.nomor||' '||lower(new.status)||'.',
        '/outlet/pengajuan-saya/',akun=>akun_pengaju);
    end if;
  end if;
  return new;
end $$;
revoke all on function hrd.m2_kabar_pengajuan() from public,anon,authenticated;
create trigger m2_kabar_pengajuan after insert or update of status on hrd.pengajuan
for each row execute function hrd.m2_kabar_pengajuan();
