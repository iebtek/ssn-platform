-- Kebijakan efektif bulan kerja WIB. Semua jalur tulis, termasuk impor lama, memakai fungsi ini.
create function hrd.bulan_mulai_tarif(waktu timestamptz default statement_timestamp()) returns date
language sql stable set search_path='' as $$
  select date_trunc('month', waktu at time zone 'Asia/Jakarta')::date
$$;

-- Versi append-only: revisi terakhir sampai bulan yang diminta adalah tarif yang berlaku.
-- Versi sebelumnya juga menyimpan nilai sebelum perubahan untuk audit dan referensi snapshot.
create table hrd.gaji_tarif_umum (
  revisi bigint generated always as identity primary key,
  berlaku_mulai date not null check (extract(day from berlaku_mulai) = 1),
  outlet jsonb not null,
  ck jsonb not null,
  dibuat_pada timestamptz not null default statement_timestamp(),
  pelaku uuid default auth.uid()
);
create index gaji_tarif_umum_bulan on hrd.gaji_tarif_umum (berlaku_mulai desc, revisi desc);

create table hrd.gaji_tarif_karyawan (
  revisi bigint generated always as identity primary key,
  berlaku_mulai date not null check (extract(day from berlaku_mulai) = 1),
  karyawan_id text not null references hrd.karyawan(id),
  tunjangan_khusus numeric,
  label_tunjangan text,
  loyalitas numeric,
  setor_tunai_tetap numeric,
  tarif_jam_khusus numeric,
  dibuat_pada timestamptz not null default statement_timestamp(),
  pelaku uuid default auth.uid()
);
create index gaji_tarif_karyawan_bulan on hrd.gaji_tarif_karyawan (karyawan_id, berlaku_mulai desc, revisi desc);

alter table hrd.gaji_tarif_umum enable row level security;
alter table hrd.gaji_tarif_karyawan enable row level security;
revoke all on hrd.gaji_tarif_umum, hrd.gaji_tarif_karyawan from public, anon, authenticated;

-- Nilai yang sudah ada menjadi titik awal bulan ini. Riwayat lama diisi dari arsip bila diperlukan.
insert into hrd.gaji_tarif_karyawan (berlaku_mulai,karyawan_id,setor_tunai_tetap,tarif_jam_khusus)
select hrd.bulan_mulai_tarif(),id,setor_tunai_tetap,tarif_jam_khusus
from hrd.karyawan where setor_tunai_tetap is not null or tarif_jam_khusus is not null;

-- Data Karyawan dan impor tetap membaca/menulis dua kolom lama. Tulisan lama ikut berversi
-- dan mempertahankan tiga pengecualian lain. Penyimpanan P52 menulis versi utuh terlebih dahulu.
create function hrd.gaji_catat_tarif_lama() returns trigger
language plpgsql set search_path='' as $$
declare
  bulan date := hrd.bulan_mulai_tarif();
  awal hrd.gaji_tarif_karyawan;
begin
  select * into awal from hrd.gaji_tarif_karyawan
  where karyawan_id=new.id and berlaku_mulai<=bulan order by berlaku_mulai desc,revisi desc limit 1;
  if (new.setor_tunai_tetap,new.tarif_jam_khusus)
      is distinct from (awal.setor_tunai_tetap,awal.tarif_jam_khusus) then
    insert into hrd.gaji_tarif_karyawan (
      berlaku_mulai,karyawan_id,tunjangan_khusus,label_tunjangan,loyalitas,setor_tunai_tetap,tarif_jam_khusus
    ) values (
      bulan,new.id,awal.tunjangan_khusus,awal.label_tunjangan,awal.loyalitas,new.setor_tunai_tetap,new.tarif_jam_khusus
    );
  end if;
  return new;
end $$;

create trigger gaji_catat_tarif_lama after insert or update of setor_tunai_tetap, tarif_jam_khusus
on hrd.karyawan for each row execute function hrd.gaji_catat_tarif_lama();

create function hrd.baca_tarif_gaji(bulan date) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object(
    'periode',bulan,
    'umum',(
      select to_jsonb(u)-array['dibuat_pada','pelaku'] from hrd.gaji_tarif_umum u
      where u.berlaku_mulai<=bulan order by u.berlaku_mulai desc,u.revisi desc limit 1
    ),
    'per_karyawan',coalesce((
      select jsonb_object_agg(p.karyawan_id,to_jsonb(p)-array['karyawan_id','dibuat_pada','pelaku'])
      from (
        select distinct on (v.karyawan_id) v.* from hrd.gaji_tarif_karyawan v
        where v.berlaku_mulai<=bulan order by v.karyawan_id,v.berlaku_mulai desc,v.revisi desc
      ) p
    ),'{}'::jsonb)
  )
$$;

create function public.hrd_baca_tarif_gaji(periode date default null) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  bulan date := coalesce(periode,hrd.bulan_mulai_tarif());
  hasil jsonb;
begin
  perform hrd.periksa(array['owner','hrd','manager']::public.peran[]);
  if not isfinite(bulan) or extract(day from bulan)<>1 then
    raise exception 'Pilih tanggal pertama dari bulan gaji.';
  end if;
  hasil := hrd.baca_tarif_gaji(bulan);
  if periode is null then
    with cakupan as (
      select k.id,k.nama_lengkap as nama,k.outlet_id,o.nama as outlet,k.jabatan
      from hrd.karyawan k join hrd.outlet o on o.id=k.outlet_id
      where k.outlet_id<>'HO' and (k.tanggal_keluar is null or k.tanggal_keluar>=bulan)
    )
    select hasil || jsonb_build_object(
      'boleh_ubah',public.peran_saya() in ('owner','hrd'),
      'karyawan',coalesce((select jsonb_agg(to_jsonb(k) order by k.nama,k.id) from cakupan k),'[]'::jsonb),
      'per_karyawan',coalesce((
        select jsonb_object_agg(v.key,v.value) from jsonb_each(hasil->'per_karyawan') v
        join cakupan k on k.id=v.key
      ),'{}'::jsonb)
    ) into hasil;
  end if;
  return hasil;
end $$;

create function hrd.gaji_periksa_nominal(nilai jsonb, wajib boolean) returns void
language plpgsql immutable set search_path='' as $$
begin
  if nilai='null'::jsonb and not wajib then return; end if;
  if jsonb_typeof(nilai) is distinct from 'number' then
    raise exception 'Isi nominal gaji dengan angka yang valid.';
  end if;
  if (nilai::text)::numeric not between 0 and 9007199254740991 then
    raise exception 'Nominal gaji di luar rentang yang bisa disimpan.';
  end if;
end $$;

create function public.hrd_simpan_tarif_gaji(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  bulan date := hrd.bulan_mulai_tarif();
  tab text := data->>'tab';
  outlet jsonb := data->'outlet';
  ck jsonb := data->'ck';
  umum hrd.gaji_tarif_umum;
  awal hrd.gaji_tarif_karyawan;
  k hrd.karyawan;
  baris record;
  isian jsonb;
  kolom text;
  tunjangan numeric;
  label text;
  loyalitas numeric;
  setor numeric;
  tarif numeric;
  versi text;
  kunci_outlet constant text[] := array['tarif_jam','transport_harian','uang_makan_harian','lembur_harian',
    'tunjangan_spv','tunjangan_wakil_spv','denda_atribut'];
  kunci_ck constant text[] := array['tarif_jam','transport_harian','lembur_jam'];
  kunci_nominal constant text[] := array['tunjangan_khusus','loyalitas','setor_tunai_tetap','tarif_jam_khusus'];
begin
  perform hrd.periksa(array['owner','hrd']::public.peran[]);
  if data->>'periode' is distinct from bulan::text then
    raise exception 'Bulan gaji sudah berganti. Muat ulang sebelum menyimpan.';
  end if;

  if tab='umum' then
    if jsonb_typeof(outlet) is distinct from 'object' or not (outlet ?& kunci_outlet)
      or outlet-kunci_outlet<>'{}'::jsonb
      or jsonb_typeof(ck) is distinct from 'object' or not (ck ?& kunci_ck) or ck-kunci_ck<>'{}'::jsonb then
      raise exception 'Lengkapi semua tarif umum sebelum menyimpan.';
    end if;
    foreach kolom in array kunci_outlet loop perform hrd.gaji_periksa_nominal(outlet->kolom,true); end loop;
    foreach kolom in array kunci_ck loop perform hrd.gaji_periksa_nominal(ck->kolom,true); end loop;

    -- Melindungi juga penyimpanan pertama, ketika belum ada baris yang dapat dikunci.
    perform pg_advisory_xact_lock(hashtextextended('hrd.gaji_tarif_umum',0));
    select * into umum from hrd.gaji_tarif_umum
    where berlaku_mulai<=bulan order by berlaku_mulai desc,revisi desc limit 1;
    if (data->>'revisi') is distinct from umum.revisi::text then
      raise exception 'Tarif umum sudah diubah. Muat ulang sebelum menyimpan.';
    end if;
    if (outlet,ck) is distinct from (umum.outlet,umum.ck) then
      insert into hrd.gaji_tarif_umum(berlaku_mulai,outlet,ck) values (bulan,outlet,ck);
    end if;
    return;
  end if;

  if tab is distinct from 'karyawan' or jsonb_typeof(data->'perubahan') is distinct from 'object'
    or data->'perubahan'='{}'::jsonb then
    raise exception 'Isi perubahan tarif per karyawan.';
  end if;

  -- Kunci satu baris karyawan per perubahan dalam urutan tetap. Satu galat membatalkan seluruh tab.
  for baris in select key,value from jsonb_each(data->'perubahan') order by key loop
    isian := baris.value;
    if jsonb_typeof(isian) is distinct from 'object'
      or not (isian ?& (kunci_nominal||array['label_tunjangan','revisi']))
      or isian-(kunci_nominal||array['label_tunjangan','revisi'])<>'{}'::jsonb then
      raise exception 'Isian tarif per karyawan belum lengkap.';
    end if;
    foreach kolom in array kunci_nominal loop perform hrd.gaji_periksa_nominal(isian->kolom,false); end loop;
    label := nullif(btrim(isian->>'label_tunjangan'),'');
    if jsonb_typeof(isian->'label_tunjangan') not in ('string','null') or length(label)>120 then
      raise exception 'Isi label tunjangan dengan maksimal 120 karakter.';
    end if;
    tunjangan := (isian->>'tunjangan_khusus')::numeric;
    loyalitas := (isian->>'loyalitas')::numeric;
    setor := (isian->>'setor_tunai_tetap')::numeric;
    tarif := (isian->>'tarif_jam_khusus')::numeric;
    versi := isian->>'revisi';

    select * into k from hrd.karyawan
    where id=baris.key and outlet_id<>'HO' and (tanggal_keluar is null or tanggal_keluar>=bulan)
    for update;
    if not found then raise exception 'Karyawan sudah di luar cakupan gaji. Muat ulang daftar.'; end if;
    select * into awal from hrd.gaji_tarif_karyawan
    where karyawan_id=k.id and berlaku_mulai<=bulan order by berlaku_mulai desc,revisi desc limit 1;
    if versi is distinct from awal.revisi::text then
      raise exception 'Tarif karyawan sudah diubah. Muat ulang sebelum menyimpan.';
    end if;

    if (tunjangan,label,loyalitas,setor,tarif)
       is distinct from (awal.tunjangan_khusus,awal.label_tunjangan,awal.loyalitas,awal.setor_tunai_tetap,awal.tarif_jam_khusus) then
      insert into hrd.gaji_tarif_karyawan (
        berlaku_mulai,karyawan_id,tunjangan_khusus,label_tunjangan,loyalitas,setor_tunai_tetap,tarif_jam_khusus
      ) values (bulan,k.id,tunjangan,label,loyalitas,setor,tarif);
      if (setor,tarif) is distinct from (k.setor_tunai_tetap,k.tarif_jam_khusus) then
        update hrd.karyawan set setor_tunai_tetap=setor,tarif_jam_khusus=tarif where id=k.id;
      end if;
    end if;
  end loop;
end $$;

revoke execute on function hrd.bulan_mulai_tarif(timestamptz), hrd.gaji_catat_tarif_lama(),
  hrd.baca_tarif_gaji(date), hrd.gaji_periksa_nominal(jsonb,boolean) from public, anon, authenticated;
revoke execute on function public.hrd_baca_tarif_gaji(date), public.hrd_simpan_tarif_gaji(jsonb)
  from public, anon, authenticated;
grant execute on function public.hrd_baca_tarif_gaji(date), public.hrd_simpan_tarif_gaji(jsonb) to authenticated;
