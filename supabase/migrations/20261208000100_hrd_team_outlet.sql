-- Kunci pilihan acak memungkinkan nama kembar tanpa mengirim ID internal karyawan.
alter table hrd.karyawan add column pilihan_pendaftar uuid not null default gen_random_uuid() unique;


create or replace function public.hrd_nama_pendaftar(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not hrd.pendaftar(auth.uid()) then raise exception using errcode='42501', message='AKSES_DITOLAK'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id',k.pilihan_pendaftar,'nama',k.nama_lengkap) order by k.nama_lengkap,k.id)
    from hrd.karyawan k join hrd.outlet o on o.id=k.outlet_id and o.aktif
    where k.outlet_id=data->>'outlet_id' and k.akun_id is null and k.tampil_di_web
      and (k.tanggal_keluar is null or k.tanggal_keluar >= (now() at time zone 'Asia/Jakarta')::date)), '[]');
end $$;

create or replace function hrd.aktifkan_crew(id_karyawan text, uid uuid, alamat text, ganti_email boolean default false) returns void
language plpgsql security definer set search_path='' as $$
declare
  k hrd.karyawan;
  undangan public.undangan;
begin
  select * into strict k from hrd.karyawan where id=id_karyawan for update;
  if not hrd.gmail(alamat) or not k.tampil_di_web or k.akun_id is not null
    or k.tanggal_keluar < (now() at time zone 'Asia/Jakarta')::date
    or exists (select from hrd.karyawan where email=aktifkan_crew.alamat and id<>k.id and tampil_di_web) then
    raise exception 'Akun karyawan ini belum bisa diaktifkan.';
  end if;
  insert into public.undangan(alamat,peran) values(alamat,'crew')
    on conflict on constraint undangan_alamat_key do nothing returning * into undangan;
  if undangan.id is null then
    select * into undangan from public.undangan u where u.alamat=aktifkan_crew.alamat for share;
    if undangan.peran<>'crew' or not undangan.aktif then raise exception 'Akun sudah terdaftar atau aksesnya dicabut.'; end if;
  end if;
  if uid is not null then
    update public.profil set undangan_id=undangan.id,alamat_pendaftar=null where id=uid and undangan_id is null;
    if not found then raise exception 'Pengajuan akun sudah ditangani.'; end if;
  end if;
  if ganti_email and lower(k.email) is distinct from alamat then
    if hrd.gmail(k.email) and not exists (
      select from hrd.karyawan lama where lower(lama.email)=lower(k.email) and lama.id<>k.id
        and lama.tampil_di_web and (lama.tanggal_keluar is null or lama.tanggal_keluar >= (now() at time zone 'Asia/Jakarta')::date)
    ) then
      insert into public.undangan as akses_lama(alamat,peran,aktif) values(lower(k.email),'crew',false)
        on conflict on constraint undangan_alamat_key do update set aktif=false
        where akses_lama.peran='crew';
    end if;
  end if;
  update hrd.karyawan set email=aktifkan_crew.alamat,akun_id=uid where id=k.id;
end $$;

create or replace function public.hrd_periksa_pengajuan(data jsonb) returns text
language plpgsql security definer set search_path='' as $$
declare
  p hrd.pengajuan_data;
  k hrd.karyawan;
  catatan_baru text := nullif(btrim(data->>'catatan'),'');
  alamat text;
  sebelum jsonb;
  setuju boolean := (data->>'setuju')::boolean;
begin
  perform hrd.periksa(array['owner','hrd']::public.peran[]);
  select * into p from hrd.pengajuan_data a where a.id=(hrd_periksa_pengajuan.data->>'id')::uuid and a.status='Menunggu' for update;
  if not found or setuju is null then raise exception 'Pengajuan sudah ditangani atau tidak ditemukan.'; end if;
  if not setuju then
    if catatan_baru is null then raise exception 'Isi catatan penolakan.'; end if;
    update hrd.pengajuan_data set status='Ditolak',catatan=catatan_baru,
      pemeriksa_id=auth.uid(),diperiksa_pada=now() where id=p.id;
    return p.karyawan_id;
  end if;
  if p.jenis='perubahan' then
    select * into strict k from hrd.karyawan where id=p.karyawan_id and akun_id=p.pengaju_id for update;
    perform hrd.validasi_pengajuan(p.data,k);
    sebelum := hrd.isi_riwayat(k,p.data);
    perform hrd.simpan_isi(k.id,p.data);
  else
    if not hrd.pendaftar(p.pengaju_id) then raise exception 'Pendaftar sudah tidak aktif.'; end if;
    select alamat_pendaftar into alamat from public.profil where id=p.pengaju_id;
    if p.jenis='daftar_baru' then
      if p.data ? 'nik' then perform hrd.validasi_nik(p.data->>'nik',null); end if;
      loop
        insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,wajib_absen,tanggal_tercatat,batas_onboarding,status_onboarding)
        values((case when p.outlet_id ~ '^0[0-5]$' then right(p.outlet_id,1) else p.outlet_id end) || '-' ||
          nextval('hrd.nomor_karyawan'),p.outlet_id,btrim(p.data->>'nama_lengkap'),p.data->>'jabatan',true,true,
          coalesce((p.data->>'tanggal_tercatat')::date,(now() at time zone 'Asia/Jakarta')::date),(now() at time zone 'Asia/Jakarta')::date + 5,'Belum selesai')
        on conflict(id) do nothing returning * into k;
        exit when found;
      end loop;
      perform hrd.simpan_isi(k.id,p.data);
    else
      select * into k from hrd.karyawan where id=p.karyawan_id and id=data->>'karyawan_id' and outlet_id=p.outlet_id
        and akun_id is null and tampil_di_web
        and (tanggal_keluar is null or tanggal_keluar >= (now() at time zone 'Asia/Jakarta')::date) for update;
      if not found then raise exception 'Pilih karyawan dari outlet pengajuan.'; end if;
      sebelum := (hrd.proyeksi(k,false)-'pilihan_pendaftar') || jsonb_build_object('email',k.email);
    end if;
    perform hrd.aktifkan_crew(k.id,p.pengaju_id,alamat,p.jenis='hubungkan_akun');
  end if;
  select * into strict k from hrd.karyawan where id=k.id;
  insert into hrd.karyawan_riwayat(karyawan_id,aksi,sebelum,sesudah)
    values(k.id,p.jenis,sebelum,case
      when p.jenis='perubahan' then hrd.isi_riwayat(k,p.data)
      when p.jenis='hubungkan_akun' then (hrd.proyeksi(k,false)-'pilihan_pendaftar') || jsonb_build_object('email',k.email)
      else hrd.proyeksi(k,false)-'pilihan_pendaftar' end);
  update hrd.pengajuan_data set status='Disetujui', karyawan_id=k.id, catatan=catatan_baru,
    pemeriksa_id=auth.uid(),diperiksa_pada=now() where id=p.id;
  return k.id;
end $$;

create or replace function public.hrd_detail_pengajuan(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  p hrd.pengajuan_data;
  hasil jsonb;
begin
  perform hrd.periksa(array['owner','hrd']::public.peran[]);
  select * into p from hrd.pengajuan_data a where a.id=(hrd_detail_pengajuan.data->>'id')::uuid and a.status='Menunggu';
  if p.id is null then return null; end if;
  hasil := jsonb_build_object('id',p.id,'jenis',p.jenis,'outlet_id',p.outlet_id,'dibuat_pada',p.dibuat_pada,
    'baru',(p.data - array['nik','nomor_rekening','shopeepay','gopay','ovo','foto_ktp']) ||
      jsonb_strip_nulls(hrd.rahasia_ringkas(jsonb_populate_record(null::hrd.karyawan_rahasia,p.data)) - 'ada_foto_ktp'),
    'lama',(select public.hrd_detail_karyawan(jsonb_build_object('id',k.id)) from hrd.karyawan k where k.id=p.karyawan_id),
    'kandidat',case when p.jenis='hubungkan_akun' then coalesce((
      select jsonb_agg(to_jsonb(c)-'skor' order by c.skor desc,c.id) from (
        select k.id,k.nama_lengkap,k.jabatan,1 skor
        from hrd.karyawan k where k.id=p.karyawan_id and k.outlet_id=p.outlet_id
          and k.akun_id is null and k.tampil_di_web
          and (k.tanggal_keluar is null or k.tanggal_keluar >= (now() at time zone 'Asia/Jakarta')::date)
      ) c
    ),'[]') else '[]'::jsonb end);
  return hasil;
end $$;

-- RPC Team Outlet mengikat akses ke sesi dan karyawan aktif.
create or replace function hrd.karyawan_komunikasi() returns text
language sql stable set search_path='' as $$
  select k.id from hrd.karyawan k where k.akun_id=auth.uid() and k.tampil_di_web
    and (k.tanggal_keluar is null or k.tanggal_keluar >= (now() at time zone 'Asia/Jakarta')::date)
    and public.peran_saya() is not null
$$;

create function public.hrd_team_outlet() returns boolean
language sql stable security definer set search_path='' as $$
  select hrd.karyawan_komunikasi() is not null
$$;

create function public.hrd_data_diri(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare karyawan text := hrd.karyawan_komunikasi();
begin
  if karyawan is null then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
  return (select (hrd.proyeksi(k,true)-'pilihan_pendaftar') || jsonb_build_object('rahasia',hrd.rahasia_ringkas(r))
    from hrd.karyawan k left join hrd.karyawan_rahasia r on r.karyawan_id=k.id where k.id=karyawan);
end $$;

revoke all on function public.hrd_team_outlet(),public.hrd_data_diri(jsonb) from public,anon;
grant execute on function public.hrd_team_outlet(),public.hrd_data_diri(jsonb) to authenticated;

create function hrd.periksa_team_outlet(peran_lama text[] default '{}') returns void
language plpgsql stable set search_path='' as $$
begin
  if hrd.karyawan_komunikasi() is null then
    perform hrd.periksa_komunikasi(peran_lama);
  end if;
end $$;
revoke all on function hrd.periksa_team_outlet(text[]) from public,anon,authenticated;


create or replace function public.hrd_ajukan_data(data jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare
  jenis text := data->>'jenis';
  isi jsonb;
  uid uuid := auth.uid();
  k hrd.karyawan;
  outlet text;
  hasil uuid;
  target text;
begin
  if jenis in ('daftar_baru','hubungkan_akun') and hrd.pendaftar(uid) then
    outlet := data->>'outlet_id';
  elsif jenis='perubahan' and hrd.karyawan_komunikasi() is not null then
    select * into strict k from hrd.karyawan where id=hrd.karyawan_komunikasi();
    outlet := k.outlet_id;
  else raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  if jsonb_typeof(data->'isi') is distinct from 'object' or length((data->'isi')::text)>25000 then
    raise exception 'Data pengajuan belum valid.';
  end if;
  isi := hrd.saring_data(data->'isi',jenis);
  if jenis='hubungkan_akun' then
    select calon.id,jsonb_build_object('nama_lengkap',calon.nama_lengkap) into target,isi
    from hrd.karyawan calon join hrd.outlet o on o.id=calon.outlet_id and o.aktif
    where calon.pilihan_pendaftar::text=data->>'karyawan_id' and calon.outlet_id=outlet
      and calon.akun_id is null and calon.tampil_di_web
      and (calon.tanggal_keluar is null or calon.tanggal_keluar >= (now() at time zone 'Asia/Jakarta')::date);
    if isi is null then raise exception 'Pilih nama yang tersedia di outlet.'; end if;
  end if;
  if jenis in ('daftar_baru','perubahan') then
    select coalesce(jsonb_object_agg(key,case when jsonb_typeof(value)='string' then
      to_jsonb(regexp_replace(value#>>'{}','^[[:space:]]+|[[:space:]]+$','','g')) else value end),'{}')
      into isi from jsonb_each(isi);
    if jsonb_typeof(isi->'telepon')='string' then
      isi := jsonb_set(isi,'{telepon}',to_jsonb(regexp_replace(isi->>'telepon','^[+]?628','08')));
    end if;
    perform hrd.periksa_isian_pengajuan(isi, jenis, outlet);
    perform hrd.validasi_pengajuan(isi,k);
  end if;
  if jenis<>'perubahan' and not exists(select from hrd.outlet o where o.id=outlet and o.aktif) then
    raise exception 'Pilih outlet.';
  end if;
  if isi='{}' or ((jenis<>'perubahan' or isi ? 'nama_lengkap') and
    coalesce(length(btrim(isi->>'nama_lengkap')),0) not between 1 and 120) then raise exception 'Isi nama lengkap.'; end if;
  if jenis='daftar_baru' and not coalesce(isi->>'jabatan' in ('Staff','SPV','Wakil SPV','Kasir'),false) then
    raise exception using errcode='P15D1',message='Pilih jabatan.';
  end if;
  if not hrd.foto_sendiri(isi->>'foto','karyawan',uid) or not hrd.foto_sendiri(isi->>'foto_ktp','ktp',uid) then
    raise exception using errcode='P15D1',message='Foto pengajuan belum tersedia.';
  end if;
  insert into hrd.pengajuan_data(pengaju_id,karyawan_id,outlet_id,jenis,data)
    values(uid,coalesce(target,k.id),outlet,jenis,isi) returning id into hasil;
  return hasil;
exception when unique_violation then raise exception 'Masih ada pengajuan yang menunggu persetujuan.';
end $$;

create or replace function hrd.validasi_pengajuan(isi jsonb, k hrd.karyawan) returns void
language plpgsql set search_path='' as $$
declare
  kolom record;
  tanggal date;
  hari date := (now() at time zone 'Asia/Jakarta')::date;
  provinsi_pilih text := coalesce(isi->>'provinsi',k.provinsi);
  kota_pilih text := coalesce(isi->>'kota',k.kota);
begin
  if isi ? 'nik' then perform hrd.validasi_nik(isi->>'nik',k.id); end if;
  for kolom in select * from (values
    ('bank','^[[:alpha:] ]+$','Nama bank atau e-wallet hanya boleh berisi huruf dan spasi.'),
    ('nomor_rekening','^[0-9]+$','Nomor rekening atau e-wallet hanya boleh berisi angka.'),
    ('telepon','^08[0-9]{8,11}$','Nomor HP harus diawali 08 dan berisi 10–13 angka.'),
    ('kode_pos','^[0-9]{5}$','Kode pos harus tepat 5 angka.'),
    ('tempat_lahir','^[[:alpha:] .-]+$','Tempat lahir hanya boleh berisi huruf, spasi, titik, dan tanda hubung.'),
    ('ukuran_seragam','^(S|M|L|XL|XXL)$','Pilih ukuran seragam S, M, L, XL, atau XXL.'),
    ('jenis_kelamin','^(Laki-laki|Perempuan)$','Pilih jenis kelamin.')
  ) aturan(kunci,pola,pesan)
  loop
    if isi ? kolom.kunci and not coalesce((isi->>kolom.kunci) ~ kolom.pola,false) then
      raise exception using errcode='P15E1',message=kolom.pesan,detail=kolom.kunci;
    end if;
  end loop;
  if isi ? 'tempat_lahir' and not (isi->>'tempat_lahir' ~ '[[:alpha:]]') then
    raise exception using errcode='P15E1',message='Tempat lahir harus berisi huruf.',detail='tempat_lahir';
  end if;
  if isi ? 'alamat' and length(isi->>'alamat')<10 then
    raise exception using errcode='P15E1',message='Alamat minimal 10 karakter.',detail='alamat';
  end if;
  if isi ? 'provinsi' and not exists(select from hrd.wilayah w where w.provinsi=provinsi_pilih) then
    raise exception using errcode='P15E1',message='Pilih provinsi dari daftar.',detail='provinsi';
  end if;
  if (isi ? 'provinsi' or isi ? 'kota') and not exists (
    select from hrd.wilayah w where w.provinsi=provinsi_pilih and w.kota=kota_pilih
  ) then raise exception using errcode='P15E1',message='Pilih kota/kabupaten yang sesuai dengan provinsi.',detail='kota'; end if;
  for kolom in select * from (values ('tanggal_lahir','Umur harus 17–60 tahun.'),
    ('tanggal_tercatat','Tanggal bergabung maksimal 30 hari ke depan.')) aturan(kunci,pesan)
  loop
    if not isi ? kolom.kunci then continue; end if;
    begin
      if not (isi->>kolom.kunci ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$') then raise invalid_datetime_format; end if;
      tanggal := (isi->>kolom.kunci)::date;
    exception when datetime_field_overflow or invalid_datetime_format then
      raise exception using errcode='P15E1',message=kolom.pesan,detail=kolom.kunci;
    end;
    if (kolom.kunci='tanggal_tercatat' and tanggal>hari+30)
      or (kolom.kunci='tanggal_lahir' and extract(year from age(hari,tanggal)) not between 17 and 60) then
      raise exception using errcode='P15E1',message=kolom.pesan,detail=kolom.kunci;
    end if;
  end loop;
end $$;

create or replace function public.hrd_status_pengajuan() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not hrd.pendaftar(auth.uid()) then perform hrd.periksa_team_outlet(); end if;
  return (select to_jsonb(p) - 'data' - 'pengaju_id' - 'karyawan_id' - 'pemeriksa_id' from hrd.pengajuan_data p
    where p.pengaju_id=auth.uid() order by p.dibuat_pada desc limit 1);
end $$;

create or replace function public.hrd_pengumuman(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare karyawan text := hrd.karyawan_komunikasi();
begin
  perform hrd.periksa_team_outlet(array['owner','manager','hrd']);
  return coalesce((select jsonb_agg(
    jsonb_build_object('id',b.id,'judul',b.judul,'isi',b.isi,'lampiran',b.lampiran,'lampiran_nama',b.lampiran_nama,
      'lampiran_mime',b.lampiran_mime,'wajib',b.wajib,'batas',b.batas,'pengirim_peran',b.pengirim_peran,
      'dikirim',b.dikirim,'dibaca',p.dibaca,'dikonfirmasi',p.dikonfirmasi,'diingatkan',p.diingatkan)
    order by b.dikirim desc, b.id)
    from hrd.broadcast_penerima p join hrd.broadcast b on b.id = p.broadcast_id
    where p.karyawan_id = karyawan and (data->>'id' is null or b.id = (data->>'id')::uuid)), '[]');
end $$;

create or replace function public.hrd_baca_broadcast(data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare konfirmasi boolean := coalesce((data->>'konfirmasi')::boolean, false);
begin
  perform hrd.periksa_team_outlet(array['owner','manager','hrd']);
  update hrd.broadcast_penerima p set dibaca = coalesce(p.dibaca, statement_timestamp()),
    dikonfirmasi = case when konfirmasi then coalesce(p.dikonfirmasi, statement_timestamp()) else p.dikonfirmasi end
    from hrd.broadcast b
    where b.id = (data->>'id')::uuid and b.id = p.broadcast_id
      and p.karyawan_id = hrd.karyawan_komunikasi() and (not konfirmasi or b.wajib);
  if not found then raise exception using errcode = '42501', message = 'AKSES_DITOLAK'; end if;
end $$;

create or replace function public.hrd_panduan(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare karyawan text := hrd.karyawan_komunikasi();
begin
  perform hrd.periksa_team_outlet(array['owner','manager','hrd']);
  return coalesce((select jsonb_agg(jsonb_build_object(
    'id',d.id,'judul',d.judul,'kategori',d.kategori,'wajib',d.wajib,'ikut_onboarding',d.ikut_onboarding,
    'versi_id',v.id,'isi',v.isi,'diperbarui',v.sinkron_pada,'catatan_perubahan',v.catatan_perubahan,
    'dikonfirmasi',k.dikonfirmasi) order by d.kategori,d.judul,d.id)
    from hrd.panduan_karyawan(karyawan) d join hrd.dokumen_versi v on v.id = d.versi_tampil_id
    left join hrd.dokumen_konfirmasi k on k.karyawan_id = karyawan and k.versi_id = d.versi_konfirmasi_id
    where data->>'id' is null or d.id = (data->>'id')::uuid), '[]');
end $$;

create or replace function public.hrd_konfirmasi_panduan(data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  karyawan text := hrd.karyawan_komunikasi();
  dok hrd.dokumen;
begin
  perform hrd.periksa_team_outlet(array['owner','manager','hrd']);
  perform from hrd.dokumen where id = (data->>'id')::uuid for update;
  select * into dok from hrd.panduan_karyawan(karyawan) where id = (data->>'id')::uuid;
  if not found then raise exception using errcode = '42501', message = 'AKSES_DITOLAK'; end if;
  if dok.versi_tampil_id is distinct from (data->>'versi_id')::uuid then raise exception 'DOKUMEN_SUDAH_BERUBAH'; end if;
  insert into hrd.dokumen_konfirmasi (karyawan_id, versi_id) values (karyawan,dok.versi_konfirmasi_id)
    on conflict do nothing;
end $$;

create or replace function public.hrd_onboarding_saya(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare karyawan text := hrd.karyawan_komunikasi();
begin
  perform hrd.periksa_team_outlet(array['owner','manager','hrd']);
  return (
    select jsonb_build_object('id', k.id, 'nama', coalesce(nullif(k.nama_panggilan, ''), k.nama_lengkap),
      'outlet', o.nama, 'jabatan', k.jabatan,
      'langkah', (select jsonb_agg(to_jsonb(l) order by l.langkah) from hrd.langkah_onboarding(k.id) l),
      'spk', (select id from hrd.spk where karyawan_id = k.id))
    from hrd.karyawan k join hrd.outlet o on o.id = k.outlet_id
    where k.id = karyawan and exists (select from hrd.onboarding_langkah l where l.karyawan_id = k.id));
end $$;

create or replace function public.hrd_pratinjau_spk(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform hrd.periksa_team_outlet();
  return (select to_jsonb(t) from hrd.template_spk(hrd.karyawan_komunikasi()) t);
end $$;

create or replace function public.hrd_tandatangani_spk(data jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  karyawan text := hrd.karyawan_komunikasi();
  template record;
  isi_final jsonb;
  png bytea;
  perangkat_baru text := left(btrim(coalesce(data->>'perangkat','')),512);
  hasil uuid;
begin
  perform hrd.periksa_team_outlet();
  if karyawan is null then raise exception using errcode = '42501', message = 'AKSES_DITOLAK'; end if;
  if data->'dibaca' is distinct from 'true'::jsonb then raise exception 'SPK_BELUM_DIBACA'; end if;
  if coalesce(length(data->>'png'),0) not between 60 and 273068
    or data->>'png' !~ '^[A-Za-z0-9+/]+={0,2}$' then raise exception 'PNG_TIDAK_VALID'; end if;
  begin
    png := decode(data->>'png','base64');
  exception when invalid_parameter_value then
    raise exception 'PNG_TIDAK_VALID';
  end;
  if octet_length(png) not between 45 and 204800
    or substring(png from 1 for 16) <> decode('89504e470d0a1a0a0000000d49484452','hex')
    or substring(png from octet_length(png)-11) <> decode('0000000049454e44ae426082','hex')
    or substring(png from 17 for 4) not between decode('00000001','hex') and decode('00000800','hex')
    or substring(png from 21 for 4) not between decode('00000001','hex') and decode('00000800','hex')
    then raise exception 'PNG_TIDAK_VALID'; end if;
  perform from hrd.karyawan k where k.id = karyawan for update;
  if exists (select from hrd.spk where karyawan_id = karyawan) then raise exception 'SPK_SUDAH_DITANDATANGANI'; end if;
  select * into template from hrd.template_spk(karyawan);
  if not found then raise exception 'TEMPLATE_SPK_TIDAK_TERSEDIA'; end if;
  if template.versi_id::text is distinct from data->>'versi_id'
    or template.kolom is distinct from data->'kolom' then raise exception 'SPK_SUDAH_BERUBAH'; end if;
  isi_final := hrd.isi_template_spk(template.isi,template.kolom);
  insert into hrd.spk(karyawan_id,versi_template_id,isi,tanda_tangan,ditandatangani,akun,perangkat,sidik)
  values (karyawan,template.versi_id,isi_final,png,statement_timestamp(),auth.uid(),
    coalesce(nullif(perangkat_baru,''),'Tidak tersedia'),extensions.digest(convert_to(isi_final::text,'UTF8') || png,'sha256'))
  returning id into hasil;
  return hasil;
end $$;

create or replace function public.hrd_spk_saya(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform hrd.periksa_team_outlet();
  return (select jsonb_build_object('id', s.id, 'isi', s.isi, 'png', replace(encode(s.tanda_tangan,'base64'),chr(10),''),
    'ditandatangani', s.ditandatangani, 'sidik', encode(s.sidik,'hex'))
    from hrd.spk s where s.karyawan_id = hrd.karyawan_komunikasi());
end $$;

create or replace function public.hrd_menu_onboarding(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare karyawan text := hrd.karyawan_komunikasi();
begin
  perform hrd.periksa_team_outlet();
  return jsonb_build_object(
    'aktif', exists (select from hrd.langkah_onboarding(karyawan) l where not l.tuntas),
    'tim', exists (select from hrd.karyawan k where k.id = karyawan and k.jabatan in ('SPV','Wakil SPV'))
  );
end $$;

create or replace function public.hrd_daftar_onboarding(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  peran text := public.peran_saya()::text;
  outlet_spv text;
begin
  perform hrd.periksa_team_outlet(array['owner','hrd']);
  if peran not in ('owner','hrd') then
    select outlet_id into outlet_spv from hrd.karyawan
      where id = hrd.karyawan_komunikasi() and jabatan in ('SPV','Wakil SPV');
    if not found then raise exception using errcode = '42501', message = 'AKSES_DITOLAK'; end if;
  end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id',k.id,'nama',k.nama_lengkap,'outlet',o.nama,
    'langkah', l.langkah, 'pengingat', l.jumlah < 7 and now() >= l.mulai + interval '5 days') order by l.mulai desc, k.id)
    from hrd.karyawan k join hrd.outlet o on o.id = k.outlet_id cross join lateral (
      select jsonb_agg(to_jsonb(x) order by x.langkah) langkah, min(x.mulai) mulai,
        count(*) filter (where x.tuntas) jumlah from hrd.langkah_onboarding(k.id) x
    ) l
    where l.langkah is not null and (outlet_spv is null or k.outlet_id = outlet_spv)), '[]');
end $$;

create or replace function public.hrd_centang_onboarding(data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  peran text := public.peran_saya()::text;
  langkah_baru smallint := (data->>'langkah')::smallint;
  sasaran text := data->>'id';
begin
  perform hrd.periksa_team_outlet(array['owner','hrd']);
  if langkah_baru is null or langkah_baru not between 5 and 7 or
    (peran not in ('owner','hrd') and (langkah_baru <> 5 or not exists (
      select from hrd.karyawan petugas join hrd.karyawan k on k.outlet_id = petugas.outlet_id
        where petugas.id = hrd.karyawan_komunikasi() and petugas.jabatan in ('SPV','Wakil SPV') and k.id = sasaran)))
  then raise exception using errcode = '42501', message = 'AKSES_DITOLAK'; end if;

  update hrd.onboarding_langkah set selesai = coalesce(selesai,statement_timestamp()), pelaku = coalesce(pelaku,auth.uid())
    where karyawan_id = sasaran and langkah = langkah_baru;
  if not found then raise exception 'LANGKAH_TIDAK_DITEMUKAN'; end if;
end $$;

create or replace function public.hrd_baca_lampiran_broadcast(berkas text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from hrd.broadcast b join hrd.broadcast_penerima p on p.broadcast_id = b.id
    where b.lampiran = berkas and p.karyawan_id = hrd.karyawan_komunikasi())
$$;

create or replace function public.hrd_baca_gambar_dokumen(berkas text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.peran_saya()::text in ('owner','hrd') or exists (
    select from hrd.panduan_karyawan(hrd.karyawan_komunikasi()) d
      join hrd.dokumen_versi v on v.id = d.versi_tampil_id
    where v.isi @> jsonb_build_array(jsonb_build_object('jenis','gambar','berkas',berkas)))
  or (hrd.karyawan_komunikasi() is not null and exists (
    select from (
      select t.isi from hrd.template_spk(hrd.karyawan_komunikasi()) t
      union all
      select s.isi from hrd.spk s where s.karyawan_id = hrd.karyawan_komunikasi()
    ) t where t.isi @> jsonb_build_array(jsonb_build_object('jenis','gambar','berkas',berkas))));
$$;

create or replace function privat.hrd_boleh_baca_foto(jalur text) returns boolean
language sql stable security definer set search_path='' as $$
  select case
    when split_part(jalur,'/',2)='ktp'
      then public.peran_saya() in ('owner','hrd') and exists(
        select from hrd.foto_akses where pelaku=auth.uid() and foto_akses.jalur=hrd_boleh_baca_foto.jalur and sampai>now())
    when split_part(jalur,'/',2)='karyawan'
      then (public.peran_saya() in ('owner','hrd') and exists(select from hrd.karyawan where foto=jalur))
        or (exists(select from hrd.karyawan where id=hrd.karyawan_komunikasi() and foto=jalur))
    else false
  end
$$;

create or replace function privat.hrd_boleh_unggah_foto(jalur text) returns boolean
language sql stable security definer set search_path='' as $$
  select jalur ~ ('^' || auth.uid()::text || '/(karyawan|ktp)/[a-f0-9-]{36}[.]jpg$')
    and (hrd.karyawan_komunikasi() is not null or hrd.pendaftar(auth.uid()))
$$;
