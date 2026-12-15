-- Atur rute: tampilkan jam efektif Jadwal Khusus lama.
-- Jadwal Khusus lama tanpa jam tiba memakai batas dari hrd.rute_logistik; daftar dan editor memakai angka yang sama.
create or replace function public.hrd_atur_rute(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform hrd.periksa(array['owner','manager']::public.peran[]);
  return jsonb_build_object('rutin',(select coalesce(jsonb_agg(to_jsonb(r)-'berangkat' order by r.hari),'[]') from hrd.rute_param r),
    'pengecualian',(select coalesce(jsonb_agg((to_jsonb(e)-'berangkat')||jsonb_build_object('tiba_efektif',
      case when e.jenis='Tambah rute' then coalesce((
        select jsonb_agg(l.tiba[array_position(l.outlet,u.kode)] order by u.i)
        from hrd.rute_logistik(e.tanggal) l, unnest(e.outlet) with ordinality u(kode,i)),'[]'::jsonb)
      else '[]'::jsonb end) order by e.tanggal desc),'[]') from hrd.rute_pengecualian e),
    'lokasi',(select coalesce(jsonb_agg(jsonb_build_object('id',o.id,'nama',o.nama) order by o.id),'[]')
      from hrd.outlet o join hrd.titik_logistik t on t.outlet_id=o.id where o.id<>'00' and o.aktif));
end $$;
