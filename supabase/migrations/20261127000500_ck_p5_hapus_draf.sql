-- Kunci kepala dokumen seperti ck.dokumen agar Void, Hapus, dan Simpan Final
-- tidak bisa memakai status lama bila berjalan bersamaan.
create function ck.aksi_draf_stok(pref text, data jsonb, hapus boolean)
returns jsonb language plpgsql set search_path = '' as $$
declare
  tabel text;
  kunci_baris text;
  dokumen uuid;
  status_lama text;
begin
  perform ck.periksa_akses();
  dokumen := nullif(data->>'id', '')::uuid;
  select t, fk into strict tabel, kunci_baris
    from (values ('SO', 'stok_opname', 'opname_id'),
                 ('ST', 'stok_terbuang', 'terbuang_id')) as jenis(p, t, fk)
   where p = pref;
  execute format('select status from ck.%I where id = $1 for update', tabel)
    into status_lama using dokumen;

  if status_lama is null then raise exception 'TIDAK_DITEMUKAN'; end if;
  if not hapus then
    if status_lama <> 'Tersimpan' then raise exception 'VOID_HANYA_FINAL'; end if;
    return ck.dokumen(pref, data, true);
  end if;
  if status_lama <> 'Draf' then raise exception 'DOKUMEN_TERKUNCI'; end if;

  execute format('delete from ck.%I where %I = $1', tabel || '_baris', kunci_baris)
    using dokumen;
  delete from ck.riwayat_status where jenis_dokumen = pref and dokumen_id = dokumen;
  execute format('delete from ck.%I where id = $1', tabel) using dokumen;
  return jsonb_build_object('id', dokumen);
end
$$;
revoke all on function ck.aksi_draf_stok(text, jsonb, boolean) from public, anon, authenticated;

create function public.ck_hapus_opname_draf(data jsonb)
returns jsonb language sql security definer set search_path = '' as $$
  select ck.aksi_draf_stok('SO', data, true)
$$;

create function public.ck_hapus_terbuang_draf(data jsonb)
returns jsonb language sql security definer set search_path = '' as $$
  select ck.aksi_draf_stok('ST', data, true)
$$;

create or replace function public.ck_void_opname(data jsonb)
returns jsonb language sql security definer set search_path = '' as $$
  select ck.aksi_draf_stok('SO', data, false)
$$;

create or replace function public.ck_void_terbuang(data jsonb)
returns jsonb language sql security definer set search_path = '' as $$
  select ck.aksi_draf_stok('ST', data, false)
$$;

revoke all on function public.ck_hapus_opname_draf(jsonb), public.ck_hapus_terbuang_draf(jsonb)
  from public, anon;
grant execute on function public.ck_hapus_opname_draf(jsonb), public.ck_hapus_terbuang_draf(jsonb)
  to authenticated;
