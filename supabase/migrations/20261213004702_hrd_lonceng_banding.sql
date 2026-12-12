create or replace function hrd.m2_kabar_baru(p_id uuid,p_nomor text,p_jenis text,p_peran public.peran)
returns integer language sql set search_path='' as $$
  select hrd.buat_pemberitahuan(case when p_jenis='banding' then 'Banding baru' else 'Pengajuan baru' end,
    'Pengajuan '||p_nomor||' menunggu verifikasi.',
    '/head-office/verifikasi-pengajuan/'||case when p_jenis='banding' then '?banding='||p_id else '' end,
    peran=>p_peran)
$$;

create or replace function hrd.m2_kabar_hasil(pengajuan hrd.pengajuan,hasil text)
returns integer language sql set search_path='' as $$
  select hrd.buat_pemberitahuan(case when pengajuan.jenis='banding' then 'Hasil banding' else 'Hasil pengajuan' end,
    'Pengajuan '||pengajuan.nomor||' '||lower(hasil)||'.',
    '/outlet/pengajuan-saya/'||case when pengajuan.jenis='banding' then '?banding='||pengajuan.id else '' end,
    akun=>k.akun_id)
  from hrd.karyawan k where k.id=pengajuan.pengaju and k.akun_id is not null
$$;
