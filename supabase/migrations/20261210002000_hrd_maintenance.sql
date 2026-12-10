create table hrd.param_maintenance (
  tunggal boolean primary key default true check(tunggal),
  tarif jsonb not null default '{"Ringan":{"Sendiri":25000,"Vendor":10000},"Sedang":{"Sendiri":50000,"Vendor":25000},"Berat":{"Sendiri":100000,"Vendor":50000}}',
  maks_pokok integer not null default 150000 check(maks_pokok>=0),
  pembulatan integer not null default 1000 check(pembulatan>0)
);
insert into hrd.param_maintenance default values;

create table hrd.kerusakan (
  id uuid primary key default gen_random_uuid(),
  nomor text not null,
  outlet_id text not null references hrd.outlet(id),
  pelapor text not null references hrd.karyawan(id),
  lokasi text not null check(lokasi in ('Outlet','Kendaraan','Lainnya')),
  aset text not null check(char_length(btrim(aset)) between 1 and 120),
  deskripsi text not null check(char_length(btrim(deskripsi)) between 1 and 1000),
  dibuat timestamptz not null default statement_timestamp(),
  validasi text check(validasi in ('Valid','Tidak valid','Dobel')),
  tingkat text check(tingkat in ('Ringan','Sedang','Berat','Di luar kategori')),
  pelaksana text check(pelaksana in ('Sendiri','Vendor')),
  jatuh_tempo timestamptz,
  nominal integer check(nominal>=0),
  nominal_manual boolean not null default false,
  catatan_validasi text,
  divalidasi timestamptz,
  mulai timestamptz,
  selesai timestamptz,
  catatan_pengerjaan text,
  verifikasi text check(verifikasi in ('Sesuai','Belum sesuai')),
  diverifikasi timestamptz,
  alasan_verifikasi text,
  koreksi text check(koreksi in ('Selesai','Belum selesai','Dikecualikan')),
  alasan_koreksi text,
  revisi integer not null default 0
);
create unique index kerusakan_nomor_tahun on hrd.kerusakan(extract(year from dibuat at time zone 'Asia/Jakarta'),nomor);
create index kerusakan_outlet on hrd.kerusakan(outlet_id,dibuat desc);
create table hrd.kerusakan_foto (
  jalur text primary key,
  laporan uuid not null references hrd.kerusakan(id),
  jenis text not null check(jenis in ('laporan','pengerjaan'))
);
create index kerusakan_foto_laporan on hrd.kerusakan_foto(laporan,jenis);
create table hrd.kerusakan_riwayat (
  id bigint generated always as identity primary key,
  laporan uuid not null references hrd.kerusakan(id),
  pelaku uuid references auth.users(id) on delete set null,
  waktu timestamptz not null default statement_timestamp(),
  aksi text not null,
  catatan text
);
create index kerusakan_riwayat_laporan on hrd.kerusakan_riwayat(laporan,id);
create table hrd.maintenance_bulan (
  bulan date primary key check(extract(day from bulan)=1),
  ringkasan jsonb not null,
  dikunci timestamptz not null default statement_timestamp(),
  pengunci uuid references auth.users(id) on delete set null
);

alter table hrd.param_maintenance enable row level security;
alter table hrd.kerusakan enable row level security;
alter table hrd.kerusakan_foto enable row level security;
alter table hrd.kerusakan_riwayat enable row level security;
alter table hrd.maintenance_bulan enable row level security;
revoke all on hrd.param_maintenance,hrd.kerusakan,hrd.kerusakan_foto,hrd.kerusakan_riwayat,hrd.maintenance_bulan
  from public,anon,authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('hrd-maintenance','hrd-maintenance',false,4194304,array['image/jpeg','image/png','image/webp']);

create function hrd.status_maintenance(r hrd.kerusakan) returns text
language sql immutable set search_path='' as $$
  select coalesce(r.koreksi,case
    when r.validasi is null then 'Perlu validasi'
    when r.validasi<>'Valid' then 'Dikecualikan'
    when r.verifikasi='Sesuai' then 'Terverifikasi'
    when r.verifikasi='Belum sesuai' then 'Belum sesuai'
    when r.selesai is not null then 'Perlu verifikasi'
    when r.mulai is not null then 'Ditangani'
    else 'Belum dikerjakan' end)
$$;

create function hrd.boleh_baca_maintenance(r hrd.kerusakan) returns boolean
language sql stable set search_path='' as $$
  select case public.peran_saya()
    when 'owner' then true when 'manager' then true
    when 'logistik' then coalesce(r.validasi='Valid',false)
    when 'crew' then exists(select from hrd.karyawan k
      where k.id=hrd.karyawan_komunikasi() and k.outlet_id=r.outlet_id)
    else false end
$$;

create function public.hrd_boleh_baca_foto_maintenance(jalur text) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select from hrd.kerusakan_foto f join hrd.kerusakan r on r.id=f.laporan
    where f.jalur=$1 and hrd.boleh_baca_maintenance(r)
      and r.dibuat > statement_timestamp()-interval '60 days'
      and (public.peran_saya()<>'crew' or f.jenis='laporan'))
$$;
revoke all on function public.hrd_boleh_baca_foto_maintenance(text) from public,anon,authenticated;
grant execute on function public.hrd_boleh_baca_foto_maintenance(text) to authenticated;

create policy hrd_maintenance_foto_baca on storage.objects for select to authenticated using (
  bucket_id='hrd-maintenance' and public.hrd_boleh_baca_foto_maintenance(name)
);
create policy hrd_maintenance_foto_unggah on storage.objects for insert to authenticated with check (
  bucket_id='hrd-maintenance' and (storage.foldername(name))[1]=(select auth.uid())::text
    and name ~ '^[a-f0-9-]{36}/[a-f0-9-]{36}\.(jpg|png|webp)$'
    and (select public.peran_saya()) in ('crew','logistik')
);

create function hrd.tambah_foto_maintenance(laporan uuid, jenis text, foto jsonb, wajib boolean)
returns void language plpgsql set search_path='' as $$
declare jalur text;
begin
  if coalesce(jsonb_typeof(foto),'null')<>'array' then
    raise exception 'Foto tidak valid.';
  end if;
  if jsonb_array_length(foto)>3 or (wajib and jsonb_array_length(foto)=0) then
    raise exception 'Unggah 1 sampai 3 foto.';
  end if;
  for jalur in select jsonb_array_elements_text(foto) loop
    if split_part(jalur,'/',1) is distinct from auth.uid()::text or
      not exists(select from storage.objects o where o.bucket_id='hrd-maintenance' and o.name=jalur
        and o.created_at>statement_timestamp()-interval '1 day') then
      raise exception 'Foto tidak tersedia.';
    end if;
    insert into hrd.kerusakan_foto values(jalur,laporan,jenis);
  end loop;
end $$;

create function public.hrd_lapor_kerusakan(data jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare
  k hrd.karyawan;
  hari date := (statement_timestamp() at time zone 'Asia/Jakarta')::date;
  urutan integer;
  kode text;
  hasil uuid;
begin
  if public.peran_saya() is distinct from 'crew' then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  select * into k from hrd.karyawan where id=hrd.karyawan_komunikasi();
  if k.id is null then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
  perform pg_advisory_xact_lock(36100,hari-date '2000-01-01');
  select coalesce(max(split_part(nomor,'-',3)::integer),0)+1 into urutan from hrd.kerusakan
    where dibuat >= hari::timestamp at time zone 'Asia/Jakarta'
      and dibuat < (hari+1)::timestamp at time zone 'Asia/Jakarta';
  kode := 'KR-'||to_char(hari,'MMDD')||'-'||lpad(urutan::text,greatest(2,length(urutan::text)),'0');
  insert into hrd.kerusakan(nomor,outlet_id,pelapor,lokasi,aset,deskripsi)
    values(kode,k.outlet_id,k.id,data->>'lokasi',btrim(data->>'aset'),btrim(data->>'deskripsi')) returning id into hasil;
  perform hrd.tambah_foto_maintenance(hasil,'laporan',data->'foto',true);
  insert into hrd.kerusakan_riwayat(laporan,pelaku,aksi) values(hasil,auth.uid(),'Lapor');
  return hasil;
end $$;

create function public.hrd_daftar_maintenance() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare p public.peran := public.peran_saya();
begin
  if p is null or p not in ('owner','manager','logistik','crew') then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  return jsonb_build_object(
    'sekarang',statement_timestamp(),
    'outlet',(select k.outlet_id from hrd.karyawan k where k.id=hrd.karyawan_komunikasi()),
    'aturan',case when p='crew' then null else (select to_jsonb(a)-'tunggal' from hrd.param_maintenance a) end,
    'bulan',case when p='crew' then '[]'::jsonb else coalesce((select jsonb_agg(to_jsonb(b)-'pengunci') from hrd.maintenance_bulan b),'[]') end,
    'laporan',coalesce((select jsonb_agg(
      case when p='crew' then jsonb_build_object(
        'id',r.id,'nomor',r.nomor,'aset',r.aset,'lokasi',r.lokasi,'dibuat',r.dibuat,'status',hrd.status_maintenance(r))
      else (to_jsonb(r)-'pelapor')||jsonb_build_object('status',hrd.status_maintenance(r),'outlet',o.nama) end
      order by r.dibuat desc,r.id)
      from hrd.kerusakan r join hrd.outlet o on o.id=r.outlet_id where hrd.boleh_baca_maintenance(r)), '[]')
  );
end $$;

create function public.hrd_detail_maintenance(id uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare r hrd.kerusakan; p public.peran := public.peran_saya();
begin
  select * into r from hrd.kerusakan k where k.id=$1;
  if r.id is null or hrd.boleh_baca_maintenance(r) is not true then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  return (case when p='crew' then jsonb_build_object(
    'id',r.id,'nomor',r.nomor,'aset',r.aset,'lokasi',r.lokasi,'dibuat',r.dibuat,'deskripsi',r.deskripsi)
    else to_jsonb(r)-'pelapor' end)
    || jsonb_build_object('status',hrd.status_maintenance(r),
      'outlet',(select o.nama from hrd.outlet o where o.id=r.outlet_id),
      'foto',coalesce((select jsonb_agg(to_jsonb(f)-'laporan' order by f.jalur) from hrd.kerusakan_foto f
        where f.laporan=r.id and (p<>'crew' or f.jenis='laporan')
          and r.dibuat>statement_timestamp()-interval '60 days'),'[]'),
      'riwayat',case when p='crew' then '[]'::jsonb else coalesce((
        select jsonb_agg(jsonb_build_object('id',h.id,'status',h.aksi,'waktu',h.waktu,'catatan',h.catatan) order by h.id desc)
        from hrd.kerusakan_riwayat h where h.laporan=r.id),'[]') end);
end $$;

create function public.hrd_ubah_maintenance(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
<<isian>>
declare
  p public.peran := public.peran_saya();
  aksi text := data->>'aksi';
  r hrd.kerusakan;
  validasi text := data->>'validasi';
  tingkat text := data->>'tingkat';
  pelaksana text := data->>'pelaksana';
  jatuh timestamptz;
  bulan_sla date;
  nominal integer;
  catatan text := nullif(btrim(data->>'catatan'),'');
  kini timestamptz := statement_timestamp();
begin
  if not coalesce((p in ('owner','manager') and aksi in ('validasi','koreksi')) or
    (p='logistik' and aksi in ('draf','selesai')),false) then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  if aksi='validasi' and validasi='Valid' then
    jatuh := (data->>'jatuh_tempo')::timestamptz;
    if jatuh is not null and isfinite(jatuh) then
      bulan_sla := date_trunc('month',jatuh at time zone 'Asia/Jakarta')::date;
      -- Validasi menambah anggota bulan. Ambil kunci bulan sebelum kunci baris, sama seperti Final.
      perform pg_advisory_xact_lock(36200,bulan_sla-date '2000-01-01');
    end if;
  end if;
  select * into r from hrd.kerusakan k where k.id=(data->>'id')::uuid for update;
  if r.id is null or r.revisi is distinct from (data->>'revisi')::integer then
    raise exception 'Laporan sudah berubah. Muat ulang.';
  end if;
  if length(catatan)>1000 then raise exception 'Catatan maksimal 1.000 karakter.'; end if;
  if aksi='koreksi' then
    -- Final juga mengunci baris ini sebelum menyimpan snapshot.
    bulan_sla := date_trunc('month',r.jatuh_tempo at time zone 'Asia/Jakarta')::date;
  end if;
  if exists(select from hrd.maintenance_bulan b where b.bulan=bulan_sla) then
    raise exception 'Bulan % sudah dikunci.', to_char(bulan_sla,'YYYY-MM');
  end if;
  if aksi='validasi' then
    if hrd.status_maintenance(r)<>'Perlu validasi' or
      not coalesce(validasi in ('Valid','Tidak valid','Dobel'),false) then raise exception 'Validasi tidak tersedia.'; end if;
    if validasi='Valid' then
      if not coalesce(tingkat in ('Ringan','Sedang','Berat','Di luar kategori'),false)
        or not coalesce(pelaksana in ('Sendiri','Vendor'),false) or jatuh is null or not isfinite(jatuh) then
        raise exception 'Isi tingkat, pelaksana, dan jatuh tempo.';
      end if;
      if data->>'nominal_manual' is not null then
        begin
          nominal := (data->>'nominal_manual')::integer;
        exception when invalid_text_representation or numeric_value_out_of_range then
          raise exception 'Nominal tidak valid.';
        end;
        if nominal<0 then raise exception 'Nominal tidak valid.'; end if;
        if catatan is null then raise exception 'Nominal manual memerlukan catatan validasi.'; end if;
      else
        select (a.tarif #>> array[tingkat,pelaksana])::integer into nominal from hrd.param_maintenance a;
        if nominal is null then raise exception 'Isi nominal manual dan catatan validasi.'; end if;
      end if;
    else
      tingkat := null;
      pelaksana := null;
    end if;
    update hrd.kerusakan set validasi=isian.validasi,tingkat=isian.tingkat,
      pelaksana=isian.pelaksana,jatuh_tempo=jatuh,nominal=isian.nominal,
      nominal_manual=isian.validasi='Valid' and data->>'nominal_manual' is not null,catatan_validasi=catatan,
      divalidasi=kini,revisi=revisi+1 where id=r.id;
  elsif aksi='koreksi' then
    if r.validasi is null or catatan is null or
      not coalesce(data->>'koreksi' in ('Selesai','Belum selesai','Dikecualikan'),false) then
      raise exception 'Isi status akhir dan alasan koreksi.';
    end if;
    update hrd.kerusakan set koreksi=data->>'koreksi',alasan_koreksi=catatan,
      verifikasi=case when data->>'koreksi' <> 'Belum selesai' then verifikasi end,
      diverifikasi=case when data->>'koreksi' <> 'Belum selesai' then diverifikasi end,
      alasan_verifikasi=case when data->>'koreksi' <> 'Belum selesai' then alasan_verifikasi end,
      revisi=revisi+1 where id=r.id;
  else
    if r.validasi is distinct from 'Valid' or hrd.status_maintenance(r) not in
      ('Belum dikerjakan','Ditangani','Belum sesuai','Belum selesai') then raise exception 'Pengerjaan tidak tersedia.'; end if;
    if aksi='selesai' and catatan is null then raise exception 'Isi catatan pengerjaan.'; end if;
    perform hrd.tambah_foto_maintenance(r.id,'pengerjaan',coalesce(data->'foto','[]'),false);
    if (select count(*) from hrd.kerusakan_foto where laporan=r.id and jenis='pengerjaan')>3 then
      raise exception 'Maksimal 3 foto pengerjaan.';
    end if;
    if aksi='selesai' and not exists(select from hrd.kerusakan_foto f join storage.objects o
      on o.bucket_id='hrd-maintenance' and o.name=f.jalur where f.laporan=r.id and f.jenis='pengerjaan') then
      raise exception 'Unggah minimal satu foto pengerjaan.';
    end if;
    update hrd.kerusakan set mulai=coalesce(mulai,kini),selesai=case when aksi='selesai' then kini end,
      verifikasi=case when aksi='draf' and verifikasi='Belum sesuai' then verifikasi end,
      koreksi=null,alasan_koreksi=null,catatan_pengerjaan=catatan,revisi=revisi+1 where id=r.id;
  end if;
  insert into hrd.kerusakan_riwayat(laporan,pelaku,aksi,catatan)
    values(r.id,auth.uid(),case aksi when 'validasi' then validasi when 'draf' then 'Simpan draf'
      when 'selesai' then 'Selesai' else 'Koreksi' end,catatan);
end $$;

create function public.hrd_verifikasi_maintenance(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  p public.peran := public.peran_saya();
  ids uuid[];
  diproses integer;
  bulan_final date;
  pilihan text := data->>'verifikasi';
  alasan text := nullif(btrim(data->>'alasan'),'');
begin
  if p is null or p not in ('owner','manager') then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
  if not coalesce(pilihan in ('Sesuai','Belum sesuai'),false) or
    (pilihan='Belum sesuai' and alasan is null) or length(alasan)>1000 then
    raise exception 'Periksa keputusan dan alasan verifikasi.';
  end if;
  select array_agg(distinct nilai::uuid) into ids from jsonb_array_elements_text(data->'ids') nilai;
  if coalesce(cardinality(ids),0)=0 then raise exception 'Pilih laporan.'; end if;
  perform 1 from hrd.kerusakan where id=any(ids) order by id for update;
  select b.bulan into bulan_final from hrd.kerusakan r join hrd.maintenance_bulan b
    on b.bulan=date_trunc('month',r.jatuh_tempo at time zone 'Asia/Jakarta')::date
    where r.id=any(ids) order by b.bulan limit 1;
  if found then raise exception 'Bulan % sudah dikunci.', to_char(bulan_final,'YYYY-MM'); end if;
  with ubah as (
    update hrd.kerusakan r set verifikasi=pilihan,alasan_verifikasi=alasan,diverifikasi=statement_timestamp(),
      revisi=revisi+1 where r.id=any(ids) and hrd.status_maintenance(r)='Perlu verifikasi'
    returning id
  )
  insert into hrd.kerusakan_riwayat(laporan,pelaku,aksi,catatan)
    select id,auth.uid(),pilihan,alasan from ubah;
  get diagnostics diproses=row_count;
  if diproses<>cardinality(ids) then raise exception 'Pilihan berisi laporan yang tidak perlu verifikasi.'; end if;
end $$;

create function public.hrd_final_maintenance(bulan date) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  hasil jsonb;
  dinilai integer;
  selesai integer;
  tunjangan bigint;
  aturan hrd.param_maintenance;
  skor numeric;
begin
  if public.peran_saya() is distinct from 'owner' then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
  if bulan is null or extract(day from bulan)<>1 or bulan>=date_trunc('month',statement_timestamp() at time zone 'Asia/Jakarta')::date then
    raise exception 'Pilih bulan yang sudah berakhir.';
  end if;
  perform pg_advisory_xact_lock(36200,bulan-date '2000-01-01');
  select b.ringkasan into hasil from hrd.maintenance_bulan b where b.bulan=$1;
  if found then return hasil; end if;
  -- Kunci baris sebelum mengambil snapshot, dengan urutan yang sama seperti verifikasi.
  perform 1 from hrd.kerusakan r where date_trunc('month',r.jatuh_tempo at time zone 'Asia/Jakarta')::date=$1 order by id for update;
  if exists(select from hrd.kerusakan r where
    date_trunc('month',r.jatuh_tempo at time zone 'Asia/Jakarta')::date=$1 and hrd.status_maintenance(r)='Perlu verifikasi') then
    raise exception 'Selesaikan verifikasi bulan ini terlebih dahulu.';
  end if;
  select * into strict aturan from hrd.param_maintenance;
  select count(*),count(*) filter(where hrd.status_maintenance(r) in ('Selesai','Terverifikasi')),
    coalesce(sum(r.nominal) filter(where hrd.status_maintenance(r) in ('Selesai','Terverifikasi') and r.selesai<=r.jatuh_tempo),0)
  into dinilai,selesai,tunjangan
  from hrd.kerusakan r where r.validasi='Valid' and r.nominal is not null and hrd.status_maintenance(r)<>'Dikecualikan'
    and date_trunc('month',r.jatuh_tempo at time zone 'Asia/Jakarta')::date=$1;
  skor := selesai::numeric/nullif(dinilai,0);
  hasil := jsonb_build_object('status','Final','dinilai',dinilai,'selesai',selesai,'menunggu',0,
    'skor',skor,'pokok',coalesce(round(skor*aturan.maks_pokok/aturan.pembulatan)*aturan.pembulatan,0),
    'tunjangan',tunjangan);
  insert into hrd.maintenance_bulan(bulan,ringkasan,pengunci) values($1,hasil,auth.uid());
  return hasil;
end $$;
revoke all on function public.hrd_final_maintenance(date) from public,anon,authenticated;
grant execute on function public.hrd_final_maintenance(date) to authenticated;

revoke all on function hrd.status_maintenance(hrd.kerusakan),hrd.boleh_baca_maintenance(hrd.kerusakan),
  hrd.tambah_foto_maintenance(uuid,text,jsonb,boolean) from public,anon,authenticated;
revoke all on function public.hrd_lapor_kerusakan(jsonb),public.hrd_daftar_maintenance(),
  public.hrd_detail_maintenance(uuid),public.hrd_ubah_maintenance(jsonb),public.hrd_verifikasi_maintenance(jsonb)
  from public,anon,authenticated;
grant execute on function public.hrd_lapor_kerusakan(jsonb),public.hrd_daftar_maintenance(),
  public.hrd_detail_maintenance(uuid),public.hrd_ubah_maintenance(jsonb),public.hrd_verifikasi_maintenance(jsonb)
  to authenticated;
