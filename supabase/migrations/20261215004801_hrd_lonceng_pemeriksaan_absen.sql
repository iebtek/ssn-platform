create function hrd.p48_kabar_penolakan() returns trigger
language plpgsql set search_path='' as $$
declare
  penerima uuid;
begin
  select k.akun_id into penerima from hrd.karyawan k where k.id=new.subjek;
  if penerima is not null then
    perform hrd.buat_pemberitahuan(
      case when new.jenis='foto' then 'Foto absen ditolak' else 'Absen ditolak HRD' end,
      new.alasan,'/outlet/riwayat-absen/?bulan='||to_char(new.tanggal,'YYYY-MM'),akun=>penerima);
  end if;
  return new;
end $$;

-- Satu putusan mewakili pasangan foto atau satu hari. Hanya subjek Crew menerima kabar.
create trigger p48_kabar_penolakan
after insert on hrd.p48_putusan for each row
when (new.sumber='crew' and new.putusan='tolak')
execute function hrd.p48_kabar_penolakan();

revoke all on function hrd.p48_kabar_penolakan() from public,anon,authenticated;
