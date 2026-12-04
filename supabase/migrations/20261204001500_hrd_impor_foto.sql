create function public.hrd_impor_karyawan(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  masukan jsonb;
  k hrd.karyawan;
  uid uuid;
  jumlah integer := 0;
  undangan integer := 0;
  ditinjau integer := 0;
begin
  perform hrd.periksa(array['owner']::public.peran[]);
  if jsonb_typeof(data) is distinct from 'array' or jsonb_array_length(data) not between 1 and 2000 then
    raise exception 'Impor membutuhkan 1–2.000 baris karyawan.';
  end if;
  insert into hrd.impor_awal(pelaku) values(auth.uid()) on conflict do nothing;
  if not found then raise exception 'Impor awal sudah dilakukan.'; end if;
  if exists(select from jsonb_array_elements(data) x group by lower(btrim(x->>'id')) having count(*)>1) then
    raise exception 'ID karyawan ganda.';
  end if;
  for masukan in select * from jsonb_array_elements(data) loop
    masukan := (select coalesce(jsonb_object_agg(key,case when value='""'::jsonb then 'null'::jsonb else value end),'{}')
      from jsonb_each(masukan - array['foto','foto_ktp','akun_id','dibuat_pada']));
    k := jsonb_populate_record(null::hrd.karyawan,masukan);
    if k.tampil_di_web is null or k.wajib_absen is null then raise exception 'Lengkapi status tampil dan wajib absen.'; end if;
    insert into hrd.karyawan (id,outlet_id,nama_lengkap,nama_majoo,jabatan,tampil_di_web,wajib_absen,tarif_jam_khusus,setor_tunai_tetap,
      skema_manual,tanggal_tercatat,batas_onboarding,status_onboarding,status_spk,status_seragam,status_meeting,status_grup,email,
      tanggal_keluar,jenis_resign,id_head_office,jenis_resign_ho,tanggal_keluar_ho,menggantikan_id,catatan)
    values(btrim(k.id),k.outlet_id,k.nama_lengkap,k.nama_majoo,k.jabatan,k.tampil_di_web,k.wajib_absen,k.tarif_jam_khusus,k.setor_tunai_tetap,
      k.skema_manual,k.tanggal_tercatat,k.batas_onboarding,k.status_onboarding,k.status_spk,k.status_seragam,k.status_meeting,k.status_grup,
      lower(btrim(k.email)),k.tanggal_keluar,k.jenis_resign,k.id_head_office,k.jenis_resign_ho,k.tanggal_keluar_ho,k.menggantikan_id,k.catatan);
    perform hrd.simpan_isi(btrim(k.id),hrd.saring_data(masukan,'perubahan'));
    jumlah := jumlah+1;
  end loop;
  for k in select * from hrd.karyawan kandidat where kandidat.tampil_di_web
    and (kandidat.tanggal_keluar is null or kandidat.tanggal_keluar >= (now() at time zone 'Asia/Jakarta')::date)
    and exists(select from jsonb_array_elements(data) x where btrim(x->>'id')=kandidat.id)
  loop
    if not hrd.gmail(k.email) or (select count(*) from hrd.karyawan duplikat where duplikat.email=k.email)>1
      or exists(select from public.undangan u where u.alamat=k.email and (u.peran<>'crew' or not u.aktif))
    then ditinjau := ditinjau+1; continue; end if;
    select id into uid from public.profil where alamat_pendaftar=k.email and hrd.pendaftar(id);
    perform hrd.aktifkan_crew(k.id,uid,k.email);
    undangan := undangan+1;
  end loop;
  return jsonb_build_object('jumlah',jumlah,'undangan',undangan,'perlu_dicek',ditinjau);
end $$;

create table hrd.foto_akses (
  pelaku uuid not null references auth.users(id) on delete cascade,
  jalur text not null,
  sampai timestamptz not null,
  primary key(pelaku,jalur)
);
alter table hrd.foto_akses enable row level security;

create function public.hrd_buka_rahasia(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare r hrd.karyawan_rahasia;
begin
  perform hrd.periksa(array['owner','hrd']::public.peran[]);
  select * into r from hrd.karyawan_rahasia where karyawan_id=data->>'id';
  if r.karyawan_id is null then return null; end if;
  insert into hrd.karyawan_riwayat(karyawan_id,aksi) values(r.karyawan_id,'Buka data rahasia');
  if r.foto_ktp is not null then
    insert into hrd.foto_akses(pelaku,jalur,sampai) values(auth.uid(),r.foto_ktp,now()+interval '2 minutes')
      on conflict(pelaku,jalur) do update set sampai=excluded.sampai;
  end if;
  return to_jsonb(r)-'karyawan_id';
end $$;

create function privat.hrd_boleh_baca_foto(jalur text) returns boolean
language sql stable security definer set search_path='' as $$
  select case
    when split_part(jalur,'/',2)='ktp'
      then public.peran_saya() in ('owner','hrd') and exists(
        select from hrd.foto_akses where pelaku=auth.uid() and foto_akses.jalur=hrd_boleh_baca_foto.jalur and sampai>now())
    when split_part(jalur,'/',2)='karyawan'
      then (public.peran_saya() in ('owner','hrd') and exists(select from hrd.karyawan where foto=jalur))
        or (public.peran_saya()='crew' and exists(select from hrd.karyawan where akun_id=auth.uid() and foto=jalur))
    else false
  end
$$;

create function privat.hrd_boleh_unggah_foto(jalur text) returns boolean
language sql stable security definer set search_path='' as $$
  select jalur ~ ('^' || auth.uid()::text || '/(karyawan|ktp)/[a-f0-9-]{36}[.]jpg$')
    and (public.peran_saya()='crew' or hrd.pendaftar(auth.uid()))
$$;

revoke all on function privat.hrd_boleh_baca_foto(text),privat.hrd_boleh_unggah_foto(text) from public,anon,authenticated;
grant execute on function privat.hrd_boleh_baca_foto(text),privat.hrd_boleh_unggah_foto(text) to authenticated;
create policy hrd_unggah_foto on storage.objects for insert to authenticated
  with check (bucket_id='hrd-foto' and (select privat.hrd_boleh_unggah_foto(name)));
create policy hrd_baca_foto on storage.objects for select to authenticated
  using (bucket_id='hrd-foto' and (select privat.hrd_boleh_baca_foto(name)));

revoke all on function public.hrd_impor_karyawan(jsonb),public.hrd_buka_rahasia(jsonb) from public,anon,authenticated;
grant execute on function public.hrd_impor_karyawan(jsonb),public.hrd_buka_rahasia(jsonb) to authenticated;
