-- Periksa akun tertaut tanpa membuka kolom pribadi Data Karyawan.
create function hrd.p58_milik(p_id text) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select from hrd.karyawan k where k.id=p_id and k.akun_id=auth.uid())
$$;

create function hrd.p58_versi_terkini(p_bulan date,p_id text) returns integer
language sql stable security definer set search_path='' as $$
  select max(versi) from hrd.p54_slip_resmi where (bulan,karyawan_id)=(p_bulan,p_id)
$$;

-- RPC membaca dengan peran khusus agar hak akses tabel hrd lain tidak ikut terbuka.
do $$
begin
  if not exists(select from pg_roles where rolname='hrd_p58_pembaca') then
    create role hrd_p58_pembaca nologin noinherit;
  end if;
end $$;
grant hrd_p58_pembaca to postgres;
grant usage on schema hrd,public to hrd_p58_pembaca;
grant select on hrd.p54_slip_resmi to hrd_p58_pembaca;
grant execute on function public.peran_saya() to hrd_p58_pembaca;
revoke all on function hrd.p58_milik(text),hrd.p58_versi_terkini(date,text) from public,anon,authenticated;
grant execute on function hrd.p58_milik(text),hrd.p58_versi_terkini(date,text) to hrd_p58_pembaca;

create policy p58_baca_slip on hrd.p54_slip_resmi for select to hrd_p58_pembaca using (
  (select public.peran_saya()) in ('owner','manager','hrd')
  or ((select public.peran_saya())='finance' or hrd.p58_milik(karyawan_id))
    and versi=hrd.p58_versi_terkini(bulan,karyawan_id)
);

create function public.hrd_p58_riwayat(p_bulan date,p_karyawan text) returns jsonb
language sql stable security definer set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object('versi',s.versi,'terbit_pada',s.terbit_pada,'isi',s.isi)
    order by s.versi desc),'[]')
  from hrd.p54_slip_resmi s where (s.bulan,s.karyawan_id)=(p_bulan,p_karyawan)
    and (select public.peran_saya()) in ('owner','manager','hrd')
$$;
revoke all on function public.hrd_p58_riwayat(date,text) from public,anon,authenticated;
grant execute on function public.hrd_p58_riwayat(date,text) to authenticated;
grant create on schema public to hrd_p58_pembaca;
alter function public.hrd_p58_riwayat(date,text) owner to hrd_p58_pembaca;
revoke create on schema public from hrd_p58_pembaca;
