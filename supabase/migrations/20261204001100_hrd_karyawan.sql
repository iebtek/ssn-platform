create schema hrd;
revoke all on schema hrd from public, anon, authenticated;

create table hrd.outlet (
  id text primary key check (length(id) between 1 and 20),
  nama text not null unique,
  aktif boolean not null default true
);

insert into hrd.outlet (id, nama) values
  ('00', 'Central Kitchen'), ('01', 'Loceret'), ('02', 'Warujayeng'),
  ('03', 'Kaliombo'), ('04', 'Pare'), ('05', 'Caruban'), ('HO', 'Head Office');

create table hrd.karyawan (
  id text primary key check (length(btrim(id)) between 1 and 40),
  akun_id uuid unique references auth.users(id) on delete set null,
  outlet_id text not null references hrd.outlet(id),
  nama_lengkap text not null check (length(btrim(nama_lengkap)) between 1 and 120),
  nama_panggilan text,
  nama_majoo text,
  jabatan text not null check (jabatan in ('Staff', 'SPV', 'Wakil SPV', 'Kasir')),
  tampil_di_web boolean not null default false,
  wajib_absen boolean not null default false,
  tarif_jam_khusus numeric check (tarif_jam_khusus >= 0),
  setor_tunai_tetap numeric check (setor_tunai_tetap >= 0),
  skema_manual text,
  tanggal_tercatat date,
  batas_onboarding date,
  status_onboarding text,
  status_spk text,
  status_seragam text,
  status_meeting text,
  status_grup text,
  tempat_lahir text,
  tanggal_lahir date,
  alamat text,
  provinsi text,
  kota text,
  kode_pos text,
  jenis_kelamin text,
  ukuran_seragam text,
  telepon text,
  email text check (email is null or email = lower(btrim(email))),
  bank text,
  nama_pemilik_rekening text,
  foto text,
  tanggal_keluar date,
  jenis_resign text check (jenis_resign in ('baik-baik', 'mendadak', 'dikeluarkan')),
  id_head_office text,
  jenis_resign_ho text,
  tanggal_keluar_ho date,
  menggantikan_id text,
  catatan text,
  dibuat_pada timestamptz not null default now()
);

create index hrd_karyawan_outlet on hrd.karyawan (outlet_id, id);
create index hrd_karyawan_email on hrd.karyawan (email) where email is not null;

create table hrd.karyawan_rahasia (
  karyawan_id text primary key references hrd.karyawan(id) on delete cascade,
  nik text,
  kk text,
  nomor_rekening text,
  shopeepay text,
  gopay text,
  ovo text,
  foto_ktp text
);

create table hrd.karyawan_riwayat (
  id bigint generated always as identity primary key,
  karyawan_id text not null references hrd.karyawan(id),
  pelaku uuid references auth.users(id) on delete set null default auth.uid(),
  aksi text not null,
  sebelum jsonb,
  sesudah jsonb,
  waktu timestamptz not null default now()
);

create index hrd_riwayat_karyawan on hrd.karyawan_riwayat (karyawan_id, id desc);

create table hrd.pengajuan_data (
  id uuid primary key default gen_random_uuid(),
  pengaju_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  karyawan_id text references hrd.karyawan(id),
  outlet_id text references hrd.outlet(id),
  jenis text not null check (jenis in ('daftar_baru', 'perubahan', 'hubungkan_akun')),
  status text not null default 'Menunggu' check (status in ('Menunggu', 'Disetujui', 'Ditolak')),
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  catatan text,
  pemeriksa_id uuid references auth.users(id) on delete set null,
  diperiksa_pada timestamptz,
  dibuat_pada timestamptz not null default now()
);

create unique index hrd_pengajuan_menunggu on hrd.pengajuan_data (pengaju_id) where status = 'Menunggu';

alter table hrd.outlet enable row level security;
alter table hrd.karyawan enable row level security;
alter table hrd.karyawan_rahasia enable row level security;
alter table hrd.karyawan_riwayat enable row level security;
alter table hrd.pengajuan_data enable row level security;
revoke all on all tables in schema hrd from public, anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('hrd-foto', 'hrd-foto', false, 2097152, array['image/jpeg']);
