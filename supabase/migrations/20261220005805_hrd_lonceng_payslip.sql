create function hrd.p58_kabar_payslip() returns trigger
language plpgsql set search_path='' as $$
declare
  penerima uuid;
  periode text;
begin
  select akun_id into penerima from hrd.karyawan where id=new.karyawan_id;
  if penerima is null then return new; end if;
  periode:=(array['Januari','Februari','Maret','April','Mei','Juni',
    'Juli','Agustus','September','Oktober','November','Desember'])[extract(month from new.bulan)::integer]
      ||' '||to_char(new.bulan,'YYYY');
  perform hrd.buat_pemberitahuan(
    'Payslip '||periode||case when new.versi=1 then ' sudah terbit' else ' · Revisi '||(new.versi-1)||' sudah terbit' end,
    'Buka Payslip saya untuk melihat slip gaji.', '/outlet/payslip-saya/?bulan='||to_char(new.bulan,'YYYY-MM'),akun=>penerima);
  return new;
end $$;
revoke all on function hrd.p58_kabar_payslip() from public,anon,authenticated;

create trigger p58_kabar_payslip after insert on hrd.p54_slip_resmi
  for each row execute function hrd.p58_kabar_payslip();
