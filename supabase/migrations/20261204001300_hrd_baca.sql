create extension if not exists pg_trgm with schema extensions;

create function hrd.periksa(peran_diizinkan public.peran[]) returns void
language plpgsql stable set search_path='' as $$
begin
  if not coalesce(public.peran_saya()=any(peran_diizinkan), false) then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
end $$;

create function hrd.masker(nilai text) returns text
language sql immutable set search_path='' as $$
  select case when nullif(nilai,'') is not null then '•••• ' || right(nilai,4) end
$$;

create function hrd.rahasia_ringkas(data hrd.karyawan_rahasia) returns jsonb
language sql immutable set search_path='' as $$
  select jsonb_build_object('nik', hrd.masker(data.nik), 'kk', hrd.masker(data.kk),
    'nomor_rekening', hrd.masker(data.nomor_rekening), 'shopeepay', hrd.masker(data.shopeepay),
    'gopay', hrd.masker(data.gopay), 'ovo', hrd.masker(data.ovo), 'ada_foto_ktp', data.foto_ktp is not null)
$$;

create function hrd.proyeksi(k hrd.karyawan, admin boolean) returns jsonb
language sql stable set search_path='' as $$
  select (to_jsonb(k) - 'akun_id' - 'email' - 'telepon' - 'alamat' - 'tempat_lahir' - 'tanggal_lahir'
      - 'provinsi' - 'kota' - 'kode_pos' - 'jenis_kelamin' - 'ukuran_seragam' - 'bank' - 'nama_pemilik_rekening' - 'foto')
    || case when admin then jsonb_build_object(
      'email', k.email, 'telepon', k.telepon, 'alamat', k.alamat, 'tempat_lahir', k.tempat_lahir,
      'tanggal_lahir', k.tanggal_lahir, 'provinsi', k.provinsi, 'kota', k.kota, 'kode_pos', k.kode_pos,
      'jenis_kelamin', k.jenis_kelamin, 'ukuran_seragam', k.ukuran_seragam, 'bank', k.bank,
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

create function public.hrd_outlet() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not hrd.pendaftar(auth.uid()) then perform hrd.periksa(array['crew','owner','hrd','manager']::public.peran[]); end if;
  return coalesce((select jsonb_agg(to_jsonb(o)-'aktif' order by o.id) from hrd.outlet o where o.aktif), '[]');
end $$;

create function public.hrd_daftar_karyawan() returns jsonb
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
    'sudah_impor', exists(select from hrd.impor_awal));
end $$;

create function public.hrd_detail_karyawan(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  peran public.peran := public.peran_saya();
  k hrd.karyawan;
  hasil jsonb;
begin
  perform hrd.periksa(array['owner','hrd','manager','crew']::public.peran[]);
  if peran='crew' then select * into k from hrd.karyawan where akun_id=auth.uid();
  else select * into k from hrd.karyawan where id=data->>'id'; end if;
  if k.id is null then return null; end if;
  hasil := hrd.proyeksi(k, peran<>'manager');
  if peran in ('owner','hrd','crew') then
    hasil := hasil || jsonb_build_object('rahasia', (
      select hrd.rahasia_ringkas(r) from hrd.karyawan_rahasia r where r.karyawan_id=k.id));
  end if;
  if peran in ('owner','hrd','manager') then
    hasil := hasil || jsonb_build_object('riwayat', coalesce((
      select jsonb_agg(to_jsonb(r)-'pelaku' || jsonb_build_object('peran',u.peran) order by r.id desc)
      from (select * from hrd.karyawan_riwayat where karyawan_id=k.id
        and (peran<>'manager' or aksi in ('Ubah data kerja','resign'))
        order by id desc limit 50) r
      left join public.profil p on p.id=r.pelaku left join public.undangan u on u.id=p.undangan_id
    ),'[]'));
  end if;
  return hasil;
end $$;

create function public.hrd_status_pengajuan() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not hrd.pendaftar(auth.uid()) then perform hrd.periksa(array['crew']::public.peran[]); end if;
  return (select to_jsonb(p) - 'data' - 'pengaju_id' - 'karyawan_id' - 'pemeriksa_id' from hrd.pengajuan_data p
    where p.pengaju_id=auth.uid() order by p.dibuat_pada desc limit 1);
end $$;

create function public.hrd_detail_pengajuan(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  p hrd.pengajuan_data;
  hasil jsonb;
begin
  perform hrd.periksa(array['owner','hrd']::public.peran[]);
  select * into p from hrd.pengajuan_data a where a.id=(hrd_detail_pengajuan.data->>'id')::uuid and a.status='Menunggu';
  if p.id is null then return null; end if;
  hasil := jsonb_build_object('id',p.id,'jenis',p.jenis,'outlet_id',p.outlet_id,'dibuat_pada',p.dibuat_pada,
    'baru',(p.data - array['nik','kk','nomor_rekening','shopeepay','gopay','ovo','foto_ktp']) ||
      jsonb_strip_nulls(hrd.rahasia_ringkas(jsonb_populate_record(null::hrd.karyawan_rahasia,p.data)) - 'ada_foto_ktp'),
    'lama',(select public.hrd_detail_karyawan(jsonb_build_object('id',k.id)) from hrd.karyawan k where k.id=p.karyawan_id),
    'kandidat',case when p.jenis='hubungkan_akun' then coalesce((
      select jsonb_agg(to_jsonb(c)-'skor' order by c.skor desc,c.id) from (
        select k.id,k.nama_lengkap,k.jabatan,extensions.similarity(lower(k.nama_lengkap),lower(p.data->>'nama_lengkap')) skor
        from hrd.karyawan k where k.outlet_id=p.outlet_id and k.akun_id is null and k.tampil_di_web
          and (k.tanggal_keluar is null or k.tanggal_keluar >= (now() at time zone 'Asia/Jakarta')::date)
        order by skor desc,k.id limit 3
      ) c
    ),'[]') else '[]'::jsonb end);
  return hasil;
end $$;

create table hrd.impor_awal (
  kunci boolean primary key default true check (kunci),
  pelaku uuid not null references auth.users(id),
  waktu timestamptz not null default now()
);
alter table hrd.impor_awal enable row level security;

revoke all on all functions in schema hrd from public, anon, authenticated;
revoke all on function public.hrd_outlet(),public.hrd_daftar_karyawan(),public.hrd_detail_karyawan(jsonb),
  public.hrd_status_pengajuan(),public.hrd_detail_pengajuan(jsonb) from public,anon,authenticated;
grant execute on function public.hrd_outlet(),public.hrd_daftar_karyawan(),public.hrd_detail_karyawan(jsonb),
  public.hrd_status_pengajuan(),public.hrd_detail_pengajuan(jsonb) to authenticated;
