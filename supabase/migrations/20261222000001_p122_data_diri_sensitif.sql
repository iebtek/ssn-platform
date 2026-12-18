-- Proyeksi tiga bidang memakai tautan auth, termasuk ketika email master berbeda.
create function hrd.p122_data_sensitif(karyawan hrd.karyawan) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object('nik',nullif(btrim(r.nik),''),'nomor_rekening',nullif(btrim(r.nomor_rekening),''),
    'email_login',nullif(btrim(a.email),''))
  from (select 1) s
  left join hrd.karyawan_rahasia r on r.karyawan_id=karyawan.id
  left join auth.users a on a.id=karyawan.akun_id
$$;

create function hrd.p122_rahasia_ringkas(data hrd.karyawan_rahasia) returns jsonb
language sql immutable set search_path='' as $$
  select hrd.rahasia_ringkas(data) || jsonb_build_object(
    'nik',case when nullif(btrim(data.nik),'') is null then null
      when length(btrim(data.nik))<=4 then '••••' else hrd.masker(btrim(data.nik)) end,
    'nomor_rekening',case when nullif(btrim(data.nomor_rekening),'') is null then null
      when length(btrim(data.nomor_rekening))<=4 then '••••' else hrd.masker(btrim(data.nomor_rekening)) end)
$$;

create or replace function public.hrd_buka_rahasia(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  k hrd.karyawan;
  nilai jsonb;
begin
  perform hrd.periksa(array['owner','hrd']::public.peran[]);
  select * into k from hrd.karyawan where id=data->>'id';
  if not found then return null; end if;
  if data->>'bagian'='kontak' then
    nilai:=jsonb_build_object('telepon',k.telepon) || coalesce((
      select jsonb_build_object('shopeepay',r.shopeepay,'gopay',r.gopay,'ovo',r.ovo)
      from hrd.karyawan_rahasia r where r.karyawan_id=k.id
    ),'{}'::jsonb);
    insert into hrd.karyawan_riwayat(karyawan_id,aksi,waktu,sesudah)
      values(k.id,'Buka kontak dan e-wallet',clock_timestamp(),jsonb_build_object(
        'jenis',(select coalesce(jsonb_agg(bidang order by bidang),'[]'::jsonb) from jsonb_object_keys(jsonb_strip_nulls(nilai)) bidang),
        'peran_pelaku',public.peran_saya()));
  else
    nilai:=hrd.p122_data_sensitif(k);
    insert into hrd.karyawan_riwayat(karyawan_id,aksi,waktu,sesudah)
      values(k.id,'Buka data sensitif',clock_timestamp(),jsonb_build_object(
        'jenis',(select coalesce(jsonb_agg(bidang order by bidang),'[]'::jsonb) from jsonb_object_keys(jsonb_strip_nulls(nilai)) bidang),
        'peran_pelaku',public.peran_saya()));
  end if;
  return nilai;
end $$;

create function public.hrd_buka_data_diri() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare k hrd.karyawan;
begin
  perform hrd.periksa(array['crew']::public.peran[]);
  select * into k from hrd.karyawan where id=hrd.karyawan_komunikasi();
  if not found then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
  return hrd.p122_data_sensitif(k);
end $$;

create or replace function public.hrd_data_diri(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare karyawan text := hrd.karyawan_komunikasi();
begin
  if karyawan is null then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
  return (select (hrd.proyeksi(k,true)-array['pilihan_pendaftar','email']) || jsonb_build_object(
    'rahasia',hrd.p122_rahasia_ringkas(r),'email_login',case when public.peran_saya()='crew' then hrd.samarkan_alamat(nullif(a.email,'')) end)
    from hrd.karyawan k left join hrd.karyawan_rahasia r on r.karyawan_id=k.id
    left join auth.users a on a.id=k.akun_id where k.id=karyawan);
end $$;

create or replace function public.hrd_detail_karyawan(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  peran public.peran := public.peran_saya();
  k hrd.karyawan;
  hasil jsonb;
  email_login text;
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
  -- Alamat kontak lama boleh dipakai sebagai petunjuk akun. Proyeksi tetap tersamar.
  if hasil ? 'email' then
    hasil:=hasil || jsonb_build_object('email',hrd.samarkan_alamat(nullif(k.email,'')));
  end if;
  if peran in ('owner','hrd') and data ? 'id' then
    select hrd.samarkan_alamat(nullif(a.email,'')) into email_login from auth.users a where a.id=k.akun_id;
    hasil:=hasil || jsonb_build_object('email_login',email_login,'terakhir_buka_rahasia',(
      select jsonb_build_object('waktu',r.waktu,'peran',r.sesudah->>'peran_pelaku')
        from hrd.karyawan_riwayat r where r.karyawan_id=k.id and r.aksi='Buka data sensitif'
        order by r.waktu desc,r.id desc limit 1));
  end if;
  if peran in ('owner','hrd','crew') or not (data ? 'id') then
    hasil := hasil || jsonb_build_object('rahasia', (
      select hrd.p122_rahasia_ringkas(r) from hrd.karyawan_rahasia r where r.karyawan_id=k.id));
  end if;
  if peran in ('owner','hrd','manager') then
    hasil := hasil || jsonb_build_object('riwayat', coalesce((
      select jsonb_agg(to_jsonb(r)-array['pelaku','sebelum','sesudah'] || jsonb_build_object(
        'sebelum',case when r.sebelum ? 'email' then r.sebelum || jsonb_build_object('email',hrd.samarkan_alamat(r.sebelum->>'email')) else r.sebelum end,
        'sesudah',case when r.sesudah ? 'email' then r.sesudah || jsonb_build_object('email',hrd.samarkan_alamat(r.sesudah->>'email')) else r.sesudah end,
        'peran',coalesce(r.sesudah->>'peran_pelaku',u.peran::text)) order by r.waktu desc,r.id desc)
      from (select catatan.*, case when pelaku is not null then dense_rank() over(order by pelaku) end as pelaku_grup
      from (
        select id,aksi,pelaku,sebelum,sesudah,waktu from hrd.karyawan_riwayat where karyawan_id=k.id
        union all
        select -f.id,'Buka foto KTP',f.pelaku,null,null,f.waktu
        from hrd.pengajuan_foto_riwayat f join hrd.pengajuan_data p on p.id=f.pengajuan_id
        where p.karyawan_id=k.id) catatan
      where peran<>'manager' or aksi in ('Ubah data kerja','resign','Aktifkan kembali','Centang onboarding','Batalkan centang onboarding','Tandai tidak perlu pengganti')
        order by waktu desc,id desc limit 50) r
      left join public.profil p on p.id=r.pelaku left join public.undangan u on u.id=p.undangan_id
    ),'[]'));
  end if;
  return hasil;
end $$;

revoke all on function hrd.p122_data_sensitif(hrd.karyawan),hrd.p122_rahasia_ringkas(hrd.karyawan_rahasia)
  from public,anon,authenticated;
revoke all on function public.hrd_buka_rahasia(jsonb),public.hrd_buka_data_diri() from public,anon;
grant execute on function public.hrd_buka_rahasia(jsonb),public.hrd_buka_data_diri() to authenticated;
