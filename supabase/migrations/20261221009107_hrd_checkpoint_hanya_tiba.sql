-- P91, keputusan Owner 1 C. Jam rute dan catatan lama disimpan untuk riwayat.
alter table hrd.rute_param alter column berangkat drop not null;

create table hrd.checkpoint_hanya_tiba (
  tunggal boolean primary key default true check (tunggal),
  mulai timestamptz not null default statement_timestamp()
);
alter table hrd.checkpoint_hanya_tiba enable row level security;
revoke all on hrd.checkpoint_hanya_tiba from public, anon, authenticated;
insert into hrd.checkpoint_hanya_tiba default values;

create or replace function public.hrd_checkpoint_hari(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare wib date := (statement_timestamp() at time zone 'Asia/Jakarta')::date;
begin
  perform hrd.periksa(array['owner','manager','logistik']::public.peran[]);
  return jsonb_build_object('sekarang',statement_timestamp(),'tanggal',wib,'boleh_catat',public.peran_saya() in ('owner','logistik'),
    'jadwal_berikutnya',(
      select jsonb_build_object('tanggal',j.tanggal,'jumlah',cardinality(r.outlet)) from (
        select wib+d.hari as tanggal from generate_series(1,7*(1+(
          select count(*)::int from hrd.rute_pengecualian e where e.tanggal>wib and e.jenis in ('Tidak jalan','Diganti')
        ))) d(hari) union select e.tanggal from hrd.rute_pengecualian e where e.tanggal>wib and e.jenis='Tambah rute'
      ) j cross join lateral hrd.rute_logistik(j.tanggal) r
      where cardinality(r.outlet)>0 order by j.tanggal limit 1
    ),
    'alasan_jadwal',(select nullif(e.keterangan,'') from hrd.rute_pengecualian e where e.tanggal=wib),
    'rute',(select to_jsonb(r)-'berangkat' from hrd.rute_logistik(wib) r),
    'lokasi',(select coalesce(jsonb_agg(jsonb_build_object('id',o.id,'nama',o.nama,'lintang',t.lintang,
      'bujur',t.bujur,'radius_meter',t.radius_meter) order by o.id),'[]')
      from hrd.titik_logistik t join hrd.outlet o on o.id=t.outlet_id where o.aktif and o.id<>'00'),
    'catatan',(select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'jenis',c.jenis,'outlet_id',c.outlet_id,
      'waktu',c.waktu,'urutan',c.urutan,'batas',c.batas,'status',hrd.status_checkpoint(c),
      'status_waktu',c.status_waktu) order by c.waktu,c.id),'[]')
      from hrd.log_checkpoint c where c.tanggal=wib and c.jenis='Tiba'));
end $$;

create or replace function public.hrd_catat_checkpoint(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
<<catat>>
declare
  id_baru uuid := (data->>'id')::uuid;
  jenis_baru text := data->>'jenis';
  outlet_baru text := data->>'outlet_id';
  sekarang timestamptz := statement_timestamp();
  jam_hp timestamptz := (data->>'jam_hp')::timestamptz;
  jam_hp_awal timestamptz := jam_hp;
  offline boolean := coalesce((data->>'offline')::boolean,jam_hp is not null);
  rekam_penolakan boolean := not offline and coalesce(data->>'rekam_penolakan','')='true';
  ulang_online boolean := rekam_penolakan and nullif(data->>'jam_hp_kirim_ulang','') is not null;
  perlu_perkiraan boolean;
  bukti jsonb;
  pertama hrd.checkpoint_penolakan;
  jam_server timestamptz := sekarang;
  waktu timestamptz;
  tanggal date;
  pukul time;
  lintang double precision := (data->>'lintang')::double precision;
  bujur double precision := (data->>'bujur')::double precision;
  akurasi double precision := (data->>'akurasi')::double precision;
  jarak double precision;
  alasan text := btrim(coalesce(data->>'alasan_lokasi',''));
  sebab text := btrim(coalesce(data->>'penyebab_telat',''));
  catatan text := btrim(coalesce(data->>'keterangan',''));
  arah record;
  titik hrd.titik_logistik;
  simpan hrd.log_checkpoint;
  foto_baru text := auth.uid()::text||'/'||id_baru::text||'.jpg';
  urut int;
  batas time;
  dinilai text := 'Di luar jadwal';
begin
  perform hrd.periksa(array['owner','logistik']::public.peran[]);
  perform pg_advisory_xact_lock(hashtextextended(id_baru::text, 42));
  select * into simpan from hrd.log_checkpoint c where c.id=id_baru;
  if found then
    if simpan.pelaku<>auth.uid() then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
    return to_jsonb(simpan)||jsonb_build_object('status',hrd.status_checkpoint(simpan));
  end if;
  if id_baru is null or jenis_baru is null or jenis_baru not in ('Berangkat','Tiba')
    or (jenis_baru='Berangkat' and outlet_baru is distinct from '00') or (jenis_baru='Tiba' and outlet_baru='00') then
    raise exception 'Jenis dan tujuan CheckPoint belum valid.';
  end if;
  bukti:=jsonb_build_array(jenis_baru,outlet_baru,lintang,bujur,akurasi);
  if rekam_penolakan then
    select * into pertama from hrd.checkpoint_penolakan p where p.id=id_baru
      and p.pelaku=auth.uid() and p.bukti=catat.bukti;
    if found then
      jam_hp_awal:=pertama.jam_hp_awal;
      if sekarang between pertama.jam and pertama.jam+interval '5 minutes' then
        jam_server:=pertama.jam;
        jam_hp:=pertama.jam_hp;
      end if;
    end if;
  end if;
  if ulang_online and jam_server=sekarang then
    jam_hp:=(data->>'jam_hp_kirim_ulang')::timestamptz;
  end if;
  -- Tiba tetap memakai alur biasa. Kiriman Berangkat hanya diterima dari antrean sebelum perubahan.
  if jenis_baru='Berangkat' and not (offline and coalesce(jam_hp < (
    select p.mulai from hrd.checkpoint_hanya_tiba p where p.tunggal),false)) then
    raise exception 'Checkpoint sekarang hanya menerima catatan tiba.';
  end if;
  if (offline and jam_hp is null) or exists (
    select from unnest(array[jam_hp_awal,jam_hp]) hp(jam)
    where not isfinite(jam) or jam not between sekarang-interval '72 hours' and sekarang+interval '72 hours'
  ) then
    raise exception 'Catatan offline melewati batas 3 hari atau jam HP tidak sesuai.';
  end if;
  -- Jam perangkat di masa depan tetap dicatat tanpa mengambil slot rute hari berikutnya.
  perlu_perkiraan:=offline or abs(extract(epoch from sekarang-jam_hp))>300;
  waktu:=case when pertama.id is not null or ulang_online then jam_server
    when perlu_perkiraan then least(jam_hp,sekarang) else sekarang end;
  tanggal:=(waktu at time zone 'Asia/Jakarta')::date;
  pukul:=date_trunc('minute',waktu at time zone 'Asia/Jakarta')::time;
  select t.* into titik from hrd.titik_logistik t join hrd.outlet o on o.id=t.outlet_id where t.outlet_id=outlet_baru and o.aktif;
  if not found then raise exception 'Lokasi CheckPoint belum valid.'; end if;
  if (lintang is null)<>(bujur is null) or lintang not between -90 and 90 or bujur not between -180 and 180
    or (akurasi is not null and not (akurasi>=0 and akurasi<'Infinity'::double precision)) then
    raise exception 'Koordinat GPS belum valid.';
  end if;
  if lintang is not null then
    jarak:=12742000*asin(sqrt(least(1,power(sin(radians(lintang-titik.lintang)/2),2) +
      cos(radians(lintang))*cos(radians(titik.lintang))*power(sin(radians(bujur-titik.bujur)/2),2))));
  end if;
  if greatest(char_length(alasan),char_length(sebab),char_length(catatan))>500 then
    raise exception 'Keterangan maksimal 500 karakter.';
  end if;
  if not exists(select from storage.objects o where o.bucket_id='hrd-logistik' and o.name=foto_baru) then
    raise exception 'Foto CheckPoint belum diunggah.';
  end if;
  perform pg_advisory_xact_lock(hashtext('hrd.checkpoint:'||tanggal::text));
  select * into simpan from hrd.log_checkpoint c where c.tanggal=catat.tanggal
    and c.jenis=jenis_baru and c.outlet_id=outlet_baru;
  if found then
    if simpan.id=id_baru and simpan.pelaku=auth.uid() then
      return to_jsonb(simpan)||jsonb_build_object('status',hrd.status_checkpoint(simpan));
    end if;
    raise exception 'CheckPoint untuk lokasi ini sudah tercatat hari itu.';
  end if;
  -- Baru boleh mencatat jam penolakan setelah bukti dan slot dinyatakan sah.
  if (jarak is null or jarak>titik.radius_meter) and alasan='' then
    return hrd.tolak_checkpoint(id_baru,rekam_penolakan,foto_baru,bukti,sekarang,jam_hp,jam_hp_awal,
      'Isi alasan lokasi saat GPS bermasalah atau di luar radius.');
  end if;
  select * into arah from hrd.rute_logistik(tanggal);
  if jenis_baru='Berangkat' then batas:=arah.berangkat;
  elsif outlet_baru=any(arah.outlet) then
    select count(*)+1 into urut from hrd.log_checkpoint c where c.tanggal=catat.tanggal
      and c.jenis='Tiba' and c.urutan is not null;
    batas:=arah.tiba[array_position(arah.outlet,outlet_baru)];
  end if;
  if batas is not null then dinilai:=case when pukul<=batas then 'Tepat' else 'Telat' end; end if;
  if dinilai='Telat' and sebab='' then
    return hrd.tolak_checkpoint(id_baru,rekam_penolakan,foto_baru,bukti,sekarang,jam_hp,jam_hp_awal,
      'Pilih penyebab keterlambatan.');
  end if;
  insert into hrd.log_checkpoint(id,pelaku,tanggal,jenis,outlet_id,jam_server,jam_hp,offline,waktu,urutan,batas,batas_urutan,
    status_waktu,jadwal_dikecualikan,foto,lintang,bujur,akurasi,jarak_meter,radius_meter,alasan_lokasi,penyebab_telat,keterangan,batas_per_outlet)
  values(id_baru,auth.uid(),tanggal,jenis_baru,outlet_baru,jam_server,jam_hp,offline,waktu,urut,batas,arah.tiba,
    dinilai,coalesce(jenis_baru='Berangkat' and arah.pengecualian in ('Tidak jalan','Diganti'),false),foto_baru,lintang,bujur,akurasi,jarak,
    titik.radius_meter,alasan,sebab,catatan,jenis_baru='Tiba');
  delete from hrd.checkpoint_penolakan where id=id_baru and pelaku=auth.uid();
  select * into strict simpan from hrd.log_checkpoint c where c.id=id_baru;
  return to_jsonb(simpan)||jsonb_build_object('status',hrd.status_checkpoint(simpan));
end $$;

create or replace function public.hrd_atur_rute(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform hrd.periksa(array['owner','manager']::public.peran[]);
  return jsonb_build_object('rutin',(select coalesce(jsonb_agg(to_jsonb(r)-'berangkat' order by r.hari),'[]') from hrd.rute_param r),
    'pengecualian',(select coalesce(jsonb_agg(to_jsonb(e)-'berangkat' order by e.tanggal desc),'[]') from hrd.rute_pengecualian e),
    'lokasi',(select coalesce(jsonb_agg(jsonb_build_object('id',o.id,'nama',o.nama) order by o.id),'[]')
      from hrd.outlet o join hrd.titik_logistik t on t.outlet_id=o.id where o.id<>'00' and o.aktif));
end $$;

create or replace function public.hrd_simpan_rute(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
<<atur>>
declare
  mode text := data->>'mode';
  hari smallint := (data->>'hari')::smallint;
  tanggal date := (data->>'tanggal')::date;
  pilihan text := data->>'jenis';
  lokasi text[];
  batas time[];
  aksi text := coalesce(data->>'aksi','simpan');
  keterangan text := btrim(coalesce(data->>'keterangan',''));
  reguler hrd.rute_param;
begin
  perform hrd.periksa(array['owner','manager']::public.peran[]);
  perform pg_advisory_xact_lock(hashtext('hrd.rute_logistik'));
  if mode is distinct from 'rutin' and mode is distinct from 'pengecualian' then raise exception 'Rute tidak valid.'; end if;
  if (mode='rutin' and (hari is null or hari not between 1 and 7)) or (mode='pengecualian' and tanggal is null) then
    raise exception 'Pilih hari atau tanggal rute.';
  end if;
  if aksi='hapus' then
    if mode='rutin' then
      delete from hrd.rute_param p where p.hari=atur.hari;
      -- Jadwal khusus lama tanpa jam tiba memakai batas terakhir dari jadwal reguler.
      if exists(select from hrd.rute_pengecualian e where e.jenis='Tambah rute' and cardinality(e.tiba)=0
        and extract(isodow from e.tanggal)=atur.hari) then
        raise exception 'Lengkapi jam pengecualian Tambah rute sebelum menghapus hari rutin.';
      end if;
    else
      delete from hrd.rute_pengecualian e where e.tanggal=atur.tanggal;
    end if;
    return;
  end if;
  if aksi<>'simpan' or (mode='pengecualian' and coalesce(pilihan,'') not in ('Tidak jalan','Diganti','Tambah rute')) then
    raise exception 'Pilihan rute tidak valid.';
  end if;
  lokasi := array(select jsonb_array_elements_text(coalesce(data->'outlet','[]')));
  batas := array(select j::time from jsonb_array_elements_text(coalesce(data->'tiba','[]')) j);
  if pilihan='Tambah rute' then
    select * into reguler from hrd.rute_param p where p.hari=extract(isodow from tanggal);
  end if;
  if mode='rutin' or pilihan='Tambah rute' then
    if cardinality(lokasi)<1 or cardinality(lokasi)<>(select count(distinct x) from unnest(lokasi) x)
      or exists(select from unnest(lokasi) x where x='00' or not exists(
        select from hrd.titik_logistik t join hrd.outlet o on o.id=t.outlet_id where t.outlet_id=x and o.aktif)) then
      raise exception 'Pilih outlet yang valid.';
    end if;
    if coalesce(lokasi && reguler.outlet,false) then raise exception 'Outlet sudah ada dalam jadwal reguler.'; end if;
    if cardinality(batas)<>cardinality(lokasi) or exists(
      select from unnest(batas) with ordinality t(nilai,i)
      where nilai is null or nilai='24:00'::time or
        (i>1 and nilai<=batas[i::int-1])) then
      raise exception 'Isi jam tiba untuk setiap outlet dalam urutan naik ketat.';
    end if;
    if coalesce(batas && reguler.tiba,false) then raise exception 'Jam sudah dipakai oleh jadwal reguler.'; end if;
  else
    lokasi:='{}';
  end if;
  if mode='rutin' then
    insert into hrd.rute_param(hari,outlet,tiba) values(hari,lokasi,batas)
    on conflict on constraint rute_param_pkey do update set outlet=excluded.outlet,tiba=excluded.tiba;
  else
    insert into hrd.rute_pengecualian(tanggal,jenis,keterangan,outlet,tiba)
    values(tanggal,pilihan,keterangan,lokasi,case when pilihan='Tambah rute' then batas else '{}' end)
    on conflict on constraint rute_pengecualian_pkey do update set jenis=excluded.jenis,keterangan=excluded.keterangan,
      outlet=excluded.outlet,tiba=excluded.tiba;
  end if;
end $$;

create or replace function public.hrd_laporan_checkpoint(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  kini date := (statement_timestamp() at time zone 'Asia/Jakarta')::date;
  bulan_ini date := date_trunc('month',kini::timestamp)::date;
  awal date := date_trunc('month',coalesce(nullif(data->>'bulan','')::date,kini)::timestamp)::date;
  akhir date := (awal+interval '1 month')::date;
begin
  perform hrd.periksa(array['owner','manager']::public.peran[]);
  return jsonb_build_object(
    'bulan',awal,'bulan_ini',bulan_ini,'boleh_sampling',public.peran_saya()='owner',
    'bulan_tersedia',(select jsonb_agg(bulan order by bulan desc) from (
      select bulan_ini as bulan union select date_trunc('month',c.tanggal::timestamp)::date from hrd.log_checkpoint c where c.jenis='Tiba'
    ) daftar),
    'baris',(select coalesce(jsonb_agg(to_jsonb(x) order by x.waktu desc,x.id),'[]') from (
      select c.id,c.tanggal,c.jenis,c.outlet_id,o.nama as outlet,c.waktu,c.batas,c.jam_server,c.jam_hp,c.offline,c.selisih_jam_detik,
        c.foto,c.lintang,c.bujur,c.akurasi,c.jarak_meter,c.radius_meter,c.alasan_lokasi,c.penyebab_telat,c.keterangan,
        c.status_waktu,c.keputusan,c.alasan_keputusan,c.koreksi,c.alasan_koreksi,c.barang_lengkap,
        hrd.status_checkpoint(c) as status
      from hrd.log_checkpoint c join hrd.outlet o on o.id=c.outlet_id
      where c.jenis='Tiba' and (
        (c.tanggal>=awal and c.tanggal<akhir)
        or (awal<>bulan_ini and c.tanggal>=bulan_ini and c.tanggal<bulan_ini+interval '1 month' and hrd.status_checkpoint(c)='Telat')
      )
    ) x)
  );
end $$;
