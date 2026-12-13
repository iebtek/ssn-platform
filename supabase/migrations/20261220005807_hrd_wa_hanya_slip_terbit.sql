create or replace function public.hrd_p58_wa_tersedia(p_bulan date) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform hrd.periksa(array['owner','finance']::public.peran[]);
  return (select coalesce(jsonb_agg(t.karyawan_id),'[]') from hrd.p54_transfer_resmi t
    join hrd.karyawan k on k.id=t.karyawan_id
    where t.bulan=p_bulan and t.tahap=2 and t.status='dibayar' and nullif(btrim(k.telepon),'') is not null
      and exists(select from hrd.p54_slip_resmi s where (s.bulan,s.karyawan_id)=(t.bulan,t.karyawan_id)));
end $$;

create or replace function public.hrd_p58_wa(p_bulan date,p_karyawan text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform hrd.periksa(array['owner','finance']::public.peran[]);
  return (select jsonb_build_object('nama',k.nama_lengkap,'panggilan',coalesce(nullif(btrim(k.nama_panggilan),''),k.nama_lengkap),
    'telepon',btrim(k.telepon),'templat',p.templat_wa)
    from hrd.p54_transfer_resmi t join hrd.karyawan k on k.id=t.karyawan_id
    cross join hrd.p58_pengaturan p
    where (t.bulan,t.karyawan_id,t.tahap)=(p_bulan,p_karyawan,2)
      and t.status='dibayar' and nullif(btrim(k.telepon),'') is not null
      and exists(select from hrd.p54_slip_resmi s where (s.bulan,s.karyawan_id)=(t.bulan,t.karyawan_id)));
end $$;
