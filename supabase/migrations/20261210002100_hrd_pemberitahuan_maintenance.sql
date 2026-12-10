create function hrd.kabari_maintenance() returns trigger
language plpgsql security definer set search_path='' as $$
declare
  jalur_pengelola text := '/head-office/maintenance/?laporan='||new.id;
  jalur_logistik text := '/head-office/tugas-maintenance/?laporan='||new.id;
begin
  if tg_op='INSERT' then
    perform hrd.buat_pemberitahuan('Laporan kerusakan baru',new.nomor||' perlu divalidasi.',jalur_pengelola,peran=>'owner');
    perform hrd.buat_pemberitahuan('Laporan kerusakan baru',new.nomor||' perlu divalidasi.',jalur_pengelola,peran=>'manager');
  elsif new.validasi='Valid' and old.validasi is distinct from new.validasi then
    perform hrd.buat_pemberitahuan('Tugas maintenance baru',new.nomor||' siap dikerjakan.',jalur_logistik,peran=>'logistik');
  elsif new.verifikasi='Belum sesuai' and old.verifikasi is distinct from new.verifikasi then
    perform hrd.buat_pemberitahuan('Hasil maintenance belum sesuai',new.nomor||' perlu diperbaiki.',jalur_logistik,peran=>'logistik');
  end if;
  return new;
end $$;
revoke all on function hrd.kabari_maintenance() from public,anon,authenticated;
create trigger pemberitahuan_maintenance after insert or update of validasi,verifikasi on hrd.kerusakan
for each row execute function hrd.kabari_maintenance();
