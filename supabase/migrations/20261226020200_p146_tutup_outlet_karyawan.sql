-- Keputusan Owner P146 (1 B + 2 A):
-- Tambah jumlah karyawan aktif pada snapshot outlet untuk dialog Tutup,
-- dan turunkan outlet_ditutup (khusus kolom ditutup eksplisit, bukan Belum lengkap)
-- pada daftar/detail karyawan tanpa mengubah data karyawan maupun rumus gaji.

create or replace function hrd.outlet_snapshot(o hrd.outlet) returns jsonb
language sql stable set search_path='' as $$
  with info as (
    select
      t.lintang,
      t.bujur,
      t.radius_meter,
      (t.outlet_id is not null and t.radius_meter > 0) as lokasi_terisi,
      exists(select 1 from hrd.jam_kerja_outlet j where j.outlet_id = o.id) as jam_terisi,
      exists(select 1 from hrd.wallet_outlet w where w.outlet_id = o.id and nullif(btrim(w.akun), '') is not null) as wallet_terisi,
      (select count(*)::integer from hrd.karyawan k
        where k.outlet_id = o.id
          and k.tampil_di_web
          and (k.tanggal_keluar is null or k.tanggal_keluar >= (now() at time zone 'Asia/Jakarta')::date)
      ) as karyawan_aktif
    from (select 1) s
    left join hrd.titik_logistik t on t.outlet_id = o.id
  )
  select jsonb_build_object(
    'kode', o.id,
    'nama', o.nama,
    'aktif', o.aktif,
    'status', case
      when not (info.lokasi_terisi and info.jam_terisi and info.wallet_terisi) then 'Belum lengkap'
      when o.aktif then 'Buka'
      else 'Tutup'
    end,
    'telepon', coalesce(o.telepon, ''),
    'whatsapp', coalesce(o.whatsapp, ''),
    'email', coalesce(o.email, ''),
    'provinsi', coalesce(o.provinsi, ''),
    'kota', coalesce(o.kota, ''),
    'alamat', coalesce(o.alamat, ''),
    'lintang', info.lintang,
    'bujur', info.bujur,
    'radius_meter', coalesce(info.radius_meter, 100),
    'lokasi_terisi', info.lokasi_terisi,
    'jam_terisi', info.jam_terisi,
    'wallet_terisi', info.wallet_terisi,
    'karyawan_aktif', info.karyawan_aktif,
    'dipakai', hrd.outlet_dipakai(o.id)
  )
  from info
$$;

create or replace function public.hrd_daftar_karyawan() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare admin boolean := public.peran_saya() in ('owner','hrd');
begin
  perform hrd.periksa(array['owner','hrd','manager']::public.peran[]);
  return jsonb_build_object(
    'karyawan', coalesce((
      select jsonb_agg(hrd.proyeksi(k,false) || jsonb_build_object(
        'outlet_ditutup', coalesce((select o.ditutup from hrd.outlet o where o.id = k.outlet_id), false),
        'onboarding_jumlah', progres.jumlah,
        'onboarding_total', progres.total,
        'onboarding_selesai', coalesce(progres.jumlah = progres.total,false)
      ) order by k.nama_lengkap,k.id)
      from hrd.karyawan k
      cross join lateral (
        select case when count(*) > 0 then count(*) filter (where l.tuntas) end as jumlah, count(*) as total
        from hrd.langkah_onboarding(k.id) l
      ) progres
    ),'[]'),
    'pengajuan', case when admin then coalesce((
      select jsonb_agg(jsonb_build_object('id',p.id,'jenis',p.jenis,
        'nama_lengkap',coalesce(k.nama_lengkap,p.data->>'nama_lengkap'),'outlet_id',p.outlet_id,'jabatan',coalesce(k.jabatan,p.data->>'jabatan'),
        'dibuat_pada',p.dibuat_pada) order by p.dibuat_pada)
      from hrd.pengajuan_data p left join hrd.karyawan k on k.id=p.karyawan_id where p.status='Menunggu'
    ),'[]') else '[]'::jsonb end,
    'pengelola', case when public.peran_saya()='owner' then coalesce((
      select jsonb_agg(to_jsonb(u) order by u.alamat)
      from public.undangan u where u.peran<>'crew' and not exists(
        select from hrd.karyawan k left join public.profil p on p.id=k.akun_id
        where p.undangan_id=u.id or k.email=u.alamat)
    ),'[]'::jsonb) else '[]'::jsonb end,
    'sudah_impor', exists(select from hrd.impor_awal));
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
  hasil := hrd.proyeksi(k, peran<>'manager' or not (data ? 'id'))
    || jsonb_build_object('outlet_ditutup', coalesce((select o.ditutup from hrd.outlet o where o.id = k.outlet_id), false));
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

revoke all on function hrd.outlet_snapshot(hrd.outlet) from public, anon, authenticated;
revoke all on function public.hrd_daftar_karyawan(), public.hrd_detail_karyawan(jsonb) from public, anon, authenticated;
grant execute on function public.hrd_daftar_karyawan(), public.hrd_detail_karyawan(jsonb) to authenticated;

