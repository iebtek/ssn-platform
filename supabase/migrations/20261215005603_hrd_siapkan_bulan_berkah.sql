-- Outlet yang dimatikan menyimpan aplikasi kosong sebagai pengaturan yang sah.
alter table hrd.berkah_outlet
  drop constraint berkah_outlet_check1,
  add constraint berkah_outlet_aplikasi_sesuai_status check (
    case when dapat then aplikasi in ('ShopeeFood','GoFood','GrabFood') else aplikasi is null end
  );

-- Pengaturan Outlet membedakan bulan kosong dari bulan yang sengaja mematikan semua Outlet.
create function hrd.berkah_outlet_diatur(p_bulan date) returns boolean
language sql stable set search_path='' as $$
  select exists (select from hrd.berkah_outlet o where o.bulan=p_bulan)
$$;
revoke all on function hrd.berkah_outlet_diatur(date) from public,anon,authenticated;

create or replace function hrd.berkah_siapkan(p_bulan date) returns void
language plpgsql set search_path='' as $$
declare
  asal date := (p_bulan-interval '1 month')::date;
begin
  if exists(select from hrd.berkah_bulan b where b.bulan=p_bulan) then return; end if;
  insert into hrd.berkah_bulan(bulan,nominal,jumlah_voucher,salin_dari)
  select p_bulan,b.nominal,b.jumlah_voucher,asal
  from hrd.berkah_bulan b where b.bulan=asal and hrd.berkah_outlet_diatur(asal);
  if found then
    insert into hrd.berkah_outlet(bulan,outlet_id,dapat,bonus,aplikasi)
    select p_bulan,o.outlet_id,o.dapat,o.bonus,o.aplikasi
    from hrd.berkah_outlet o where o.bulan=asal;
  else
    insert into hrd.berkah_bulan(bulan) values(p_bulan);
  end if;
end $$;

create or replace function hrd.berkah_kunci() returns void
language plpgsql set search_path='' as $$
declare
  jadwal record;
begin
  perform pg_advisory_xact_lock(152612150056);
  for jadwal in
    select b.bulan,j.* from hrd.berkah_bulan b cross join lateral hrd.berkah_jendela(b.bulan) j
    where hrd.berkah_outlet_diatur(b.bulan) and j.tanggal<=hrd.berkah_hari() and not exists (
      select from hrd.berkah_voucher v where v.bulan=b.bulan and v.voucher=j.voucher
    ) order by j.tanggal
  loop
    -- Jendela dibaca ulang setelah voucher sebelumnya dikunci dalam transaksi ini.
    insert into hrd.berkah_voucher(bulan,voucher,tanggal,mulai,nominal)
    select jadwal.bulan,j.voucher,j.tanggal,j.mulai,j.nominal
    from hrd.berkah_jendela(jadwal.bulan) j where j.voucher=jadwal.voucher;

    insert into hrd.berkah_hasil(bulan,voucher,karyawan_id,outlet_id,nama,dompet,dasar,status,kejadian)
    select jadwal.bulan,jadwal.voucher,h.* from hrd.berkah_nilai(jadwal.bulan,jadwal.voucher) h;
  end loop;
end $$;

create or replace function public.hrd_berkah_baca(p_bulan date default null) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  bulan_pilihan date := coalesce(p_bulan,hrd.berkah_bulan_aktif());
  aktif date := hrd.berkah_bulan_aktif();
begin
  perform hrd.periksa(array['owner','manager','hrd','finance']::public.peran[]);
  if extract(day from bulan_pilihan)<>1 or bulan_pilihan>aktif+interval '1 month' then
    raise exception 'Pilih bulan berjalan, bulan depan, atau bulan riwayat.';
  end if;

  return jsonb_build_object('aktif',aktif,'hari',hrd.berkah_hari(),
    'outlet_diatur',hrd.berkah_outlet_diatur(bulan_pilihan),
    'bulan_tersedia',(select coalesce(jsonb_agg(b.bulan order by b.bulan desc),'[]') from hrd.berkah_bulan b),
    'pengaturan',(select to_jsonb(b) from hrd.berkah_bulan b where b.bulan=bulan_pilihan),
    'outlet',(select coalesce(jsonb_agg(jsonb_build_object('id',o.id,'nama',o.nama,
      'dapat',coalesce(b.dapat,false),'bonus',coalesce(b.bonus,false),'aplikasi',b.aplikasi) order by o.id),'[]')
      from hrd.outlet o left join hrd.berkah_outlet b on b.outlet_id=o.id and b.bulan=bulan_pilihan
      where o.aktif or b.outlet_id is not null),
    'voucher',(select coalesce(jsonb_agg(to_jsonb(j) order by j.voucher),'[]')
      from hrd.berkah_jendela(bulan_pilihan) j where bulan_pilihan>=aktif
        or exists (select from hrd.berkah_voucher v where v.bulan=bulan_pilihan and v.voucher=j.voucher)),
    'hasil',(
      with hasil as (
        select h.voucher,h.id,h.karyawan_id,h.outlet_id,h.nama,h.dompet,h.status,h.kejadian,
          h.dibayar_pada,t.tujuan is not null as tujuan_lengkap,
          (select r.status from hrd.berkah_review r where r.hasil_id=h.id order by r.id desc limit 1) review
        from hrd.berkah_hasil h left join hrd.berkah_tujuan_bayar t on t.id=h.id
        where h.bulan=bulan_pilihan
        union all
        select j.voucher,null,h.karyawan_id,h.outlet_id,h.nama,h.dompet,h.status,h.kejadian,null,null,null
        from hrd.berkah_jendela(bulan_pilihan) j
        cross join lateral hrd.berkah_nilai(bulan_pilihan,j.voucher) h
        where bulan_pilihan=aktif and hrd.berkah_outlet_diatur(bulan_pilihan) and j.tanggal>hrd.berkah_hari()
      )
      select coalesce(jsonb_agg(to_jsonb(h) order by h.nama,h.karyawan_id,h.voucher),'[]') from hasil h
    ),
    'audit',(select coalesce(jsonb_agg(jsonb_build_object('karyawan_id',d.karyawan_id,'tanggal',d.tanggal,
      'tindakan',d.tindakan,'alasan',d.alasan,'waktu',d.waktu,'peran','HRD') order by d.waktu,d.tanggal),'[]')
      from hrd.berkah_keputusan_alpa d where d.bulan=bulan_pilihan)
  );
end $$;

create or replace function public.hrd_berkah_simpan_kuota(p_bulan date,p_revisi integer,p_nominal integer,
  p_jumlah_voucher integer,p_outlet jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  b hrd.berkah_bulan;
  pengaturan_pertama boolean;
begin
  perform hrd.berkah_periksa_pengelola();
  perform hrd.berkah_jaga_bulan(p_bulan);
  perform hrd.berkah_kunci();
  select * into b from hrd.berkah_bulan x where x.bulan=p_bulan;
  if not found or b.revisi is distinct from p_revisi then
    raise exception 'Pengaturan sudah berubah. Muat ulang sebelum menyimpan.';
  end if;
  pengaturan_pertama := not hrd.berkah_outlet_diatur(p_bulan);
  if p_nominal is null or p_nominal<=0 then raise exception 'Isi nominal positif.'; end if;
  if p_jumlah_voucher is null or p_jumlah_voucher not in (1,2) then
    raise exception 'Pilih 1 atau 2 voucher per bulan.';
  end if;
  if p_jumlah_voucher=1 and exists (
    select from hrd.berkah_voucher v where v.bulan=p_bulan and v.voucher=2
  ) then raise exception 'Voucher yang sudah jatuh tempo terkunci.'; end if;
  if not pengaturan_pertama and p_jumlah_voucher=2 and b.jumlah_voucher=1 and hrd.berkah_jumat(p_bulan,4)<=hrd.berkah_hari() then
    raise exception 'Jumat ke-4 sudah jatuh tempo.';
  end if;
  if not pengaturan_pertama and not exists (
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
  if pengaturan_pertama and jsonb_array_length(p_outlet)=0 then
    raise exception 'Isi pengaturan Outlet terlebih dahulu.';
  end if;
  update hrd.berkah_bulan m set nominal=p_nominal,jumlah_voucher=p_jumlah_voucher,revisi=b.revisi+1
    where m.bulan=p_bulan;
  insert into hrd.berkah_outlet(bulan,outlet_id,dapat,bonus,aplikasi)
  select p_bulan,x.id,x.dapat,x.bonus,case when x.dapat then x.aplikasi end
  from jsonb_to_recordset(p_outlet) x(id text,dapat boolean,bonus boolean,aplikasi text)
  on conflict (bulan,outlet_id) do update set dapat=excluded.dapat,bonus=excluded.bonus,aplikasi=excluded.aplikasi;
  if pengaturan_pertama then perform hrd.berkah_kunci(); end if;
end $$;

create function hrd.berkah_jalankan_bulanan() returns void
language plpgsql set search_path='' as $$
begin
  perform pg_advisory_xact_lock(152612150056);
  perform hrd.berkah_siapkan(hrd.berkah_bulan_aktif());
  perform hrd.berkah_kunci();
end $$;
revoke all on function hrd.berkah_jalankan_bulanan() from public,anon,authenticated;

do $$
begin
  if current_database()='postgres' and exists(select from pg_extension where extname='pg_cron') then
    perform cron.schedule('hrd-kunci-voucher-berkah','0 * * * *','select hrd.berkah_jalankan_bulanan()');
  end if;
end $$;
