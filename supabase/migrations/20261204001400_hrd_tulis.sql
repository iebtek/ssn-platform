create sequence hrd.nomor_karyawan;

create function hrd.saring_data(data jsonb, jenis text) returns jsonb
language sql immutable set search_path='' as $$
  select coalesce(jsonb_object_agg(e.key,e.value),'{}') from jsonb_each(data) e
  where e.key=any(case when jenis='hubungkan_akun' then array['nama_lengkap']
    else array['nama_lengkap','nama_panggilan','tempat_lahir','tanggal_lahir','alamat','provinsi','kota','kode_pos',
      'jenis_kelamin','ukuran_seragam','telepon','bank','nama_pemilik_rekening','nik','kk','nomor_rekening',
      'shopeepay','gopay','ovo','foto','foto_ktp'] ||
      case when jenis='daftar_baru' then array['jabatan'] else array[]::text[] end end)
$$;

create function hrd.foto_sendiri(jalur text, jenis text, uid uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select jalur is null or (jalur ~ ('^' || uid::text || '/' || jenis || '/[a-f0-9-]{36}[.]jpg$')
    and exists(select from storage.objects where bucket_id='hrd-foto' and name=jalur))
$$;

create function hrd.isi_riwayat(karyawan hrd.karyawan, kolom jsonb) returns jsonb
language sql stable set search_path='' as $$
  select coalesce(jsonb_object_agg(e.key,e.value),'{}')
  from jsonb_each(hrd.proyeksi(karyawan,true) || coalesce((
    select hrd.rahasia_ringkas(r) || jsonb_build_object('foto_ktp',case when r.foto_ktp is not null then 'Tersedia' end)
    from hrd.karyawan_rahasia r where r.karyawan_id=karyawan.id
  ),'{}')) e where kolom ? e.key and e.key<>'foto'
$$;

create function hrd.simpan_isi(id_karyawan text, data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  awal hrd.karyawan;
  akhir hrd.karyawan;
  rahasia hrd.karyawan_rahasia;
begin
  select * into strict awal from hrd.karyawan where id=id_karyawan for update;
  akhir := jsonb_populate_record(awal,data);
  update hrd.karyawan set nama_lengkap=btrim(akhir.nama_lengkap), nama_panggilan=akhir.nama_panggilan,
    tempat_lahir=akhir.tempat_lahir, tanggal_lahir=akhir.tanggal_lahir, alamat=akhir.alamat, provinsi=akhir.provinsi,
    kota=akhir.kota, kode_pos=akhir.kode_pos, jenis_kelamin=akhir.jenis_kelamin, ukuran_seragam=akhir.ukuran_seragam,
    telepon=akhir.telepon, bank=akhir.bank, nama_pemilik_rekening=akhir.nama_pemilik_rekening, foto=akhir.foto
    where id=id_karyawan;
  if data ?| array['nik','kk','nomor_rekening','shopeepay','gopay','ovo','foto_ktp'] then
    insert into hrd.karyawan_rahasia(karyawan_id) values(id_karyawan) on conflict do nothing;
    select (jsonb_populate_record(r,data)).* into rahasia from hrd.karyawan_rahasia r where karyawan_id=id_karyawan;
    update hrd.karyawan_rahasia set nik=rahasia.nik,kk=rahasia.kk,nomor_rekening=rahasia.nomor_rekening,
      shopeepay=rahasia.shopeepay,gopay=rahasia.gopay,ovo=rahasia.ovo,foto_ktp=rahasia.foto_ktp where karyawan_id=id_karyawan;
  end if;
end $$;

create function hrd.aktifkan_crew(id_karyawan text, uid uuid, alamat text, ganti_email boolean default false) returns void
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
  if ganti_email and k.email is distinct from alamat then
    update public.undangan u set aktif=false where u.alamat=k.email and u.peran='crew'
      and not exists(select from hrd.karyawan lama where lama.email=k.email and lama.id<>k.id and lama.tampil_di_web);
  end if;
  update hrd.karyawan set email=aktifkan_crew.alamat,akun_id=uid where id=k.id;
end $$;

create function public.hrd_ajukan_data(data jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare
  jenis text := data->>'jenis';
  isi jsonb;
  uid uuid := auth.uid();
  k hrd.karyawan;
  outlet text;
  hasil uuid;
begin
  if jenis in ('daftar_baru','hubungkan_akun') and hrd.pendaftar(uid) then
    outlet := data->>'outlet_id';
    if not exists(select from hrd.outlet o where o.id=outlet and o.aktif) then raise exception 'Pilih outlet.'; end if;
  elsif jenis='perubahan' and public.peran_saya()='crew' then
    select * into strict k from hrd.karyawan where akun_id=uid;
    outlet := k.outlet_id;
  else raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  if jsonb_typeof(data->'isi') is distinct from 'object' or length((data->'isi')::text)>25000 then
    raise exception 'Data pengajuan belum valid.';
  end if;
  isi := hrd.saring_data(data->'isi',jenis);
  if isi='{}' or ((jenis<>'perubahan' or isi ? 'nama_lengkap') and
    coalesce(length(btrim(isi->>'nama_lengkap')),0) not between 1 and 120) then raise exception 'Isi nama lengkap.'; end if;
  if jenis='daftar_baru' and not coalesce(isi->>'jabatan' in ('Staff','SPV','Wakil SPV','Kasir'),false) then
    raise exception 'Pilih jabatan.';
  end if;
  if not hrd.foto_sendiri(isi->>'foto','karyawan',uid) or not hrd.foto_sendiri(isi->>'foto_ktp','ktp',uid) then
    raise exception 'Foto pengajuan belum tersedia.';
  end if;
  insert into hrd.pengajuan_data(pengaju_id,karyawan_id,outlet_id,jenis,data)
    values(uid,k.id,outlet,jenis,isi) returning id into hasil;
  return hasil;
exception when unique_violation then raise exception 'Masih ada pengajuan yang menunggu persetujuan.';
end $$;

create function public.hrd_periksa_pengajuan(data jsonb) returns text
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
    sebelum := hrd.isi_riwayat(k,p.data);
    perform hrd.simpan_isi(k.id,p.data);
  else
    if not hrd.pendaftar(p.pengaju_id) then raise exception 'Pendaftar sudah tidak aktif.'; end if;
    select alamat_pendaftar into alamat from public.profil where id=p.pengaju_id;
    if p.jenis='daftar_baru' then
      loop
        insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,wajib_absen,tanggal_tercatat,batas_onboarding,status_onboarding)
        values((case when p.outlet_id ~ '^0[0-5]$' then right(p.outlet_id,1) else p.outlet_id end) || '-' ||
          nextval('hrd.nomor_karyawan'),p.outlet_id,btrim(p.data->>'nama_lengkap'),p.data->>'jabatan',true,true,
          (now() at time zone 'Asia/Jakarta')::date,(now() at time zone 'Asia/Jakarta')::date + 5,'Belum selesai')
        on conflict(id) do nothing returning * into k;
        exit when found;
      end loop;
      perform hrd.simpan_isi(k.id,p.data);
    else
      select * into k from hrd.karyawan where id=data->>'karyawan_id' and outlet_id=p.outlet_id for update;
      if not found then raise exception 'Pilih karyawan dari outlet pengajuan.'; end if;
      sebelum := hrd.proyeksi(k,false) || jsonb_build_object('email',k.email);
    end if;
    perform hrd.aktifkan_crew(k.id,p.pengaju_id,alamat,p.jenis='hubungkan_akun');
  end if;
  select * into strict k from hrd.karyawan where id=k.id;
  insert into hrd.karyawan_riwayat(karyawan_id,aksi,sebelum,sesudah)
    values(k.id,p.jenis,sebelum,case
      when p.jenis='perubahan' then hrd.isi_riwayat(k,p.data)
      when p.jenis='hubungkan_akun' then hrd.proyeksi(k,false) || jsonb_build_object('email',k.email)
      else hrd.proyeksi(k,false) end);
  update hrd.pengajuan_data set status='Disetujui', karyawan_id=k.id, catatan=catatan_baru,
    pemeriksa_id=auth.uid(),diperiksa_pada=now() where id=p.id;
  return k.id;
end $$;

create function public.hrd_ubah_karyawan(data jsonb) returns text
language plpgsql security definer set search_path='' as $$
declare
  awal hrd.karyawan;
  akhir hrd.karyawan;
begin
  perform hrd.periksa(array['owner','hrd']::public.peran[]);
  select * into strict awal from hrd.karyawan where id=data->>'id' for update;
  akhir := jsonb_populate_record(awal,data);
  update hrd.karyawan set outlet_id=akhir.outlet_id,jabatan=akhir.jabatan,tampil_di_web=akhir.tampil_di_web,
    wajib_absen=akhir.wajib_absen,tarif_jam_khusus=akhir.tarif_jam_khusus,setor_tunai_tetap=akhir.setor_tunai_tetap,
    skema_manual=akhir.skema_manual,menggantikan_id=akhir.menggantikan_id,catatan=akhir.catatan
    where id=awal.id returning * into akhir;
  if akhir is distinct from awal then
    insert into hrd.karyawan_riwayat(karyawan_id,aksi,sebelum,sesudah)
      values(awal.id,'Ubah data kerja',hrd.proyeksi(awal,false),hrd.proyeksi(akhir,false));
  end if;
  return awal.id;
end $$;

create function public.hrd_akses_karyawan(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  k hrd.karyawan;
  tindakan text := data->>'aksi';
  tgl date;
begin
  perform hrd.periksa(array['owner','hrd']::public.peran[]);
  select * into strict k from hrd.karyawan where id=data->>'id' for update;
  if tindakan='resign' then
    tgl := (data->>'tanggal_keluar')::date;
    if tgl is null or not coalesce(data->>'jenis_resign' in ('baik-baik','mendadak','dikeluarkan'),false) then
      raise exception 'Pilih jenis resign dan isi tanggal keluar.';
    end if;
    update hrd.karyawan set tanggal_keluar=tgl,jenis_resign=data->>'jenis_resign' where id=k.id;
  elsif tindakan='cabut' then
    update public.undangan u set aktif=false where u.alamat=k.email and u.peran='crew'
      and (k.akun_id is not null or not exists(select from hrd.karyawan lama where lama.email=k.email and lama.id<>k.id and lama.tampil_di_web));
    update hrd.karyawan set tampil_di_web=false where id=k.id;
  elsif tindakan='kirim_ulang' then
    if k.akun_id is not null then raise exception 'Karyawan sudah memiliki akun aktif.'; end if;
    perform hrd.aktifkan_crew(k.id,null,k.email);
  else raise exception 'Aksi akun belum dikenal.';
  end if;
  insert into hrd.karyawan_riwayat(karyawan_id,aksi,sebelum,sesudah)
    select k.id, tindakan,hrd.proyeksi(k,false),hrd.proyeksi(l,false) from hrd.karyawan l where id=k.id;
end $$;

revoke all on all functions in schema hrd from public,anon,authenticated;
revoke all on function public.hrd_ajukan_data(jsonb),public.hrd_periksa_pengajuan(jsonb),
  public.hrd_ubah_karyawan(jsonb),public.hrd_akses_karyawan(jsonb) from public,anon,authenticated;
grant execute on function public.hrd_ajukan_data(jsonb),public.hrd_periksa_pengajuan(jsonb),
  public.hrd_ubah_karyawan(jsonb),public.hrd_akses_karyawan(jsonb) to authenticated;
