-- P91.1: pelaku Owner memakai akun asli pada riwayat, tanpa tautan karyawan buatan.
alter table hrd.kerusakan alter column pelapor drop not null;

alter policy hrd_maintenance_foto_unggah on storage.objects with check (
  bucket_id='hrd-maintenance' and (storage.foldername(name))[1]=(select auth.uid())::text
    and name ~ '^[a-f0-9-]{36}/[a-f0-9-]{36}\.(jpg|png|webp)$'
    and (select public.peran_saya()) in ('owner','crew','logistik')
);

alter policy ck_nota_foto_logistik_unggah on storage.objects with check (
  bucket_id='hrd-logistik' and (select public.peran_saya()) in ('owner','logistik')
    and (storage.foldername(name))[1]=(select auth.uid())::text
    and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.jpg$'
);

create or replace function public.hrd_lapor_kerusakan(data jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare
  peran public.peran := public.peran_saya();
  k hrd.karyawan;
  outlet text;
  hari date := (statement_timestamp() at time zone 'Asia/Jakarta')::date;
  urutan integer;
  kode text;
  hasil uuid;
begin
  if peran='owner' then
    select o.id into outlet from hrd.outlet o where o.id=data->>'outlet_id' and o.aktif;
    if outlet is null then raise exception 'Pilih outlet yang aktif.'; end if;
  elsif peran='crew' then
    select * into k from hrd.karyawan where id=hrd.karyawan_komunikasi();
    if k.id is null then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
    outlet:=k.outlet_id;
  else
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  perform pg_advisory_xact_lock(36100,hari-date '2000-01-01');
  select coalesce(max(split_part(nomor,'-',3)::integer),0)+1 into urutan from hrd.kerusakan
    where dibuat >= hari::timestamp at time zone 'Asia/Jakarta'
      and dibuat < (hari+1)::timestamp at time zone 'Asia/Jakarta';
  kode := 'KR-'||to_char(hari,'MMDD')||'-'||lpad(urutan::text,greatest(2,length(urutan::text)),'0');
  insert into hrd.kerusakan(nomor,outlet_id,pelapor,lokasi,aset,deskripsi)
    values(kode,outlet,k.id,data->>'lokasi',btrim(data->>'aset'),btrim(data->>'deskripsi')) returning id into hasil;
  perform hrd.tambah_foto_maintenance(hasil,'laporan',data->'foto',true);
  insert into hrd.kerusakan_riwayat(laporan,pelaku,aksi) values(hasil,auth.uid(),'Lapor');
  return hasil;
end $$;

create or replace function public.hrd_daftar_maintenance() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare p public.peran := public.peran_saya();
begin
  if p is null or p not in ('owner','manager','logistik','crew') then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  return jsonb_build_object(
    'sekarang',statement_timestamp(),
    'outlet',(select k.outlet_id from hrd.karyawan k where k.id=hrd.karyawan_komunikasi()),
    'outlet_pelapor',case when p='owner' then (
      select coalesce(jsonb_agg(jsonb_build_object('id',o.id,'nama',o.nama) order by o.id),'[]')
      from hrd.outlet o where o.aktif
    ) end,
    'aturan',case when p='crew' then null else (select to_jsonb(a)-'tunggal' from hrd.param_maintenance a) end,
    'bulan',case when p='crew' then '[]'::jsonb else coalesce((select jsonb_agg(to_jsonb(b)-'pengunci') from hrd.maintenance_bulan b),'[]') end,
    'laporan',coalesce((select jsonb_agg(
      case when p='crew' then jsonb_build_object(
        'id',r.id,'nomor',r.nomor,'aset',r.aset,'lokasi',r.lokasi,'dibuat',r.dibuat,'status',hrd.status_maintenance(r))
      else (to_jsonb(r)-'pelapor')||jsonb_build_object('status',hrd.status_maintenance(r),'outlet',o.nama) end
      order by r.dibuat desc,r.id)
      from hrd.kerusakan r join hrd.outlet o on o.id=r.outlet_id where hrd.boleh_baca_maintenance(r)), '[]')
  );
end $$;

create or replace function public.hrd_checkpoint_hari(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare wib date := (statement_timestamp() at time zone 'Asia/Jakarta')::date;
begin
  perform hrd.periksa(array['owner','manager','logistik']::public.peran[]);
  return jsonb_build_object('sekarang',statement_timestamp(),'tanggal',wib,'boleh_catat',public.peran_saya() in ('owner','logistik'),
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
      and c.jenis='Tiba' and c.urutan is not null and (c.waktu,c.id)<(catat.waktu,id_baru);
    batas:=arah.tiba[least(urut,cardinality(arah.tiba))];
  end if;
  if batas is not null then dinilai:=case when pukul<=batas then 'Tepat' else 'Telat' end; end if;
  if dinilai='Telat' and sebab='' then
    return hrd.tolak_checkpoint(id_baru,rekam_penolakan,foto_baru,bukti,sekarang,jam_hp,jam_hp_awal,
      'Pilih penyebab keterlambatan.');
  end if;
  insert into hrd.log_checkpoint(id,pelaku,tanggal,jenis,outlet_id,jam_server,jam_hp,offline,waktu,urutan,batas,batas_urutan,
    status_waktu,jadwal_dikecualikan,foto,lintang,bujur,akurasi,jarak_meter,radius_meter,alasan_lokasi,penyebab_telat,keterangan)
  values(id_baru,auth.uid(),tanggal,jenis_baru,outlet_baru,jam_server,jam_hp,offline,waktu,urut,batas,arah.tiba,
    dinilai,coalesce(arah.pengecualian in ('Tidak jalan','Diganti'),false),foto_baru,lintang,bujur,akurasi,jarak,
    titik.radius_meter,alasan,sebab,catatan);
  if urut is not null then
    -- Catatan offline dan kirim ulang online dapat masuk sesudah kedatangan lain.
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
  delete from hrd.checkpoint_penolakan where id=id_baru and pelaku=auth.uid();
  select * into strict simpan from hrd.log_checkpoint c where c.id=id_baru;
  return to_jsonb(simpan)||jsonb_build_object('status',hrd.status_checkpoint(simpan));
end $$;

create or replace function public.hrd_daftar_ambil(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare sekarang timestamptz := statement_timestamp();
begin
  perform hrd.periksa(array['owner','manager','logistik']::public.peran[]);
  return jsonb_build_object('hari_ini',(sekarang at time zone 'Asia/Jakarta')::date,
    'koreksi',public.peran_saya()::text in ('owner','manager'),
    'lapor',public.peran_saya() in ('owner','logistik'),
    'daftar',(select coalesce(jsonb_agg(jsonb_build_object(
      'id',f.id,'nomor',f.nomor,'supplier',s.nama,'barang',hrd.barang_ambil(f.id),
      'tanggal',a.tanggal,'tujuan',coalesce(a.outlet_id,'lain'),'antar_ke',coalesce(o.nama,a.alamat),
      'catatan',a.catatan,'status',hrd.status_ambil(a,f.status,sekarang),
      'status_sistem',hrd.status_ambil(jsonb_populate_record(a,'{"koreksi":null}'),f.status,sekarang),
      'boleh_koreksi',f.status='Diterima' and not a.perlu_atur_ulang,
      'boleh_lapor',a.status='Menunggu' and a.koreksi is null and f.status='Diterima'
        and hrd.status_ambil(a,f.status,sekarang) in ('Menunggu','Tidak terambil'),
      'hasil',a.hasil,'alasan',a.alasan,'keterangan',a.keterangan,'dilaporkan_pada',a.dilaporkan_pada,
      'di_luar_jadwal',a.di_luar_jadwal,'foto',a.foto,'lintang',a.lintang,'bujur',a.bujur,
      'alasan_koreksi',a.alasan_koreksi) order by a.tanggal desc,f.nomor),'[]')
      from hrd.ambil_barang a join ck.faktur f on f.id=a.faktur_id
      left join ck.supplier s on s.id=f.supplier_id left join hrd.outlet o on o.id=a.outlet_id
      where f.status<>'Draf'));
end $$;

create or replace function public.hrd_lapor_ambil(data jsonb) returns text
language plpgsql security definer set search_path='' as $$
<<lapor>>
declare
  faktur uuid := (data->>'id')::uuid;
  dokumen ck.faktur;
  ambil hrd.ambil_barang;
  sekarang timestamptz := statement_timestamp();
  beda_hari boolean;
  hasil text := data->>'hasil';
  alasan text := data->>'alasan';
  catatan text := btrim(coalesce(data->>'keterangan',''));
  foto text := auth.uid()::text||'/'||(data->>'foto_id')::uuid::text||'.jpg';
  lintang double precision := (data->>'lintang')::double precision;
  bujur double precision := (data->>'bujur')::double precision;
  status_baru text;
begin
  perform hrd.periksa(array['owner','logistik']::public.peran[]);
  select * into dokumen from ck.faktur f where f.id=faktur for share;
  if not found or dokumen.status<>'Diterima' then raise exception 'Pengambilan belum tersedia.'; end if;
  select * into ambil from hrd.ambil_barang a where a.faktur_id=faktur for update;
  if not found or ambil.status<>'Menunggu' or ambil.koreksi is not null
    or hrd.status_ambil(ambil,dokumen.status,sekarang) in ('Dikecualikan','Perlu atur ulang') then
    raise exception 'Pengambilan sudah berubah. Muat ulang daftar.';
  end if;
  beda_hari:=ambil.tanggal<>(sekarang at time zone 'Asia/Jakarta')::date;
  if beda_hari and not coalesce((data->>'konfirmasi_tanggal')::boolean,false) then
    raise exception 'Konfirmasi pengambilan di luar tanggal yang dijadwalkan.';
  end if;
  if coalesce(hasil,'') not in ('Sudah diambil','Tidak bisa diambil') then raise exception 'Pilih hasil pengambilan.'; end if;
  if (lintang is null)<>(bujur is null) or lintang not between -90 and 90 or bujur not between -180 and 180 then
    raise exception 'Koordinat GPS belum valid.';
  end if;
  if foto is not null and not exists(select from storage.objects o where o.bucket_id='hrd-logistik' and o.name=foto) then
    raise exception 'Foto bukti belum diunggah.';
  end if;
  if hasil='Sudah diambil' and (foto is null or lintang is null) then raise exception 'Tambahkan foto dan lokasi.'; end if;
  if hasil='Tidak bisa diambil' and coalesce(alasan,'') not in ('Supplier tutup','Barang belum siap','Lainnya') then
    raise exception 'Pilih alasan pengambilan gagal.';
  end if;
  if foto is null and lintang is null then raise exception 'Tambahkan foto atau lokasi.'; end if;
  if char_length(catatan)>500 then raise exception 'Keterangan maksimal 500 karakter.'; end if;
  status_baru:=case when hasil='Sudah diambil' then 'Terambil' else 'Menunggu konfirmasi' end;
  update hrd.ambil_barang a set status=status_baru, hasil=lapor.hasil, alasan=case when lapor.hasil='Tidak bisa diambil' then lapor.alasan end,
    keterangan=lapor.catatan,dilaporkan_oleh=auth.uid(),dilaporkan_pada=sekarang,
    di_luar_jadwal=beda_hari,foto=lapor.foto,lintang=lapor.lintang,bujur=lapor.bujur
  where a.faktur_id=faktur;
  if status_baru='Menunggu konfirmasi' then
    perform hrd.buat_pemberitahuan('Tidak bisa diambil', 'Konfirmasi laporan pengambilan pada Faktur.',
      '/central-kitchen/faktur-pembelian/?id='||faktur::text, akun=>dokumen.dibuat_oleh);
  end if;
  return status_baru;
end $$;

create or replace function public.hrd_jadwalkan_ulang_ambil(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  faktur uuid := (data->>'id')::uuid;
  tanggal_baru date := nullif(data->>'tanggal','')::date;
begin
  perform hrd.periksa(array['owner','purchasing']::public.peran[]);
  perform 1 from ck.faktur f where f.id=faktur and (public.peran_saya()='owner' or f.dibuat_oleh=auth.uid()) and f.status='Diterima' for share;
  if not found then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
  perform pg_advisory_xact_lock(hashtext('hrd.rute_logistik'));
  perform hrd.periksa_tanggal_ambil(tanggal_baru);
  update hrd.ambil_barang a set tanggal=tanggal_baru,perlu_atur_ulang=false
  where a.faktur_id=faktur and a.perlu_atur_ulang and a.status='Menunggu' and a.koreksi is null;
  if not found then raise exception 'Pengambilan sudah tidak perlu diatur ulang.'; end if;
end $$;

create or replace function public.hrd_pengambilan_faktur(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  faktur uuid := nullif(data->>'id','')::uuid;
  pengambilan jsonb;
begin
  perform hrd.periksa(array['owner','purchasing']::public.peran[]);
  if faktur is not null then
    select to_jsonb(a)||jsonb_build_object('tujuan',coalesce(a.outlet_id,'lain'),
      'status',hrd.status_ambil(a,f.status,statement_timestamp()),
      'nomor',f.nomor,'supplier',s.nama,'barang',hrd.barang_ambil(f.id))
    into pengambilan from hrd.ambil_barang a join ck.faktur f on f.id=a.faktur_id
    left join ck.supplier s on s.id=f.supplier_id
    where a.faktur_id=faktur and (public.peran_saya()='owner' or f.dibuat_oleh=auth.uid());
  end if;
  return jsonb_build_object('pengambilan',pengambilan,'hari_ini',(statement_timestamp() at time zone 'Asia/Jakarta')::date,
    'boleh_atur',public.peran_saya()='purchasing' and (faktur is null or exists(
      select from ck.faktur f where f.id=faktur and f.dibuat_oleh=auth.uid() and f.status='Draf')),
    'hari',(select coalesce(jsonb_agg(p.hari order by p.hari),'[]') from hrd.rute_param p),
    'pengecualian',(select coalesce(jsonb_object_agg(e.tanggal,e.jenis),'{}') from hrd.rute_pengecualian e),
    'tujuan',(select coalesce(jsonb_agg(jsonb_build_object('id',o.id,'nama',o.nama) order by o.id),'[]')
      from hrd.titik_logistik t join hrd.outlet o on o.id=t.outlet_id where o.aktif));
end $$;

create or replace function public.hrd_konfirmasi_ambil(data jsonb) returns text
language plpgsql security definer set search_path='' as $$
declare
  faktur uuid := (data->>'id')::uuid;
  pilihan text := data->>'keputusan';
  dokumen ck.faktur;
  ambil hrd.ambil_barang;
  status_baru text;
begin
  perform hrd.periksa(array['owner','purchasing']::public.peran[]);
  select * into dokumen from ck.faktur f where f.id=faktur and (public.peran_saya()='owner' or f.dibuat_oleh=auth.uid()) for share;
  if not found then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
  if coalesce(pilihan,'') not in ('Terima','Tolak') then raise exception 'Pilih Terima atau Tolak.'; end if;
  select * into ambil from hrd.ambil_barang a where a.faktur_id=faktur for update;
  if not found or dokumen.status<>'Diterima'
    or hrd.status_ambil(ambil,dokumen.status,statement_timestamp())<>'Menunggu konfirmasi' then
    raise exception 'Laporan sudah tidak menunggu konfirmasi.';
  end if;
  status_baru:=case when pilihan='Terima' then 'Dikecualikan' else 'Tidak terambil' end;
  update hrd.ambil_barang a set keputusan=pilihan,diputuskan_pada=statement_timestamp(),status=status_baru
    where a.faktur_id=faktur;
  return status_baru;
end $$;
