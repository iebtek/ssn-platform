-- P91.2: batas outlet ditulis sekali saat kirim dan tidak menghitung ulang catatan terdahulu.
alter table hrd.log_checkpoint add column batas_per_outlet boolean not null default false;

create or replace function hrd.status_checkpoint(c hrd.log_checkpoint) returns text
language sql stable set search_path='' as $$
  select case when c.koreksi is not null then c.koreksi
    when c.keputusan='Tolak' or (
      not (c.batas_per_outlet and c.status_waktu='Di luar jadwal') and
      exists(select from hrd.rute_pengecualian e where e.tanggal=c.tanggal and e.jenis in ('Tidak jalan','Diganti'))) then 'Tidak dihitung'
    when c.keputusan='Setujui' and c.status_waktu='Di luar jadwal' then 'Tepat'
    when c.keputusan is null and (c.offline or c.selisih_jam_detik>300 or
      c.status_waktu='Di luar jadwal' or c.jarak_meter is null or c.jarak_meter>c.radius_meter)
      then 'Perlu dicek'
    else c.status_waktu end
$$;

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
    'rute',(select to_jsonb(r) from hrd.rute_logistik(wib) r),
    'lokasi',(select coalesce(jsonb_agg(jsonb_build_object('id',o.id,'nama',o.nama,'lintang',t.lintang,
      'bujur',t.bujur,'radius_meter',t.radius_meter) order by o.id),'[]')
      from hrd.titik_logistik t join hrd.outlet o on o.id=t.outlet_id where o.aktif),
    'catatan',(select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'jenis',c.jenis,'outlet_id',c.outlet_id,
      'waktu',c.waktu,'urutan',c.urutan,'batas',c.batas,'status',hrd.status_checkpoint(c),
      'status_waktu',c.status_waktu) order by c.waktu,c.id),'[]')
      from hrd.log_checkpoint c where c.tanggal=wib));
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
