-- P54 menerima nominal bigint dan belum mempunyai Catatan. Validasi P55
-- diterapkan pada simpan baru, sehingga pemasangan tidak menulis ulang data lama.
alter table hrd.p54_penyesuaian
  drop constraint if exists p55_nominal_rupiah,
  drop constraint if exists p55_catatan;

create table hrd.p55_pembagian (
  bulan date not null check (extract(day from bulan)=1),
  outlet_id text not null references hrd.outlet(id),
  jenis text not null check (jenis in ('reward_checkpoint','selisih_stok')),
  total bigint check (total between 0 and 999999999999),
  manual jsonb not null check (jsonb_typeof(manual)='object'),
  revisi integer not null check (revisi > 0),
  primary key (bulan,outlet_id,jenis)
);
alter table hrd.p55_pembagian enable row level security;
revoke all on hrd.p55_pembagian from public,anon,authenticated;

-- Golongan P53 yang mendapat tunjangan. Kedua bentuk resign mendadak dan
-- skema yang belum bisa ditentukan sama-sama tidak bisa menerima Reward.
create function hrd.p55_skema_berhak_reward(p_orang jsonb,p_akhir date) returns boolean
language sql immutable set search_path='' as $$
  select case
    when manual<>'' then manual in ('normal','probation') or manual like 'resign baik-baik%'
    when keluar is null or keluar<=p_akhir then
      case jenis when 'baik-baik' then true when 'dikeluarkan' then false when 'mendadak' then false
        else keluar is null end
    else true end
  from (select lower(regexp_replace(translate(coalesce(p_orang->>'skema_manual',''),chr(160)||chr(65279),'  '),
      '^[[:space:]]+|[[:space:]]+$','','g')) manual,
    (p_orang->>'tanggal_keluar')::date keluar, p_orang->>'jenis_resign' jenis) k
$$;

create function hrd.p55_nominal(p_nilai jsonb,p_lama bigint default null) returns bigint
language plpgsql immutable set search_path='' as $$
declare n numeric;
begin
  if jsonb_typeof(p_nilai)='number' then
    n:=(p_nilai#>>'{}')::numeric;
    if n=p_lama or (n between 0 and 999999999999 and n=trunc(n)) then return n::bigint; end if;
  end if;
  raise exception 'Nominal harus rupiah utuh antara 0 dan 999.999.999.999.';
end $$;

create or replace function public.hrd_p55_baca(p_bulan date) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform hrd.periksa(array['owner','hrd']::public.peran[]);
  perform hrd.p54_periksa_bulan(p_bulan);
  return jsonb_build_object(
    'ditutup',hrd.riwayat_periode_tertutup(p_bulan),
    'checkpoint',coalesce((select jsonb_object_agg(o.id,hrd.berkah_bonus_checkpoint(o.id,p_bulan))
      from hrd.outlet o),'{}'),
    'nilai',coalesce((select jsonb_object_agg(n.karyawan_id, riwayat.nilai||jsonb_build_object('revisi',n.revisi))
      from hrd.p54_penyesuaian n
      cross join lateral (select jsonb_object_agg(e.key,case when jsonb_typeof(e.value)='number' then
        case when abs((e.value#>>'{}')::numeric)>9007199254740991
          then to_jsonb(e.value#>>'{}') else e.value end
        else e.value end) nilai
        from jsonb_each(hrd.p55_nilai(n)) e) riwayat
      where n.bulan=p_bulan),'{}'),
    'pembagian',coalesce((select jsonb_object_agg(b.jenis||'/'||b.outlet_id,
      to_jsonb(b)-'bulan') from hrd.p55_pembagian b where b.bulan=p_bulan),'{}')
  );
end $$;

create function hrd.p55_simpan_pembagian(p_bulan date,p_pembagian jsonb,p_orang jsonb) returns void
language plpgsql set search_path='' as $$
declare
  kunci text;
  isian jsonb;
  id text;
  bagian jsonb;
  lama hrd.p55_pembagian;
  baru hrd.p55_pembagian;
begin
  for kunci,isian in select key,value from jsonb_each(p_pembagian) order by key
  loop
    baru.outlet_id:=isian->>'outlet_id';
    baru.jenis:=isian->>'jenis';
    if kunci is distinct from baru.jenis||'/'||baru.outlet_id
      or baru.jenis not in ('reward_checkpoint','selisih_stok')
      or not exists(select from hrd.outlet o where o.id=baru.outlet_id and o.id<>'HO')
      or jsonb_typeof(isian->'manual') is distinct from 'object'
      or not (isian ? 'total') then
      raise exception 'Rencana pembagian tidak valid.';
    end if;
    baru.total:=case when isian->'total'='null' then null else hrd.p55_nominal(isian->'total') end;
    select * into lama from hrd.p55_pembagian b where b.bulan=p_bulan
      and b.outlet_id=baru.outlet_id and b.jenis=baru.jenis;
    baru.manual:=coalesce(lama.manual,'{}')||(isian->'manual');
    if baru.total is not distinct from lama.total and baru.manual=lama.manual then continue; end if;
    if coalesce(lama.revisi,0)<>hrd.p55_nominal(isian->'revisi') then
      raise exception 'Pembagian sudah berubah. Muat ulang sebelum menyimpan.';
    end if;
    if baru.jenis='reward_checkpoint'
      and not hrd.berkah_bonus_checkpoint(baru.outlet_id,p_bulan) then
      raise exception 'Bonus checkpoint tidak aktif untuk Outlet dan bulan ini.';
    end if;
    for id,bagian in select key,value from jsonb_each(isian->'manual') where value is distinct from lama.manual->key
    loop
      if not exists(select from jsonb_array_elements(p_orang) o
        where o->>'id'=id and o->>'outlet_id'=baru.outlet_id)
        or hrd.p55_nominal(bagian) is distinct from coalesce((select
          case baru.jenis when 'reward_checkpoint' then n.reward_checkpoint else n.selisih_stok end
          from hrd.p54_penyesuaian n where n.bulan=p_bulan and n.karyawan_id=id),0) then
        raise exception 'Bagian manual harus sesuai dengan nominal karyawan pada Outlet ini.';
      end if;
    end loop;
    insert into hrd.p55_pembagian(bulan,outlet_id,jenis,total,manual,revisi)
      values(p_bulan,baru.outlet_id,baru.jenis,baru.total,baru.manual,coalesce(lama.revisi,0)+1)
    on conflict (bulan,outlet_id,jenis) do update
      set total=excluded.total,manual=excluded.manual,revisi=excluded.revisi;
  end loop;
end $$;

drop function public.hrd_p55_simpan(date,jsonb);
create function public.hrd_p55_simpan(p_bulan date,p_perubahan jsonb,p_pembagian jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  id text;
  isian jsonb;
  versi bigint;
  sumber jsonb;
  orang jsonb;
  akhir date:=(p_bulan+interval '1 month - 1 day')::date;
  lama hrd.p54_penyesuaian;
  baru hrd.p54_penyesuaian;
  nominal_berubah boolean;
begin
  perform hrd.periksa(array['hrd']::public.peran[]);
  perform hrd.p54_periksa_bulan(p_bulan);
  perform hrd.p54_periode_terbuka(p_bulan);
  if jsonb_typeof(p_perubahan) is distinct from 'object'
    or jsonb_typeof(p_pembagian) is distinct from 'object'
    or (p_perubahan='{}' and p_pembagian='{}') then
    raise exception 'Perubahan penyesuaian tidak valid.';
  end if;
  sumber:=hrd.p54_masukan(p_bulan);
  for id,isian in select key,value from jsonb_each(p_perubahan) order by key
  loop
    select o into orang from jsonb_array_elements(sumber->'orang') o where o->>'id'=id and o->>'outlet_id'<>'HO';
    if orang is null then raise exception 'Karyawan tidak tercatat untuk periode ini.'; end if;
    if jsonb_typeof(isian->'revisi') is distinct from 'number'
      or (isian ? 'catatan' and jsonb_typeof(isian->'catatan') is distinct from 'string') then
      raise exception 'Perubahan penyesuaian tidak valid.';
    end if;
    versi:=hrd.p55_nominal(isian->'revisi');
    if versi>=2147483647 then raise exception 'Perubahan penyesuaian tidak valid.'; end if;

    select * into lama from hrd.p54_penyesuaian where bulan=p_bulan and karyawan_id=id;
    baru.bulan:=p_bulan;
    baru.karyawan_id:=id;
    baru.reward_checkpoint:=case when isian ? 'reward_checkpoint'
      then hrd.p55_nominal(isian->'reward_checkpoint',lama.reward_checkpoint) else coalesce(lama.reward_checkpoint,0) end;
    baru.selisih_stok:=case when isian ? 'selisih_stok'
      then hrd.p55_nominal(isian->'selisih_stok',lama.selisih_stok) else coalesce(lama.selisih_stok,0) end;
    baru.bonus:=case when isian ? 'bonus'
      then hrd.p55_nominal(isian->'bonus',lama.bonus) else coalesce(lama.bonus,0) end;
    baru.potongan_lain:=case when isian ? 'potongan_lain'
      then hrd.p55_nominal(isian->'potongan_lain',lama.potongan_lain) else coalesce(lama.potongan_lain,0) end;
    baru.catatan:=case when isian ? 'catatan' then regexp_replace(isian->>'catatan','^[[:space:]]+|[[:space:]]+$','','g')
      else coalesce(lama.catatan,'') end;

    if hrd.p55_nilai(lama)=hrd.p55_nilai(baru) then continue; end if;
    if coalesce(lama.revisi,0)<>versi then
      raise exception 'Penyesuaian sudah berubah. Muat ulang sebelum menyimpan.';
    end if;
    if length(baru.catatan)>500 then raise exception 'Catatan maksimal 500 karakter.'; end if;
    if (baru.bonus<>0 or baru.potongan_lain<>0) and
      translate(baru.catatan,chr(160)||chr(65279),'  ') !~ '[^[:space:]]' then
      raise exception 'Catatan wajib bila Bonus atau Potongan lain diisi.';
    end if;
    if baru.reward_checkpoint<>coalesce(lama.reward_checkpoint,0) then
      if not hrd.berkah_bonus_checkpoint(orang->>'outlet_id',p_bulan) then
        raise exception 'Bonus checkpoint tidak aktif untuk Outlet dan bulan ini.';
      end if;
      if not hrd.p55_skema_berhak_reward(orang,akhir)
        or jsonb_typeof(sumber#>'{tarif,umum}') is distinct from 'object'
        or jsonb_typeof(sumber->'denda') is distinct from 'object'
        or exists(select from jsonb_array_elements(orang->'hari') h
          where jsonb_typeof(h->'jam') is distinct from 'object') then
        raise exception 'Karyawan belum berhak mendapat Reward Checkpoint pada periode ini.';
      end if;
    end if;

    baru.revisi:=coalesce(lama.revisi,0)+1;
    nominal_berubah:=row(coalesce(lama.reward_checkpoint,0),coalesce(lama.selisih_stok,0),
      coalesce(lama.bonus,0),coalesce(lama.potongan_lain,0)) is distinct from
      row(baru.reward_checkpoint,baru.selisih_stok,baru.bonus,baru.potongan_lain);
    insert into hrd.p54_penyesuaian select (baru).*
    on conflict (bulan,karyawan_id) do update set
      reward_checkpoint=excluded.reward_checkpoint,selisih_stok=excluded.selisih_stok,
      bonus=excluded.bonus,potongan_lain=excluded.potongan_lain,catatan=excluded.catatan,revisi=excluded.revisi;
    insert into hrd.p55_riwayat_penyesuaian
      (bulan,karyawan_id,revisi,sebelum,sesudah,pelaku,perlu_revisi_slip)
    values (p_bulan,id,baru.revisi,case when lama.revisi is not null then hrd.p55_nilai(lama) end,
      hrd.p55_nilai(baru),auth.uid(),nominal_berubah and exists (
        select from hrd.p54_slip_resmi where bulan=p_bulan and karyawan_id=id
      ));
  end loop;
  perform hrd.p55_simpan_pembagian(p_bulan,p_pembagian,sumber->'orang');
  return public.hrd_p55_baca(p_bulan);
end $$;

revoke execute on function hrd.p55_skema_berhak_reward(jsonb,date),hrd.p55_nominal(jsonb,bigint),
  hrd.p55_simpan_pembagian(date,jsonb,jsonb),public.hrd_p55_simpan(date,jsonb,jsonb)
  from public,anon,authenticated;
grant execute on function public.hrd_p55_simpan(date,jsonb,jsonb) to authenticated;
