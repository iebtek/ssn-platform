-- P127 BUG-74: pencarian Outlet mendukung aksi absen tanpa mengirim riwayat kepada Crew.
create or replace function public.hrd_cari_freelance() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  pelaku hrd.karyawan := hrd.p104_pelaku_shift();
  tampilkan_absen boolean := public.peran_saya() = 'owner';
  hasil jsonb;
begin
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', f.id, 'nama', f.nama, 'outlet_daftar_id', o.id, 'outlet_daftar', o.nama,
    'tanggal_daftar', (f.dibuat_pada at time zone 'Asia/Jakarta')::date,
    'shift_id', s.id,
    'aksi', case when aktif.outlet_id=pelaku.outlet_id then 'pulang'
      when aktif.id is null then 'masuk' end
  ) || case when tampilkan_absen then jsonb_build_object(
    'status', case when s.id is not null then hrd.status_shift_freelance(s) end,
    'masuk', s.masuk, 'pulang', s.pulang
  ) else '{}'::jsonb end order by lower(f.nama), f.id), '[]'::jsonb)
  into hasil
  from hrd.freelance f join hrd.outlet o on o.id=f.outlet_daftar_id
  left join hrd.freelance_shift aktif on aktif.freelance_id=f.id and aktif.pulang is null and aktif.keputusan is null
  left join lateral (
    select x.* from hrd.freelance_shift x where x.freelance_id=f.id and x.outlet_id=pelaku.outlet_id
    order by (x.pulang is null and x.keputusan is null) desc,x.masuk desc,x.id desc limit 1
  ) s on true;
  return hasil;
end $$;
