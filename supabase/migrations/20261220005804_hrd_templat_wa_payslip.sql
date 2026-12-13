create table hrd.p58_pengaturan (
  tunggal boolean primary key default true check (tunggal),
  templat_wa text not null check (length(btrim(templat_wa)) between 1 and 4000
    and strpos(templat_wa,'{nama}')>0 and strpos(templat_wa,'{periode}')>0 and strpos(templat_wa,'{tautan}')>0)
);
alter table hrd.p58_pengaturan enable row level security;
revoke all on hrd.p58_pengaturan from public,anon,authenticated;

insert into hrd.p58_pengaturan(templat_wa) values ($pesan$Assalamu'alaikum Warahmatullahi Wabarakatuh, Kak {nama}.

Kami informasikan bahwa pembayaran gaji periode {periode} sudah tercatat. Slip gaji dapat dicek di aplikasi SSN, menu Payslip saya:
{tautan}

Apabila ada hal yang kurang sesuai, mohon hubungi kami. Terima kasih atas dedikasi dan kerja kerasnya. Semoga gaji ini membawa keberkahan, dan tetap semangat untuk bulan depan agar hasilnya semakin baik lagi.

Wassalamu'alaikum Warahmatullahi Wabarakatuh.
HRD Seblak Ngambek$pesan$);

create or replace function public.hrd_p58_wa(p_bulan date,p_karyawan text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform hrd.periksa(array['owner','finance']::public.peran[]);
  return (select jsonb_build_object('nama',k.nama_lengkap,'panggilan',coalesce(nullif(btrim(k.nama_panggilan),''),k.nama_lengkap),
    'telepon',btrim(k.telepon),'templat',p.templat_wa)
    from hrd.p54_transfer_resmi t join hrd.karyawan k on k.id=t.karyawan_id
    cross join hrd.p58_pengaturan p
    where (t.bulan,t.karyawan_id,t.tahap)=(p_bulan,p_karyawan,2)
      and t.status='dibayar' and nullif(btrim(k.telepon),'') is not null);
end $$;
