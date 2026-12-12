create table hrd.p54_periode_tutup (
  bulan date primary key check (extract(day from bulan)=1),
  ditutup_pada timestamptz not null default clock_timestamp(),
  ditutup_oleh uuid not null,
  tanda_sumber text not null,
  snapshot jsonb not null check (jsonb_typeof(snapshot)='object'),
  sumber jsonb not null check (jsonb_typeof(sumber)='object')
);

-- Kontrak internal P55. Penulis resmi memakai kunci periode yang sama melalui trigger.
create table hrd.p54_penyesuaian (
  bulan date not null check (extract(day from bulan)=1),
  karyawan_id text not null references hrd.karyawan(id),
  reward_checkpoint bigint not null default 0,
  bonus bigint not null default 0,
  selisih_stok bigint not null default 0,
  potongan_lain bigint not null default 0,
  primary key (bulan,karyawan_id)
);

-- P57 menulis status resmi setelah transaksi transfer. Tidak ikut kunci penutupan.
create table hrd.p54_transfer_resmi (
  bulan date not null check (extract(day from bulan)=1),
  karyawan_id text not null references hrd.karyawan(id),
  tahap integer not null check (tahap in (1,2)),
  status text not null check (status in ('belum_dibayar','menunggu','dibayar')),
  sebab text check (sebab is null or length(btrim(sebab)) between 1 and 160),
  pada timestamptz,
  nominal bigint,
  primary key (bulan,karyawan_id,tahap),
  check ((status='dibayar')=(pada is not null)),
  constraint p54_transfer_dibayar_punya_nominal check (status<>'dibayar' or nominal is not null)
);

-- P57 membekukan nominal TF 1 per orang; P58 menunjuk versi slip resmi yang sudah terbit.
create table hrd.p54_tf1_beku (
  bulan date not null check (extract(day from bulan)=1),
  karyawan_id text not null references hrd.karyawan(id),
  nominal bigint not null,
  dibekukan_pada timestamptz not null default clock_timestamp(),
  primary key (bulan,karyawan_id)
);
create table hrd.p54_slip_resmi (
  bulan date not null check (extract(day from bulan)=1),
  karyawan_id text not null references hrd.karyawan(id),
  versi integer not null check (versi>0),
  terbit_pada timestamptz not null,
  isi jsonb not null check (jsonb_typeof(isi)='object'),
  primary key (bulan,karyawan_id,versi)
);
alter table hrd.p54_periode_tutup enable row level security;
alter table hrd.p54_penyesuaian enable row level security;
alter table hrd.p54_transfer_resmi enable row level security;
alter table hrd.p54_tf1_beku enable row level security;
alter table hrd.p54_slip_resmi enable row level security;
revoke all on hrd.p54_periode_tutup,hrd.p54_penyesuaian,hrd.p54_transfer_resmi,hrd.p54_tf1_beku,hrd.p54_slip_resmi
  from public,anon,authenticated;

create function hrd.p54_bulan(tanggal date) returns date
language sql immutable strict set search_path='' as $$
  select date_trunc('month',tanggal::timestamp)::date
$$;

create or replace function hrd.riwayat_periode_tertutup(p_bulan date) returns boolean
language sql stable set search_path='' as $$
  select exists (select from hrd.p54_periode_tutup t where t.bulan=hrd.p54_bulan(p_bulan))
$$;

create function hrd.p54_periksa_bulan(p_bulan date) returns void
language plpgsql stable set search_path='' as $$
begin
  if p_bulan is null or not isfinite(p_bulan) or p_bulan<date '1900-01-01'
    or p_bulan<>hrd.p54_bulan(p_bulan)
    or p_bulan>hrd.p54_bulan((statement_timestamp() at time zone 'Asia/Jakarta')::date) then
    raise exception 'Pilih bulan kalender sampai bulan ini.';
  end if;
end $$;

create function hrd.p54_periode_terbuka(tanggal date) returns void
language plpgsql volatile set search_path='' as $$
begin
  perform hrd.p48_kunci_periode(tanggal);
  if hrd.riwayat_periode_tertutup(tanggal) then
    raise exception 'Periode gaji sudah ditutup.';
  end if;
end $$;

-- Kunci berlaku untuk RPC lama, impor, dan perubahan tanggal dari atau ke periode tertutup.
create function hrd.p54_jaga_periode() returns trigger
language plpgsql security definer set search_path='' as $$
declare
  asal date;
  tujuan date;
  lama jsonb;
  baru jsonb;
  subjek text;
begin
  if tg_op<>'INSERT' then
    lama:=to_jsonb(old);
    asal:=hrd.p54_bulan((lama->>tg_argv[0])::date);
  end if;
  if tg_op<>'DELETE' then
    baru:=to_jsonb(new);
    tujuan:=hrd.p54_bulan((baru->>tg_argv[0])::date);
  end if;

  -- Kompensasi resmi tetap dapat mencatat transfer, tanpa mengubah pengajuannya.
  if tg_table_name='pengajuan' and tg_op='UPDATE' and lama->>'jenis'='kompensasi'
    and (lama->>'status',baru->>'status') in (('Disetujui','Ditransfer'),('Ditransfer','Disetujui'))
    and lama-'status'=baru-'status' then return new;
  end if;

  perform hrd.p54_periode_terbuka(least(asal,tujuan));
  if asal<>tujuan then perform hrd.p54_periode_terbuka(greatest(asal,tujuan)); end if;
  if tg_table_name='absen_kejadian' then
    for subjek in select distinct id from unnest(array[lama->>'subjek_id',baru->>'subjek_id']) ids(id)
      where id is not null order by id
    loop
      perform pg_advisory_xact_lock(4602,hashtext(subjek));
    end loop;
  end if;
  if tg_op='DELETE' then return old; end if;
  return new;
end $$;

create trigger p54_kunci_absen before insert or update or delete on hrd.absen_kejadian
for each row execute function hrd.p54_jaga_periode('tanggal');
create trigger p54_kunci_pemeriksaan before insert or update or delete on hrd.p48_putusan
for each row execute function hrd.p54_jaga_periode('tanggal');
create trigger p54_kunci_pengajuan before insert or update or delete on hrd.pengajuan
for each row execute function hrd.p54_jaga_periode('tanggal');
create trigger p54_kunci_penyesuaian before insert or update or delete on hrd.p54_penyesuaian
for each row execute function hrd.p54_jaga_periode('bulan');

-- Pembayaran mengambil giliran yang sama saat snapshot sedang dibekukan, dan tetap bisa ditulis setelah tutup.
create function hrd.p54_kunci_pembayaran() returns trigger
language plpgsql set search_path='' as $$
declare awal date; akhir date;
begin
  if tg_op<>'INSERT' then awal:=old.bulan; end if;
  if tg_op<>'DELETE' then akhir:=new.bulan; end if;
  perform hrd.p48_kunci_periode(least(awal,akhir));
  if awal<>akhir then perform hrd.p48_kunci_periode(greatest(awal,akhir)); end if;
  if tg_op='DELETE' then return old; end if;
  return new;
end $$;
create trigger p54_kunci_status_transfer before insert or update or delete on hrd.p54_transfer_resmi
for each row execute function hrd.p54_kunci_pembayaran();
create trigger p54_kunci_nominal_tf1 before insert or update or delete on hrd.p54_tf1_beku
for each row execute function hrd.p54_kunci_pembayaran();

create function hrd.p54_tanda(p_bulan date,p_sumber jsonb) returns text
language sql stable strict set search_path='' as $$
  select md5(p_sumber::text || coalesce((select jsonb_agg(to_jsonb(t) order by karyawan_id,tahap)::text
    from hrd.p54_transfer_resmi t where t.bulan=p_bulan),'[]')
    || coalesce((select jsonb_object_agg(t.karyawan_id,jsonb_build_array(t.nominal,t.dibekukan_pada))::text from hrd.p54_tf1_beku t
    where t.bulan=p_bulan),'{}'))
$$;

create function hrd.p54_masukan(p_bulan date) returns jsonb
language sql stable set search_path='' set jit=off as $$
  with batas as (
    select least((statement_timestamp() at time zone 'Asia/Jakarta')::date,
      (p_bulan+interval '1 month - 1 day')::date) akhir
  ), pasangan as (
    select a.subjek_id,a.tanggal,
      extract(epoch from (min(a.waktu) filter (where a.jenis='pulang')
        - min(a.waktu) filter (where a.jenis='masuk')))/60 as durasi
    from hrd.absen_kejadian a cross join batas where a.tanggal between p_bulan and batas.akhir
    group by a.subjek_id,a.tanggal
  ), tanggal_asal as (
    select subjek_id as id,tanggal from pasangan
    union
    select a.pengaju,a.tanggal from hrd.pengajuan a cross join batas
      where a.tanggal between p_bulan and batas.akhir and a.jenis in ('izin','banding')
  ), penerima as (
    select karyawan_id from hrd.p54_transfer_resmi where bulan=p_bulan
    union
    select karyawan_id from hrd.p54_tf1_beku where bulan=p_bulan
  ), orang as (
    select k.id,k.nama_lengkap as nama,k.outlet_id,o.nama as outlet,k.jabatan,k.tampil_di_web,k.wajib_absen,
      k.tanggal_tercatat,k.tanggal_keluar,k.jenis_resign,k.skema_manual,
      (k.tampil_di_web and k.wajib_absen and exists (
        select from hrd.absen_kejadian absen where absen.subjek_id=k.id and absen.tanggal>=p_bulan+interval '1 month'
      )) absen_lebih_baru,
      coalesce((select jsonb_agg(
        (h.isi - array['fase_banding','batas_banding','bisa_banding_telat','ditolak_pada','sebab_cepat'])
        || jsonb_build_object('durasi',d.durasi,
          'koreksi_tf2',exists (select from hrd.pengajuan a where a.pengaju=k.id and a.tanggal=g.tanggal
            and a.jenis='banding' and a.rincian='penolakan_absen' and a.banding_tf2 and a.status='Disetujui'
            and a.diperiksa>(select t.dibekukan_pada from hrd.p54_tf1_beku t where t.bulan=p_bulan and t.karyawan_id=k.id)
            and a.banding_ditolak_pada=(select q.dibuat from hrd.p48_putusan q
              where q.sumber='crew' and q.subjek=k.id and q.tanggal=g.tanggal and q.putusan='tolak'
                and q.dibuat=a.banding_ditolak_pada limit 1)
            and h.isi->>'penolakan' is null and not p.perlu_dicek),
          'perlu_dicek',coalesce(p.perlu_dicek,false),
          'atribut',coalesce(p.atribut,'{}'),
          'jam',to_jsonb(j)-array['nominal_lembur','diubah_oleh','diubah_pada'])
        order by g.tanggal)
        from tanggal_asal g
        cross join lateral hrd.p48_kalender_hari(k.id,k.outlet_id,g.tanggal,statement_timestamp()) h
        cross join lateral hrd.p48_hari(k.id,g.tanggal) p
        cross join lateral hrd.jam_kerja_efektif(
          case when (k.outlet_id='00')=(h.isi->>'outlet_id'='00')
            then h.isi->>'outlet_id' else k.outlet_id end,g.tanggal) j
        left join pasangan d on d.subjek_id=g.id and d.tanggal=g.tanggal
        where g.id=k.id and (k.tanggal_keluar is null or g.tanggal<=k.tanggal_keluar)
      ),'[]') hari,
      jsonb_build_object('rewardCheckpoint',coalesce(n.reward_checkpoint,0),'bonus',coalesce(n.bonus,0),
        'selisihStok',coalesce(n.selisih_stok,0),'potonganLain',coalesce(n.potongan_lain,0)) penyesuaian
    from hrd.karyawan k join hrd.outlet o on o.id=k.outlet_id
    left join hrd.p54_penyesuaian n on n.bulan=p_bulan and n.karyawan_id=k.id
    cross join batas
    where k.id in (select karyawan_id from penerima) or (k.outlet_id<>'HO' and (k.tampil_di_web or exists (select from tanggal_asal a where a.id=k.id))
      and (k.tanggal_keluar is null or k.tanggal_keluar>=p_bulan)
      and (k.tanggal_tercatat is null or k.tanggal_tercatat<=batas.akhir or exists (select from tanggal_asal a where a.id=k.id)))
  )
  select jsonb_build_object('tarif',hrd.baca_tarif_gaji(p_bulan),
    'denda',(select aturan from hrd.denda_jadwal_efektif((p_bulan+interval '1 month - 1 day')::date)),
    'orang',coalesce((select jsonb_agg(to_jsonb(k) order by k.nama,k.id) from orang k),'[]'),
    'temuan',jsonb_build_object(
      'perluDicek',(select count(*) from hrd.p48_temuan_periode(p_bulan,batas.akhir) t where t.perlu_dicek),
      'fotoBelum',(select count(distinct (a.subjek_id,a.tanggal)) from hrd.absen_kejadian a
        cross join lateral hrd.p48_terakhir('foto','crew',a.subjek_id,a.tanggal) p
        where a.tanggal between p_bulan and batas.akhir and a.foto is not null and not coalesce(a.id=any(p.bukti),false)),
      'bandingMenunggu',(select count(*) from hrd.pengajuan a where a.tanggal between p_bulan and batas.akhir
        and a.jenis='banding' and a.status='Menunggu HRD'),
      'izinMenunggu',(select count(*) from hrd.pengajuan a where a.tanggal between p_bulan and batas.akhir
        and a.jenis='izin' and a.status='Menunggu HRD')
    )
  ) from batas
$$;

create function hrd.p54_overlay(p_bulan date) returns jsonb
language plpgsql stable set search_path='' as $$
declare seblak jsonb;
begin
  -- Kontrak opsional P56. Voucher tetap mengikuti siklusnya sendiri.
  if to_regclass('hrd.berkah_voucher') is not null then
    execute $p56$select jsonb_build_object('voucher',count(*),'selesai',count(*) filter (where not exists (
      select from hrd.berkah_hasil h where (h.bulan,h.voucher)=(v.bulan,v.voucher)
        and (h.status in ('review','perlu_dicek') or (h.status='layak' and h.dibayar_pada is null))
    ))) from hrd.berkah_voucher v where v.bulan=$1$p56$
      into seblak using p_bulan;
  end if;
  return jsonb_build_object(
    'bayar',coalesce((select jsonb_agg(to_jsonb(t)-'bulan' order by t.karyawan_id,t.tahap)
      from hrd.p54_transfer_resmi t where t.bulan=p_bulan),'[]'),
    'tf1Beku',coalesce((select jsonb_object_agg(t.karyawan_id,t.nominal) from hrd.p54_tf1_beku t where t.bulan=p_bulan),'{}'),
    'slip',coalesce((select jsonb_object_agg(t.karyawan_id,to_jsonb(t)-array['bulan','karyawan_id'])
      from (select distinct on (s.karyawan_id) s.* from hrd.p54_slip_resmi s where s.bulan=p_bulan
        order by s.karyawan_id,s.versi desc) t),'{}'),
    'seblak',seblak
  );
end $$;

create function hrd.p54_periksa_aktor(p_aktor uuid,p_peran public.peran[]) returns void
language plpgsql set search_path='' as $$
begin
  if p_aktor is null then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
  perform set_config('request.jwt.claim.sub',p_aktor::text,true);
  perform hrd.periksa(p_peran);
end $$;

create function public.hrd_p54_sumber(p_bulan date,p_aktor uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  arsip hrd.p54_periode_tutup;
  sumber jsonb;
begin
  perform hrd.p54_periksa_aktor(p_aktor,array['owner','manager','hrd','finance']::public.peran[]);
  perform hrd.p54_periksa_bulan(p_bulan);
  select * into arsip from hrd.p54_periode_tutup where bulan=p_bulan;
  if arsip.bulan is null then sumber:=hrd.p54_masukan(p_bulan); end if;
  return jsonb_build_object('ditutup',arsip.ditutup_pada,'snapshot',arsip.snapshot,'sumber',sumber,
    'tanda',hrd.p54_tanda(p_bulan,sumber),'overlay',hrd.p54_overlay(p_bulan));
end $$;

create function hrd.p54_jaga_tenggat_tutup(p_bulan date,p_waktu timestamptz) returns void
language plpgsql immutable strict set search_path='' as $$
begin
  if p_waktu<hrd.batas_banding(p_bulan) then
    raise exception 'Periode hanya bisa ditutup setelah batas banding berakhir.';
  end if;
end $$;
revoke all on function hrd.p54_jaga_tenggat_tutup(date,timestamptz) from public,anon,authenticated;

create function public.hrd_p54_tutup(p_bulan date,p_aktor uuid,p_tanda text,p_snapshot jsonb) returns timestamptz
language plpgsql security definer set search_path='' as $$
declare
  sekarang timestamptz;
  sumber jsonb;
  subjek text;
begin
  perform hrd.p54_periksa_aktor(p_aktor,array['owner','manager','hrd']::public.peran[]);
  perform hrd.p54_periksa_bulan(p_bulan);
  perform hrd.p48_kunci_periode(p_bulan);
  select ditutup_pada into sekarang from hrd.p54_periode_tutup where bulan=p_bulan;
  if found then return sekarang; end if;
  perform hrd.p54_jaga_tenggat_tutup(p_bulan,statement_timestamp());
  if jsonb_typeof(p_snapshot->'orang') is distinct from 'array'
    or jsonb_typeof(p_snapshot->'tidakTampil') is distinct from 'array'
    or jsonb_typeof(p_snapshot->'temuan') is distinct from 'object'
    or p_snapshot->>'bulan' is distinct from p_bulan::text then
    raise exception 'Hitungan gaji belum lengkap.';
  end if;

  -- Absen bulan berikutnya juga memakai kunci Crew. Tinjau ulang data setelah
  -- transaksi yang sedang mencatat absen orang tersebut selesai.
  for subjek in select distinct id from jsonb_array_elements_text(p_snapshot->'tidakTampil') ids(id) order by id
  loop
    perform pg_advisory_xact_lock(4602,hashtext(subjek));
  end loop;
  sumber:=hrd.p54_masukan(p_bulan);
  if hrd.p54_tanda(p_bulan,sumber) is distinct from p_tanda then
    raise exception 'Sumber periode berubah. Buka ulang peringatan sebelum menutup.';
  end if;
  if exists (select from jsonb_array_elements(p_snapshot->'orang') o
    where jsonb_typeof(o->'hasil') is distinct from 'object'
      and not (o->>'riwayatTransfer'='true' and (
        exists (select from hrd.p54_tf1_beku t where t.bulan=p_bulan and t.karyawan_id=o->>'id')
        or exists (select from hrd.p54_transfer_resmi t where t.bulan=p_bulan and t.karyawan_id=o->>'id')
      )) is true) then
    raise exception 'Hitungan gaji belum lengkap.';
  end if;
  -- Daftar pada snapshot dan perubahan Data Karyawan memakai cakupan yang sama.
  p_snapshot:=jsonb_set(p_snapshot,'{tidakTampil}',coalesce((
    select jsonb_agg(id order by id) from jsonb_array_elements_text(p_snapshot->'tidakTampil') calon(id)
    where not exists (select from hrd.absen_kejadian a where a.subjek_id=calon.id and a.tanggal>=p_bulan+interval '1 month')
  ),'[]'));
  insert into hrd.p54_periode_tutup(bulan,ditutup_oleh,tanda_sumber,snapshot,sumber)
    values(p_bulan,p_aktor,p_tanda,p_snapshot,sumber) returning ditutup_pada into sekarang;

  with calon as (
    select k.id,k.tampil_di_web
    from hrd.karyawan k
    where k.id in (select jsonb_array_elements_text(p_snapshot->'tidakTampil'))
      and k.outlet_id<>'HO' and k.wajib_absen and k.tampil_di_web
    for no key update
  ), perubahan as (
    update hrd.karyawan k set tampil_di_web=false from calon where k.id=calon.id returning k.id
  )
  insert into hrd.karyawan_riwayat(karyawan_id,pelaku,aksi,sebelum,sesudah)
  select id,p_aktor,'Tutup periode gaji','{"tampil_di_web":true}',
    jsonb_build_object('tampil_di_web',false,'periode',p_bulan) from perubahan;
  return sekarang;
end $$;

revoke all on function hrd.p54_bulan(date),hrd.p54_periksa_bulan(date),hrd.p54_periode_terbuka(date),
  hrd.p54_jaga_periode(),hrd.p54_kunci_pembayaran(),hrd.p54_tanda(date,jsonb),hrd.p54_masukan(date),hrd.p54_overlay(date),hrd.p54_periksa_aktor(uuid,public.peran[]),
  public.hrd_p54_sumber(date,uuid),public.hrd_p54_tutup(date,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.hrd_p54_sumber(date,uuid),public.hrd_p54_tutup(date,uuid,text,jsonb) to service_role;
