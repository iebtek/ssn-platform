-- Simpan peran saat Nota dibuat supaya perubahan undangan tidak mengubah cetakan lama.
alter table ck.penjualan add column peran_pembuat public.peran;
alter table ck.penjualan alter column peran_pembuat set default public.peran_saya();

create or replace view public.ck_penjualan with (security_barrier=true) as
select p.id,p.nomor,p.tanggal,p.pembeli_id,coalesce(p.pembeli_nama,b.nama) pembeli_nama,
  coalesce(p.pembeli_telepon,b.telepon) pembeli_telepon,p.status,p.total,p.catatan,
  p.dibuat_oleh,p.dibuat_pada,p.diubah_oleh,p.diubah_pada,p.final_oleh,p.final_pada,
  p.void_oleh,p.void_pada,p.alasan_void,
  coalesce(r.barang,array[]::text[]) barang,r.total_barang,
  coalesce(p.peran_pembuat,case when u.peran in ('owner','manager','inventory') then u.peran end) peran_pembuat
from ck.penjualan p join ck.pembeli b on b.id=p.pembeli_id
left join public.profil pembuat on pembuat.id=p.dibuat_oleh and p.peran_pembuat is null
left join public.undangan u on u.id=pembuat.undangan_id
cross join lateral (
  select array_agg(x.nama_barang::text order by x.urutan) barang,count(*)::integer total_barang
  from ck.penjualan_baris x where x.penjualan_id=p.id
) r
where public.boleh_buka_ck();

revoke all on public.ck_penjualan from public,anon,authenticated;
grant select on public.ck_penjualan to authenticated;
