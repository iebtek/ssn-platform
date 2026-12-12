create table hrd.berkah_bulan (
  bulan date primary key check (extract(day from bulan)=1),
  nominal integer not null default 20000 check (nominal > 0),
  jumat1 integer not null default 2 check (jumat1 between 1 and 4),
  jumat2 integer default 4 check (jumat2 between 1 and 4 and jumat2 > jumat1),
  salin_dari date references hrd.berkah_bulan(bulan),
  revisi integer not null default 0
);
create table hrd.berkah_outlet (
  bulan date not null references hrd.berkah_bulan(bulan),
  outlet_id text not null references hrd.outlet(id),
  dapat boolean not null,
  bonus boolean not null check (not bonus or dapat),
  aplikasi text check (aplikasi in ('ShopeeFood','GoFood','GrabFood') and dapat),
  primary key (bulan,outlet_id)
);
create table hrd.berkah_voucher (
  bulan date not null references hrd.berkah_bulan(bulan),
  voucher integer not null check (voucher in (1,2)),
  tanggal date not null unique,
  mulai date not null check (mulai < tanggal),
  nominal integer not null check (nominal > 0),
  dikunci_pada timestamptz not null default statement_timestamp(),
  primary key (bulan,voucher)
);
create table hrd.berkah_hasil (
  id bigint generated always as identity primary key,
  bulan date not null,
  voucher integer not null,
  karyawan_id text not null references hrd.karyawan(id),
  outlet_id text not null references hrd.outlet(id),
  nama text not null,
  dompet text check (dompet in ('ShopeePay','GoPay','OVO')),
  dasar text not null check (dasar in ('layak','outlet','keluar','tidak_tampil','masa_kerja','review')),
  status text not null check (status in ('layak','outlet','keluar','tidak_tampil','masa_kerja','review','alpa','perlu_dicek')),
  kejadian jsonb not null,
  dibayar_pada timestamptz check (dibayar_pada is null or status='layak'),
  unique (bulan,voucher,karyawan_id),
  foreign key (bulan,voucher) references hrd.berkah_voucher(bulan,voucher)
);
create table hrd.berkah_keputusan_alpa (
  karyawan_id text not null references hrd.karyawan(id),
  tanggal date not null,
  bulan date not null references hrd.berkah_bulan(bulan),
  tindakan text not null check (tindakan in ('batalkan','konfirmasi')),
  alasan text not null check (length(btrim(alasan)) between 1 and 500),
  pelaku uuid default auth.uid() references auth.users(id) on delete set null,
  waktu timestamptz not null default statement_timestamp(),
  primary key (karyawan_id,tanggal,tindakan)
);
create table hrd.berkah_review (
  id bigint generated always as identity primary key,
  hasil_id bigint not null references hrd.berkah_hasil(id),
  status text not null check (status in ('Sudah','Belum')),
  pelaku uuid default auth.uid() references auth.users(id) on delete set null,
  waktu timestamptz not null default statement_timestamp()
);
create index berkah_review_terakhir on hrd.berkah_review(hasil_id,id desc);

alter table hrd.berkah_bulan enable row level security;
alter table hrd.berkah_outlet enable row level security;
alter table hrd.berkah_voucher enable row level security;
alter table hrd.berkah_hasil enable row level security;
alter table hrd.berkah_keputusan_alpa enable row level security;
alter table hrd.berkah_review enable row level security;
revoke all on hrd.berkah_bulan,hrd.berkah_outlet,hrd.berkah_voucher,hrd.berkah_hasil,
  hrd.berkah_keputusan_alpa,hrd.berkah_review from public,anon,authenticated;
revoke all on sequence hrd.berkah_hasil_id_seq,hrd.berkah_review_id_seq from public,anon,authenticated;

create function hrd.berkah_hari() returns date
language sql stable set search_path='' as $$
  select (statement_timestamp() at time zone 'Asia/Jakarta')::date
$$;

create function hrd.berkah_jumat(p_bulan date,p_urutan integer) returns date
language sql immutable strict set search_path='' as $$
  select p_bulan + ((5-extract(dow from p_bulan)::integer+7)%7 + 7*(p_urutan-1))
$$;

create function hrd.berkah_dompet(p_aplikasi text) returns text
language sql immutable strict set search_path='' as $$
  select case p_aplikasi when 'ShopeeFood' then 'ShopeePay' when 'GoFood' then 'GoPay' when 'GrabFood' then 'OVO' end
$$;

create function hrd.berkah_bulan_aktif() returns date
language sql stable set search_path='' as $$
  select date_trunc('month',hrd.berkah_hari()::timestamp)::date
$$;

create function hrd.berkah_jaga_bulan(p_bulan date) returns void
language plpgsql stable set search_path='' as $$
begin
  if p_bulan is null or extract(day from p_bulan)<>1
    or p_bulan<hrd.berkah_bulan_aktif() or p_bulan>hrd.berkah_bulan_aktif()+interval '1 month' then
    raise exception 'Pengaturan hanya bisa diubah untuk bulan ini dan bulan depan.';
  end if;
end $$;

-- Buat sekali. Dua permintaan bersamaan dan pembukaan ulang mempertahankan hasil edit.
create function hrd.berkah_siapkan(p_bulan date) returns void
language plpgsql set search_path='' as $$
declare
  asal date := (p_bulan-interval '1 month')::date;
begin
  if exists(select from hrd.berkah_bulan b where b.bulan=p_bulan) then return; end if;
  insert into hrd.berkah_bulan(bulan,nominal,jumat1,jumat2,salin_dari)
  select p_bulan,b.nominal,b.jumat1,b.jumat2,asal
  from hrd.berkah_bulan b where b.bulan=asal;
  if found then
    insert into hrd.berkah_outlet(bulan,outlet_id,dapat,bonus,aplikasi)
    select p_bulan,o.outlet_id,o.dapat,o.bonus,o.aplikasi
    from hrd.berkah_outlet o where o.bulan=asal;
  else
    insert into hrd.berkah_bulan(bulan) values(p_bulan);
  end if;
end $$;

create function hrd.berkah_jendela(p_bulan date)
returns table(voucher integer,tanggal date,mulai date,nominal integer)
language sql stable set search_path='' as $$
  with pilihan as (
    select n.voucher,coalesce(v.tanggal,hrd.berkah_jumat(b.bulan,n.jumat)) tanggal,
      coalesce(v.nominal,b.nominal) nominal,v.mulai
    from hrd.berkah_bulan b
    cross join lateral (values (1,b.jumat1),(2,b.jumat2)) n(voucher,jumat)
    left join hrd.berkah_voucher v on v.bulan=b.bulan and v.voucher=n.voucher
    where b.bulan=p_bulan and (n.jumat is not null or v.voucher is not null)
  )
  select p.voucher,p.tanggal,coalesce(p.mulai,lag(p.tanggal) over(order by p.voucher),
    (select max(v.tanggal) from hrd.berkah_voucher v where v.bulan=(p_bulan-interval '1 month')::date),
    hrd.berkah_jumat((p_bulan-interval '1 month')::date,4)),p.nominal
  from pilihan p
$$;

-- P46/P47: kehadiran efektif, izin sehari dan banding sah. P49: roster terbit pada Outlet/tanggal.
-- P51: satu orang pengganti per hari/Outlet. Untuk CK jadwal efektif tetap dibaca tanpa aturan pengganti Outlet.
create function hrd.berkah_alpa_hari(p_outlet text,p_tanggal date)
returns table(karyawan_id text,status text)
language sql stable set search_path='' as $$
  with person as (
    select distinct a.karyawan_id
    from hrd.jadwal_outlet_anggota a
    where a.versi_id=hrd.jadwal_versi_pada(p_outlet,p_tanggal)
      and hrd.jadwal_efektif_karyawan(a.karyawan_id,p_outlet,p_tanggal)='masuk'
  ), hari as materialized (
    select k.id, hrd.riwayat_absen_hari(k.id,p_outlet,p_tanggal,statement_timestamp()) data
    from person p join hrd.karyawan k on k.id=p.karyawan_id
    where k.wajib_absen and (k.tanggal_tercatat is null or k.tanggal_tercatat<=p_tanggal)
      and (coalesce(k.tanggal_keluar,case when k.outlet_id='HO' then k.tanggal_keluar_ho end) is null
        or coalesce(k.tanggal_keluar,case when k.outlet_id='HO' then k.tanggal_keluar_ho end)>=p_tanggal)
  ), absen as (
    select h.id,coalesce((h.data->>'perlu_dicek')::boolean,false) cek
    from hari h
    where not exists(
      select from hrd.pengajuan i where i.pengaju=h.id and i.tanggal=p_tanggal
        and i.jenis='izin' and i.rincian='tidak_masuk' and i.status='Disetujui'
    ) and not exists(
      select from jsonb_array_elements(h.data->'banding') b
      where b->>'status'='Disetujui' and b->>'rincian' in ('lupa_absen','penolakan_absen')
    ) and (h.data->>'penolakan' is not null
      or (h.data->>'masuk' is null and h.data->>'pulang' is null)
      or coalesce((h.data->>'perlu_dicek')::boolean,false))
  ), cakupan as (
    select (select count(*) from absen where not cek) kosong,
      case when p_outlet='00' then 0 else
        (select count(distinct a.subjek_id) from hrd.absen_kejadian a
          where a.outlet_id=p_outlet and a.tanggal=p_tanggal and a.jenis='masuk'
            and hrd.riwayat_jadwal(a.subjek_id,p_tanggal) is distinct from 'masuk'
            and not exists (select from hrd.riwayat_periksa(a.subjek_id,p_tanggal) p
              where p.status in ('perlu_dicek','foto_ditolak','ditolak_hrd'))) +
        (select count(distinct s.freelance_id) from hrd.freelance_shift s
          where s.outlet_id=p_outlet and s.keputusan='disetujui'
            and s.masuk >= p_tanggal::timestamp at time zone 'Asia/Jakarta'
            and s.masuk < (p_tanggal+1)::timestamp at time zone 'Asia/Jakarta') end pengganti
  )
  select a.id,case when a.cek or c.pengganti>0 then 'perlu_dicek' else 'alpa' end
  from absen a cross join cakupan c
  where a.cek or c.pengganti<c.kosong
$$;

create function hrd.berkah_status(p_dasar text,p_kejadian jsonb) returns text
language sql immutable set search_path='' as $$
  with alpa as (
    select count(*) filter(where e->>'status'='alpa' and e->>'jendela'='ini') pasti_ini,
      count(*) filter(where e->>'status'='alpa' and e->>'jendela'='awal') pasti_awal,
      count(*) filter(where e->>'status'='perlu_dicek' and e->>'jendela'='ini') cek_ini,
      count(*) filter(where e->>'status'='perlu_dicek' and e->>'jendela'='awal') cek_awal
    from jsonb_array_elements(p_kejadian) e
  )
  select case when p_dasar<>'layak' then p_dasar
    when pasti_ini>0 or pasti_awal>=2 then 'alpa'
    when cek_ini>0 or pasti_awal+cek_awal>=2 then 'perlu_dicek' else 'layak' end from alpa
$$;

create function hrd.berkah_nilai(p_bulan date,p_voucher integer)
returns table(karyawan_id text,outlet_id text,nama text,dompet text,dasar text,status text,kejadian jsonb)
language sql stable set search_path='' as $$
  with jendela as materialized (
    select j.*, case when j.voucher=2 then j1.mulai else j.mulai end awal
    from hrd.berkah_jendela(p_bulan) j
    join hrd.berkah_jendela(p_bulan) j1 on j1.voucher=1
    where j.voucher=p_voucher
  ), orang as materialized (
    select k.id,k.outlet_id,k.nama_lengkap,hrd.berkah_dompet(o.aplikasi) dompet,
      case when not coalesce(o.dapat,false) then 'outlet'
        when coalesce(k.tanggal_keluar,case when k.outlet_id='HO' then k.tanggal_keluar_ho end)<=j.tanggal then 'keluar'
        when not k.tampil_di_web then 'tidak_tampil'
        when j.tanggal-k.tanggal_tercatat<14 then 'masa_kerja'
        when r.status='Belum' then 'review' else 'layak' end dasar
    from hrd.karyawan k cross join jendela j
    left join hrd.berkah_outlet o on o.bulan=p_bulan and o.outlet_id=k.outlet_id
    left join lateral (
      select rv.status from hrd.berkah_voucher v
      join hrd.berkah_hasil h on h.bulan=v.bulan and h.voucher=v.voucher and h.karyawan_id=k.id
      join hrd.berkah_review rv on rv.hasil_id=h.id
      where v.tanggal=j.mulai
      order by rv.id desc limit 1
    ) r on true
  ), hari as (
    select g.hari::date tanggal,case when g.hari::date<j.mulai then 'awal' else 'ini' end jendela
    from jendela j
    cross join lateral generate_series(j.awal::timestamp,
      (least(j.tanggal,hrd.berkah_hari())-1)::timestamp,interval '1 day') g(hari)
  ), kasus as (
    select a.karyawan_id,h.tanggal,h.jendela,a.status
    from hari h cross join hrd.outlet o
    cross join lateral hrd.berkah_alpa_hari(o.id,h.tanggal) a
  ), alpa as (
    select a.karyawan_id,a.tanggal,a.jendela,case when bool_or(d.tindakan='batalkan') then 'dibatalkan'
      when bool_or(d.tindakan='konfirmasi') or bool_or(a.status='alpa') then 'alpa' else 'perlu_dicek' end status
    from kasus a left join hrd.berkah_keputusan_alpa d
      on d.karyawan_id=a.karyawan_id and d.tanggal=a.tanggal
    group by a.karyawan_id,a.tanggal,a.jendela
  ), gabung as (
    select a.karyawan_id,jsonb_agg(jsonb_build_object('tanggal',a.tanggal,'jendela',a.jendela,'status',a.status)
      order by a.tanggal) daftar
    from alpa a group by a.karyawan_id
  )
  select o.id,o.outlet_id,o.nama_lengkap,o.dompet,o.dasar,
    hrd.berkah_status(o.dasar,coalesce(a.daftar,'[]')),coalesce(a.daftar,'[]')
  from orang o left join gabung a on a.karyawan_id=o.id
$$;

create function hrd.berkah_kunci() returns void
language plpgsql set search_path='' as $$
declare
  jadwal record;
begin
  perform pg_advisory_xact_lock(152612150056);
  for jadwal in
    select b.bulan,j.* from hrd.berkah_bulan b cross join lateral hrd.berkah_jendela(b.bulan) j
    where j.tanggal<=hrd.berkah_hari() and not exists (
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

-- P55: status pengaturan bonus menurut Outlet dan bulan.
create function hrd.berkah_bonus_checkpoint(p_outlet text,p_bulan date) returns boolean
language sql stable set search_path='' as $$
  select coalesce((select o.bonus from hrd.berkah_outlet o
    where o.outlet_id=p_outlet and o.bulan=p_bulan),false)
$$;

-- P57 membaca tujuan dari server. Browser hanya dapat status kelengkapan.
create view hrd.berkah_tujuan_bayar as
select h.id,case h.dompet when 'ShopeePay' then nullif(btrim(r.shopeepay),'')
  when 'GoPay' then nullif(btrim(r.gopay),'') when 'OVO' then nullif(btrim(r.ovo),'') end tujuan
from hrd.berkah_hasil h left join hrd.karyawan_rahasia r on r.karyawan_id=h.karyawan_id;
revoke all on hrd.berkah_tujuan_bayar from public,anon,authenticated;

create view hrd.berkah_siap_bayar as
select h.id,h.karyawan_id,h.nama,h.outlet_id,h.bulan,h.voucher,v.tanggal,v.nominal,h.dompet,t.tujuan
from hrd.berkah_hasil h
join hrd.berkah_voucher v using(bulan,voucher)
join hrd.berkah_tujuan_bayar t on t.id=h.id
where h.status='layak' and h.dibayar_pada is null and t.tujuan is not null;
revoke all on hrd.berkah_siap_bayar from public,anon,authenticated;

create function public.hrd_berkah_baca(p_bulan date default null) returns jsonb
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
        where bulan_pilihan=aktif and j.tanggal>hrd.berkah_hari()
      )
      select coalesce(jsonb_agg(to_jsonb(h) order by h.nama,h.karyawan_id,h.voucher),'[]') from hasil h
    ),
    'audit',(select coalesce(jsonb_agg(jsonb_build_object('karyawan_id',d.karyawan_id,'tanggal',d.tanggal,
      'tindakan',d.tindakan,'alasan',d.alasan,'waktu',d.waktu,'peran','HRD') order by d.waktu,d.tanggal),'[]')
      from hrd.berkah_keputusan_alpa d where d.bulan=bulan_pilihan)
  );
end $$;

create function public.hrd_berkah_siapkan(p_bulan date) returns void
language plpgsql security definer set search_path='' as $$
begin
  perform hrd.periksa(array['hrd']::public.peran[]);
  perform hrd.berkah_jaga_bulan(p_bulan);
  perform hrd.berkah_kunci();
  if p_bulan>hrd.berkah_bulan_aktif() then
    perform hrd.berkah_siapkan(hrd.berkah_bulan_aktif());
  end if;
  perform hrd.berkah_siapkan(p_bulan);
  perform hrd.berkah_kunci();
end $$;

create function public.hrd_berkah_simpan(p_bulan date,p_revisi integer,p_nominal integer,
  p_jumat1 integer,p_outlet jsonb,p_jumat2 integer default null) returns void
language plpgsql security definer set search_path='' as $$
declare
  b hrd.berkah_bulan;
  terkunci hrd.berkah_voucher;
begin
  perform hrd.periksa(array['hrd']::public.peran[]);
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

create function public.hrd_berkah_putus_alpa(p_bulan date,p_karyawan text,p_tanggal date,
  p_tindakan text,p_alasan text) returns void
language plpgsql security definer set search_path='' as $$
declare
  status_awal text;
begin
  perform hrd.periksa(array['hrd']::public.peran[]);
  if p_bulan is distinct from hrd.berkah_bulan_aktif() then raise exception 'Riwayat hanya bisa dibaca.'; end if;
  if p_tindakan is null or p_tindakan not in ('batalkan','konfirmasi')
    or p_alasan is null or length(btrim(p_alasan)) not between 1 and 500 then
    raise exception 'Isi alasan paling banyak 500 karakter.';
  end if;
  perform hrd.berkah_kunci();
  perform 1 from hrd.berkah_hasil h
    where h.bulan=p_bulan and h.karyawan_id=p_karyawan order by h.id for update;
  select e->>'status' into status_awal
  from (
    select h.kejadian from hrd.berkah_hasil h
    where h.bulan=p_bulan and h.karyawan_id=p_karyawan and h.dibayar_pada is null
    union all
    select n.kejadian from hrd.berkah_jendela(p_bulan) j
    cross join lateral hrd.berkah_nilai(p_bulan,j.voucher) n
    where j.tanggal>hrd.berkah_hari() and n.karyawan_id=p_karyawan
  ) h cross join jsonb_array_elements(h.kejadian) e
  where e->>'tanggal'=p_tanggal::text and e->>'status' in ('alpa','perlu_dicek')
  order by (e->>'status'='perlu_dicek') desc limit 1;
  if status_awal is null or (p_tindakan='konfirmasi' and status_awal<>'perlu_dicek')
    or exists (select from hrd.berkah_keputusan_alpa d
      where d.karyawan_id=p_karyawan and d.tanggal=p_tanggal
        and (d.tindakan=p_tindakan or d.tindakan='batalkan')) then
    raise exception 'Kejadian alpa ini sudah berubah atau tidak dapat dikoreksi.';
  end if;
  insert into hrd.berkah_keputusan_alpa(karyawan_id,tanggal,bulan,tindakan,alasan)
  values(p_karyawan,p_tanggal,p_bulan,p_tindakan,btrim(p_alasan));

  with baru as (
    select h.id,jsonb_agg(case when e->>'tanggal'=p_tanggal::text then
      e || jsonb_build_object('status',case p_tindakan when 'batalkan' then 'dibatalkan' else 'alpa' end)
      else e end order by e->>'tanggal') kejadian
    from hrd.berkah_hasil h cross join jsonb_array_elements(h.kejadian) e
    where h.bulan=p_bulan and h.karyawan_id=p_karyawan and h.dibayar_pada is null
    group by h.id
  )
  update hrd.berkah_hasil h set kejadian=b.kejadian,status=hrd.berkah_status(h.dasar,b.kejadian)
  from baru b where h.id=b.id and h.kejadian<>b.kejadian and h.dibayar_pada is null;
end $$;

create function public.hrd_berkah_catat_review(p_id bigint,p_status text) returns void
language plpgsql security definer set search_path='' as $$
begin
  perform hrd.periksa(array['hrd']::public.peran[]);
  perform hrd.berkah_kunci();
  if p_status is null or p_status not in ('Sudah','Belum') or not exists (
    select from hrd.berkah_hasil h
    where h.id=p_id and h.bulan=hrd.berkah_bulan_aktif() and h.dibayar_pada is not null
  ) then raise exception 'Review hanya bisa dicatat untuk voucher bulan ini yang sudah dibayar.'; end if;
  if p_status is distinct from (select r.status from hrd.berkah_review r where r.hasil_id=p_id order by r.id desc limit 1) then
    insert into hrd.berkah_review(hasil_id,status) values(p_id,p_status);
  end if;
end $$;

revoke all on function public.hrd_berkah_baca(date),public.hrd_berkah_siapkan(date),
  public.hrd_berkah_simpan(date,integer,integer,integer,jsonb,integer),
  public.hrd_berkah_putus_alpa(date,text,date,text,text),public.hrd_berkah_catat_review(bigint,text)
  from public,anon;
grant execute on function public.hrd_berkah_baca(date),public.hrd_berkah_siapkan(date),
  public.hrd_berkah_simpan(date,integer,integer,integer,jsonb,integer),
  public.hrd_berkah_putus_alpa(date,text,date,text,text),public.hrd_berkah_catat_review(bigint,text)
  to authenticated;

-- Jam 00.00 WIB dan ulang tiap jam bila sempat gagal. Klon tes tidak perlu memasang penjadwal.
do $$
begin
  if current_database()='postgres' and exists(select from pg_extension where extname='pg_cron') then
    perform cron.schedule('hrd-kunci-voucher-berkah','0 * * * *','select hrd.berkah_kunci()');
  end if;
end $$;
