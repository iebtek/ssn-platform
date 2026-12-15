-- P97: akses pribadi Crew bagi karyawan tertaut. RPC Freelance tetap memakai pelaku_absen.
create function hrd.p97_pelaku_absen() returns hrd.karyawan
language plpgsql stable set search_path='' as $$
declare karyawan hrd.karyawan;
begin
  if public.peran_saya() in ('crew','owner','manager','hrd') then
    select k.* into karyawan from hrd.karyawan k join hrd.outlet o on o.id=k.outlet_id and o.aktif
    where k.id=hrd.karyawan_komunikasi() and k.outlet_id<>'HO';
  end if;
  if karyawan.id is null then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  return karyawan;
end $$;
revoke all on function hrd.p97_pelaku_absen() from public,anon,authenticated;

alter policy ck_nota_foto_absensi_unggah on storage.objects with check (
  bucket_id='hrd-absensi' and public.peran_saya() in ('crew','owner','manager','hrd') and public.hrd_team_outlet()
  and (storage.foldername(name))[1]=auth.uid()::text and name~'^[0-9a-f-]{36}/[0-9a-f-]{36}\.jpg$'
);

create or replace function public.hrd_absen_hari() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  pelaku hrd.karyawan := hrd.p97_pelaku_absen();
  sekarang timestamptz := statement_timestamp();
  hari date := (sekarang at time zone 'Asia/Jakarta')::date;
begin
  return jsonb_build_object(
    'sekarang',sekarang,'tanggal',hari,'id',pelaku.id,
    'nama',pelaku.nama_lengkap,'outlet_id',pelaku.outlet_id,
    'outlet',(select nama from hrd.outlet where id=pelaku.outlet_id),
    'jam_kerja',public.hrd_jam_kerja_efektif(pelaku.outlet_id,hari),
    'titik',(select jsonb_build_object('lintang',t.lintang,'bujur',t.bujur,'radius_meter',t.radius_meter)
      from hrd.titik_logistik t where t.outlet_id=pelaku.outlet_id),
    'pengumuman',hrd.pengumuman_tahan_pulang(pelaku.id),
    'masuk',(select a.waktu from hrd.absen_kejadian a where a.subjek_id=pelaku.id and a.tanggal=hari and a.jenis='masuk'),
    'pulang',(select a.waktu from hrd.absen_kejadian a where a.subjek_id=pelaku.id and a.tanggal=hari and a.jenis='pulang'),
    'teman',coalesce((select jsonb_agg(jsonb_build_object('id',k.id,'nama',k.nama_lengkap,'jabatan',k.jabatan,
      'jenis',case when m.id is null then 'masuk' else 'pulang' end) order by k.nama_lengkap,k.id)
      from hrd.karyawan k
      left join hrd.absen_kejadian m on m.subjek_id=k.id and m.tanggal=hari and m.jenis='masuk'
      where public.peran_saya()='crew' and k.outlet_id=pelaku.outlet_id and k.id<>pelaku.id and k.tampil_di_web
        and (k.tanggal_keluar is null or k.tanggal_keluar>=hari) and not exists
        (select from hrd.absen_kejadian p where p.subjek_id=k.id and p.tanggal=hari and p.jenis='pulang')), '[]'::jsonb));
end $$;

create or replace function hrd.p54_catat_absen_p46(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  pelaku hrd.karyawan := hrd.p97_pelaku_absen();
  subjek hrd.karyawan;
  id_baru uuid := (data->>'id')::uuid;
  jenis_baru text := data->>'jenis';
  subjek_baru text := data->>'subjek_id';
  sekarang timestamptz := statement_timestamp();
  offline_baru boolean := coalesce((data->>'offline')::boolean,false);
  jam_hp timestamptz;
  waktu_baru timestamptz;
  hari date;
  jadwal hrd.jam_kerja_outlet;
  titik hrd.titik_logistik;
  lokasi_baru text;
  lintang_baru double precision := (data->>'lintang')::double precision;
  bujur_baru double precision := (data->>'bujur')::double precision;
  akurasi_baru double precision := (data->>'akurasi')::double precision;
  jarak double precision;
  wakil boolean;
  cepat boolean := false;
  alasan_lokasi_baru text := btrim(coalesce(data->>'alasan_lokasi',''));
  alasan_wakil_baru text := btrim(coalesce(data->>'alasan_wakil',''));
  sebab_cepat_baru text := data->>'sebab_cepat';
  alasan_cepat_baru text := btrim(coalesce(data->>'alasan_cepat',''));
  foto_baru text := auth.uid()::text||'/'||id_baru::text||'.jpg';
  hasil hrd.absen_kejadian;
  masuk timestamptz;
begin
  if id_baru is null or subjek_baru is null or jenis_baru is null or jenis_baru not in ('masuk','pulang') then
    raise exception 'Jenis dan subjek absen belum valid.';
  end if;

  -- ID kiriman dan subjek dikunci terpisah, dalam urutan yang sama untuk semua kiriman.
  perform pg_advisory_xact_lock(4601,hashtext(id_baru::text));
  select * into hasil from hrd.absen_kejadian a where a.id=id_baru;
  if found then
    if hasil.akun_pelaku is distinct from auth.uid() or hasil.subjek_id<>subjek_baru or hasil.jenis<>jenis_baru then
      raise exception using errcode='42501',message='AKSES_DITOLAK';
    end if;
    return hrd.hasil_absen(hasil);
  end if;

  if offline_baru then
    jam_hp := (data->>'waktu_hp')::timestamptz;
    if jam_hp is null or not isfinite(jam_hp) or jam_hp<=timestamptz '1970-01-01 00:00:00+00' then
      raise exception 'Jam absen offline tidak valid.';
    end if;
    if jam_hp < sekarang-interval '72 hours' then
      raise exception 'Absen offline sudah lewat 3 hari. Hubungi HRD untuk mengisi manual.';
    end if;
  end if;
  waktu_baru := case when offline_baru then least(jam_hp,sekarang) else sekarang end;
  hari := (waktu_baru at time zone 'Asia/Jakarta')::date;
  perform pg_advisory_xact_lock(4602,hashtext(subjek_baru));
  select * into subjek from hrd.karyawan k where k.id=subjek_baru and k.outlet_id=pelaku.outlet_id
    and k.tampil_di_web and (k.tanggal_keluar is null or k.tanggal_keluar>=hari);
  if not found then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
  wakil := pelaku.id<>subjek.id;
  if exists(select from hrd.absen_kejadian a where a.subjek_id=subjek.id and a.tanggal=hari and a.jenis=jenis_baru) then
    raise exception 'Absen ini sudah tercatat hari itu.';
  end if;
  if jenis_baru='pulang' then
    select a.waktu into masuk from hrd.absen_kejadian a where a.subjek_id=subjek.id and a.tanggal=hari
      and a.jenis='masuk' and a.outlet_id=pelaku.outlet_id;
    if masuk is null then raise exception 'Belum ada absen masuk pada tanggal dan Outlet ini.'; end if;
    if masuk>waktu_baru then raise exception 'Jam pulang lebih awal dari jam masuk. Hubungi HRD.'; end if;
    if hrd.pengumuman_tahan_pulang(pelaku.id)>0 then
      raise exception using errcode='P4601',message='Konfirmasi pengumuman wajib sebelum absen pulang.';
    end if;
  end if;
  jadwal := hrd.jam_kerja_efektif(pelaku.outlet_id,hari);
  if jadwal.outlet_id is null then raise exception 'Jam kerja Outlet belum tersedia. Hubungi HRD.'; end if;

  if (lintang_baru is null)<>(bujur_baru is null) or lintang_baru not between -90 and 90 or bujur_baru not between -180 and 180
    or (akurasi_baru is not null and not (akurasi_baru>=0 and akurasi_baru<'Infinity'::double precision)) then
    raise exception 'Koordinat GPS belum valid.';
  end if;
  select * into titik from hrd.titik_logistik t where t.outlet_id=pelaku.outlet_id;
  if not found then lokasi_baru:='titik_belum_ada';
  elsif lintang_baru is null then lokasi_baru:='gps_gagal';
  else
    jarak:=12742000*asin(sqrt(least(1,power(sin(radians(lintang_baru-titik.lintang)/2),2) +
      cos(radians(lintang_baru))*cos(radians(titik.lintang))*power(sin(radians(bujur_baru-titik.bujur)/2),2))));
    lokasi_baru:=case when jarak>titik.radius_meter+0.0000001 then 'luar_radius' else 'dalam_radius' end;
  end if;
  if lokasi_baru<>'dalam_radius' and alasan_lokasi_baru='' then
    raise exception using errcode='P4602',message='Isi alasan lokasi.';
  end if;
  if wakil and alasan_wakil_baru='' then raise exception 'Isi alasan absenkan teman.'; end if;
  cepat := jenis_baru='pulang' and
    date_trunc('minute',waktu_baru at time zone 'Asia/Jakarta')::time <
      jadwal.jam_pulang-make_interval(mins=>least(jadwal.batas_pulang_cepat_menit,extract(epoch from jadwal.jam_pulang)::integer/60));
  if cepat and (sebab_cepat_baru is null or sebab_cepat_baru not in ('Sakit','Izin') or
    (sebab_cepat_baru='Izin' and length(alasan_cepat_baru)<3)) then
    raise exception using errcode='P4603',message='Pilih Sakit atau Izin. Untuk Izin, isi alasan minimal 3 karakter.';
  end if;
  if greatest(length(alasan_lokasi_baru),length(alasan_wakil_baru),length(alasan_cepat_baru))>500 then
    raise exception 'Alasan maksimal 500 karakter.';
  end if;
  if not exists(select from storage.objects o where o.bucket_id='hrd-absensi' and o.name=foto_baru) then
    raise exception 'Selfie wajib diunggah.';
  end if;
  insert into hrd.absen_kejadian(id,jenis,pelaku_id,akun_pelaku,subjek_id,outlet_id,tanggal,waktu,diterima_pada,
    waktu_hp,offline,lintang,bujur,akurasi,jarak_meter,radius_meter,lokasi,alasan_lokasi,alasan_wakil,sebab_cepat,alasan_cepat,foto,perlu_dicek)
  values (id_baru,jenis_baru,pelaku.id,auth.uid(),subjek.id,pelaku.outlet_id,hari,waktu_baru,sekarang,jam_hp,offline_baru,
    lintang_baru,bujur_baru,akurasi_baru,jarak,titik.radius_meter,lokasi_baru,
    case when lokasi_baru<>'dalam_radius' then alasan_lokasi_baru end,case when wakil then alasan_wakil_baru end,
    case when cepat then sebab_cepat_baru end,case when cepat and sebab_cepat_baru='Izin' then alasan_cepat_baru end,
    foto_baru,offline_baru or wakil or lokasi_baru<>'dalam_radius' or cepat)
  returning * into hasil;
  return hrd.hasil_absen(hasil);
end $$;

create or replace function public.hrd_catat_absen(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  pelaku hrd.karyawan := hrd.p97_pelaku_absen();
  waktu timestamptz := statement_timestamp();
begin
  if public.peran_saya()<>'crew' and (data->>'subjek_id') is distinct from pelaku.id then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  if exists (select from hrd.absen_kejadian where id=(data->>'id')::uuid) then
    return hrd.p54_catat_absen_p46(data);
  end if;
  if coalesce((data->>'offline')::boolean,false) then
    waktu:=least((data->>'waktu_hp')::timestamptz,waktu);
  end if;
  -- Jangan ambil kunci untuk waktu offline yang pasti ditolak oleh P46.
  if waktu>=statement_timestamp()-interval '72 hours' then
    perform hrd.p48_kunci_periode((waktu at time zone 'Asia/Jakarta')::date);
  end if;
  return hrd.p54_catat_absen_p46(data);
end $$;

create or replace function public.hrd_riwayat_absen(bulan text default null) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  k hrd.karyawan := hrd.p97_pelaku_absen();
  sekarang timestamptz := statement_timestamp();
  hari date := (sekarang at time zone 'Asia/Jakarta')::date;
  kini date := date_trunc('month',hari::timestamp)::date;
  lalu date := (kini-interval '1 month')::date;
  awal date;
begin
  if bulan is not null and bulan not in (to_char(kini,'YYYY-MM'),to_char(lalu,'YYYY-MM')) then
    raise exception 'Pilih bulan berjalan atau bulan sebelumnya.';
  end if;
  awal:=case when bulan=to_char(lalu,'YYYY-MM') then lalu else kini end;
  return jsonb_build_object('bulan',to_char(awal,'YYYY-MM'),'hari_ini',hari,
    'pilihan_bulan',jsonb_build_array(to_char(kini,'YYYY-MM'),to_char(lalu,'YYYY-MM')),
    'baris',coalesce((select jsonb_agg(hrd.riwayat_absen_hari(k.id,k.outlet_id,d::date,sekarang) order by d desc)
      from generate_series(awal::timestamp,least(hari,(awal+interval '1 month - 1 day')::date)::timestamp,interval '1 day') d
      where (k.tanggal_tercatat is null or k.tanggal_tercatat<=d::date)
        and (k.tanggal_keluar is null or k.tanggal_keluar>=d::date)), '[]'::jsonb));
end $$;

create or replace function public.hrd_jadwal_crew(p_outlet text default null) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  karyawan hrd.karyawan := hrd.p97_pelaku_absen();
  hari date := hrd.hari_pengaturan_jadwal();
  jadwal jsonb;
begin
  with hak as (
    select o.id, o.nama, hrd.jadwal_versi_pada(o.id,hari) as versi
    from hrd.outlet o
    where o.aktif and o.id<>'HO' and (p_outlet is null or o.id=p_outlet)
  ), boleh as (
    select h.* from hak h
    where h.id=karyawan.outlet_id or exists (
      select from hrd.jadwal_outlet_anggota a
      where a.versi_id=h.versi and a.karyawan_id=karyawan.id
        and hrd.jadwal_karyawan_aktif(karyawan,hari)
    )
  )
  select jsonb_agg(jsonb_build_object(
    'outlet_id',b.id,
    'outlet',b.nama,
    'berlaku_mulai',(select v.berlaku_mulai from hrd.jadwal_outlet_versi v where v.id=b.versi),
    'jam',hrd.jadwal_jam(b.id,hari),
    'anggota',(select coalesce(jsonb_agg(jsonb_build_object(
      'id',a.posisi,'nama',a.nama,'jabatan',a.jabatan,'pola',a.pola
    ) order by a.posisi),'[]'::jsonb)
      from hrd.jadwal_outlet_anggota a
      join hrd.karyawan anggota on anggota.id=a.karyawan_id
      where a.versi_id=b.versi and hrd.jadwal_karyawan_aktif(anggota,hari)
        and (public.peran_saya()='crew' or a.karyawan_id=karyawan.id))
  ) order by (b.id<>karyawan.outlet_id),b.id) into jadwal from boleh b;

  if jadwal is null then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  if p_outlet is not null then return jadwal->0; end if;
  return (jadwal->0) || jsonb_build_object('outlet_lain',jadwal - 0);
end $$;

create or replace function public.hrd_m2_boleh_foto(berkas text, unggah boolean) returns boolean
language sql stable security definer set search_path='' as $$
  select case split_part(berkas,'/',1)
    when 'ajuan' then case when unggah then public.peran_saya() in ('crew','owner','manager','hrd') and hrd.karyawan_komunikasi() is not null
      and split_part(berkas,'/',2)=auth.uid()::text
    else exists(select from hrd.pengajuan_bukti b join hrd.pengajuan a on a.id=b.pengajuan_id
      where b.berkas=hrd_m2_boleh_foto.berkas and (public.peran_saya() in ('owner','hrd') or
         (public.peran_saya() in ('crew','manager') and a.pengaju=hrd.karyawan_komunikasi()))) end
    when 'transfer' then case when unggah then public.peran_saya()='finance' and split_part(berkas,'/',2)=auth.uid()::text
    else exists(select from hrd.pengajuan_kompensasi k join hrd.pengajuan a on a.id=k.id
      where k.bukti_tf=berkas and (public.peran_saya() in ('owner','hrd','finance') or
         (public.peran_saya()='crew' and a.pengaju=hrd.karyawan_komunikasi()))) end
    else false end
$$;

create or replace function public.hrd_m2_konteks(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  k hrd.karyawan;
  input_tanggal_banding text := data->>'tanggal_banding';
  tanggal_banding date;
  hari_ini date := (statement_timestamp() at time zone 'Asia/Jakarta')::date;
begin
  select * into k from hrd.karyawan where id=hrd.karyawan_komunikasi();
  if k.id is null or not coalesce(public.peran_saya() in ('crew','owner','manager','hrd'),false) then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  if input_tanggal_banding is not null then
    if input_tanggal_banding !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
      or not pg_input_is_valid(input_tanggal_banding,'date') then
      raise exception 'Tanggal Banding tidak valid.';
    end if;
    tanggal_banding:=input_tanggal_banding::date;
  end if;
  return (select to_jsonb(p)-array['tunggal','tenggat_banding'] from hrd.pengaturan_pengajuan p where p.tunggal) ||
    jsonb_build_object('nama', k.nama_lengkap, 'id', k.id, 'outlet_id', k.outlet_id, 'hari_ini',hari_ini,
      'jabatan', k.jabatan, 'sakit', coalesce((select jsonb_object_agg(bulan,jumlah) from (
        select to_char(tanggal,'YYYY-MM') bulan,count(*) jumlah from hrd.pengajuan a
        where a.pengaju=k.id and a.sebab='sakit' and a.status<>'Ditolak' group by 1
      ) ringkas),'{}'::jsonb), 'rekan', case when public.peran_saya()='crew' and k.jabatan in ('SPV','Wakil SPV') then coalesce((
        select jsonb_agg(jsonb_build_object('id',r.id,'nama',r.nama_lengkap) order by r.nama_lengkap,r.id)
        from hrd.karyawan r where r.outlet_id=k.outlet_id and r.id<>k.id and r.tampil_di_web
        and (r.tanggal_keluar is null or r.tanggal_keluar>=hari_ini)
      ),'[]'::jsonb) else '[]'::jsonb end)
    || case when tanggal_banding is null then '{}'::jsonb else jsonb_build_object('banding',
      hrd.riwayat_absen_hari(k.id,k.outlet_id,tanggal_banding,statement_timestamp())
      -array['outlet_id','masuk','pulang','sebab_cepat','jadwal','ditolak_pada','perlu_dicek','atribut','jam','izin_hari','izin_sebagian','lembur'])
    end;
end $$;

create or replace function hrd.p54_ajukan_m2(data jsonb) returns jsonb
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
  hari_banding jsonb;
  tf2_baru boolean := false;
  penolakan_baru timestamptz;
  id_pertama uuid;
  hasil jsonb := '[]';
begin
  if not coalesce(public.peran_saya() in ('crew','owner','manager','hrd'),false)
    or (public.peran_saya()<>'crew' and jenis_baru is distinct from 'izin' and jenis_baru is distinct from 'banding') then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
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
    if (data ? 'subjek_id' and data->>'subjek_id' is distinct from k.id) then
      raise exception using errcode='42501',message='AKSES_DITOLAK';
    end if;
    if awal>hari_ini or awal<k.tanggal_tercatat or awal>k.tanggal_keluar then
      raise exception 'Tanggal Banding di luar masa kerja.';
    end if;
    hari_banding:=hrd.riwayat_absen_hari(k.id,k.outlet_id,awal,statement_timestamp());
    case hari_banding->>'fase_banding'
      when 'periode_tutup' then raise exception 'Periode gaji sudah ditutup.';
      when 'lewat' then raise exception 'Batas banding % sudah lewat (% WIB).',to_char(awal,'MM/YYYY'),
        to_char((hari_banding->>'batas_banding')::timestamptz at time zone 'Asia/Jakarta','DD/MM/YYYY HH24:MI');
      when 'tf2' then tf2_baru:=true;
      when 'normal' then null;
      else raise exception 'Tanggal Banding tidak tersedia.';
    end case;
    if rincian_baru is null or rincian_baru not in ('lupa_absen','telat','penolakan_absen') then
      raise exception 'Pilih jenis banding.';
    end if;
    if rincian_baru='penolakan_absen' then
      penolakan_baru:=(hari_banding->>'ditolak_pada')::timestamptz;
      if penolakan_baru is null then raise exception 'Belum ada penolakan absensi pada tanggal ini.'; end if;
    elsif tf2_baru then
      raise exception 'Setelah batas banding, hanya penolakan absensi ini yang bisa dibanding.';
    elsif rincian_baru='lupa_absen' then
      if hari_banding->>'bagian_kosong' is null
        or absen_kosong_baru is distinct from hari_banding->>'bagian_kosong' then
        raise exception 'Jam absen kosong tidak sesuai dengan catatan tanggal ini.';
      end if;
      if absen_kosong_baru='pulang' and awal>=hari_ini then
        raise exception 'Banding Pulang kosong baru bisa diajukan setelah tanggal absen.';
      end if;
    elsif (hari_banding->>'bisa_banding_telat')::boolean is not true then
      raise exception 'Tidak ada keterlambatan yang bisa dibanding pada tanggal ini.';
    end if;
    -- Karyawan sudah dikunci di awal, jadi dua kiriman dari akun yang sama diperiksa bergiliran.
    if exists(select from hrd.pengajuan a where a.pengaju=k.id and a.tanggal=awal and a.jenis='banding'
      and a.status in ('Menunggu HRD','Disetujui') and a.rincian=rincian_baru
      and (rincian_baru<>'penolakan_absen' or a.banding_ditolak_pada=penolakan_baru)) then
      raise exception 'Banding untuk catatan ini sudah diajukan.';
    end if;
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
    insert into hrd.pengajuan(nomor,jenis,rincian,pengaju,outlet_id,tanggal,kelompok,sebab,masuk,pulang,absen_kosong,alasan,info,banding_ditolak_pada,banding_tf2)
      values(nomor_baru,jenis_baru,rincian_baru,k.id,k.outlet_id,tanggal_baru,kelompok_baru,
        case when jenis_baru='izin' then sebab_baru end,
        case when jenis_baru='izin' and rincian_baru='masuk_sebagian' then masuk_baru end,
        case when jenis_baru='izin' and rincian_baru='masuk_sebagian' then pulang_baru end,
        case when jenis_baru='banding' and rincian_baru='lupa_absen' then absen_kosong_baru end,alasan_baru,info_baru,penolakan_baru,tf2_baru)
      returning id into id_baru;
    id_pertama:=coalesce(id_pertama,id_baru);
    insert into hrd.pengajuan_bukti select id_baru,f from unnest(foto) f;
    insert into hrd.pengajuan_riwayat(pengajuan_id,aksi,pelaku) values(id_baru,'Diajukan',auth.uid());
    if jenis_baru='kompensasi' then
      insert into hrd.pengajuan_kompensasi(id,absen,penerima,nominal) values(id_baru,absen_baru,k.id,pengaturan.nominal_kompensasi);
    end if;
    hasil:=hasil||jsonb_build_object('id',id_baru,'nomor',nomor_baru);
    tanggal_baru:=tanggal_baru+1;
  end loop;
  foreach peran_tujuan in array array['owner','manager','hrd']::public.peran[] loop
    perform hrd.m2_kabar_baru(id_pertama,nomor_pertama,jenis_baru,peran_tujuan);
  end loop;
  return hasil;
end $$;

create or replace function public.hrd_m2_ajukan(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  awal date;
  akhir date;
  bulan date;
begin
  perform hrd.periksa(array['crew','owner','manager','hrd']::public.peran[]);
  if hrd.karyawan_komunikasi() is null then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
  awal:=(data->>'tanggal')::date;
  akhir:=coalesce((data->>'sampai')::date,awal);
  if awal between date '0001-01-01' and date '9999-12-31' and akhir between awal and date '9999-12-31'
    and akhir-awal<31 then
    for bulan in
      select g::date from generate_series(hrd.p54_bulan(awal)::timestamp,hrd.p54_bulan(akhir)::timestamp,interval '1 month') g
      order by g
    loop
      perform hrd.p48_kunci_periode(bulan);
    end loop;
  end if;
  return hrd.p54_ajukan_m2(data);
end $$;

create or replace function public.hrd_m2_daftar(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  peran text := public.peran_saya();
  pengaju_sendiri text;
  lingkup_sendiri boolean := coalesce(data->>'lingkup'='sendiri',false);
  lingkup_finance boolean := coalesce(data->>'lingkup'='finance',false);
begin
  if peran='crew' or lingkup_sendiri then pengaju_sendiri:=hrd.karyawan_komunikasi(); end if;
  if peran is null or peran not in ('crew','owner','manager','hrd','finance') or ((peran='crew' or lingkup_sendiri) and pengaju_sendiri is null) then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  if lingkup_sendiri and peran='finance' then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
  if lingkup_finance and peran not in ('owner','manager','finance') then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  return coalesce((
    select jsonb_agg((to_jsonb(a)-'pemeriksa'-'kelompok') || jsonb_build_object(
      'info',case when a.jenis='banding' and a.info='Terlambat' then null else a.info end,
      'nama',k.nama_lengkap,'outlet',o.nama,'nominal',c.nominal,'nama_absen',absen.nama_lengkap,
      'nama_penerima',penerima.nama_lengkap,'ditransfer',c.ditransfer,'cek_sistem','Menunggu data absen',
      'bukti_tf',case when public.hrd_m2_boleh_foto(c.bukti_tf,false) then c.bukti_tf end,
      'bukti', case when peran in ('owner','hrd','crew') or lingkup_sendiri then coalesce((
        select jsonb_agg(b.berkas order by b.berkas) from hrd.pengajuan_bukti b where b.pengajuan_id=a.id
      ),'[]'::jsonb) else '[]'::jsonb end
    ) order by a.dibuat desc,a.nomor desc)
    from hrd.pengajuan a join hrd.karyawan k on k.id=a.pengaju join hrd.outlet o on o.id=a.outlet_id
    left join hrd.pengajuan_kompensasi c on c.id=a.id
    left join hrd.karyawan absen on absen.id=c.absen
    left join hrd.karyawan penerima on penerima.id=c.penerima
    where ((peran<>'crew' and not lingkup_sendiri) or a.pengaju=pengaju_sendiri) and (not lingkup_finance and peran<>'finance' or
      (a.jenis='kompensasi' and a.status in ('Disetujui','Ditransfer')))
    and (data->>'id' is null or a.id=(data->>'id')::uuid)
  ),'[]'::jsonb);
end $$;

create or replace function public.hrd_m2_putuskan(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  status_baru text := data->>'putusan';
  catatan_baru text := nullif(btrim(data->>'catatan'),'');
  penerima_baru text := nullif(data->>'penerima','');
  a hrd.pengajuan;
  absen_id text;
  periode_tertutup boolean;
begin
  perform hrd.periksa(array['owner','manager','hrd']::public.peran[]);
  if status_baru not in ('Disetujui','Ditolak') or status_baru is null or
    (status_baru='Ditolak' and catatan_baru is null) or length(catatan_baru)>500 then
    raise exception 'Isi putusan dan catatan yang valid. Catatan wajib saat menolak.';
  end if;
  select * into a from hrd.pengajuan where id=(data->>'id')::uuid for update;
  if a.id is null or a.status<>'Menunggu HRD' then raise exception 'Pengajuan sudah diputuskan atau tidak tersedia.'; end if;
  if status_baru='Disetujui' and (a.pengaju=hrd.karyawan_komunikasi() or exists (
    select from hrd.pengajuan_riwayat r
    where r.pengajuan_id=a.id and r.aksi='Diajukan' and r.pelaku=auth.uid()
  )) then
    raise exception 'Pengajuan sendiri tidak bisa disetujui.';
  end if;
  if a.jenis='banding' then
    periode_tertutup:=hrd.riwayat_periode_tertutup(date_trunc('month',a.tanggal::timestamp)::date);
    if periode_tertutup is true then raise exception 'Periode gaji sudah ditutup.'; end if;
    if a.banding_tf2 and periode_tertutup is not false then
      raise exception 'Status periode gaji belum tersedia.';
    end if;
  end if;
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
  update hrd.pengajuan set status=status_baru,catatan=catatan_baru,pemeriksa=auth.uid(),diperiksa=statement_timestamp(),
    info=case when a.jenis='banding' and a.banding_tf2 and status_baru='Disetujui' then 'Koreksi masuk TF 2' else info end
    where id=a.id;
  insert into hrd.pengajuan_riwayat(pengajuan_id,aksi,pelaku) values(a.id,status_baru,auth.uid());
  perform hrd.m2_kabar_hasil(a,status_baru);
end $$;
