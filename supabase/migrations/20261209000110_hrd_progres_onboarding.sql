create or replace function public.hrd_centang_onboarding(data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  nomor smallint;
  batalkan boolean;
  lama hrd.onboarding_langkah;
begin
  perform hrd.periksa(array['owner','manager','hrd']::public.peran[]);
  nomor := (data->>'langkah')::smallint;
  batalkan := coalesce((data->>'batal')::boolean,false);
  if nomor is null or nomor not between 5 and 7 then
    raise exception using errcode = '42501', message = 'AKSES_DITOLAK';
  end if;
  select * into lama from hrd.onboarding_langkah
    where karyawan_id=data->>'id' and langkah=nomor for update;
  if not found then raise exception 'LANGKAH_TIDAK_DITEMUKAN'; end if;
  if batalkan = (lama.selesai is null) then return; end if;
  update hrd.onboarding_langkah set selesai=case when batalkan then null else statement_timestamp() end,
    pelaku=case when batalkan then null else auth.uid() end
    where karyawan_id=lama.karyawan_id and langkah=nomor;
  insert into hrd.karyawan_riwayat(karyawan_id,aksi,sebelum,sesudah)
    values(lama.karyawan_id,case when batalkan then 'Batalkan centang onboarding' else 'Centang onboarding' end,
      jsonb_build_object('langkah',nomor,'tuntas',lama.selesai is not null),
      jsonb_build_object('langkah',nomor,'tuntas',not batalkan));
end $$;

-- Proyeksi bacaan dan progres dipakai detail dan daftar tanpa status tersimpan.
create function hrd.ringkasan_onboarding(karyawan text) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'mulai',min(l.mulai),'jumlah',count(*) filter(where l.tuntas),
    'selesai',case when count(*) filter(where l.tuntas)=7 then max(l.selesai) end,
    'langkah',jsonb_agg(to_jsonb(l) order by l.langkah),
    'spk',(select id from hrd.spk s where s.karyawan_id=karyawan),
    'kelompok',hrd.kelompok_karyawan(k.outlet_id))
  from hrd.karyawan k cross join lateral hrd.langkah_onboarding(k.id) l
  where k.id=karyawan group by k.outlet_id
$$;

create function public.hrd_detail_onboarding(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform hrd.periksa(array['owner','manager','hrd']::public.peran[]);
  return hrd.ringkasan_onboarding(data->>'id');
end $$;

create function public.hrd_ringkasan_onboarding(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform hrd.periksa(array['owner','manager','hrd']::public.peran[]);
  return (with berjalan as materialized (
    select k.id,k.nama_lengkap as nama,k.outlet_id,o.nama as outlet,
      p->>'kelompok' as kelompok,(p->>'mulai')::timestamptz as mulai,(p->>'jumlah')::int as jumlah,
      case when now() > (p->>'mulai')::timestamptz + interval '5 days' then 'lewat_5_hari'
        when not exists (select from jsonb_array_elements(p->'langkah') l
                         where (l->>'langkah')::int <= 4 and not (l->>'tuntas')::boolean) then 'menunggu_hrd'
        else 'menunggu_karyawan' end as yang_ditunggu,
      exists (select from jsonb_array_elements(p->'langkah') l
              where (l->>'langkah')::int = 3 and (l->>'total')::int = 0) as sop_kosong
    from hrd.karyawan k join hrd.outlet o on o.id=k.outlet_id
    cross join lateral hrd.ringkasan_onboarding(k.id) progres(p)
    where (k.tanggal_keluar is null or k.tanggal_keluar > (now() at time zone 'Asia/Jakarta')::date)
      and (p->>'jumlah')::int < 7)
  select jsonb_build_object(
    'berjalan',coalesce((select jsonb_agg(to_jsonb(b)-'sop_kosong' order by mulai,id) from berjalan b),'[]'),
    'kelompok_tanpa_sop',coalesce((select jsonb_agg(kelompok order by kelompok)
      from (select distinct kelompok from berjalan where sop_kosong) g),'[]')));
end $$;

create function public.hrd_pengingat_onboarding(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare karyawan text;
begin
  perform hrd.periksa_team_outlet();
  karyawan := hrd.karyawan_komunikasi();
  if not exists(select from hrd.langkah_onboarding(karyawan) l where not l.tuntas) then
    return jsonb_build_object('spk_belum',false,'panduan_belum',0);
  end if;
  return jsonb_build_object(
    'spk_belum',exists(select from hrd.langkah_onboarding(karyawan) l where l.langkah=4 and not l.tuntas),
    'panduan_belum',(select count(*) from hrd.panduan_karyawan(karyawan) d
      where d.ikut_onboarding and not exists(select from hrd.dokumen_konfirmasi c
        where c.karyawan_id=karyawan and c.versi_id=d.versi_konfirmasi_id)));
end $$;

revoke all on function hrd.ringkasan_onboarding(text) from public,anon,authenticated;
revoke all on function public.hrd_detail_onboarding(jsonb), public.hrd_ringkasan_onboarding(jsonb),
  public.hrd_pengingat_onboarding(jsonb) from public,anon;
grant execute on function public.hrd_detail_onboarding(jsonb), public.hrd_ringkasan_onboarding(jsonb),
  public.hrd_pengingat_onboarding(jsonb) to authenticated;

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
      where peran<>'manager' or aksi in ('Ubah data kerja','resign','Aktifkan kembali','Centang onboarding','Batalkan centang onboarding','Tandai tidak perlu pengganti')
        order by waktu desc,id desc limit 50) r
      left join public.profil p on p.id=r.pelaku left join public.undangan u on u.id=p.undangan_id
    ),'[]'));
  end if;
  return hasil;
end $$;
