-- Crew membaca Outlet asal dan Outlet aktif lain yang memasukkannya ke roster efektif.
create or replace function public.hrd_jadwal_crew(p_outlet text default null) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  karyawan hrd.karyawan := hrd.pelaku_absen();
  hari date := hrd.hari_pengaturan_jadwal();
  jadwal jsonb;
begin
  with hak as (
    select o.id, o.nama, hrd.jadwal_versi_pada(o.id,hari) as versi
    from hrd.outlet o
    where o.aktif and o.id<>'HO' and (p_outlet is null or o.id=p_outlet)
  ), boleh as (
    select h.* from hak h
    where h.id=karyawan.outlet_id or exists (
      select from hrd.jadwal_outlet_anggota a
      where a.versi_id=h.versi and a.karyawan_id=karyawan.id
        and hrd.jadwal_karyawan_aktif(karyawan,hari)
    )
  )
  select jsonb_agg(jsonb_build_object(
    'outlet_id',b.id,
    'outlet',b.nama,
    'berlaku_mulai',(select v.berlaku_mulai from hrd.jadwal_outlet_versi v where v.id=b.versi),
    'jam',hrd.jadwal_jam(b.id,hari),
    'anggota',(select coalesce(jsonb_agg(jsonb_build_object(
      'id',a.posisi,'nama',a.nama,'jabatan',a.jabatan,'pola',a.pola
    ) order by a.posisi),'[]'::jsonb)
      from hrd.jadwal_outlet_anggota a
      join hrd.karyawan anggota on anggota.id=a.karyawan_id
      where a.versi_id=b.versi and hrd.jadwal_karyawan_aktif(anggota,hari))
  ) order by (b.id<>karyawan.outlet_id),b.id) into jadwal from boleh b;

  if jadwal is null then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  if p_outlet is not null then return jadwal->0; end if;
  return (jadwal->0) || jsonb_build_object('outlet_lain',jadwal - 0);
end $$;
