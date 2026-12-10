create table hrd.log_checkpoint (
  id uuid primary key,
  pelaku uuid not null,
  tanggal date not null,
  jenis text not null check (jenis in ('Berangkat','Tiba')),
  outlet_id text not null references hrd.titik_logistik,
  jam_server timestamptz not null,
  jam_hp timestamptz,
  offline boolean not null default false,
  selisih_jam_detik integer generated always as (ceil(abs(extract(epoch from jam_server-jam_hp)))::integer) stored,
  waktu timestamptz not null,
  urutan int,
  batas time,
  batas_urutan time[] not null default '{}',
  status_waktu text not null check (status_waktu in ('Tepat','Telat','Di luar jadwal')),
  jadwal_dikecualikan boolean not null,
  foto text unique,
  lintang double precision,
  bujur double precision,
  akurasi double precision,
  jarak_meter double precision,
  radius_meter integer not null,
  alasan_lokasi text not null default '',
  penyebab_telat text not null default '',
  keterangan text not null default '',
  keputusan text check (keputusan in ('Setujui','Tolak')),
  alasan_keputusan text,
  diperiksa_oleh uuid,
  diperiksa_pada timestamptz,
  barang_lengkap boolean,
  koreksi text check (koreksi in ('Tepat','Telat','Tidak dihitung')),
  alasan_koreksi text,
  unique(tanggal,jenis,outlet_id)
);
alter table hrd.log_checkpoint enable row level security;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('hrd-logistik','hrd-logistik',false,4194304,array['image/jpeg'])
on conflict (id) do nothing;

-- Prefix ck_nota_foto dipakai oleh penyaring policy pada klon uji bersamaan.
create policy ck_nota_foto_logistik_unggah on storage.objects for insert to authenticated
with check (bucket_id='hrd-logistik' and public.peran_saya()::text='logistik'
  and (storage.foldername(name))[1]=auth.uid()::text and name~'^[0-9a-f-]{36}/[0-9a-f-]{36}\.jpg$');

create function public.hrd_boleh_baca_foto_logistik(data text) returns boolean
language sql stable security definer set search_path='' as $$
  select public.peran_saya()::text in ('owner','manager','logistik') and exists (
    select from hrd.log_checkpoint c where c.foto=data and
      (public.peran_saya()::text in ('owner','manager') or c.pelaku=auth.uid()))
$$;
revoke all on function public.hrd_boleh_baca_foto_logistik(text) from public, anon, authenticated;
grant execute on function public.hrd_boleh_baca_foto_logistik(text) to authenticated;
create policy ck_nota_foto_logistik_baca on storage.objects for select to authenticated
using (bucket_id='hrd-logistik' and public.hrd_boleh_baca_foto_logistik(name));

create function hrd.status_checkpoint(c hrd.log_checkpoint) returns text
language sql stable set search_path='' as $$
  select case when c.koreksi is not null then c.koreksi
    when c.jadwal_dikecualikan or c.keputusan='Tolak' then 'Tidak dihitung'
    when c.keputusan='Setujui' and c.status_waktu='Di luar jadwal' then 'Tepat'
    when c.keputusan is null and (c.status_waktu='Di luar jadwal' or c.jarak_meter is null or c.jarak_meter>c.radius_meter)
      then 'Perlu dicek'
    else c.status_waktu end
$$;

create function public.hrd_checkpoint_hari(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare wib date := (statement_timestamp() at time zone 'Asia/Jakarta')::date;
begin
  perform hrd.periksa(array['owner','manager','logistik']::public.peran[]);
  return jsonb_build_object('sekarang',statement_timestamp(),'tanggal',wib,'boleh_catat',public.peran_saya()='logistik',
    'rute',(select to_jsonb(r) from hrd.rute_logistik(wib) r),
    'lokasi',(select coalesce(jsonb_agg(jsonb_build_object('id',o.id,'nama',o.nama,'lintang',t.lintang,
      'bujur',t.bujur,'radius_meter',t.radius_meter) order by o.id),'[]')
      from hrd.titik_logistik t join hrd.outlet o on o.id=t.outlet_id where o.aktif),
    'catatan',(select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'jenis',c.jenis,'outlet_id',c.outlet_id,
      'waktu',c.waktu,'urutan',c.urutan,'batas',c.batas,'status',hrd.status_checkpoint(c),
      'status_waktu',c.status_waktu) order by c.waktu,c.id),'[]')
      from hrd.log_checkpoint c where c.tanggal=wib));
end $$;

create function public.hrd_catat_checkpoint(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
<<catat>>
declare
  id_baru uuid := (data->>'id')::uuid;
  jenis_baru text := data->>'jenis';
  outlet_baru text := data->>'outlet_id';
  sekarang timestamptz := statement_timestamp();
  jam_hp timestamptz := (data->>'jam_hp')::timestamptz;
  offline boolean := coalesce((data->>'offline')::boolean,jam_hp is not null);
  perlu_perkiraan boolean := offline or abs(extract(epoch from sekarang-jam_hp))>300;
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
  perform hrd.periksa(array['logistik']::public.peran[]);
  select * into simpan from hrd.log_checkpoint c where c.id=id_baru;
  if found then
    if simpan.pelaku<>auth.uid() then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
    return to_jsonb(simpan)||jsonb_build_object('status',hrd.status_checkpoint(simpan));
  end if;
  if id_baru is null or jenis_baru is null or jenis_baru not in ('Berangkat','Tiba')
    or (jenis_baru='Berangkat' and outlet_baru is distinct from '00') or (jenis_baru='Tiba' and outlet_baru='00') then
    raise exception 'Jenis dan tujuan CheckPoint belum valid.';
  end if;
  if (offline and jam_hp is null) or (jam_hp is not null and (not isfinite(jam_hp) or
    jam_hp<sekarang-interval '72 hours' or jam_hp>sekarang+interval '72 hours')) then
    raise exception 'Catatan offline melewati batas 3 hari atau jam HP tidak sesuai.';
  end if;
  -- Jam perangkat di masa depan tetap dicatat tanpa mengambil slot rute hari berikutnya.
  waktu:=case when perlu_perkiraan then least(jam_hp,sekarang) else sekarang end;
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
  if (jarak is null or jarak>titik.radius_meter) and alasan='' then
    raise exception 'Isi alasan lokasi saat GPS bermasalah atau di luar radius.';
  end if;
  if greatest(char_length(alasan),char_length(sebab),char_length(catatan))>500 then raise exception 'Keterangan maksimal 500 karakter.'; end if;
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
  select * into arah from hrd.rute_logistik(tanggal);
  if jenis_baru='Berangkat' then batas:=arah.berangkat;
  elsif outlet_baru=any(arah.outlet) then
    select count(*)+1 into urut from hrd.log_checkpoint c where c.tanggal=catat.tanggal
      and c.jenis='Tiba' and c.urutan is not null and (c.waktu,c.id)<(catat.waktu,id_baru);
    batas:=arah.tiba[least(urut,cardinality(arah.tiba))];
  end if;
  if batas is not null then dinilai:=case when pukul<=batas then 'Tepat' else 'Telat' end; end if;
  if dinilai='Telat' and sebab='' then raise exception 'Pilih penyebab keterlambatan.'; end if;
  insert into hrd.log_checkpoint(id,pelaku,tanggal,jenis,outlet_id,jam_server,jam_hp,offline,waktu,urutan,batas,batas_urutan,
    status_waktu,jadwal_dikecualikan,foto,lintang,bujur,akurasi,jarak_meter,radius_meter,alasan_lokasi,penyebab_telat,keterangan)
  values(id_baru,auth.uid(),tanggal,jenis_baru,outlet_baru,sekarang,jam_hp,offline,waktu,urut,batas,arah.tiba,
    dinilai,coalesce(arah.pengecualian in ('Tidak jalan','Diganti'),false),foto_baru,lintang,bujur,akurasi,jarak,
    titik.radius_meter,alasan,sebab,catatan);
  if urut is not null then
    -- Catatan offline dapat masuk sesudah kedatangan lain. Pulihkan urutan menurut waktu kejadian.
    with urutan_baru as (
      select c.id, row_number() over(order by c.waktu,c.id)::int as posisi
      from hrd.log_checkpoint c where c.tanggal=catat.tanggal and c.jenis='Tiba' and c.urutan is not null
    ), batas_baru as (
      select n.id,n.posisi,c.batas_urutan[least(n.posisi,cardinality(c.batas_urutan))] as jam
      from urutan_baru n join hrd.log_checkpoint c using(id)
    )
    update hrd.log_checkpoint c set urutan=b.posisi,batas=b.jam,
      status_waktu=case when date_trunc('minute',c.waktu at time zone 'Asia/Jakarta')::time<=b.jam then 'Tepat' else 'Telat' end
    from batas_baru b where c.id=b.id and c.urutan<>b.posisi;
  end if;
  select * into strict simpan from hrd.log_checkpoint c where c.id=id_baru;
  return to_jsonb(simpan)||jsonb_build_object('status',hrd.status_checkpoint(simpan));
end $$;

create function public.hrd_putuskan_checkpoint(data jsonb) returns integer
language plpgsql security definer set search_path='' as $$
declare
  pilihan text := data->>'keputusan';
  alasan text := btrim(coalesce(data->>'alasan',''));
  ids uuid[] := array(select distinct value::uuid from jsonb_array_elements_text(data->'ids'));
  jumlah integer;
begin
  perform hrd.periksa(array['owner','manager']::public.peran[]);
  if coalesce(pilihan,'') not in ('Setujui','Tolak') or cardinality(ids) not between 1 and 186
    or char_length(alasan)>500 or (pilihan='Tolak' and alasan='') then
    raise exception 'Pilih kejadian dan isi alasan bila ditolak.';
  end if;
  perform 1 from hrd.log_checkpoint c where c.id=any(ids) order by c.id for update;
  update hrd.log_checkpoint c set keputusan=pilihan,alasan_keputusan=nullif(alasan,''),
    diperiksa_oleh=auth.uid(), diperiksa_pada=statement_timestamp()
  where c.id=any(ids) and hrd.status_checkpoint(c)='Perlu dicek';
  get diagnostics jumlah=row_count;
  if jumlah<>cardinality(ids) then raise exception 'Pilihan berisi CheckPoint yang sudah berubah.'; end if;
  return jumlah;
end $$;

revoke all on function hrd.status_checkpoint(hrd.log_checkpoint), public.hrd_checkpoint_hari(jsonb),
  public.hrd_catat_checkpoint(jsonb), public.hrd_putuskan_checkpoint(jsonb) from public, anon, authenticated;
grant execute on function public.hrd_checkpoint_hari(jsonb), public.hrd_catat_checkpoint(jsonb),
  public.hrd_putuskan_checkpoint(jsonb) to authenticated;
