-- Pertahankan kontrak jam P46 dan pulihkan versi CK yang dipakai hitung mundur sebelum 17 November.
with versi_awal as (
  update hrd.jam_kerja_outlet
  set jam_masuk=time '07:30', jam_pulang=time '15:30'
  where outlet_id='00' and berlaku_mulai=date '1900-01-01'
    and jam_masuk=time '07:00' and jam_pulang=time '15:00' and diubah_oleh is null
  returning *
)
insert into hrd.jam_kerja_outlet(outlet_id,berlaku_mulai,jam_masuk,jam_pulang,toleransi_telat_menit,
  batas_pulang_cepat_menit,mode_lembur,nominal_lembur)
select outlet_id,date '2026-11-17',time '07:00',time '15:00',toleransi_telat_menit,
  batas_pulang_cepat_menit,mode_lembur,nominal_lembur from versi_awal
on conflict (outlet_id,berlaku_mulai) do nothing;

-- P49: satu keputusan jadwal efektif per orang/tanggal, atau NULL jika belum diketahui.
create function hrd.riwayat_jadwal(p_karyawan text,p_tanggal date) returns text
language sql stable set search_path='' as $$ select null::text $$;

-- P48: status sah/perlu_dicek/foto_ditolak/ditolak_hrd, saat ditolak, dan atribut yang dicatat.
-- Satu baris efektif per orang/tanggal. Saat belum ada tinjauan, sumber mengembalikan nol baris.
create function hrd.riwayat_periksa(p_karyawan text,p_tanggal date)
returns table(status text,ditolak_pada timestamptz,atribut text[])
language sql stable set search_path='' as $$
  select null::text,null::timestamptz,null::text[] where false
$$;

-- P54: NULL berarti periode belum diketahui. Hanya nilai false yang menegaskan periode terbuka.
create function hrd.riwayat_periode_tertutup(p_bulan date) returns boolean
language sql stable set search_path='' as $$ select null::boolean $$;

create function hrd.batas_banding(p_tanggal date) returns timestamptz
language sql immutable strict set search_path='' as $$
  select (date_trunc('month',p_tanggal::timestamp)+interval '1 month 2 days') at time zone 'Asia/Jakarta'
$$;

create function hrd.fase_banding(p_tanggal date,p_sekarang timestamptz,p_ditolak timestamptz,p_tertutup boolean)
returns text language sql immutable set search_path='' as $$
  select case
    when p_tanggal is null or p_tanggal>(p_sekarang at time zone 'Asia/Jakarta')::date then 'tidak_tersedia'
    when p_tertutup is true then 'periode_tutup'
    when p_sekarang<hrd.batas_banding(p_tanggal) then 'normal'
    when p_ditolak>=hrd.batas_banding(p_tanggal) and p_ditolak<=p_sekarang and p_tertutup is false then 'tf2'
    else 'lewat'
  end
$$;

alter table hrd.pengajuan
  drop constraint pengajuan_rincian_check,
  add constraint pengajuan_rincian_check
    check (rincian in ('tidak_masuk','masuk_sebagian','lembur','lupa_absen','telat','penolakan_absen','tidak_hadir')),
  add column banding_ditolak_pada timestamptz,
  add column banding_tf2 boolean not null default false;

create function hrd.riwayat_absen_hari(p_karyawan text,p_outlet text,p_tanggal date,p_sekarang timestamptz)
returns jsonb language sql stable set search_path='' as $$
  with kejadian as (
    select min(a.waktu) filter (where a.jenis='masuk') at time zone 'Asia/Jakarta' as masuk,
      min(a.waktu) filter (where a.jenis='pulang') at time zone 'Asia/Jakarta' as pulang,
      coalesce(max(a.outlet_id) filter (where a.jenis='masuk'),max(a.outlet_id),p_outlet) as outlet_id,
      bool_or(a.lokasi in ('luar_radius','gps_gagal')) as perlu_dicek,
      max(a.sebab_cepat) as sebab_cepat
    from hrd.absen_kejadian a where a.subjek_id=p_karyawan and a.tanggal=p_tanggal
  ), izin as (
    select distinct on (a.rincian) a.rincian,a.masuk,a.pulang,a.sebab
    from hrd.pengajuan a where a.pengaju=p_karyawan and a.tanggal=p_tanggal
      and a.jenis='izin' and a.status='Disetujui'
    order by a.rincian,a.diperiksa desc nulls last,a.dibuat desc,a.id
  ), asal as (
    select k.*, trim(to_char(k.masuk,'HH24:MI:SS.US')) as jam_masuk,
      trim(to_char(k.pulang,'HH24:MI:SS.US')) as jam_pulang,
      hrd.riwayat_jadwal(p_karyawan,p_tanggal) as jadwal,
      kasus.izin_hari, kasus.sebagian, kasus.lembur,
      case when p.status in ('foto_ditolak','ditolak_hrd') and p.ditolak_pada<=p_sekarang then p.status end as penolakan,
      case when p.status in ('foto_ditolak','ditolak_hrd') and p.ditolak_pada<=p_sekarang then p.ditolak_pada end as ditolak_pada,
      case when p.status='sah' or k.masuk is null or k.pulang is null then false else coalesce(p.status='perlu_dicek',false)
        or coalesce(k.perlu_dicek,false) or coalesce(k.masuk::time>=time '20:00',false)
        or coalesce(k.pulang-k.masuk>interval '12 hours',false)
        or (hrd.riwayat_jadwal(p_karyawan,p_tanggal)='libur' and k.masuk is not null and not kasus.lembur)
      end as perlu_periksa,
      coalesce(p.atribut,'{}') as atribut,
      hrd.jam_kerja_efektif(k.outlet_id,p_tanggal) as jam
    from kejadian k
    cross join lateral (
      select (select i.sebab from izin i where i.rincian='tidak_masuk') as izin_hari,
        (select jsonb_build_object('masuk',i.masuk,'pulang',i.pulang) from izin i where i.rincian='masuk_sebagian') as sebagian,
        exists(select from izin i where i.rincian='lembur') as lembur
    ) kasus
    left join lateral hrd.riwayat_periksa(p_karyawan,p_tanggal) p on true
  ), baris as (
    select asal.*,
      coalesce((select jsonb_agg(jsonb_build_object('id',a.id,'nomor',a.nomor,'rincian',a.rincian,'status',a.status,
        'tf2',a.banding_tf2) order by a.dibuat desc,a.id)
        from hrd.pengajuan a where a.pengaju=p_karyawan and a.tanggal=p_tanggal and a.jenis='banding'
          and (a.rincian<>'penolakan_absen' or a.banding_ditolak_pada=asal.ditolak_pada)), '[]'::jsonb) as banding,
      hrd.fase_banding(p_tanggal,p_sekarang,asal.ditolak_pada,
        hrd.riwayat_periode_tertutup(date_trunc('month',p_tanggal::timestamp)::date)) as fase,
      case when asal.penolakan is null then
        case
          when asal.masuk is null and asal.pulang is null and asal.jadwal='masuk' and asal.izin_hari is null
            and p_tanggal<(p_sekarang at time zone 'Asia/Jakarta')::date then 'keduanya'
          when asal.masuk is null and asal.pulang is not null then 'masuk'
          when asal.masuk is not null and asal.pulang is null then 'pulang'
        end
      end as bagian_kosong
    from asal
  )
  select jsonb_build_object('tanggal',p_tanggal,'outlet_id',b.outlet_id,
    'masuk',b.jam_masuk,'pulang',b.jam_pulang,'sebab_cepat',b.sebab_cepat,
    'jadwal',b.jadwal,'penolakan',b.penolakan,'ditolak_pada',b.ditolak_pada,
    'perlu_dicek',coalesce(b.perlu_periksa,false),'atribut',b.atribut,
    'jam',to_jsonb(b.jam)-array['nominal_lembur','diubah_oleh','diubah_pada'],
    'izin_hari',b.izin_hari,'izin_sebagian',b.sebagian,'lembur',b.lembur,'banding',b.banding,
    'fase_banding',b.fase,'batas_banding',hrd.batas_banding(p_tanggal)-interval '1 minute',
    'bagian_kosong',b.bagian_kosong,
    'bisa_banding_telat',b.penolakan is null and not coalesce(b.perlu_periksa,false)
      and coalesce(round(extract(epoch from (b.masuk::time-coalesce((b.sebagian->>'masuk')::time,(b.jam).jam_masuk)))/60)
        >(b.jam).toleransi_telat_menit,false))
  from baris b
$$;

create function public.hrd_riwayat_absen(bulan text default null) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  k hrd.karyawan := hrd.pelaku_absen();
  sekarang timestamptz := statement_timestamp();
  hari date := (sekarang at time zone 'Asia/Jakarta')::date;
  kini date := date_trunc('month',hari::timestamp)::date;
  lalu date := (kini-interval '1 month')::date;
  awal date;
begin
  if bulan is not null and bulan not in (to_char(kini,'YYYY-MM'),to_char(lalu,'YYYY-MM')) then
    raise exception 'Pilih bulan berjalan atau bulan sebelumnya.';
  end if;
  awal:=case when bulan=to_char(lalu,'YYYY-MM') then lalu else kini end;
  return jsonb_build_object('bulan',to_char(awal,'YYYY-MM'),'hari_ini',hari,
    'pilihan_bulan',jsonb_build_array(to_char(kini,'YYYY-MM'),to_char(lalu,'YYYY-MM')),
    'baris',coalesce((select jsonb_agg(hrd.riwayat_absen_hari(k.id,k.outlet_id,d::date,sekarang) order by d desc)
      from generate_series(awal::timestamp,least(hari,(awal+interval '1 month - 1 day')::date)::timestamp,interval '1 day') d
      where (k.tanggal_tercatat is null or k.tanggal_tercatat<=d::date)
        and (k.tanggal_keluar is null or k.tanggal_keluar>=d::date)), '[]'::jsonb));
end $$;

revoke all on function hrd.riwayat_jadwal(text,date),hrd.riwayat_periksa(text,date),
  hrd.riwayat_periode_tertutup(date),hrd.batas_banding(date),hrd.fase_banding(date,timestamptz,timestamptz,boolean),
  hrd.riwayat_absen_hari(text,text,date,timestamptz) from public,anon,authenticated;
revoke all on function public.hrd_riwayat_absen(text) from public,anon;
grant execute on function public.hrd_riwayat_absen(text) to authenticated;
