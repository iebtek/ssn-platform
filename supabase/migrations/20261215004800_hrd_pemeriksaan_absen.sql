create table hrd.p48_putusan (
  id uuid primary key default gen_random_uuid(),
  jenis text not null check (jenis in ('foto','hari')),
  sumber text not null check (sumber in ('crew','freelance')),
  subjek text not null check (length(subjek) between 1 and 40),
  tanggal date not null,
  putusan text not null check ((jenis='foto' and putusan in ('ok','tolak'))
    or (jenis='hari' and sumber='crew' and putusan in ('sah','tolak'))),
  alasan text check (alasan is null or length(alasan) between 3 and 320),
  atribut text[] not null default '{}',
  bukti uuid[] not null default '{}',
  sebab text[] not null default '{}',
  akun uuid not null,
  dibuat timestamptz not null default clock_timestamp(),
  check ((putusan='tolak')=(alasan is not null)),
  check ((jenis='foto')=(cardinality(bukti)>0)),
  check (atribut <@ array['Topi','Apron','Sarung tangan','Sepatu']::text[])
);
-- Mempercepat pencarian putusan terakhir. Waktu putusan per jenis juga menjadi rujukan Banding.
create unique index p48_putusan_terakhir
  on hrd.p48_putusan(sumber,subjek,tanggal,jenis,dibuat desc);
alter table hrd.p48_putusan enable row level security;
revoke all on hrd.p48_putusan from public,anon,authenticated;

create function hrd.p48_terakhir(p_jenis text,p_sumber text,p_subjek text,p_tanggal date)
returns hrd.p48_putusan language sql stable set search_path='' as $$
  select d.* from hrd.p48_putusan d
  where d.jenis=p_jenis and d.sumber=p_sumber and d.subjek=p_subjek and d.tanggal=p_tanggal
  order by d.dibuat desc limit 1
$$;

create function hrd.p48_sebab(p_karyawan text,p_tanggal date)
returns text[] language sql stable set search_path='' as $$
  with kejadian as (
    select min(a.waktu) filter (where a.jenis='masuk') masuk,
      min(a.waktu) filter (where a.jenis='pulang') pulang,
      bool_or(a.lokasi='luar_radius') luar_radius,
      bool_or(a.lokasi='gps_gagal') gps_gagal
    from hrd.absen_kejadian a where a.subjek_id=p_karyawan and a.tanggal=p_tanggal
  )
  select case when k.masuk is null or k.pulang is null then '{}'::text[] else array_remove(array[
    case when hrd.riwayat_jadwal(p_karyawan,p_tanggal)='libur' and not exists (
      select from hrd.pengajuan p where p.pengaju=p_karyawan and p.tanggal=p_tanggal
        and p.jenis='izin' and p.rincian='lembur' and p.status='Disetujui'
    ) then 'di_luar_jadwal' end,
    case when k.luar_radius then 'luar_radius' end,
    case when k.gps_gagal then 'gps_gagal' end,
    case when (k.masuk at time zone 'Asia/Jakarta')::time>=time '20:00'
      or k.pulang-k.masuk>interval '12 hours' then 'jam_tidak_wajar' end
  ]::text[],null) end from kejadian k
$$;

-- Banding hanya mengoreksi putusan dengan waktu penolakan yang sama.
create function hrd.p48_hari(p_karyawan text,p_tanggal date)
returns table(sebab text[],perlu_dicek boolean,status text,ditolak_pada timestamptz,atribut text[],revisi uuid)
language sql stable set search_path='' as $$
  with data as (
    select hrd.p48_sebab(p_karyawan,p_tanggal) sebab, h.id revisi,
      h.putusan putusan_hari, h.dibuat waktu_hari, f.atribut,
      f.putusan putusan_foto, f.dibuat waktu_foto
    from hrd.p48_terakhir('hari','crew',p_karyawan,p_tanggal) h
    cross join hrd.p48_terakhir('foto','crew',p_karyawan,p_tanggal) f
  )
  select d.sebab,cardinality(d.sebab)>0 and d.revisi is null,
    coalesce(p.status, case when d.revisi is not null then 'sah'
      when cardinality(d.sebab)>0 then 'perlu_dicek' end),
    p.waktu,coalesce(d.atribut,'{}'),d.revisi
  from data d left join lateral (
    select calon.status,calon.waktu from (values
      ('foto_ditolak',d.putusan_foto,d.waktu_foto),
      ('ditolak_hrd',d.putusan_hari,d.waktu_hari)
    ) calon(status,putusan,waktu)
    where calon.putusan='tolak' and not exists (
      select from hrd.pengajuan a
      where a.pengaju=p_karyawan and a.tanggal=p_tanggal and a.jenis='banding'
        and a.rincian='penolakan_absen' and a.status='Disetujui' and a.banding_ditolak_pada=calon.waktu
    )
    order by calon.waktu desc limit 1
  ) p on true
$$;

create or replace function hrd.riwayat_periksa(p_karyawan text,p_tanggal date)
returns table(status text,ditolak_pada timestamptz,atribut text[])
language sql stable set search_path='' as $$
  select h.status,h.ditolak_pada,h.atribut from hrd.p48_hari(p_karyawan,p_tanggal) h
  where h.status is not null or cardinality(h.atribut)>0
$$;

-- P54 memakai kunci bulan yang sama sebelum membaca dan membekukan temuan.
create function hrd.p48_kunci_periode(p_bulan date) returns void
language sql set search_path='' as $$
  select pg_advisory_xact_lock(hashtextextended('hrd.p48.periode:'||date_trunc('month',p_bulan::timestamp)::date,0))
$$;

create function hrd.p48_temuan_periode(p_bulan date,p_sampai date)
returns table(karyawan text,tanggal date,sebab text[],perlu_dicek boolean,status text,ditolak_pada timestamptz,atribut text[])
language sql stable set search_path='' as $$
  with periode as (
    select date_trunc('month',p_bulan::timestamp)::date awal
  )
  select a.subjek_id,a.tanggal,h.sebab,h.perlu_dicek,h.status,h.ditolak_pada,h.atribut
  from (select distinct subjek_id,tanggal from hrd.absen_kejadian cross join periode
    where tanggal between awal and least(p_sampai,(awal+interval '1 month - 1 day')::date)) a
  cross join lateral hrd.p48_hari(a.subjek_id,a.tanggal) h
  where cardinality(h.sebab)>0 or h.status is not null or cardinality(h.atribut)>0
$$;

-- Filter foto Freelance memakai waktu masuk shift sebelum membentuk pasangan selfie.
create index p48_freelance_shift_masuk on hrd.freelance_shift(masuk);

create function hrd.p48_foto_data(p_awal date,p_akhir date,p_sumber text default null,p_subjek text default null)
returns table(sumber text,subjek text,tanggal date,nama text,outlet_id text,outlet text,bukti jsonb,
  masuk timestamptz,pulang timestamptz,status text,atribut text[],alasan text,revisi uuid,terkunci boolean)
language sql stable set search_path='' as $$
  with bukti as (
    select 'crew'::text sumber,a.subjek_id subjek,a.tanggal,k.nama_lengkap nama,a.outlet_id,
      a.id,a.jenis,a.waktu,a.foto,a.lokasi,a.offline,null::text status_foto,
      null::timestamptz masuk,null::timestamptz pulang,false final
    from hrd.absen_kejadian a join hrd.karyawan k on k.id=a.subjek_id
    where (p_sumber is null or p_sumber='crew') and (p_subjek is null or a.subjek_id=p_subjek)
      and (p_awal is null or a.tanggal>=p_awal) and a.tanggal<=p_akhir
    union all
    select 'freelance',a.shift_id::text,a.tanggal,a.nama,a.outlet_id,
      a.id,a.jenis,a.waktu,a.foto,a.lokasi,a.offline,a.status_foto,s.masuk,s.pulang,s.keputusan is not null
    from hrd.foto_shift_freelance a join hrd.freelance_shift s on s.id=a.shift_id
    where (p_sumber is null or p_sumber='freelance') and (p_subjek is null or a.shift_id::text=p_subjek)
      and (p_awal is null or s.masuk >= (p_awal::timestamp at time zone 'Asia/Jakarta'))
      and s.masuk < ((p_akhir+1)::timestamp at time zone 'Asia/Jakarta')
  ), dinilai as (
    select b.*,p.id revisi,p.atribut,p.alasan,
      coalesce(b.status_foto,case when b.sumber='crew' and b.id=any(p.bukti)
        then case when p.putusan='tolak' then 'ditolak' else 'ok' end end,'belum') status
    from bukti b cross join lateral hrd.p48_terakhir('foto',b.sumber,b.subjek,b.tanggal) p
  ), pasangan as (
    select b.sumber,b.subjek,b.tanggal,b.nama,
      coalesce(max(b.outlet_id) filter (where b.jenis='masuk'),max(b.outlet_id)) outlet_id,
      jsonb_agg(jsonb_build_object('id',b.id,'jenis',b.jenis,'waktu',b.waktu,'foto',b.foto,
        'lokasi',b.lokasi,'offline',b.offline,'status',b.status) order by b.jenis) bukti,
      coalesce(max(b.masuk),min(b.waktu) filter (where b.jenis='masuk')) masuk,
      coalesce(max(b.pulang),min(b.waktu) filter (where b.jenis='pulang')) pulang,
      case when bool_or(b.status='ditolak') then 'ditolak'
        when bool_or(b.status='belum') then 'belum' else 'ok' end status,
      coalesce(b.atribut,'{}') atribut,b.alasan,b.revisi,bool_or(b.final) final
    from dinilai b group by b.sumber,b.subjek,b.tanggal,b.nama,b.atribut,b.alasan,b.revisi
  )
  select p.sumber,p.subjek,p.tanggal,p.nama,p.outlet_id,o.nama,p.bukti,p.masuk,p.pulang,
    p.status,p.atribut,p.alasan,p.revisi,p.final or
      hrd.riwayat_periode_tertutup(date_trunc('month',p.tanggal::timestamp)::date) is true
  from pasangan p join hrd.outlet o on o.id=p.outlet_id
$$;

create function public.hrd_p48_foto(p_awal date,p_akhir date) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform hrd.periksa(array['owner','manager','hrd']::public.peran[]);
  if p_awal is null or p_akhir is null or p_akhir-p_awal not between 0 and 30
    or p_akhir>(statement_timestamp() at time zone 'Asia/Jakarta')::date then
    raise exception 'Pilih rentang foto sampai hari ini, maksimal 31 hari.';
  end if;
  return (select coalesce(jsonb_agg(to_jsonb(f) order by f.tanggal desc,f.nama,f.subjek),'[]')
    from hrd.p48_foto_data(p_awal,p_akhir) f);
end $$;

create function hrd.p48_kunci_bulan_aktif(p_items jsonb) returns void
language plpgsql set search_path='' as $$
declare
  bulan date;
begin
  if exists (select from jsonb_array_elements(p_items) i where i->>'tanggal' is null
    or (i->>'tanggal')::date>(statement_timestamp() at time zone 'Asia/Jakarta')::date) then
    raise exception 'Tanggal pemeriksaan belum tersedia.';
  end if;
  for bulan in select distinct date_trunc('month',(i->>'tanggal')::date::timestamp)::date
    from jsonb_array_elements(p_items) i order by 1
  loop
    perform hrd.p48_kunci_periode(bulan);
    if hrd.riwayat_periode_tertutup(bulan) is true then
      raise exception 'Periode gaji sudah ditutup.';
    end if;
  end loop;
end $$;

create function public.hrd_p48_putus_foto(p_items jsonb,p_putusan text,p_alasan text default null)
returns integer language plpgsql security definer set search_path='' as $$
declare
  item jsonb;
  data record;
  sumber text;
  subjek text;
  tanggal date;
  alasan text := nullif(btrim(p_alasan),'');
  atribut text[];
  bukti uuid[];
  jumlah_bukti integer := 0;
  jumlah integer := 0;
  waktu_putusan timestamptz;
begin
  perform hrd.periksa(array['hrd']::public.peran[]);
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 60 then
    raise exception 'Pilih maksimal 60 foto sekali simpan.';
  end if;
  if p_putusan is null or p_putusan not in ('ok','tolak') then raise exception 'Pilih putusan foto.'; end if;
  if p_putusan='tolak' and coalesce(length(alasan),0) not between 3 and 320 then
    raise exception 'Alasan wajib, 3 sampai 320 karakter.';
  end if;
  if p_putusan='ok' then alasan:=null; end if;
  perform hrd.p48_kunci_bulan_aktif(p_items);
  for item in select i from jsonb_array_elements(p_items) i order by i->>'sumber',i->>'subjek',i->>'tanggal' loop
    sumber:=item->>'sumber';
    subjek:=item->>'subjek';
    tanggal:=(item->>'tanggal')::date;
    if sumber='crew' then
      -- Kunci yang juga dipakai P46 untuk kejadian masuk/pulang baru.
      perform pg_advisory_xact_lock(4602,hashtext(subjek));
    elsif sumber='freelance' then
      -- Urutan kunci mengikuti putusan Freelance P51.
      perform from hrd.freelance_shift s where s.id=subjek::uuid for update;
    else
      raise exception 'Sumber foto tidak valid.';
    end if;
    select * into data from hrd.p48_foto_data(tanggal,tanggal,sumber,subjek);
    if not found or data.terkunci or data.revisi::text is distinct from item->>'revisi' or data.subjek is distinct from subjek then
      raise exception 'Bukti sudah berubah atau terkunci. Muat ulang daftar.';
    end if;
    select array_agg((b->>'id')::uuid order by b->>'jenis') into bukti from jsonb_array_elements(data.bukti) b;
    if to_jsonb(bukti) is distinct from item->'bukti' then raise exception 'Bukti sudah berubah. Muat ulang daftar.'; end if;
    jumlah_bukti:=jumlah_bukti+cardinality(bukti);
    if jumlah_bukti>60 then raise exception 'Pilih maksimal 60 foto sekali simpan.'; end if;
    select array(select distinct a from jsonb_array_elements_text(coalesce(item->'atribut','[]')) a order by a) into atribut;
    if not (atribut <@ array['Topi','Apron','Sarung tangan','Sepatu']::text[]) then
      raise exception 'Pilih atribut yang tersedia.';
    end if;
    if data.status=(case when p_putusan='ok' then 'ok' else 'ditolak' end)
      and data.atribut=atribut and data.alasan is not distinct from alasan
      and not exists (select from jsonb_array_elements(data.bukti) b where b->>'status'='belum') then
      raise exception 'Putusan foto sudah tersimpan. Muat ulang daftar.';
    end if;
    waktu_putusan:=clock_timestamp();
    insert into hrd.p48_putusan(jenis,sumber,subjek,tanggal,putusan,alasan,atribut,bukti,akun,dibuat)
    values('foto',sumber,subjek,tanggal,p_putusan,alasan,atribut,bukti,auth.uid(),waktu_putusan);
    if sumber='freelance' then
      update hrd.freelance_absen a set status_foto=case when p_putusan='ok' then 'ok' else 'ditolak' end,
        diperiksa_oleh=auth.uid(),diperiksa_pada=waktu_putusan,catatan_foto=alasan
      where a.id=any(bukti);
    end if;
    jumlah:=jumlah+1;
  end loop;
  return jumlah;
end $$;

create function public.hrd_p48_putus_hari(p_items jsonb,p_putusan text,p_alasan text default null)
returns integer language plpgsql security definer set search_path='' as $$
declare
  item jsonb;
  data record;
  subjek text;
  tanggal date;
  alasan text := nullif(btrim(p_alasan),'');
  jumlah integer := 0;
begin
  perform hrd.periksa(array['hrd']::public.peran[]);
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items)=0 then
    raise exception 'Pilih hari yang akan diperiksa.';
  end if;
  if p_putusan is null or p_putusan not in ('sah','tolak') then raise exception 'Pilih putusan hari.'; end if;
  if p_putusan='tolak' and coalesce(length(alasan),0) not between 3 and 320 then
    raise exception 'Alasan wajib, 3 sampai 320 karakter.';
  end if;
  if p_putusan='sah' then alasan:=null; end if;
  perform hrd.p48_kunci_bulan_aktif(p_items);
  for item in select i from jsonb_array_elements(p_items) i order by i->>'subjek',i->>'tanggal' loop
    subjek:=item->>'subjek';
    tanggal:=(item->>'tanggal')::date;
    perform pg_advisory_xact_lock(4602,hashtext(subjek));
    select * into data from hrd.p48_hari(subjek,tanggal);
    if not data.perlu_dicek or data.revisi::text is distinct from item->>'revisi'
      or to_jsonb(data.sebab) is distinct from item->'sebab' then
      raise exception 'Temuan sudah berubah atau diperiksa. Muat ulang daftar.';
    end if;
    insert into hrd.p48_putusan(jenis,sumber,subjek,tanggal,putusan,alasan,sebab,akun)
    values('hari','crew',subjek,tanggal,p_putusan,alasan,data.sebab,auth.uid());
    jumlah:=jumlah+1;
  end loop;
  return jumlah;
end $$;

create function hrd.p48_kalender_hari(p_karyawan text,p_outlet text,p_tanggal date,p_sekarang timestamptz)
returns table(isi jsonb,belum_absen boolean) language sql stable set search_path='' as $$
  -- Hari tanpa kejadian atau pengajuan hanya memerlukan jadwal efektif.
  with kalender as materialized (
    select case when exists (
      select from hrd.absen_kejadian a where a.subjek_id=p_karyawan and a.tanggal=p_tanggal
    ) or exists (
      select from hrd.pengajuan p where p.pengaju=p_karyawan and p.tanggal=p_tanggal and p.jenis in ('izin','banding')
    ) then hrd.riwayat_absen_hari(p_karyawan,p_outlet,p_tanggal,p_sekarang)
    else (select jsonb_build_object('tanggal',p_tanggal,'outlet_id',p_outlet,
      'masuk',null,'pulang',null,'jadwal',j.jadwal,'penolakan',null,'banding','[]'::jsonb,
      'jam',null,'izin_hari',null,'izin_sebagian',null,'lembur',false,
      'bagian_kosong',case when j.jadwal='masuk' and p_tanggal<(p_sekarang at time zone 'Asia/Jakarta')::date then 'keduanya' end)
      from hrd.riwayat_jadwal(p_karyawan,p_tanggal) j(jadwal))
    end isi
  )
  select k.isi,coalesce(k.isi->>'jadwal'='masuk',false)
    and k.isi->>'masuk' is null and k.isi->>'izin_hari' is null from kalender k
$$;

create function public.hrd_p48_rekap(p_bulan date,p_outlet text default null,p_karyawan text default null)
returns jsonb language plpgsql stable security definer set search_path='' set jit=off as $$
declare
  sekarang timestamptz := statement_timestamp();
  hari date := (sekarang at time zone 'Asia/Jakarta')::date;
  akhir date;
begin
  perform hrd.periksa(array['owner','manager','hrd']::public.peran[]);
  if p_bulan is null or p_bulan<>date_trunc('month',p_bulan::timestamp)::date or p_bulan>hari then
    raise exception 'Pilih bulan kalender sampai bulan ini.';
  end if;
  akhir:=least(hari,(p_bulan+interval '1 month - 1 day')::date);
  return jsonb_build_object('sampai',akhir,
    'tertutup',hrd.riwayat_periode_tertutup(p_bulan) is true,
    'outlet',coalesce((select jsonb_agg(jsonb_build_object('id',o.id,'nama',o.nama) order by o.id)
      from hrd.outlet o where o.id<>'HO'),'[]'),
    'orang',coalesce((select jsonb_agg(jsonb_build_object('id',k.id,'nama',k.nama_lengkap,
      'outlet_id',k.outlet_id,'outlet',o.nama,'hari',data.hari) order by k.nama_lengkap,k.id)
      from hrd.karyawan k join hrd.outlet o on o.id=k.outlet_id
      cross join lateral (
        select jsonb_agg(b.isi || jsonb_build_object('sebab',coalesce(h.sebab,'{}'),'perlu_dicek',coalesce(h.perlu_dicek,false),
          'revisi',h.revisi,'outlet',coalesce(ol.nama,o.nama),'belum_absen',b.belum_absen,
          'jejak',case when p_karyawan is not null then coalesce((
            select jsonb_agg(jsonb_build_object('jenis',a.jenis,'putusan',a.putusan,'alasan',a.alasan,
              'dibuat',a.dibuat,'atribut',a.atribut,'sebab',a.sebab) order by a.dibuat desc)
            from hrd.p48_putusan a where a.sumber='crew' and a.subjek=k.id and a.tanggal=d.tanggal
          ),'[]') else '[]'::jsonb end) order by d.tanggal desc) hari
        from (select g::date tanggal from generate_series(greatest(p_bulan,k.tanggal_tercatat)::timestamp,
          least(akhir,k.tanggal_keluar)::timestamp,interval '1 day') g) d
        cross join lateral hrd.p48_kalender_hari(k.id,k.outlet_id,d.tanggal,sekarang) b
        left join lateral (
          select hasil.* from hrd.p48_hari(k.id,d.tanggal) hasil
          where b.isi->>'masuk' is not null and b.isi->>'pulang' is not null
          offset 0
        ) h on true
        left join hrd.outlet ol on ol.id=b.isi->>'outlet_id'
        where p_outlet is null or b.isi->>'outlet_id'=p_outlet
      ) data
      where (p_karyawan is null or k.id=p_karyawan) and k.outlet_id<>'HO' and data.hari is not null
        -- Crew dari Outlet lain tetap perlu dipertimbangkan jika absen di Outlet yang dipilih.
        and (p_outlet is null or k.outlet_id=p_outlet or exists (
          select from hrd.absen_kejadian a
          where a.subjek_id=k.id and a.outlet_id=p_outlet and a.tanggal between p_bulan and akhir
        ))
        and (k.tampil_di_web or k.wajib_absen or exists (select from hrd.absen_kejadian a
          where a.subjek_id=k.id and a.tanggal between p_bulan and akhir))
    ),'[]'));
end $$;

create function public.hrd_p48_dashboard() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  sekarang timestamptz := statement_timestamp();
  hari date := (sekarang at time zone 'Asia/Jakarta')::date;
begin
  perform hrd.periksa(array['owner','manager','hrd']::public.peran[]);
  return (with per_outlet as (
    select b.isi->>'outlet_id' outlet_id,
      count(*) filter (where b.isi->>'jadwal'='masuk') terjadwal,
      count(*) filter (where b.belum_absen) belum
    from hrd.karyawan k
    cross join lateral hrd.p48_kalender_hari(k.id,k.outlet_id,hari,sekarang) b
    where k.outlet_id<>'HO'
      and (k.tanggal_tercatat is null or k.tanggal_tercatat<=hari)
      and (k.tanggal_keluar is null or k.tanggal_keluar>=hari)
      and (k.tampil_di_web or k.wajib_absen or exists (select from hrd.absen_kejadian a
        where a.subjek_id=k.id and a.tanggal between date_trunc('month',hari::timestamp)::date and hari))
    group by b.isi->>'outlet_id'
  )
  select jsonb_build_object('hari',hari,'dimuat',sekarang,
    'outlet',coalesce((select jsonb_agg(to_jsonb(r) order by r.id) from (
      select o.id,o.nama,coalesce(k.terjadwal,0) terjadwal,coalesce(k.belum,0) belum,
        case when (sekarang at time zone 'Asia/Jakarta')::time>=j.jam_masuk
          then coalesce(k.belum,0) else 0 end lewat,a.masuk,a.telat,a.lokasi
      from hrd.outlet o
      left join per_outlet k on k.outlet_id=o.id
      left join lateral hrd.jam_kerja_efektif(o.id,hari) j on true
      cross join lateral (
        select count(*) masuk,count(*) filter (where round(extract(epoch from (
          (ab.waktu at time zone 'Asia/Jakarta')::time-coalesce(izin.masuk,j.jam_masuk)))/60)>j.toleransi_telat_menit) telat,
          count(*) filter (where ab.lokasi in ('luar_radius','gps_gagal')) lokasi
        from hrd.absen_kejadian ab
        left join lateral hrd.jam_kerja_efektif(o.id,hari) j on true
        left join lateral (select p.masuk from hrd.pengajuan p where p.pengaju=ab.subjek_id
          and p.tanggal=hari and p.jenis='izin' and p.rincian='masuk_sebagian' and p.status='Disetujui'
          order by p.diperiksa desc nulls last,p.dibuat desc,p.id limit 1) izin on true
        where ab.tanggal=hari and ab.outlet_id=o.id and ab.jenis='masuk'
      ) a
      where o.id<>'HO' and (o.aktif or k.terjadwal>0)
    ) r),'[]'),
    'foto',(select jsonb_build_object('jumlah',count(*),'sejak',min(f.tanggal),
      'lokasi',count(*) filter (where b->>'lokasi' in ('luar_radius','gps_gagal')),
      'freelance',count(distinct f.subjek) filter (where f.sumber='freelance'))
      -- Samakan dengan rentang maksimum Periksa foto agar kartu dan daftar mencakup bukti yang sama.
      from hrd.p48_foto_data(hari-30,hari) f cross join lateral jsonb_array_elements(f.bukti) b
      where b->>'status'='belum' and not f.terkunci),
    'pengajuan',(select coalesce(jsonb_object_agg(p.jenis,p.jumlah),'{}')
      from (select a.jenis,count(*) jumlah from hrd.pengajuan a where a.status='Menunggu HRD' group by a.jenis) p)));
end $$;

revoke all on function hrd.p48_terakhir(text,text,text,date),hrd.p48_sebab(text,date),
  hrd.p48_hari(text,date),hrd.p48_kunci_periode(date),hrd.p48_temuan_periode(date,date),
  hrd.p48_foto_data(date,date,text,text),hrd.p48_kunci_bulan_aktif(jsonb),
  hrd.p48_kalender_hari(text,text,date,timestamptz) from public,anon,authenticated;
revoke all on function public.hrd_p48_foto(date,date),public.hrd_p48_putus_foto(jsonb,text,text),
  public.hrd_p48_putus_hari(jsonb,text,text),public.hrd_p48_rekap(date,text,text),public.hrd_p48_dashboard() from public,anon;
grant execute on function public.hrd_p48_foto(date,date),public.hrd_p48_putus_foto(jsonb,text,text),
  public.hrd_p48_putus_hari(jsonb,text,text),public.hrd_p48_rekap(date,text,text),public.hrd_p48_dashboard() to authenticated;
