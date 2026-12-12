-- Kuota menjadi konfigurasi aktif. Kolom Jumat lama menyimpan konfigurasi sebelum keputusan Owner.
-- Tanggal voucher yang sudah dikunci tetap dibaca dari snapshot.
select pg_advisory_xact_lock(152612150056);

alter table hrd.berkah_bulan
  add column jumlah_voucher integer not null default 2 check (jumlah_voucher in (1,2));
update hrd.berkah_bulan set jumlah_voucher=1 where jumat2 is null;

create or replace function hrd.berkah_siapkan(p_bulan date) returns void
language plpgsql set search_path='' as $$
declare
  asal date := (p_bulan-interval '1 month')::date;
begin
  if exists(select from hrd.berkah_bulan b where b.bulan=p_bulan) then return; end if;
  insert into hrd.berkah_bulan(bulan,nominal,jumlah_voucher,salin_dari)
  select p_bulan,b.nominal,b.jumlah_voucher,asal
  from hrd.berkah_bulan b where b.bulan=asal;
  if found then
    insert into hrd.berkah_outlet(bulan,outlet_id,dapat,bonus,aplikasi)
    select p_bulan,o.outlet_id,o.dapat,o.bonus,o.aplikasi
    from hrd.berkah_outlet o where o.bulan=asal;
  else
    insert into hrd.berkah_bulan(bulan) values(p_bulan);
  end if;
end $$;

create or replace function hrd.berkah_jendela(p_bulan date)
returns table(voucher integer,tanggal date,mulai date,nominal integer)
language sql stable set search_path='' as $$
  with pilihan as (
    select n.voucher,coalesce(v.tanggal,hrd.berkah_jumat(b.bulan,2*n.voucher)) tanggal,
      coalesce(v.nominal,b.nominal) nominal,v.mulai
    from hrd.berkah_bulan b
    cross join generate_series(1,2) n(voucher)
    left join hrd.berkah_voucher v on v.bulan=b.bulan and v.voucher=n.voucher
    where b.bulan=p_bulan and (n.voucher<=b.jumlah_voucher or v.voucher is not null)
  )
  select p.voucher,p.tanggal,coalesce(p.mulai,lag(p.tanggal) over(order by p.voucher),
    (select max(v.tanggal) from hrd.berkah_voucher v where v.bulan=(p_bulan-interval '1 month')::date),
    hrd.berkah_jumat((p_bulan-interval '1 month')::date,4)),p.nominal
  from pilihan p
$$;

create function public.hrd_berkah_simpan_kuota(p_bulan date,p_revisi integer,p_nominal integer,
  p_jumlah_voucher integer,p_outlet jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  b hrd.berkah_bulan;
begin
  perform hrd.berkah_periksa_pengelola();
  perform hrd.berkah_jaga_bulan(p_bulan);
  perform hrd.berkah_kunci();
  select * into b from hrd.berkah_bulan x where x.bulan=p_bulan;
  if not found or b.revisi is distinct from p_revisi then
    raise exception 'Pengaturan sudah berubah. Muat ulang sebelum menyimpan.';
  end if;
  if p_nominal is null or p_nominal<=0 then raise exception 'Isi nominal positif.'; end if;
  if p_jumlah_voucher is null or p_jumlah_voucher not in (1,2) then
    raise exception 'Pilih 1 atau 2 voucher per bulan.';
  end if;
  if p_jumlah_voucher=1 and exists (
    select from hrd.berkah_voucher v where v.bulan=p_bulan and v.voucher=2
  ) then raise exception 'Voucher yang sudah jatuh tempo terkunci.'; end if;
  if p_jumlah_voucher=2 and b.jumlah_voucher=1 and hrd.berkah_jumat(p_bulan,4)<=hrd.berkah_hari() then
    raise exception 'Jumat ke-4 sudah jatuh tempo.';
  end if;
  if not exists (
    select from hrd.berkah_jendela(p_bulan) j where j.tanggal>hrd.berkah_hari()
  ) and (p_jumlah_voucher=1 or hrd.berkah_jumat(p_bulan,4)<=hrd.berkah_hari()) then
    raise exception 'Semua voucher bulan ini sudah jatuh tempo.';
  end if;

  if p_outlet is null or jsonb_typeof(p_outlet)<>'array' or exists (
    select from jsonb_to_recordset(p_outlet) x(id text,dapat boolean,bonus boolean,aplikasi text)
    where x.id is null or x.dapat is null or x.bonus is null or (x.bonus and not x.dapat)
      or (x.dapat and (x.aplikasi is null or hrd.berkah_dompet(x.aplikasi) is null))
      or not exists (select from hrd.outlet o where o.id=x.id)
  ) then raise exception 'Periksa pilihan Outlet, aplikasi dan Bonus checkpoint.'; end if;
  update hrd.berkah_bulan m set nominal=p_nominal,jumlah_voucher=p_jumlah_voucher,revisi=b.revisi+1
    where m.bulan=p_bulan;
  insert into hrd.berkah_outlet(bulan,outlet_id,dapat,bonus,aplikasi)
  select p_bulan,x.id,x.dapat,x.bonus,case when x.dapat then x.aplikasi end
  from jsonb_to_recordset(p_outlet) x(id text,dapat boolean,bonus boolean,aplikasi text)
  on conflict (bulan,outlet_id) do update set dapat=excluded.dapat,bonus=excluded.bonus,aplikasi=excluded.aplikasi;
end $$;

revoke all on function public.hrd_berkah_simpan_kuota(date,integer,integer,integer,jsonb) from public,anon;
grant execute on function public.hrd_berkah_simpan_kuota(date,integer,integer,integer,jsonb) to authenticated;

-- Rute sebelumnya masih melayani aplikasi yang belum dimuat ulang dengan jadwal kanonis.
create or replace function public.hrd_berkah_simpan(p_bulan date,p_revisi integer,p_nominal integer,
  p_jumat1 integer,p_outlet jsonb,p_jumat2 integer default null) returns void
language plpgsql security definer set search_path='' as $$
begin
  perform hrd.berkah_periksa_pengelola();
  if p_jumat1 is distinct from 2 or (p_jumat2 is not null and p_jumat2<>4) then
    raise exception 'Jadwal voucher tetap Jumat ke-2 dan ke-4.';
  end if;
  perform public.hrd_berkah_simpan_kuota(p_bulan,p_revisi,p_nominal,
    case when p_jumat2 is null then 1 else 2 end,p_outlet);
end $$;
