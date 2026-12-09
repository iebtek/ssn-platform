create table hrd.pengaturan_pengajuan (
  tunggal boolean primary key default true check (tunggal),
  kuota_sakit integer not null default 2 check (kuota_sakit >= 0),
  batas_sesudah integer not null default 1 check (batas_sesudah >= 0),
  batas_mendadak integer not null default 3 check (batas_mendadak >= 0),
  tenggat_banding timestamptz,
  nominal_kompensasi bigint not null default 40000 check (nominal_kompensasi > 0)
);
insert into hrd.pengaturan_pengajuan default values;

create table hrd.nomor_pengajuan (
  jenis text not null,
  hari date not null,
  urutan bigint not null,
  primary key (jenis,hari)
);

create table hrd.pengajuan (
  id uuid primary key default gen_random_uuid(),
  nomor text not null unique,
  jenis text not null check (jenis in ('izin','banding','kompensasi')),
  rincian text not null check (rincian in ('tidak_masuk','masuk_sebagian','lembur','lupa_absen','telat','tidak_hadir')),
  pengaju text not null references hrd.karyawan(id),
  outlet_id text not null references hrd.outlet(id),
  tanggal date not null,
  kelompok uuid not null,
  sebab text check (sebab in ('sakit','pribadi')),
  masuk time,
  pulang time,
  absen_kosong text check (absen_kosong in ('masuk','pulang','keduanya')),
  alasan text not null check (length(btrim(alasan)) between 1 and 500),
  status text not null default 'Menunggu HRD' check (status in ('Menunggu HRD','Disetujui','Ditolak','Ditransfer')),
  info text,
  dibuat timestamptz not null default statement_timestamp(),
  diperiksa timestamptz,
  pemeriksa uuid,
  catatan text
);
create index pengajuan_pengaju_tanggal on hrd.pengajuan(pengaju,tanggal);
create index pengajuan_jenis_status on hrd.pengajuan(jenis,status,dibuat desc);

create table hrd.pengajuan_kompensasi (
  id uuid primary key references hrd.pengajuan(id),
  absen text not null references hrd.karyawan(id),
  penerima text not null references hrd.karyawan(id),
  nominal bigint not null check (nominal > 0),
  bukti_tf text,
  ditransfer timestamptz,
  petugas uuid
);
create index pengajuan_kompensasi_absen on hrd.pengajuan_kompensasi(absen);

create table hrd.pengajuan_bukti (
  pengajuan_id uuid not null references hrd.pengajuan(id),
  berkas text not null,
  primary key(pengajuan_id,berkas)
);
create index pengajuan_bukti_berkas on hrd.pengajuan_bukti(berkas);

create table hrd.pengajuan_riwayat (
  id bigint generated always as identity primary key,
  pengajuan_id uuid not null references hrd.pengajuan(id),
  aksi text not null,
  pelaku uuid not null,
  waktu timestamptz not null default statement_timestamp()
);

alter table hrd.pengaturan_pengajuan enable row level security;
alter table hrd.nomor_pengajuan enable row level security;
alter table hrd.pengajuan enable row level security;
alter table hrd.pengajuan_kompensasi enable row level security;
alter table hrd.pengajuan_bukti enable row level security;
alter table hrd.pengajuan_riwayat enable row level security;
revoke all on hrd.pengaturan_pengajuan,hrd.nomor_pengajuan,hrd.pengajuan,hrd.pengajuan_kompensasi,
  hrd.pengajuan_bukti,hrd.pengajuan_riwayat from public,anon,authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('hrd-bukti-pengajuan','hrd-bukti-pengajuan',false,4194304,array['image/jpeg','image/png','image/webp']);

create function public.hrd_m2_boleh_foto(berkas text, unggah boolean) returns boolean
language sql stable security definer set search_path='' as $$
  select case split_part(berkas,'/',1)
    when 'ajuan' then case when unggah then public.peran_saya()='crew' and hrd.karyawan_komunikasi() is not null
      and split_part(berkas,'/',2)=auth.uid()::text
    else exists(select from hrd.pengajuan_bukti b join hrd.pengajuan a on a.id=b.pengajuan_id
      where b.berkas=hrd_m2_boleh_foto.berkas and (public.peran_saya() in ('owner','hrd') or
         (public.peran_saya()='crew' and a.pengaju=hrd.karyawan_komunikasi()))) end
    when 'transfer' then case when unggah then public.peran_saya()='finance' and split_part(berkas,'/',2)=auth.uid()::text
    else exists(select from hrd.pengajuan_kompensasi k join hrd.pengajuan a on a.id=k.id
      where k.bukti_tf=berkas and (public.peran_saya() in ('owner','hrd','finance') or
         (public.peran_saya()='crew' and a.pengaju=hrd.karyawan_komunikasi()))) end
    else false end
$$;
revoke all on function public.hrd_m2_boleh_foto(text,boolean) from public,anon;
grant execute on function public.hrd_m2_boleh_foto(text,boolean) to authenticated;
create policy hrd_unggah_bukti_pengajuan on storage.objects for insert to authenticated with check (
  bucket_id='hrd-bukti-pengajuan' and
  name ~ '^(ajuan|transfer)/[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp)$' and public.hrd_m2_boleh_foto(name,true)
);
create policy hrd_baca_bukti_pengajuan on storage.objects for select to authenticated using (
  bucket_id='hrd-bukti-pengajuan' and public.hrd_m2_boleh_foto(name,false)
);

create function hrd.m2_periksa_berkas(berkas text, jenis text) returns boolean
language sql stable set search_path='' as $$
  select berkas like jenis||'/'||auth.uid()::text||'/%' and exists (
    select from storage.objects where bucket_id='hrd-bukti-pengajuan' and name=berkas
  )
$$;

create function hrd.m2_kabar_hasil(pengajuan hrd.pengajuan, hasil text) returns integer
language sql set search_path='' as $$
  select hrd.buat_pemberitahuan('Hasil pengajuan', 'Pengajuan '||pengajuan.nomor||' '||lower(hasil)||'.',
    '/outlet/pengajuan-saya/', akun=>k.akun_id)
  from hrd.karyawan k where k.id=pengajuan.pengaju and k.akun_id is not null
$$;
revoke all on function hrd.m2_kabar_hasil(hrd.pengajuan,text) from public,anon,authenticated;

create function public.hrd_m2_konteks(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  k hrd.karyawan;
  hari_ini date := (statement_timestamp() at time zone 'Asia/Jakarta')::date;
begin
  select * into k from hrd.karyawan where id=hrd.karyawan_komunikasi();
  if k.id is null or public.peran_saya() is distinct from 'crew' then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  return (select to_jsonb(p)-'tunggal' from hrd.pengaturan_pengajuan p where p.tunggal) ||
    jsonb_build_object('nama', k.nama_lengkap, 'id', k.id, 'outlet_id', k.outlet_id, 'hari_ini',hari_ini,
      'jabatan', k.jabatan, 'sakit', coalesce((select jsonb_object_agg(bulan,jumlah) from (
        select to_char(tanggal,'YYYY-MM') bulan,count(*) jumlah from hrd.pengajuan a
        where a.pengaju=k.id and a.sebab='sakit' and a.status<>'Ditolak' group by 1
      ) ringkas),'{}'::jsonb), 'rekan', case when k.jabatan in ('SPV','Wakil SPV') then coalesce((
        select jsonb_agg(jsonb_build_object('id',r.id,'nama',r.nama_lengkap) order by r.nama_lengkap,r.id)
        from hrd.karyawan r where r.outlet_id=k.outlet_id and r.id<>k.id and r.tampil_di_web
        and (r.tanggal_keluar is null or r.tanggal_keluar>=hari_ini)
      ),'[]'::jsonb) else '[]'::jsonb end);
end $$;

create function public.hrd_m2_ajukan(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  k hrd.karyawan;
  pengaturan hrd.pengaturan_pengajuan;
  jenis_baru text := data->>'jenis';
  rincian_baru text := data->>'rincian';
  sebab_baru text := data->>'sebab';
  alasan_baru text := btrim(data->>'alasan');
  awal date := (data->>'tanggal')::date;
  akhir date := coalesce((data->>'sampai')::date,awal);
  masuk_baru time := nullif(data->>'masuk','')::time;
  pulang_baru time := nullif(data->>'pulang','')::time;
  absen_baru text := data->>'absen';
  absen_kosong_baru text := data->>'absen_kosong';
  foto text[];
  hari_ini date := (statement_timestamp() at time zone 'Asia/Jakarta')::date;
  tanggal_baru date;
  nomor_ganda text;
  kelompok_baru uuid := gen_random_uuid();
  id_baru uuid;
  nomor_baru text;
  nomor_pertama text;
  nomor_urut bigint;
  peran_tujuan public.peran;
  urutan_sakit integer;
  info_baru text;
  hasil jsonb := '[]';
begin
  if public.peran_saya() is distinct from 'crew' then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
  select * into k from hrd.karyawan where id=hrd.karyawan_komunikasi() for no key update;
  if k.id is null then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
  select * into strict pengaturan from hrd.pengaturan_pengajuan;
  if awal is null or awal not between date '0001-01-01' and date '9999-12-31' or akhir<awal
    or akhir>date '9999-12-31' or (jenis_baru is distinct from 'izin' and awal<>akhir) then
    raise exception 'Rentang tanggal pengajuan tidak valid.';
  end if;
  if akhir-awal>=31 then raise exception 'Rentang pengajuan maksimal 31 hari.'; end if;
  if jenis_baru not in ('izin','banding','kompensasi') or jenis_baru is null or
    coalesce(length(alasan_baru),0) not between 1 and (case when jenis_baru='izin' then 480 else 500 end) then
    raise exception 'Jenis dan alasan pengajuan wajib diisi dengan benar.';
  end if;
  select coalesce(array_agg(distinct value),'{}') into foto
    from jsonb_array_elements_text(coalesce(data->'bukti','[]')) f(value);
  if cardinality(foto)>3 or exists(select from unnest(foto) f where hrd.m2_periksa_berkas(f,'ajuan') is not true) then
    raise exception 'Bukti foto tidak valid. Unggah paling banyak 3 foto.';
  end if;
  if jenis_baru='izin' then
    if rincian_baru is null or rincian_baru not in ('tidak_masuk','masuk_sebagian','lembur') then
      raise exception 'Pilih jenis perizinan.';
    end if;
    if rincian_baru='tidak_masuk' then
      if sebab_baru is null or sebab_baru not in ('sakit','pribadi') then raise exception 'Pilih alasan tidak masuk.'; end if;
      if hari_ini-awal>pengaturan.batas_sesudah then raise exception 'Tanggal izin melewati batas kirim.'; end if;
    else
      sebab_baru:=null;
      if rincian_baru='masuk_sebagian' and (masuk_baru is null or pulang_baru is null or masuk_baru>=pulang_baru) then
        raise exception 'Jam pulang harus setelah jam masuk.';
      end if;
    end if;
  elsif jenis_baru='banding' then
    if rincian_baru is null or rincian_baru not in ('lupa_absen','telat') then raise exception 'Pilih jenis banding.'; end if;
    if rincian_baru='lupa_absen' and (absen_kosong_baru is null or absen_kosong_baru not in ('masuk','pulang','keduanya')) then
      raise exception 'Pilih jam absen yang kosong.';
    end if;
    if statement_timestamp()>pengaturan.tenggat_banding then info_baru:='Terlambat'; end if;
  else
    if not public.hrd_boleh_ajukan_kompensasi() or k.jabatan is null or k.jabatan not in ('SPV','Wakil SPV')
      or not k.tampil_di_web or k.tanggal_keluar<hari_ini then
      raise exception 'Kompensasi hanya untuk SPV atau Wakil SPV.';
    end if;
    if awal>hari_ini then raise exception 'Tanggal kompensasi tidak boleh di masa depan.'; end if;
    if not exists(select from hrd.karyawan r where r.id=absen_baru and r.id<>k.id and r.outlet_id=k.outlet_id
      and r.tampil_di_web and (r.tanggal_keluar is null or r.tanggal_keluar>=hari_ini)) then
      raise exception 'Pilih karyawan lain dari outlet yang sama.';
    end if;
    perform pg_advisory_xact_lock(hashtextextended('m2-kompensasi/'||absen_baru||'/'||awal,0));
    select a.nomor into nomor_ganda from hrd.pengajuan_kompensasi c join hrd.pengajuan a on a.id=c.id
      where c.absen=absen_baru and a.tanggal=awal and a.status<>'Ditolak';
    if found then raise exception 'Kompensasi sudah pernah diajukan (%).',nomor_ganda; end if;
    rincian_baru:='tidak_hadir';
  end if;
  tanggal_baru:=awal;
  while tanggal_baru<=akhir loop
    if jenis_baru='izin' and sebab_baru='sakit' then
      select count(*)+1 into urutan_sakit from hrd.pengajuan a where a.pengaju=k.id and a.sebab='sakit'
        and a.status<>'Ditolak' and a.tanggal>=date_trunc('month',tanggal_baru)::date
        and a.tanggal<(date_trunc('month',tanggal_baru)+interval '1 month')::date;
      if urutan_sakit>pengaturan.kuota_sakit and cardinality(foto)=0 then
        raise exception 'Bukti sakit wajib setelah kuota tanpa bukti habis.';
      end if;
      info_baru:='Sakit ke-'||urutan_sakit||' bulan ini';
    elsif jenis_baru='izin' and sebab_baru='pribadi' then
      info_baru:=case when tanggal_baru-hari_ini<pengaturan.batas_mendadak then 'Mendadak · ' else '' end ||
        case when tanggal_baru>=hari_ini then 'H-'||(tanggal_baru-hari_ini) else 'H+'||(hari_ini-tanggal_baru) end;
    end if;
    insert into hrd.nomor_pengajuan as n(jenis,hari,urutan) values(jenis_baru,hari_ini,1)
      on conflict(jenis,hari) do update set urutan=n.urutan+1 returning urutan into nomor_urut;
    nomor_baru:=(case jenis_baru when 'izin' then 'IZ' when 'banding' then 'BD' else 'KP' end)
      ||'-'||to_char(hari_ini,'YYYYMMDD')||'-'||lpad(nomor_urut::text,greatest(3,length(nomor_urut::text)),'0');
    nomor_pertama:=coalesce(nomor_pertama,nomor_baru);
    insert into hrd.pengajuan(nomor,jenis,rincian,pengaju,outlet_id,tanggal,kelompok,sebab,masuk,pulang,absen_kosong,alasan,info)
      values(nomor_baru,jenis_baru,rincian_baru,k.id,k.outlet_id,tanggal_baru,kelompok_baru,
        case when jenis_baru='izin' then sebab_baru end,
        case when jenis_baru='izin' and rincian_baru='masuk_sebagian' then masuk_baru end,
        case when jenis_baru='izin' and rincian_baru='masuk_sebagian' then pulang_baru end,
        case when jenis_baru='banding' and rincian_baru='lupa_absen' then absen_kosong_baru end,alasan_baru,info_baru)
      returning id into id_baru;
    insert into hrd.pengajuan_bukti select id_baru,f from unnest(foto) f;
    insert into hrd.pengajuan_riwayat(pengajuan_id,aksi,pelaku) values(id_baru,'Diajukan',auth.uid());
    if jenis_baru='kompensasi' then
      insert into hrd.pengajuan_kompensasi(id,absen,penerima,nominal) values(id_baru,absen_baru,k.id,pengaturan.nominal_kompensasi);
    end if;
    hasil:=hasil||jsonb_build_object('id',id_baru,'nomor',nomor_baru);
    tanggal_baru:=tanggal_baru+1;
  end loop;
  foreach peran_tujuan in array array['owner','manager','hrd']::public.peran[] loop
    perform hrd.buat_pemberitahuan('Pengajuan baru','Pengajuan '||nomor_pertama||' menunggu verifikasi.',
      '/head-office/verifikasi-pengajuan/',peran=>peran_tujuan);
  end loop;
  return hasil;
end $$;

create function public.hrd_m2_daftar(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  peran text := public.peran_saya();
  pengaju_sendiri text;
  lingkup_finance boolean := coalesce(data->>'lingkup'='finance',false);
begin
  if peran='crew' then pengaju_sendiri:=hrd.karyawan_komunikasi(); end if;
  if peran is null or peran not in ('crew','owner','manager','hrd','finance') or (peran='crew' and pengaju_sendiri is null) then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  if lingkup_finance and peran not in ('owner','manager','finance') then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  return coalesce((
    select jsonb_agg((to_jsonb(a)-'pemeriksa'-'kelompok') || jsonb_build_object(
      'nama',k.nama_lengkap,'outlet',o.nama,'nominal',c.nominal,'nama_absen',absen.nama_lengkap,
      'nama_penerima',penerima.nama_lengkap,'ditransfer',c.ditransfer,'cek_sistem','Menunggu data absen',
      'bukti_tf',case when public.hrd_m2_boleh_foto(c.bukti_tf,false) then c.bukti_tf end,
      'bukti', case when peran in ('owner','hrd','crew') then coalesce((
        select jsonb_agg(b.berkas order by b.berkas) from hrd.pengajuan_bukti b where b.pengajuan_id=a.id
      ),'[]'::jsonb) else '[]'::jsonb end
    ) order by a.dibuat desc,a.nomor desc)
    from hrd.pengajuan a join hrd.karyawan k on k.id=a.pengaju join hrd.outlet o on o.id=a.outlet_id
    left join hrd.pengajuan_kompensasi c on c.id=a.id
    left join hrd.karyawan absen on absen.id=c.absen
    left join hrd.karyawan penerima on penerima.id=c.penerima
    where (peran<>'crew' or a.pengaju=pengaju_sendiri) and (not lingkup_finance and peran<>'finance' or
      (a.jenis='kompensasi' and a.status in ('Disetujui','Ditransfer')))
    and (data->>'id' is null or a.id=(data->>'id')::uuid)
  ),'[]'::jsonb);
end $$;

create function public.hrd_m2_putuskan(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  status_baru text := data->>'putusan';
  catatan_baru text := nullif(btrim(data->>'catatan'),'');
  penerima_baru text := nullif(data->>'penerima','');
  a hrd.pengajuan;
  absen_id text;
begin
  perform hrd.periksa(array['owner','manager','hrd']::public.peran[]);
  if status_baru not in ('Disetujui','Ditolak') or status_baru is null or
    (status_baru='Ditolak' and catatan_baru is null) or length(catatan_baru)>500 then
    raise exception 'Isi putusan dan catatan yang valid. Catatan wajib saat menolak.';
  end if;
  select * into a from hrd.pengajuan where id=(data->>'id')::uuid for update;
  if a.id is null or a.status<>'Menunggu HRD' then raise exception 'Pengajuan sudah diputuskan atau tidak tersedia.'; end if;
  if penerima_baru is not null then
    select absen into absen_id from hrd.pengajuan_kompensasi where id=a.id;
    if status_baru<>'Disetujui' or a.jenis<>'kompensasi' or public.peran_saya() not in ('owner','hrd') or
      not exists(select from hrd.karyawan r where r.id=penerima_baru and r.outlet_id=a.outlet_id
        and r.id<>absen_id and r.tampil_di_web and
        (r.tanggal_keluar is null or r.tanggal_keluar>=(statement_timestamp() at time zone 'Asia/Jakarta')::date)) then
      raise exception 'Penerima kompensasi tidak valid.';
    end if;
    update hrd.pengajuan_kompensasi set penerima=penerima_baru where id=a.id;
  end if;
  update hrd.pengajuan set status=status_baru,catatan=catatan_baru,pemeriksa=auth.uid(),diperiksa=statement_timestamp() where id=a.id;
  insert into hrd.pengajuan_riwayat(pengajuan_id,aksi,pelaku) values(a.id,status_baru,auth.uid());
  perform hrd.m2_kabar_hasil(a,status_baru);
end $$;

create function public.hrd_m2_penerima(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform hrd.periksa(array['owner','hrd']::public.peran[]);
  return coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'nama',r.nama_lengkap) order by r.nama_lengkap,r.id)
    from hrd.pengajuan a join hrd.pengajuan_kompensasi c on c.id=a.id join hrd.karyawan r on r.outlet_id=a.outlet_id
    where a.id=(data->>'id')::uuid and a.status='Menunggu HRD' and r.id<>c.absen and r.tampil_di_web
    and (r.tanggal_keluar is null or r.tanggal_keluar>=(statement_timestamp() at time zone 'Asia/Jakarta')::date)), '[]'::jsonb);
end $$;

create function public.hrd_m2_transfer(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  a hrd.pengajuan;
  bukti text := data->>'bukti';
begin
  perform hrd.periksa(array['finance']::public.peran[]);
  select * into a from hrd.pengajuan where id=(data->>'id')::uuid for update;
  if a.id is null or a.jenis<>'kompensasi' or a.status<>'Disetujui' then
    raise exception 'Transfer hanya untuk kompensasi yang sudah disetujui.';
  end if;
  if hrd.m2_periksa_berkas(bukti,'transfer') is not true then raise exception 'Unggah bukti transfer.'; end if;
  update hrd.pengajuan_kompensasi set bukti_tf=bukti,ditransfer=statement_timestamp(),petugas=auth.uid() where id=a.id;
  update hrd.pengajuan set status='Ditransfer' where id=a.id;
  insert into hrd.pengajuan_riwayat(pengajuan_id,aksi,pelaku) values(a.id,'Ditransfer',auth.uid());
  perform hrd.m2_kabar_hasil(a,'Ditransfer');
end $$;

revoke all on function hrd.m2_periksa_berkas(text,text) from public,anon,authenticated;
revoke all on function public.hrd_m2_konteks(jsonb),public.hrd_m2_ajukan(jsonb),public.hrd_m2_daftar(jsonb),
  public.hrd_m2_putuskan(jsonb),public.hrd_m2_penerima(jsonb),public.hrd_m2_transfer(jsonb) from public,anon;
grant execute on function public.hrd_m2_konteks(jsonb),public.hrd_m2_ajukan(jsonb),public.hrd_m2_daftar(jsonb),
  public.hrd_m2_putuskan(jsonb),public.hrd_m2_penerima(jsonb),public.hrd_m2_transfer(jsonb) to authenticated;
