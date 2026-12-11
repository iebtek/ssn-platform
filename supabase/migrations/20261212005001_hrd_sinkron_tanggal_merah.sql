create table hrd.jadwal_sinkron_merah (
  id boolean primary key default true check (id),
  bulan date not null,
  permintaan bigint,
  diminta_pada timestamptz not null default clock_timestamp(),
  berhasil_bulan date,
  selesai_pada timestamptz,
  status text not null check (status in ('menunggu','berhasil','gagal'))
);
alter table hrd.jadwal_sinkron_merah enable row level security;
revoke all on hrd.jadwal_sinkron_merah from public,anon,authenticated;

create function hrd.baca_kalender_merah(isi text)
returns table (tanggal date,keterangan text)
language sql immutable set search_path='' as $$
  with baris as (
    select regexp_replace(replace(isi,E'\r\n',E'\n'),E'\n[ \t]','','g') as isi
  ), acara as (
    select bagian from baris cross join lateral regexp_split_to_table(baris.isi,E'\nBEGIN:VEVENT\n') bagian
    where strpos(bagian,E'\nEND:VEVENT')>0 and strpos(bagian,E'\nSTATUS:CANCELLED\n')=0
  ), properti as (
    select substring(E'\n'||bagian from E'\nDTSTART;VALUE=DATE:([0-9]{8})\n') mulai,
           substring(E'\n'||bagian from E'\nDTEND;VALUE=DATE:([0-9]{8})\n') akhir,
           substring(E'\n'||bagian from E'\nSUMMARY(?:;[^:\n]+)?:([^\n]+)') ringkasan
    from acara
  ), rentang as (
    select mulai::date as mulai,coalesce(akhir::date,mulai::date+1) as akhir,
      left(btrim(replace(replace(replace(ringkasan,E'\\n',' '),E'\\,',','),E'\\;',';')),120) as keterangan
    from properti where mulai is not null and nullif(btrim(ringkasan),'') is not null
  )
  select r.mulai+g.nomor,min(r.keterangan)
  from rentang r cross join lateral generate_series(0,least(r.akhir-r.mulai,31)-1) g(nomor)
  group by r.mulai+g.nomor
$$;

create function hrd.simpan_sinkron_merah(p_bulan date,isi text) returns void
language plpgsql set search_path='' as $$
declare awal date := (p_bulan-interval '1 month')::date;
declare akhir date := (p_bulan+interval '13 months')::date;
declare impor jsonb;
begin
  if isi is null or left(isi,15)<>'BEGIN:VCALENDAR' or length(isi)>2000000
    or strpos(isi,'END:VCALENDAR')=0 then
    raise exception 'Format kalender tidak cocok.';
  end if;
  select jsonb_agg(to_jsonb(hasil)) into impor from hrd.baca_kalender_merah(isi) hasil
  where hasil.tanggal>=awal and hasil.tanggal<akhir;
  if impor is null then raise exception 'Tidak ada tanggal pada rentang sinkron.'; end if;

  perform pg_advisory_xact_lock(hashtextextended('hrd.jadwal_merah',0));
  insert into hrd.jadwal_merah_google as g(tanggal,keterangan)
  select b.tanggal,b.keterangan from jsonb_to_recordset(impor) b(tanggal date,keterangan text)
  on conflict (tanggal) do update set keterangan=excluded.keterangan
  where g.keterangan is distinct from excluded.keterangan;
  delete from hrd.jadwal_merah_google g where g.tanggal>=awal and g.tanggal<akhir
    and not exists (select from jsonb_to_recordset(impor) b(tanggal date) where b.tanggal=g.tanggal);
end $$;

create function hrd.minta_sinkron_merah() returns void
language plpgsql security definer set search_path='' as $$
declare bulan_ini date := date_trunc('month',hrd.hari_pengaturan_jadwal()::timestamp)::date;
declare id_baru bigint;
begin
  perform pg_advisory_xact_lock(hashtextextended('hrd.jadwal_sinkron_merah',0));
  if exists (select from hrd.jadwal_sinkron_merah where berhasil_bulan=bulan_ini
    or (status='menunggu' and diminta_pada>clock_timestamp()-interval '1 hour')) then return; end if;
  select net.http_get(
    url := 'https://calendar.google.com/calendar/ical/id.indonesian.official%23holiday%40group.v.calendar.google.com/public/basic.ics',
    timeout_milliseconds := 15000
  ) into id_baru;
  insert into hrd.jadwal_sinkron_merah(id,bulan,permintaan,status)
  values (true,bulan_ini,id_baru,'menunggu')
  on conflict (id) do update set bulan=excluded.bulan,permintaan=excluded.permintaan,
    status=excluded.status,diminta_pada=excluded.diminta_pada;
end $$;

create function hrd.terima_sinkron_merah() returns void
language plpgsql security definer set search_path='' as $$
declare tugas hrd.jadwal_sinkron_merah;
declare hasil record;
declare berhasil boolean := false;
begin
  perform pg_advisory_xact_lock(hashtextextended('hrd.jadwal_sinkron_merah',0));
  select * into tugas from hrd.jadwal_sinkron_merah where status='menunggu';
  if not found then return; end if;

  select status_code,content into hasil from net._http_response where id=tugas.permintaan order by created desc limit 1;
  if not found and tugas.diminta_pada>clock_timestamp()-interval '1 hour' then return; end if;
  if hasil.status_code=200 then
    begin
      perform hrd.simpan_sinkron_merah(tugas.bulan,hasil.content);
      berhasil := true;
    exception when data_exception or check_violation or raise_exception then
      berhasil := false;
    end;
  end if;
  update hrd.jadwal_sinkron_merah set permintaan=null, selesai_pada=clock_timestamp(),
    status=case when berhasil then 'berhasil' else 'gagal' end,
    berhasil_bulan=case when berhasil then tugas.bulan else berhasil_bulan end
  where id;
end $$;

revoke all on function hrd.baca_kalender_merah(text),hrd.simpan_sinkron_merah(date,text),
  hrd.minta_sinkron_merah(),hrd.terima_sinkron_merah() from public,anon,authenticated;

-- pg_cron hanya tersedia di postgres. Klon uji tetap menerima skema dan fungsi di atas.
-- 05.00 WIB: sekali berhasil per bulan; coba lagi besok jika sumber belum tersedia.
do $$
begin
  if current_database()='postgres' then
    create extension if not exists pg_cron;
    create extension if not exists pg_net;
    perform cron.schedule('hrd-minta-tanggal-merah','0 22 * * *','select hrd.minta_sinkron_merah()');
    perform cron.schedule('hrd-terima-tanggal-merah','5 22 * * *','select hrd.terima_sinkron_merah()');
  end if;
end $$;
