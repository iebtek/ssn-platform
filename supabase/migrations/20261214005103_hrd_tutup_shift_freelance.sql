alter table hrd.freelance_shift
  add column pulang_manual_oleh uuid references auth.users(id) on delete set null,
  add column pulang_manual_pada timestamptz,
  add column alasan_pulang_manual text,
  add constraint freelance_pulang_manual_lengkap check (
    (pulang_manual_pada is null and pulang_manual_oleh is null and alasan_pulang_manual is null)
    or (pulang_manual_pada is not null and pulang is not null and alasan_pulang_manual is not null
      and length(btrim(alasan_pulang_manual)) between 1 and 500)
  );

drop index hrd.freelance_shift_terbuka;
create unique index freelance_shift_terbuka on hrd.freelance_shift(freelance_id)
where pulang is null and keputusan is null;

create function public.hrd_isi_pulang_freelance(p_shift uuid,p_pulang timestamptz,p_alasan text)
returns void language plpgsql security definer set search_path='' as $$
declare
  s hrd.freelance_shift;
  alasan text := btrim(coalesce(p_alasan,''));
begin
  perform hrd.periksa(array['hrd']::public.peran[]);
  if length(alasan) not between 1 and 500 then
    raise exception 'Isi alasan pulang manual (maksimal 500 karakter).';
  end if;
  -- Ambil kunci subjek sebelum shift, seperti RPC Crew.
  perform from hrd.freelance f join hrd.freelance_shift x on x.freelance_id=f.id
    where x.id=p_shift for update of f;
  select * into s from hrd.freelance_shift where id=p_shift and pulang is null and keputusan is null for update;
  if not found then raise exception 'Shift sudah ditutup atau tidak ditemukan.'; end if;
  if p_pulang is null or not isfinite(p_pulang) or p_pulang<=s.masuk or p_pulang>statement_timestamp() then
    raise exception 'Jam pulang harus setelah jam masuk dan tidak melewati jam sekarang.';
  end if;
  update hrd.freelance_shift set pulang=p_pulang,pulang_manual_oleh=auth.uid(),
    pulang_manual_pada=statement_timestamp(),alasan_pulang_manual=alasan where id=s.id;
end $$;
revoke all on function public.hrd_isi_pulang_freelance(uuid,timestamptz,text) from public,anon;
grant execute on function public.hrd_isi_pulang_freelance(uuid,timestamptz,text) to authenticated;

create or replace function public.hrd_cari_freelance() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  pelaku hrd.karyawan := hrd.pelaku_absen();
  hasil jsonb;
begin
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', f.id, 'nama', f.nama, 'outlet_daftar_id', o.id, 'outlet_daftar', o.nama,
    'tanggal_daftar', (f.dibuat_pada at time zone 'Asia/Jakarta')::date,
    'shift_id', s.id, 'status', case when s.id is not null then hrd.status_shift_freelance(s) end,
    'masuk', s.masuk, 'pulang', s.pulang,
    'aksi', case when aktif.outlet_id=pelaku.outlet_id then 'pulang'
      when aktif.id is null then 'masuk' end
  ) order by lower(f.nama), f.id), '[]'::jsonb)
  into hasil
  from hrd.freelance f join hrd.outlet o on o.id=f.outlet_daftar_id
  left join hrd.freelance_shift aktif on aktif.freelance_id=f.id and aktif.pulang is null and aktif.keputusan is null
  left join lateral (
    select x.* from hrd.freelance_shift x where x.freelance_id=f.id and x.outlet_id=pelaku.outlet_id
    order by (x.pulang is null and x.keputusan is null) desc,x.masuk desc,x.id desc limit 1
  ) s on true;
  return hasil;
end $$;

create or replace function public.hrd_catat_freelance(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  pelaku hrd.karyawan := hrd.pelaku_absen();
  id_baru uuid := (data->>'id')::uuid;
  jenis_baru text := data->>'jenis';
  subjek uuid := (data->>'freelance_id')::uuid;
  shift_baru uuid := (data->>'shift_id')::uuid;
  sekarang timestamptz := statement_timestamp();
  waktu_baru timestamptz := sekarang;
  jam_hp timestamptz;
  titik hrd.titik_logistik;
  lintang_baru double precision := (data->>'lintang')::double precision;
  bujur_baru double precision := (data->>'bujur')::double precision;
  akurasi_baru double precision := (data->>'akurasi')::double precision;
  lokasi_baru text;
  jarak double precision;
  alasan text := btrim(coalesce(data->>'alasan_lokasi',''));
  foto_baru text := auth.uid()::text||'/freelance/'||id_baru::text||'.jpg';
  a hrd.freelance_absen;
  s hrd.freelance_shift;
begin
  if id_baru is null or subjek is null or shift_baru is null or jenis_baru is null
    or jenis_baru not in ('masuk','pulang') or (jenis_baru='masuk' and id_baru<>shift_baru) then
    raise exception 'Kiriman absen freelance belum valid.';
  end if;
  perform pg_advisory_xact_lock(5101,hashtext(id_baru::text));
  select * into a from hrd.freelance_absen where id=id_baru;
  if found then
    select * into strict s from hrd.freelance_shift where id=a.shift_id;
    if a.akun_pelaku is distinct from auth.uid() or a.jenis<>jenis_baru
      or a.shift_id<>shift_baru or s.freelance_id<>subjek then
      raise exception using errcode='42501',message='AKSES_DITOLAK';
    end if;
  else
    -- Kunci subjek menyerialkan masuk/pulang tanpa menjadikan tanggal sebagai syarat.
    perform from hrd.freelance where id=subjek for update;
    if not found then raise exception 'Freelance belum terdaftar.'; end if;
    if coalesce((data->>'offline')::boolean,false) then
      jam_hp := (data->>'waktu_hp')::timestamptz;
      if jam_hp is null or not isfinite(jam_hp) or jam_hp<=timestamptz '1970-01-01 00:00:00+00' then
        raise exception 'Jam absen offline tidak valid.';
      end if;
      if jam_hp<sekarang-interval '72 hours' then
        if jenis_baru='pulang' then
          raise exception 'Absen pulang offline sudah lewat 3 hari. Hubungi HRD untuk mengisi jam pulang manual.';
        end if;
        raise exception 'Absen masuk offline sudah lewat 3 hari. Hubungi HRD untuk memeriksa catatan.';
      end if;
      waktu_baru := least(jam_hp,sekarang);
    end if;
    if jenis_baru='masuk' and exists(select from hrd.freelance_shift where freelance_id=subjek and pulang is null and keputusan is null) then
      raise exception 'Masih ada shift berjalan untuk freelance ini.';
    elsif jenis_baru='pulang' then
      select * into s from hrd.freelance_shift where id=shift_baru and freelance_id=subjek
        and outlet_id=pelaku.outlet_id and pulang is null and keputusan is null for update;
      if not found then raise exception 'Shift berjalan tidak ditemukan di Outlet ini.'; end if;
      if waktu_baru<=s.masuk then raise exception 'Jam pulang harus setelah jam masuk.'; end if;
      if hrd.pengumuman_tahan_pulang(pelaku.id)>0 then
        raise exception using errcode='P4601',message='Konfirmasi pengumuman wajib sebelum absen pulang.';
      end if;
    end if;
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
    if lokasi_baru<>'dalam_radius' and alasan='' then
      raise exception using errcode='P4602',message='Isi alasan lokasi.';
    end if;
    if length(alasan)>500 then raise exception 'Alasan maksimal 500 karakter.'; end if;
    if not exists(select from storage.objects o where o.bucket_id='hrd-absensi' and o.name=foto_baru) then
      raise exception 'Selfie wajib diunggah.';
    end if;
    if jenis_baru='masuk' then
      insert into hrd.freelance_shift(id,freelance_id,outlet_id,masuk)
        values(shift_baru,subjek,pelaku.outlet_id,waktu_baru) returning * into s;
    else
      update hrd.freelance_shift set pulang=waktu_baru where id=s.id returning * into s;
    end if;
    insert into hrd.freelance_absen(id,shift_id,jenis,pelaku_id,akun_pelaku,waktu,diterima_pada,waktu_hp,
      lintang,bujur,akurasi,jarak_meter,lokasi,alasan_lokasi,foto)
    values(id_baru,s.id,jenis_baru,pelaku.id,auth.uid(),waktu_baru,sekarang,jam_hp,
      lintang_baru,bujur_baru,akurasi_baru,jarak,lokasi_baru,nullif(alasan,''),foto_baru)
    returning * into a;
  end if;
  return jsonb_build_object('id',a.id,'shift_id',s.id,'jenis',a.jenis,
    'nama',(select nama from hrd.freelance where id=s.freelance_id),
    'outlet_id',s.outlet_id,'outlet',(select nama from hrd.outlet where id=s.outlet_id),
    'waktu',a.waktu,'lokasi',a.lokasi,'offline',a.waktu_hp is not null,
    'status',case when a.jenis='masuk' then 'berjalan' else 'menunggu_hrd' end);
end $$;

create or replace function public.hrd_baca_shift_freelance() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform hrd.periksa(array['owner','manager','hrd']::public.peran[]);
  return (select coalesce(jsonb_agg(jsonb_build_object(
    'id',s.id,'nama',f.nama,'outlet_id',o.id,'outlet',o.nama,'masuk',s.masuk,'pulang',s.pulang,
    'pulang_manual_pada',s.pulang_manual_pada,'alasan_pulang_manual',s.alasan_pulang_manual,
    'status',hrd.status_shift_freelance(s),'detik_dibayar',h.detik_dibayar,
    'nominal',coalesce(s.nominal_disetujui,h.nominal),'peringatan',h.peringatan,
    'foto_masuk',m.status_foto,'foto_pulang',p.status_foto,'catatan_hrd',s.catatan_hrd,
    'rekening_lengkap',length(btrim(f.bank))>=2 and f.nomor_rekening~'^[0-9]{5,20}$' and length(btrim(f.atas_nama))>=2
  ) order by s.masuk desc,s.id desc),'[]'::jsonb)
  from hrd.freelance_shift s join hrd.freelance f on f.id=s.freelance_id join hrd.outlet o on o.id=s.outlet_id
  left join hrd.freelance_absen m on m.shift_id=s.id and m.jenis='masuk'
  left join hrd.freelance_absen p on p.shift_id=s.id and p.jenis='pulang'
  cross join lateral hrd.hitung_shift_freelance(s.masuk,s.pulang) h);
end $$;

create or replace function public.hrd_putus_shift_freelance(p_shift uuid,p_setuju boolean,p_catatan text)
returns void language plpgsql security definer set search_path='' as $$
declare
  s hrd.freelance_shift;
  catatan text := btrim(coalesce(p_catatan,''));
  bayar integer;
begin
  perform hrd.periksa(array['hrd']::public.peran[]);
  if p_setuju is null or length(catatan)>500 or (not p_setuju and catatan='') then
    raise exception 'Isi putusan dan alasan penolakan yang valid.';
  end if;
  select * into s from hrd.freelance_shift where id=p_shift for update;
  if s.id is null or s.keputusan is not null then raise exception 'Shift sudah diputuskan atau tidak ditemukan.'; end if;
  if p_setuju then
    if s.pulang is null then raise exception 'Jam pulang belum tercatat.'; end if;
    if (select count(*) from hrd.freelance_absen where shift_id=s.id and status_foto='ok'
      and diperiksa_pada is not null and diperiksa_oleh is not null)<>2 then
      raise exception 'Foto masuk dan pulang harus sudah diperiksa dan berstatus OK.';
    end if;
    if not exists(select from hrd.freelance where id=s.freelance_id and length(btrim(bank))>=2
      and nomor_rekening~'^[0-9]{5,20}$' and length(btrim(atas_nama))>=2) then
      raise exception 'Data rekening freelance belum lengkap.';
    end if;
    select nominal into bayar from hrd.hitung_shift_freelance(s.masuk,s.pulang);
  end if;
  update hrd.freelance_shift set keputusan=case when p_setuju then 'disetujui' else 'ditolak' end,
    diputus_oleh=auth.uid(),diputus_pada=statement_timestamp(),catatan_hrd=nullif(catatan,''),nominal_disetujui=bayar
  where id=s.id;
end $$;
