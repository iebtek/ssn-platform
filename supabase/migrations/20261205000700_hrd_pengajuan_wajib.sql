alter table hrd.karyawan add column jenis_rekening text check (jenis_rekening in ('bank','e-wallet'));

create or replace function hrd.proyeksi(k hrd.karyawan, admin boolean) returns jsonb
language sql stable set search_path='' as $$
  select (to_jsonb(k) - 'akun_id' - 'email' - 'telepon' - 'alamat' - 'tempat_lahir' - 'tanggal_lahir'
      - 'provinsi' - 'kota' - 'kode_pos' - 'jenis_kelamin' - 'ukuran_seragam' - 'bank' - 'jenis_rekening' - 'nama_pemilik_rekening' - 'foto')
    || case when admin then jsonb_build_object(
      'email', k.email, 'telepon', k.telepon, 'alamat', k.alamat, 'tempat_lahir', k.tempat_lahir,
      'tanggal_lahir', k.tanggal_lahir, 'provinsi', k.provinsi, 'kota', k.kota, 'kode_pos', k.kode_pos,
      'jenis_kelamin', k.jenis_kelamin, 'ukuran_seragam', k.ukuran_seragam, 'bank', k.bank, 'jenis_rekening', k.jenis_rekening,
      'nama_pemilik_rekening', k.nama_pemilik_rekening, 'foto', k.foto) else '{}'::jsonb end
    || jsonb_build_object('outlet',(select o.nama from hrd.outlet o where o.id=k.outlet_id), 'akun',
      case
        when not k.tampil_di_web or k.tanggal_keluar < (now() at time zone 'Asia/Jakarta')::date or u.aktif=false then 'Nonaktif'
        when k.akun_id is not null and u.peran='crew' then 'Aktif'
        when u.peran='crew' then 'Undangan siap'
        else 'Perlu dicek HRD'
      end)
  from (select 1) s left join public.undangan u on u.alamat=k.email
$$;

create or replace function hrd.saring_data(data jsonb, jenis text) returns jsonb
language sql immutable set search_path='' as $$
  select coalesce(jsonb_object_agg(e.key,e.value),'{}') from jsonb_each(data) e
  where e.key=any(case when jenis='hubungkan_akun' then array['nama_lengkap']
    else array['nama_lengkap','nama_panggilan','tempat_lahir','tanggal_lahir','alamat','provinsi','kota','kode_pos',
      'jenis_kelamin','ukuran_seragam','telepon','jenis_rekening','bank','nama_pemilik_rekening','nik','kk','nomor_rekening',
      'shopeepay','gopay','ovo','foto','foto_ktp'] ||
      case when jenis='daftar_baru' then array['jabatan'] else array[]::text[] end end)
$$;

create or replace function hrd.simpan_isi(id_karyawan text, data jsonb) returns void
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
    telepon=akhir.telepon, jenis_rekening=akhir.jenis_rekening, bank=akhir.bank, nama_pemilik_rekening=akhir.nama_pemilik_rekening, foto=akhir.foto
    where id=id_karyawan;
  if data ?| array['nik','kk','nomor_rekening','shopeepay','gopay','ovo','foto_ktp'] then
    insert into hrd.karyawan_rahasia(karyawan_id) values(id_karyawan) on conflict do nothing;
    select (jsonb_populate_record(r,data)).* into rahasia from hrd.karyawan_rahasia r where karyawan_id=id_karyawan;
    update hrd.karyawan_rahasia set nik=rahasia.nik,kk=rahasia.kk,nomor_rekening=rahasia.nomor_rekening,
      shopeepay=rahasia.shopeepay,gopay=rahasia.gopay,ovo=rahasia.ovo,foto_ktp=rahasia.foto_ktp where karyawan_id=id_karyawan;
  end if;
end $$;

create function hrd.periksa_isian_pengajuan(isi jsonb, jenis text, outlet text) returns void
language plpgsql immutable set search_path='' as $$
declare
  kolom record;
  jenis_berubah boolean := jenis='perubahan' and isi ? 'jenis_rekening';
begin
  if jenis='daftar_baru' and coalesce(outlet !~ '[^[:space:]]',true) then
    raise exception using errcode='P15D1',message='Pilih outlet.';
  end if;
  for kolom in select * from (values
    ('jabatan','jabatan'), ('nama_lengkap','nama lengkap'), ('nama_panggilan','nama panggilan'),
    ('tempat_lahir','tempat lahir'), ('tanggal_lahir','tanggal lahir'), ('alamat','alamat'),
    ('provinsi','provinsi'), ('kota','kota/kabupaten'), ('kode_pos','kode pos'), ('jenis_kelamin','jenis kelamin'),
    ('ukuran_seragam','ukuran seragam'), ('telepon','nomor HP'), ('nik','NIK'), ('kk','nomor KK'),
    ('jenis_rekening','jenis rekening'), ('bank','nama bank atau e-wallet'),
    ('nomor_rekening','nomor rekening atau e-wallet'), ('nama_pemilik_rekening','nama pemilik rekening'),
    ('foto','foto karyawan'), ('foto_ktp','foto KTP')
  ) daftar(kunci,label)
  loop
    if (jenis='daftar_baru' or isi ? kolom.kunci or
        (jenis_berubah and kolom.kunci in ('bank','nomor_rekening','nama_pemilik_rekening')))
      and (jsonb_typeof(isi->kolom.kunci) is distinct from 'string'
        or not (isi->>kolom.kunci ~ '[^[:space:]]')) then
      raise exception using errcode='P15D1',message='Lengkapi ' || kolom.label || '.';
    end if;
  end loop;
  if isi ? 'jenis_rekening' and isi->>'jenis_rekening' not in ('bank','e-wallet') then
    raise exception using errcode='P15D1',message='Pilih jenis rekening Bank atau E-wallet.';
  end if;
end $$;
revoke all on function hrd.periksa_isian_pengajuan(jsonb,text,text) from public,anon,authenticated;

create or replace function public.hrd_ajukan_data(data jsonb) returns uuid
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
  elsif jenis='perubahan' and public.peran_saya()='crew' then
    select * into strict k from hrd.karyawan where akun_id=uid;
    outlet := k.outlet_id;
  else raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  if jsonb_typeof(data->'isi') is distinct from 'object' or length((data->'isi')::text)>25000 then
    raise exception 'Data pengajuan belum valid.';
  end if;
  isi := hrd.saring_data(data->'isi',jenis);
  if jenis in ('daftar_baru','perubahan') then
    perform hrd.periksa_isian_pengajuan(isi, jenis, outlet);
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
    values(uid,k.id,outlet,jenis,isi) returning id into hasil;
  return hasil;
exception when unique_violation then raise exception 'Masih ada pengajuan yang menunggu persetujuan.';
end $$;
