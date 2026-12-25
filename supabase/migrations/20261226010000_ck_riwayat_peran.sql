-- Peran dicatat saat baris riwayat dibuat; baris lama tetap null tanpa tebakan.
alter table ck.riwayat_status add column peran public.peran;
alter table ck.riwayat_status alter column peran set default public.peran_saya();

create or replace view public.ck_riwayat_status with (security_barrier=true) as
select id, jenis_dokumen, dokumen_id, waktu, status, oleh, catatan, peran
from ck.riwayat_status
where public.boleh_buka_ck();

revoke all on public.ck_riwayat_status from public, anon, authenticated;
grant select on public.ck_riwayat_status to authenticated;
