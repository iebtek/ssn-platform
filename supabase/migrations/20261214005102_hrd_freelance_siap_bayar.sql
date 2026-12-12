-- P57 memakai id shift sebagai identitas tagihan dan outlet_id sebagai Outlet Wallet.
create view hrd.freelance_siap_bayar as
select s.id,s.freelance_id,f.nama,s.outlet_id,o.nama as outlet,s.masuk,s.pulang,
  s.nominal_disetujui as nominal,s.diputus_pada,f.bank,f.nomor_rekening,f.atas_nama
from hrd.freelance_shift s join hrd.freelance f on f.id=s.freelance_id
join hrd.outlet o on o.id=s.outlet_id
where s.keputusan='disetujui' and s.dibayar_pada is null;
revoke all on hrd.freelance_siap_bayar from public,anon,authenticated;

create function public.hrd_freelance_siap_bayar() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform hrd.periksa(array['owner','finance']::public.peran[]);
  return (select coalesce(jsonb_agg(jsonb_build_object(
    'id',s.id,'nama',s.nama,'outlet_id',s.outlet_id,'outlet',s.outlet,
    'masuk',s.masuk,'pulang',s.pulang,'nominal',s.nominal,'bank',s.bank,
    'rekening_akhir',right(s.nomor_rekening,4)
  ) order by s.diputus_pada,s.id),'[]'::jsonb) from hrd.freelance_siap_bayar s);
end $$;
revoke all on function public.hrd_freelance_siap_bayar() from public,anon;
grant execute on function public.hrd_freelance_siap_bayar() to authenticated;
