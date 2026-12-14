-- Satu temuan per orang dan hari yang terlihat pada tab Perlu dicek.
-- Pembaca peringatan ini tidak menyaring sumber penghitungan gaji.
create function hrd.p89_temuan_rekap(p_bulan date,p_sampai date)
returns table(karyawan text,tanggal date,outlet_id text)
language sql stable set search_path='' as $$
  select t.karyawan,t.tanggal,b.isi->>'outlet_id'
  from hrd.p48_temuan_periode(p_bulan,p_sampai) t
  join hrd.karyawan k on k.id=t.karyawan
  cross join lateral hrd.p48_kalender_hari(k.id,k.outlet_id,t.tanggal,statement_timestamp()) b
  where t.perlu_dicek and k.outlet_id<>'HO'
    and t.tanggal>=greatest(p_bulan,k.tanggal_tercatat)
    and (k.tanggal_keluar is null or t.tanggal<=k.tanggal_keluar)
    and b.isi->>'masuk' is not null and b.isi->>'pulang' is not null
$$;
revoke all on function hrd.p89_temuan_rekap(date,date) from public,anon,authenticated;

create or replace function public.hrd_p54_sumber(p_bulan date,p_aktor uuid) returns jsonb
language plpgsql stable security definer set search_path='' set jit=off as $$
declare
  arsip hrd.p54_periode_tutup;
  sumber jsonb;
  tanda text;
  perlu_dicek bigint;
begin
  perform hrd.p54_periksa_aktor(p_aktor,array['owner','manager','hrd','finance']::public.peran[]);
  perform hrd.p54_periksa_bulan(p_bulan);
  select * into arsip from hrd.p54_periode_tutup where bulan=p_bulan;
  select count(*) into perlu_dicek from hrd.p89_temuan_rekap(p_bulan,
    (statement_timestamp() at time zone 'Asia/Jakarta')::date);

  if arsip.bulan is null then
    sumber:=hrd.p54_masukan(p_bulan);
    -- Pagar tutup dan revisi slip tetap memakai tanda dari sumber hitung asli.
    tanda:=hrd.p54_tanda(p_bulan,sumber);
    sumber:=jsonb_set(sumber,'{temuan,perluDicek}',to_jsonb(perlu_dicek));
  else
    -- Ubah hanya peringatan yang dibaca oleh layar. Snapshot tersimpan tetap utuh.
    arsip.snapshot:=jsonb_set(arsip.snapshot,'{temuan,perluDicek}',to_jsonb(perlu_dicek));
  end if;
  return jsonb_build_object('ditutup',arsip.ditutup_pada,'snapshot',arsip.snapshot,'sumber',sumber,
    'tanda',tanda,'overlay',hrd.p54_overlay(p_bulan));
end $$;

alter function public.hrd_p86_beranda() rename to hrd_p89_beranda_dasar;
revoke all on function public.hrd_p89_beranda_dasar() from public,anon,authenticated;

create function public.hrd_p86_beranda() returns jsonb
language plpgsql stable security definer set search_path='' set jit=off as $$
declare
  dasar jsonb;
  hari date;
  periode date;
begin
  perform hrd.periksa(array['owner','manager','hrd']::public.peran[]);
  dasar := public.hrd_p89_beranda_dasar();
  hari := (dasar->>'hari')::date;
  periode := (dasar#>>'{gaji,bulan}')::date;

  return dasar || (
    with foto as (
      select f.outlet_id,o.nama,count(*) jumlah
      from hrd.p48_foto_data(hari-30,hari,'crew') f
      join hrd.outlet o on o.id=f.outlet_id
      cross join lateral jsonb_array_elements(f.bukti) b
      where not f.terkunci and b->>'status'='belum' and b->>'lokasi' in ('luar_radius','gps_gagal')
      group by f.outlet_id,o.nama
    ), pengganti as (
      select p.outlet_id,p.outlet_nama nama,count(*) jumlah
      from hrd.perlu_pengganti(null) p group by p.outlet_id,p.outlet_nama
    ), temuan as (
      select o.id outlet_id,o.nama,count(*) jumlah
      from hrd.p89_temuan_rekap(periode,hari) t join hrd.outlet o on o.id=t.outlet_id
      group by o.id,o.nama
    ), onboarding as (
      select k.outlet_id,o.nama,(l->>'langkah')::integer langkah,count(*) jumlah
      from jsonb_array_elements(public.hrd_ringkasan_onboarding('{}'::jsonb)->'berjalan') aktif
      join hrd.karyawan k on k.id=aktif->>'id'
      join hrd.outlet o on o.id=k.outlet_id
      cross join lateral jsonb_array_elements(hrd.ringkasan_onboarding(k.id)->'langkah') l
      where not (l->>'tuntas')::boolean
      group by k.outlet_id,o.nama,(l->>'langkah')::integer
    )
    select jsonb_build_object('gaji',(dasar->'gaji') || jsonb_build_object(
      'temuan',coalesce((select sum(t.jumlah) from temuan t),0)
    ),'rincian',jsonb_build_object(
      'foto',coalesce((select jsonb_agg(to_jsonb(f) order by f.outlet_id) from foto f),'[]'::jsonb),
      'batas_banding',hrd.batas_banding(hari)-interval '1 minute',
      'pengganti',coalesce((select jsonb_agg(to_jsonb(p) order by p.outlet_id) from pengganti p),'[]'::jsonb),
      'gaji',coalesce((select jsonb_agg(to_jsonb(t) order by t.outlet_id) from temuan t),'[]'::jsonb),
      'onboarding',coalesce((select jsonb_agg(to_jsonb(a) order by a.outlet_id,a.langkah) from onboarding a),'[]'::jsonb)
    ))
  );
end $$;

revoke all on function public.hrd_p86_beranda() from public,anon,authenticated;
grant execute on function public.hrd_p86_beranda() to authenticated;

-- Penerima saat ini tetap bisa dipertahankan meski sudah keluar dari daftar calon aktif.
-- Hak baca dan syarat calon pengganti mengikuti RPC asal.
create or replace function public.hrd_m2_penerima(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform hrd.periksa(array['owner','hrd']::public.peran[]);
  return coalesce((select jsonb_agg(jsonb_build_object(
      'id',r.id,'nama',r.nama_lengkap,'tetap',r.id=c.penerima
    ) order by (r.id=c.penerima) desc,r.nama_lengkap,r.id)
    from hrd.pengajuan a join hrd.pengajuan_kompensasi c on c.id=a.id
    join hrd.karyawan r on r.id=c.penerima or r.outlet_id=a.outlet_id
    where a.id=(data->>'id')::uuid and a.status='Menunggu HRD'
      and (r.id=c.penerima or (r.id<>c.absen and r.tampil_di_web
        and (r.tanggal_keluar is null or r.tanggal_keluar>=(statement_timestamp() at time zone 'Asia/Jakarta')::date)))
  ),'[]'::jsonb);
end $$;
