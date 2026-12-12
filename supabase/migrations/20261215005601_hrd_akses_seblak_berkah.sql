-- Keputusan Owner 12 Des: pengaturan dan review tersedia untuk empat peran pengelola.
-- RLS dan hak tabel tetap privat. Pembatalan dan konfirmasi alpa tetap melalui RPC khusus HRD.
create function hrd.berkah_periksa_pengelola() returns void
language sql stable set search_path='' as $$
  select hrd.periksa(array['hrd','owner','manager','finance']::public.peran[])
$$;
revoke all on function hrd.berkah_periksa_pengelola() from public,anon,authenticated;

create or replace function public.hrd_berkah_siapkan(p_bulan date) returns void
language plpgsql security definer set search_path='' as $$
begin
  perform hrd.berkah_periksa_pengelola();
  perform hrd.berkah_jaga_bulan(p_bulan);
  perform hrd.berkah_kunci();
  if p_bulan>hrd.berkah_bulan_aktif() then
    perform hrd.berkah_siapkan(hrd.berkah_bulan_aktif());
  end if;
  perform hrd.berkah_siapkan(p_bulan);
  perform hrd.berkah_kunci();
end $$;

create or replace function public.hrd_berkah_simpan(p_bulan date,p_revisi integer,p_nominal integer,
  p_jumat1 integer,p_outlet jsonb,p_jumat2 integer default null) returns void
language plpgsql security definer set search_path='' as $$
declare
  b hrd.berkah_bulan;
  terkunci hrd.berkah_voucher;
begin
  perform hrd.berkah_periksa_pengelola();
  perform hrd.berkah_jaga_bulan(p_bulan);
  perform hrd.berkah_kunci();
  select * into b from hrd.berkah_bulan x where x.bulan=p_bulan;
  if not found or b.revisi is distinct from p_revisi then
    raise exception 'Pengaturan sudah berubah. Muat ulang sebelum menyimpan.';
  end if;
  if p_nominal is null or p_nominal<=0 or p_jumat1 is null or p_jumat1 not between 1 and 4
    or (p_jumat2 is not null and (p_jumat2 not between 1 and 4 or p_jumat2<=p_jumat1)) then
    raise exception 'Isi nominal positif dan urutan Jumat yang sesuai.';
  end if;
  for terkunci in select * from hrd.berkah_voucher v where v.bulan=p_bulan loop
    if (terkunci.voucher=1 and p_jumat1<>b.jumat1)
      or (terkunci.voucher=2 and p_jumat2 is distinct from b.jumat2) then
      raise exception 'Tanggal voucher yang sudah jatuh tempo terkunci.';
    end if;
  end loop;
  if exists (
    select from (values (1,p_jumat1),(2,p_jumat2)) n(voucher,jumat)
    where hrd.berkah_jumat(p_bulan,n.jumat)<=hrd.berkah_hari() and not exists (
      select from hrd.berkah_voucher v where v.bulan=p_bulan and v.voucher=n.voucher
    )
  ) then raise exception 'Pilih tanggal voucher berikutnya yang masih akan datang.'; end if;
  if not exists (
    select from (values (1,p_jumat1),(2,p_jumat2)) n(voucher,jumat)
    where hrd.berkah_jumat(p_bulan,n.jumat)>hrd.berkah_hari()
  ) and not exists (
    select from hrd.berkah_jendela(p_bulan) j where j.tanggal>hrd.berkah_hari()
  ) then raise exception 'Semua voucher bulan ini sudah jatuh tempo.'; end if;

  if p_outlet is null or jsonb_typeof(p_outlet)<>'array' or exists (
    select from jsonb_to_recordset(p_outlet) x(id text,dapat boolean,bonus boolean,aplikasi text)
    where x.id is null or x.dapat is null or x.bonus is null or (x.bonus and not x.dapat)
      or (x.dapat and (x.aplikasi is null or hrd.berkah_dompet(x.aplikasi) is null))
      or not exists (select from hrd.outlet o where o.id=x.id)
  ) then raise exception 'Periksa pilihan Outlet, aplikasi dan Bonus checkpoint.'; end if;
  update hrd.berkah_bulan m set nominal=p_nominal,jumat1=p_jumat1,jumat2=p_jumat2,revisi=b.revisi+1
    where m.bulan=p_bulan;
  insert into hrd.berkah_outlet(bulan,outlet_id,dapat,bonus,aplikasi)
  select p_bulan,x.id,x.dapat,x.bonus,case when x.dapat then x.aplikasi end
  from jsonb_to_recordset(p_outlet) x(id text,dapat boolean,bonus boolean,aplikasi text)
  on conflict (bulan,outlet_id) do update set dapat=excluded.dapat,bonus=excluded.bonus,aplikasi=excluded.aplikasi;
end $$;

create or replace function public.hrd_berkah_catat_review(p_id bigint,p_status text) returns void
language plpgsql security definer set search_path='' as $$
begin
  perform hrd.berkah_periksa_pengelola();
  perform hrd.berkah_kunci();
  if p_status is null or p_status not in ('Sudah','Belum') or not exists (
    select from hrd.berkah_hasil h
    where h.id=p_id and h.bulan=hrd.berkah_bulan_aktif() and h.dibayar_pada is not null
  ) then raise exception 'Review hanya bisa dicatat untuk voucher bulan ini yang sudah dibayar.'; end if;
  if p_status is distinct from (select r.status from hrd.berkah_review r where r.hasil_id=p_id order by r.id desc limit 1) then
    insert into hrd.berkah_review(hasil_id,status) values(p_id,p_status);
  end if;
end $$;
