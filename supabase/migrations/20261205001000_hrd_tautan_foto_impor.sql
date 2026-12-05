-- Tautan sumber sementara. Kolom foto aktif tetap berisi jalur Storage privat.
create table hrd.impor_foto_lama (
  karyawan_id text not null references hrd.karyawan(id) on delete cascade,
  jenis text not null check (jenis in ('karyawan', 'ktp')),
  tautan text not null check (tautan ~* '^https?://[^[:space:]]+$'),
  primary key (karyawan_id, jenis)
);

alter table hrd.impor_foto_lama enable row level security;
revoke all on table hrd.impor_foto_lama from public, anon, authenticated, service_role;

create function hrd.impor_master_dengan_tautan(data jsonb, ganti boolean default false) returns jsonb
language plpgsql set search_path='' as $$
declare
  hasil jsonb;
begin
  -- Fungsi lama memeriksa peran postgres dan menyimpan karyawan lebih dulu.
  hasil := hrd.impor_master(data, ganti);

  insert into hrd.impor_foto_lama(karyawan_id, jenis, tautan)
    select btrim(baris->>'id'), foto.jenis, foto.tautan
    from jsonb_array_elements(data) baris
    cross join lateral (values
      ('karyawan', nullif(btrim(baris->>'tautan_foto'), '')),
      ('ktp', nullif(btrim(baris->>'tautan_foto_ktp'), ''))
    ) foto(jenis, tautan)
    where foto.tautan is not null
    on conflict (karyawan_id, jenis) do update set tautan=excluded.tautan;

  return hasil;
end $$;

revoke all on function hrd.impor_master_dengan_tautan(jsonb, boolean) from public, anon, authenticated, service_role;
