-- Jejak perubahan. Jam kerja yang berlaku tetap dibaca dari tabel P46.
create table hrd.jam_kerja_outlet_audit (
  id bigint generated always as identity primary key,
  outlet_id text not null,
  berlaku_mulai date not null,
  pelaku uuid default auth.uid(),
  dicatat_pada timestamptz not null,
  alasan text not null check (length(alasan) between 1 and 480),
  sebelum jsonb,
  sesudah jsonb not null
);
alter table hrd.jam_kerja_outlet_audit enable row level security;
revoke all on hrd.jam_kerja_outlet_audit from public,anon,authenticated;

create function public.hrd_baca_jam_kerja_jadwal() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare hari date := hrd.hari_pengaturan_jadwal();
begin
  perform hrd.periksa(array['owner','hrd','manager']::public.peran[]);
  return jsonb_build_object(
    'hari_ini',hari,
    'boleh_ubah',public.peran_saya() in ('owner','hrd','manager'),
    'outlet',coalesce((
      select jsonb_agg(jsonb_build_object(
        'id',o.id,
        'nama',o.nama,
        'aktif',(select to_jsonb(j)-'diubah_oleh' from hrd.jam_kerja_efektif(o.id,hari) j where j.outlet_id is not null),
        'mendatang',coalesce((select jsonb_agg(to_jsonb(j)-'diubah_oleh' order by j.berlaku_mulai)
          from hrd.jam_kerja_outlet j where j.outlet_id=o.id and j.berlaku_mulai>hari),'[]'::jsonb)
      ) order by o.id)
      from hrd.outlet o where o.aktif and o.id<>'HO'
    ),'[]'::jsonb)
  );
end $$;

create function public.hrd_simpan_jam_kerja_jadwal(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare outlet text := data->>'outlet_id';
declare teks_tanggal text := data->>'berlaku_mulai';
declare alasan_tulis text := btrim(data->>'alasan');
declare masuk text := data->>'jam_masuk';
declare pulang text := data->>'jam_pulang';
declare mode text := data->>'mode_lembur';
declare tanggal date;
declare toleransi integer;
declare batas integer;
declare nominal integer;
declare lama hrd.jam_kerja_outlet;
declare baru hrd.jam_kerja_outlet;
declare sebelum jsonb;
declare waktu timestamptz;
begin
  perform hrd.periksa(array['owner','hrd','manager']::public.peran[]);
  if not exists (select from hrd.outlet o where o.id=outlet and o.aktif and o.id<>'HO') then
    raise exception 'Pilih Outlet aktif.';
  end if;
  if coalesce(teks_tanggal,'') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
    raise exception 'Isi tanggal berlaku yang valid.';
  end if;
  begin
    tanggal := teks_tanggal::date;
  exception when datetime_field_overflow or invalid_datetime_format then
    raise exception 'Isi tanggal berlaku yang valid.';
  end;
  if tanggal < hrd.hari_pengaturan_jadwal() then
    raise exception 'Tanggal berlaku paling awal adalah hari ini.';
  end if;
  if coalesce(masuk,'') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
    or coalesce(pulang,'') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then
    raise exception 'Isi jam masuk dan jam pulang yang valid.';
  end if;
  if pulang::time <= masuk::time then
    raise exception 'Jam pulang harus setelah jam masuk pada hari yang sama.';
  end if;
  if mode is null or mode not in ('per_hari','per_jam') then
    raise exception 'Pilih cara menghitung lembur.';
  end if;
  if coalesce(length(alasan_tulis),0) not between 1 and 480 then
    raise exception 'Isi alasan perubahan hingga 480 karakter.';
  end if;
  toleransi := hrd.jadwal_angka(data->'toleransi_telat_menit',0,1439);
  batas := hrd.jadwal_angka(data->'batas_pulang_cepat_menit',0,1439);
  nominal := hrd.jadwal_angka(data->'nominal_lembur',0,2147483647);

  -- Kunci Outlet agar versi dan audit tetap konsisten saat perubahan bersamaan.
  perform pg_advisory_xact_lock(hashtextextended('hrd.jam_kerja_outlet:'||outlet,0));
  select j.* into lama from hrd.jam_kerja_outlet j where j.outlet_id=outlet and j.berlaku_mulai=tanggal;
  if (lama.jam_masuk,lama.jam_pulang,lama.toleransi_telat_menit,lama.batas_pulang_cepat_menit,lama.mode_lembur,lama.nominal_lembur)
    is not distinct from (masuk::time,pulang::time,toleransi,batas,mode,nominal) then
    return; -- Muat ulang setelah respons terputus tidak membuat duplikat audit.
  end if;
  -- Kunci revisi yang absen dibaca sebagai null ketika belum ada versi untuk tanggal ini.
  if data->>'revisi' is distinct from (to_jsonb(lama.diubah_pada)#>>'{}') then
    raise exception 'Jam kerja pada tanggal ini sudah diubah. Muat ulang sebelum menyimpan.';
  end if;
  select to_jsonb(j)-array['diubah_oleh','diubah_pada'] into sebelum
    from hrd.jam_kerja_efektif(outlet,tanggal) j where j.outlet_id is not null;
  waktu := clock_timestamp();
  insert into hrd.jam_kerja_outlet (
    outlet_id,berlaku_mulai,jam_masuk,jam_pulang,toleransi_telat_menit,
    batas_pulang_cepat_menit,mode_lembur,nominal_lembur,diubah_oleh,diubah_pada
  ) values (
    outlet,tanggal,masuk::time,pulang::time,toleransi,batas,mode,nominal,auth.uid(),waktu
  ) on conflict (outlet_id,berlaku_mulai) do update set
    jam_masuk=excluded.jam_masuk,jam_pulang=excluded.jam_pulang,toleransi_telat_menit=excluded.toleransi_telat_menit,
    batas_pulang_cepat_menit=excluded.batas_pulang_cepat_menit,mode_lembur=excluded.mode_lembur,
    nominal_lembur=excluded.nominal_lembur,diubah_oleh=excluded.diubah_oleh,diubah_pada=excluded.diubah_pada
  returning * into baru;

  insert into hrd.jam_kerja_outlet_audit(outlet_id,berlaku_mulai,dicatat_pada,alasan,sebelum,sesudah)
  values (outlet,tanggal,waktu,alasan_tulis,sebelum,to_jsonb(baru)-array['diubah_oleh','diubah_pada']);
end $$;

revoke all on function public.hrd_baca_jam_kerja_jadwal(),public.hrd_simpan_jam_kerja_jadwal(jsonb) from public,anon,authenticated;
grant execute on function public.hrd_baca_jam_kerja_jadwal(),public.hrd_simpan_jam_kerja_jadwal(jsonb) to authenticated;
