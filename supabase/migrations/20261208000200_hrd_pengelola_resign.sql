create table hrd.pengajuan_foto_riwayat (
  id bigint generated always as identity primary key,
  pengajuan_id uuid not null references hrd.pengajuan_data(id) on delete cascade,
  pelaku uuid references auth.users(id) on delete set null default auth.uid(),
  waktu timestamptz not null default now()
);
alter table hrd.pengajuan_foto_riwayat enable row level security;

create function hrd.ada_owner_tetap(kecuali uuid) returns boolean
language sql stable set search_path='' as $$
  select exists(select from public.undangan u
    where u.id<>kecuali and u.aktif and u.peran='owner'
      and not exists(select from public.profil p join hrd.karyawan k on k.akun_id=p.id
        where p.undangan_id=u.id and k.tanggal_keluar is not null))
$$;
revoke all on function hrd.ada_owner_tetap(uuid) from public,anon,authenticated;

create or replace function privat.jaga_undangan() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.alamat := lower(trim(new.alamat));
    return new;
  end if;
  if tg_op='UPDATE' and (new.peran is distinct from old.peran or new.aktif is distinct from old.aktif)
    and exists(select from public.profil p join hrd.karyawan k on k.akun_id=p.id
      where p.undangan_id=old.id and k.tanggal_keluar is not null) then
    raise exception 'Aktifkan kembali karyawan sebelum mengubah akses.';
  end if;
  if old.peran = 'owner' and old.aktif and
     (tg_op = 'DELETE' or new.peran <> 'owner' or not new.aktif) then
    -- Serialisasi dua penurunan Owner di transaksi terpisah.
    perform pg_advisory_xact_lock(260111, 1);
    if not hrd.ada_owner_tetap(old.id) then
      raise exception 'OWNER_TERAKHIR';
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end
$$;

create or replace function hrd.proyeksi(k hrd.karyawan, admin boolean) returns jsonb
language sql stable set search_path='' as $$
  select (to_jsonb(k) - 'akun_id' - 'pilihan_pendaftar' - 'email' - 'telepon' - 'alamat' - 'tempat_lahir' - 'tanggal_lahir'
      - 'provinsi' - 'kota' - 'kode_pos' - 'jenis_kelamin' - 'ukuran_seragam' - 'bank' - 'jenis_rekening' - 'nama_pemilik_rekening' - 'foto')
    || case when admin then jsonb_build_object(
      'email', k.email, 'telepon', k.telepon, 'alamat', k.alamat, 'tempat_lahir', k.tempat_lahir,
      'tanggal_lahir', k.tanggal_lahir, 'provinsi', k.provinsi, 'kota', k.kota, 'kode_pos', k.kode_pos,
      'jenis_kelamin', k.jenis_kelamin, 'ukuran_seragam', k.ukuran_seragam, 'bank', k.bank, 'jenis_rekening', k.jenis_rekening,
      'nama_pemilik_rekening', k.nama_pemilik_rekening, 'foto', k.foto) else '{}'::jsonb end
    || jsonb_build_object('outlet',(select o.nama from hrd.outlet o where o.id=k.outlet_id), 'peran',u.peran,'akun',
      case
        when k.tanggal_keluar < (now() at time zone 'Asia/Jakarta')::date or u.aktif=false
          or (not k.tampil_di_web and (u.peran='crew' or k.akun_id is null)) then 'Nonaktif'
        when k.akun_id is not null and u.id is not null then 'Aktif'
        when u.peran='crew' then 'Undangan siap'
        else 'Perlu dicek HRD'
      end)
  from (select 1) s left join public.undangan u on u.alamat=k.email
$$;

create or replace function public.hrd_daftar_karyawan() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare admin boolean := public.peran_saya() in ('owner','hrd');
begin
  perform hrd.periksa(array['owner','hrd','manager']::public.peran[]);
  return jsonb_build_object(
    'karyawan', coalesce((select jsonb_agg(hrd.proyeksi(k,false) order by k.nama_lengkap,k.id) from hrd.karyawan k),'[]'),
    'pengajuan', case when admin then coalesce((
      select jsonb_agg(jsonb_build_object('id',p.id,'jenis',p.jenis,
        'nama_lengkap',coalesce(k.nama_lengkap,p.data->>'nama_lengkap'),'outlet_id',p.outlet_id,'jabatan',coalesce(k.jabatan,p.data->>'jabatan'),
        'dibuat_pada',p.dibuat_pada) order by p.dibuat_pada)
      from hrd.pengajuan_data p left join hrd.karyawan k on k.id=p.karyawan_id where p.status='Menunggu'
    ),'[]') else '[]'::jsonb end,
    'pengelola', case when public.peran_saya()='owner' then coalesce((
      select jsonb_agg(to_jsonb(u) order by u.alamat)
      from public.undangan u where u.peran<>'crew' and not exists(
        select from hrd.karyawan k left join public.profil p on p.id=k.akun_id
        where p.undangan_id=u.id or k.email=u.alamat)
    ),'[]'::jsonb) else '[]'::jsonb end,
    'sudah_impor', exists(select from hrd.impor_awal));
end $$;

create or replace function public.hrd_detail_karyawan(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  peran public.peran := public.peran_saya();
  k hrd.karyawan;
  hasil jsonb;
begin
  if peran is not null and not (data ? 'id') then
    select * into k from hrd.karyawan where akun_id=auth.uid();
    if k.id is null then perform hrd.periksa(array['owner','hrd','manager','crew']::public.peran[]); end if;
  else
    perform hrd.periksa(array['owner','hrd','manager','crew']::public.peran[]);
    if peran='crew' then select * into k from hrd.karyawan where akun_id=auth.uid();
    else select * into k from hrd.karyawan where id=data->>'id'; end if;
  end if;
  if k.id is null then return null; end if;
  hasil := hrd.proyeksi(k, peran<>'manager' or not (data ? 'id'));
  if peran in ('owner','hrd') and data ? 'id' then
    hasil := hasil || jsonb_build_object('telepon',hrd.masker(k.telepon));
  end if;
  if peran in ('owner','hrd','crew') or not (data ? 'id') then
    hasil := hasil || jsonb_build_object('rahasia', (
      select hrd.rahasia_ringkas(r) from hrd.karyawan_rahasia r where r.karyawan_id=k.id));
  end if;
  if peran in ('owner','hrd','manager') then
    hasil := hasil || jsonb_build_object('riwayat', coalesce((
      select jsonb_agg(to_jsonb(r)-'pelaku' || jsonb_build_object('peran',u.peran) order by r.waktu desc,r.id desc)
      from (select catatan.*, case when pelaku is not null then dense_rank() over(order by pelaku) end as pelaku_grup
      from (
        select id,aksi,pelaku,sebelum,sesudah,waktu from hrd.karyawan_riwayat where karyawan_id=k.id
        union all
        select -f.id,'Buka foto KTP',f.pelaku,null,null,f.waktu
        from hrd.pengajuan_foto_riwayat f join hrd.pengajuan_data p on p.id=f.pengajuan_id
        where p.karyawan_id=k.id) catatan
      where peran<>'manager' or aksi in ('Ubah data kerja','resign','Aktifkan kembali')
        order by waktu desc,id desc limit 50) r
      left join public.profil p on p.id=r.pelaku left join public.undangan u on u.id=p.undangan_id
    ),'[]'));
  end if;
  return hasil;
end $$;

create or replace function public.hrd_ubah_karyawan(data jsonb) returns text
language plpgsql security definer set search_path='' as $$
declare
  awal hrd.karyawan;
  akhir hrd.karyawan;
begin
  perform hrd.periksa(array['owner','hrd']::public.peran[]);
  select * into strict awal from hrd.karyawan where id=data->>'id' for update;
  akhir := jsonb_populate_record(awal,coalesce((
    select jsonb_object_agg(key,value) from jsonb_each(data)
    where key in ('nama_lengkap','nama_panggilan','outlet_id','jabatan','tanggal_tercatat','catatan')
  ),'{}'::jsonb));
  update hrd.karyawan set outlet_id=akhir.outlet_id,jabatan=akhir.jabatan,
    nama_lengkap=btrim(akhir.nama_lengkap),nama_panggilan=akhir.nama_panggilan,
    tanggal_tercatat=akhir.tanggal_tercatat,catatan=akhir.catatan
    where id=awal.id returning * into akhir;
  if akhir is distinct from awal then
    insert into hrd.karyawan_riwayat(karyawan_id,aksi,sebelum,sesudah)
      values(awal.id,'Ubah data kerja',hrd.proyeksi(awal,false),hrd.proyeksi(akhir,false));
  end if;
  return awal.id;
end $$;

create or replace function public.hrd_akses_karyawan(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  k hrd.karyawan;
  tindakan text := data->>'aksi';
  tgl date;
  alasan text:=nullif(btrim(data->>'alasan'),'');
  undangan uuid;
begin
  perform hrd.periksa(array['owner','hrd']::public.peran[]);
  select * into strict k from hrd.karyawan where id=data->>'id' for update;
  if k.tanggal_keluar is not null and tindakan<>'aktifkan_kembali' then
    raise exception 'Aktifkan kembali karyawan sebelum mengubah akses.';
  end if;
  if tindakan='resign' then
    tgl := (data->>'tanggal_keluar')::date;
    if tgl is null or not coalesce(data->>'jenis_resign' in ('baik-baik','mendadak','dikeluarkan'),false) then
      raise exception 'Pilih jenis resign dan isi tanggal keluar.';
    end if;
    perform pg_advisory_xact_lock(260111,1);
    select u.id into undangan from public.profil p join public.undangan u on u.id=p.undangan_id
    where p.id=k.akun_id and u.peran='owner' and u.aktif;
    if undangan is not null and not hrd.ada_owner_tetap(undangan) then
      raise exception 'Owner terakhir tidak dapat di-resign.';
    end if;
    update hrd.karyawan set tanggal_keluar=tgl,jenis_resign=data->>'jenis_resign' where id=k.id;
  elsif tindakan='aktifkan_kembali' then
    if k.tanggal_keluar is null then raise exception 'Karyawan belum resign.'; end if;
    if alasan is null then raise exception 'Isi alasan aktifkan kembali.'; end if;
    update hrd.karyawan set tanggal_keluar=null,jenis_resign=null where id=k.id;
  elsif tindakan='cabut' then
    update public.undangan u set aktif=false where u.alamat=k.email
      and (k.akun_id is not null or (u.peran='crew'
        and not exists(select from hrd.karyawan lama where lama.email=k.email and lama.id<>k.id and lama.tampil_di_web)));
    update hrd.karyawan set tampil_di_web=false where id=k.id;
  elsif tindakan='kirim_ulang' then
    if k.akun_id is not null then raise exception 'Karyawan sudah memiliki akun aktif.'; end if;
    perform hrd.aktifkan_crew(k.id,null,k.email);
  else raise exception 'Aksi akun belum dikenal.';
  end if;
  insert into hrd.karyawan_riwayat(karyawan_id,aksi,sebelum,sesudah)
    select k.id,case when tindakan='aktifkan_kembali' then 'Aktifkan kembali' else tindakan end,
      hrd.proyeksi(k,false), hrd.proyeksi(l,false) || case when tindakan='aktifkan_kembali'
        then jsonb_build_object('alasan',alasan) else '{}'::jsonb end from hrd.karyawan l where id=k.id;
end $$;

create function public.hrd_ganti_peran_karyawan(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  k hrd.karyawan;
  id_undangan uuid;
  peran_baru public.peran;
begin
  perform hrd.periksa(array['owner']::public.peran[]);
  peran_baru:=(data->>'peran')::public.peran;
  select * into strict k from hrd.karyawan where id=data->>'id' for update;
  if k.tanggal_keluar is not null then raise exception 'Aktifkan kembali karyawan sebelum mengganti peran.'; end if;
  select u.id into id_undangan from public.undangan u where u.alamat=k.email;
  if id_undangan is null or peran_baru is null then raise exception 'Undangan karyawan tidak ditemukan.'; end if;
  update public.undangan set peran=peran_baru where id=id_undangan;
  insert into hrd.karyawan_riwayat(karyawan_id,aksi,sesudah)
    values(k.id,'Ganti peran',jsonb_build_object('peran_baru',peran_baru));
end $$;

create or replace function public.hrd_buka_rahasia(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare k hrd.karyawan;
begin
  perform hrd.periksa(array['owner','hrd']::public.peran[]);
  select * into k from hrd.karyawan where id=data->>'id';
  if not found then return null; end if;
  insert into hrd.karyawan_riwayat(karyawan_id,aksi) values(k.id,'Buka data rahasia');
  return jsonb_build_object('telepon',k.telepon) || coalesce((
    select to_jsonb(r)-array['karyawan_id','foto_ktp'] from hrd.karyawan_rahasia r where r.karyawan_id=k.id
  ),'{}'::jsonb);
end $$;

create function public.hrd_buka_foto_ktp(data jsonb) returns text
language plpgsql security definer set search_path='' as $$
declare foto text;
begin
  perform hrd.periksa(array['owner','hrd']::public.peran[]);
  select foto_ktp into foto from hrd.karyawan_rahasia where karyawan_id=data->>'id';
  if foto is null then return null; end if;
  insert into hrd.karyawan_riwayat(karyawan_id,aksi) values(data->>'id','Buka foto KTP');
  insert into hrd.foto_akses(pelaku,jalur,sampai) values(auth.uid(),foto,now()+interval '2 minutes')
    on conflict(pelaku,jalur) do update set sampai=excluded.sampai;
  return foto;
end $$;

create function public.hrd_foto_pengajuan(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  p hrd.pengajuan_data;
  foto text;
  buka_ktp boolean:=coalesce((data->>'buka_ktp')::boolean,false);
begin
  perform hrd.periksa(array['owner','hrd']::public.peran[]);
  select * into p from hrd.pengajuan_data where id=(hrd_foto_pengajuan.data->>'id')::uuid and status='Menunggu' for share;
  if not found then return null; end if;
  foto:=nullif(p.data->>case when buka_ktp then 'foto_ktp' else 'foto' end,'');
  if foto is not null then
    if buka_ktp then insert into hrd.pengajuan_foto_riwayat(pengajuan_id) values(p.id); end if;
    insert into hrd.foto_akses(pelaku,jalur,sampai) values(auth.uid(),foto,now()+interval '2 minutes')
      on conflict(pelaku,jalur) do update set sampai=excluded.sampai;
  end if;
  if buka_ktp then return jsonb_build_object('foto',foto); end if;
  return jsonb_build_object('foto',foto,'ada_foto_ktp',nullif(p.data->>'foto_ktp','') is not null)
    || case when p.jenis='hubungkan_akun' then jsonb_build_object(
      'gmail_lama',(select left(nullif(k.email,''),3)||'•••@'||split_part(k.email,'@',2)
        from hrd.karyawan k where k.id=p.karyawan_id),
      'gmail_baru',(select a.email from auth.users a where a.id=p.pengaju_id)
    ) else '{}'::jsonb end;
end $$;

create function privat.hrd_boleh_baca_pratinjau(jalur text) returns boolean
language sql stable security definer set search_path='' as $$
  select public.peran_saya() in ('owner','hrd') and exists(
    select from hrd.foto_akses a where a.pelaku=auth.uid() and a.jalur=hrd_boleh_baca_pratinjau.jalur and a.sampai>now())
$$;
revoke all on function privat.hrd_boleh_baca_pratinjau(text) from public,anon,authenticated;
grant execute on function privat.hrd_boleh_baca_pratinjau(text) to authenticated;
create policy hrd_baca_pratinjau on storage.objects for select to authenticated
  using (bucket_id='hrd-foto' and (select privat.hrd_boleh_baca_pratinjau(name)));

revoke all on function public.hrd_ganti_peran_karyawan(jsonb),public.hrd_buka_foto_ktp(jsonb),public.hrd_foto_pengajuan(jsonb)
  from public,anon,authenticated;
grant execute on function public.hrd_ganti_peran_karyawan(jsonb),public.hrd_buka_foto_ktp(jsonb),public.hrd_foto_pengajuan(jsonb)
  to authenticated;
