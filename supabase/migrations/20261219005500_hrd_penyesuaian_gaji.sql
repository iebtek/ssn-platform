alter table hrd.p54_penyesuaian
  add column catatan text not null default '',
  add column revisi integer not null default 1 check (revisi > 0),
  add constraint p55_nominal_rupiah check (
    reward_checkpoint between 0 and 999999999999 and selisih_stok between 0 and 999999999999
    and bonus between 0 and 999999999999 and potongan_lain between 0 and 999999999999
  ),
  add constraint p55_catatan check (
    length(catatan)<=500 and ((bonus=0 and potongan_lain=0)
      or translate(catatan,chr(160)||chr(65279),'  ') ~ '[^[:space:]]')
  );

create table hrd.p55_riwayat_penyesuaian (
  bulan date not null,
  karyawan_id text not null,
  revisi integer not null,
  sebelum jsonb,
  sesudah jsonb not null,
  pelaku uuid not null,
  dicatat_pada timestamptz not null default clock_timestamp(),
  perlu_revisi_slip boolean not null,
  primary key (bulan,karyawan_id,revisi),
  foreign key (bulan,karyawan_id) references hrd.p54_penyesuaian(bulan,karyawan_id)
);
alter table hrd.p55_riwayat_penyesuaian enable row level security;
revoke all on hrd.p55_riwayat_penyesuaian from public,anon,authenticated;

create function hrd.p55_nilai(p_data hrd.p54_penyesuaian) returns jsonb
language sql immutable strict set search_path='' as $$
  select to_jsonb(p_data)-array['bulan','karyawan_id','revisi']
$$;

create function public.hrd_p55_baca(p_bulan date) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform hrd.periksa(array['owner','hrd']::public.peran[]);
  perform hrd.p54_periksa_bulan(p_bulan);
  return jsonb_build_object(
    'ditutup',hrd.riwayat_periode_tertutup(p_bulan),
    'nilai',coalesce((select jsonb_object_agg(karyawan_id,hrd.p55_nilai(n)||jsonb_build_object('revisi',revisi))
      from hrd.p54_penyesuaian n where bulan=p_bulan),'{}')
  );
end $$;

create function public.hrd_p55_simpan(p_bulan date,p_perubahan jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  id text;
  isian jsonb;
  nama_kolom text;
  versi numeric;
  daftar_orang jsonb;
  lama hrd.p54_penyesuaian;
  baru hrd.p54_penyesuaian;
  nominal_berubah boolean;
begin
  perform hrd.periksa(array['hrd']::public.peran[]);
  perform hrd.p54_periksa_bulan(p_bulan);
  perform hrd.p54_periode_terbuka(p_bulan);
  if jsonb_typeof(p_perubahan) is distinct from 'object' or p_perubahan='{}' then
    raise exception 'Perubahan penyesuaian tidak valid.';
  end if;
  daftar_orang:=hrd.p54_masukan(p_bulan)->'orang';
  for id,isian in select key,value from jsonb_each(p_perubahan) order by key
  loop
    if not exists(select from jsonb_array_elements(daftar_orang) o
      where o->>'id'=id and o->>'outlet_id'<>'HO') then
      raise exception 'Karyawan tidak tercatat untuk periode ini.';
    end if;
    if jsonb_typeof(isian->'catatan') is distinct from 'string'
      or jsonb_typeof(isian->'revisi') is distinct from 'number' then
      raise exception 'Perubahan penyesuaian tidak valid.';
    end if;
    versi:=(isian->>'revisi')::numeric;
    if versi<>trunc(versi) or versi not between 0 and 2147483646 then
      raise exception 'Perubahan penyesuaian tidak valid.';
    end if;
    foreach nama_kolom in array array['reward_checkpoint','selisih_stok','bonus','potongan_lain']
    loop
      if jsonb_typeof(isian->nama_kolom) is distinct from 'number' then
        raise exception 'Nominal harus rupiah utuh antara 0 dan 999.999.999.999.';
      end if;
      if (isian->>nama_kolom)::numeric not between 0 and 999999999999
        or (isian->>nama_kolom)::numeric<>trunc((isian->>nama_kolom)::numeric) then
        raise exception 'Nominal harus rupiah utuh antara 0 dan 999.999.999.999.';
      end if;
    end loop;
    baru.bulan:=p_bulan;
    baru.karyawan_id:=id;
    baru.reward_checkpoint:=(isian->>'reward_checkpoint')::numeric::bigint;
    baru.selisih_stok:=(isian->>'selisih_stok')::numeric::bigint;
    baru.bonus:=(isian->>'bonus')::numeric::bigint;
    baru.potongan_lain:=(isian->>'potongan_lain')::numeric::bigint;
    baru.catatan:=regexp_replace(isian->>'catatan','^[[:space:]]+|[[:space:]]+$','','g');
    if length(baru.catatan)>500 then raise exception 'Catatan maksimal 500 karakter.'; end if;
    if (baru.bonus>0 or baru.potongan_lain>0) and
      translate(baru.catatan,chr(160)||chr(65279),'  ') !~ '[^[:space:]]' then
      raise exception 'Catatan wajib bila Bonus atau Potongan lain diisi.';
    end if;

    select * into lama from hrd.p54_penyesuaian where bulan=p_bulan and karyawan_id=id;
    if hrd.p55_nilai(lama)=hrd.p55_nilai(baru) then continue; end if;
    if coalesce(lama.revisi,0)<>versi then
      raise exception 'Penyesuaian sudah berubah. Muat ulang sebelum menyimpan.';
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
  return public.hrd_p55_baca(p_bulan);
end $$;

comment on column hrd.p55_riwayat_penyesuaian.perlu_revisi_slip is
  'Sinyal P58 untuk cek ulang hasil resmi. P58 membandingkan nominal dan menerbitkan versi baru ketika hasil berubah.';
revoke execute on function hrd.p55_nilai(hrd.p54_penyesuaian),
  public.hrd_p55_baca(date),public.hrd_p55_simpan(date,jsonb) from public,anon,authenticated;
grant execute on function public.hrd_p55_baca(date),public.hrd_p55_simpan(date,jsonb) to authenticated;
