-- Satu kunci transaksi untuk perubahan graf resep, komposisi, dan siklus hidup Acuan.
create function ck.kunci_acuan() returns void language sql set search_path='' as $$
  select pg_catalog.pg_advisory_xact_lock(20261130,9)
$$;
create function ck.status_acuan(jenis text, target uuid, status_baru text, alasan text default null) returns void
language sql set search_path='' as $$
  insert into ck.riwayat_status(jenis_dokumen,dokumen_id,status,oleh,catatan)
  values(jenis,target,status_baru,auth.uid(),alasan)
$$;

-- Akumulasi harga sebagai pecahan numeric supaya pembagian sub-resep tidak membulat antara tingkat.
create type ck.pecahan_acuan as (n numeric, d numeric);
create function ck.tambah_acuan(a ck.pecahan_acuan,b ck.pecahan_acuan) returns ck.pecahan_acuan
language sql immutable strict set search_path='' as $$
  select row(a.n*b.d+b.n*a.d,a.d*b.d)::ck.pecahan_acuan
$$;
create function ck.desimal_acuan(a ck.pecahan_acuan) returns numeric language sql immutable strict set search_path='' as $$
  select case when a.d>0 then
    div(2*a.n*1000000000000+a.d,2*a.d)*0.000000000001 end
$$;
create function ck.total_modal_acuan(bahan ck.pecahan_acuan,persen numeric,hasil numeric) returns jsonb
language sql immutable set search_path='' as $$
  select jsonb_build_object('bahan',ck.desimal_acuan(bahan),'tambahan',ck.desimal_acuan(tambahan),
    'batch',ck.desimal_acuan(total),'perSatuan',ck.desimal_acuan(satuan),'pecahan',to_jsonb(satuan))
  from (select row(bahan.n*persen,bahan.d*100)::ck.pecahan_acuan tambahan) step1
  cross join lateral (select ck.tambah_acuan(bahan,tambahan) total) step2
  cross join lateral (select case when hasil>0 then row((total).n,(total).d*hasil)::ck.pecahan_acuan end satuan) step3
$$;
create function ck.modal_kemasan_acuan(isi numeric, per_satuan jsonb, packing numeric) returns numeric
language sql immutable set search_path='' as $$
  select ck.desimal_acuan(ck.tambah_acuan(
    row(isi*(per_satuan->>'n')::numeric,(per_satuan->>'d')::numeric)::ck.pecahan_acuan,
    row(packing,1)::ck.pecahan_acuan))
$$;
create function ck.modal_packing_acuan(target uuid) returns numeric language sql stable set search_path='' as $$
  select case when count(*)=count(s.harga_modal) then coalesce(sum(b.jumlah*s.harga_modal),0) end
  from ck.acuan_packing_bahan b left join ck.stok_saldo s on s.jenis_item='bahan' and s.item_id=b.bahan_id
  where b.acuan_packing_id=target
$$;

create function ck.modal_resep_acuan(target uuid,jalur uuid[] default '{}') returns jsonb
language plpgsql stable set search_path='' as $$
declare
  v ck.resep_versi; b record; sumber text; aktif uuid; harga numeric; anak jsonb;
  nilai ck.pecahan_acuan; bahan ck.pecahan_acuan:=row(0,1);
  snapshot jsonb:='{}'; tanpa_harga text[]:='{}';
begin
  select * into strict v from ck.resep_versi where id=target;
  if v.produk_id=any(jalur) then raise exception 'Resep berputar. Periksa pilihan sumber.'; end if;
  if cardinality(jalur)>=3 then raise exception 'Resep maksimal 3 tingkat.'; end if;
  if v.status='Diganti' then return v.harga_beku->'resep'; end if;
  for b in select * from ck.resep_baris where versi_id=target order by urutan loop
    nilai:=null;
    if b.jenis_item='bahan' then
      select h.nama,s.harga_modal into sumber,harga from ck.bahan h
        left join ck.stok_saldo s on s.jenis_item='bahan' and s.item_id=h.id
        where h.id=b.item_id and h.dihapus_pada is null;
      if harga is null then tanpa_harga:=array_append(tanpa_harga,coalesce(sumber,b.item_id::text));
      else nilai:=row(harga,1); end if;
    else
      if b.item_id=v.produk_id or b.item_id=any(jalur) then raise exception 'Resep berputar. Periksa pilihan sumber.'; end if;
      select p.nama,a.id into sumber,aktif from ck.produk p
        left join ck.resep_versi a on a.produk_id=p.id and a.status='Aktif'
        where p.id=b.item_id and p.dihapus_pada is null and p.jenis_produk in ('Produk','Sub Produk');
      if aktif is null then raise exception '% belum memiliki resep Aktif.',coalesce(sumber,'Produk sumber'); end if;
      anak:=ck.modal_resep_acuan(aktif,jalur||v.produk_id);
      tanpa_harga:=tanpa_harga||array(select jsonb_array_elements_text(anak->'tanpaHarga'));
      if anak#>>'{pecahan,n}' is not null then nilai:=row((anak#>>'{pecahan,n}')::numeric,(anak#>>'{pecahan,d}')::numeric); end if;
    end if;
    snapshot:=snapshot||jsonb_build_object(b.item_id::text,to_jsonb(nilai));
    bahan:=ck.tambah_acuan(bahan,row(b.takaran*nilai.n,nilai.d)::ck.pecahan_acuan);
  end loop;
  return ck.total_modal_acuan(bahan,v.biaya_tambahan_pct,v.hasil_standar)
    || jsonb_build_object('harga',snapshot,'tanpaHarga',to_jsonb(array(select distinct x from unnest(tanpa_harga) x order by x)));
end $$;

create function ck.baris_resep_draf(target uuid,data jsonb) returns void language plpgsql set search_path='' as $$
declare r jsonb; item uuid; no integer; jenis ck.jenis_item;
begin
  if data ? 'baris' then
    delete from ck.resep_baris where versi_id=target;
    for r,no in select value,ordinality from jsonb_array_elements(data->'baris') with ordinality loop
      item:=(r->>'item_id')::uuid; jenis:=(r->>'jenis_item')::ck.jenis_item;
      if not (case when jenis='bahan' then exists(select from ck.bahan b where b.id=item and b.dihapus_pada is null)
        else exists(select from ck.produk p where p.id=item and p.dihapus_pada is null and p.jenis_produk in ('Produk','Sub Produk')) end)
      then raise exception 'Sumber resep tidak ditemukan.'; end if;
      insert into ck.resep_baris(versi_id,urutan,jenis_item,item_id,takaran,menyusut,catatan)
      values(target,no,jenis,item,(r->>'takaran')::numeric,coalesce((r->>'menyusut')::boolean,false),r->>'catatan');
    end loop;
  end if;
  if data ? 'kemasan' then
    delete from ck.resep_kemasan where versi_id=target;
    for r,no in select value,ordinality from jsonb_array_elements(data->'kemasan') with ordinality loop
      item:=(r->>'acuan_packing_id')::uuid;
      if not exists(select from ck.acuan_packing where id=item and dihapus_pada is null)
      then raise exception 'Pilih Acuan Packing yang masih tersedia.'; end if;
      insert into ck.resep_kemasan(versi_id,urutan,acuan_packing_id,isi)
      values(target,no,item,(r->>'isi')::numeric);
    end loop;
  end if;
end $$;

create function public.ck_atur_satuan_kemasan(data jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare target uuid:=(data->>'id')::uuid; aksi text:=data->>'aksi'; nama_baru text:=btrim(data->>'nama');
begin
  perform ck.periksa_akses(); perform ck.kunci_acuan();
  case aksi
    when 'tambah' then insert into ck.satuan_kemasan(nama) values(nama_baru) returning id into target;
    when 'ubah' then
      update ck.satuan_kemasan set nama=nama_baru where id=target;
      if not found then raise exception 'Satuan kemasan tidak ditemukan.'; end if;
      update ck.produk p set satuan_hasil=nama_baru from ck.acuan_packing a
        where p.acuan_packing_id=a.id and a.satuan_kemasan_id=target;
    when 'hapus' then
      if exists(select from ck.acuan_packing where satuan_kemasan_id=target)
      then raise exception 'Satuan masih dipakai di Acuan Packing.'; end if;
      delete from ck.satuan_kemasan where id=target;
      if not found then raise exception 'Satuan kemasan tidak ditemukan.'; end if;
    else raise exception 'Aksi satuan kemasan tidak dikenal.';
  end case;
  return target;
exception when unique_violation then raise exception 'Nama satuan sudah ada.';
end $$;

create function public.ck_simpan_acuan_packing(data jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare p ck.acuan_packing; r jsonb; no integer; target_bahan uuid; status_baru ck.status_induk;
begin
  perform ck.periksa_akses(); perform ck.kunci_acuan();
  if data->>'id' is not null then
    select * into p from ck.acuan_packing where id=(data->>'id')::uuid and dihapus_pada is null;
    if not found then raise exception 'Acuan Packing tidak ditemukan.'; end if;
  end if;
  status_baru:=coalesce((data->>'status')::ck.status_induk,p.status,'aktif');
  if status_baru='nonaktif' and p.status is distinct from status_baru then perform ck.periksa_akses(true); end if;
  if p.id is null then
    insert into ck.acuan_packing(nama,satuan_kemasan_id,status)
    values(btrim(data->>'nama'),(data->>'satuan_kemasan_id')::uuid,status_baru) returning id into p.id;
  else
    update ck.acuan_packing set nama=coalesce(btrim(data->>'nama'),nama),
      satuan_kemasan_id=coalesce((data->>'satuan_kemasan_id')::uuid,satuan_kemasan_id),status=status_baru where id=p.id;
  end if;
  if p.status is distinct from status_baru then perform ck.status_acuan('ACUAN_PACKING',p.id,status_baru::text); end if;
  if data ? 'bahan' then
    delete from ck.acuan_packing_bahan where acuan_packing_id=p.id;
    for r,no in select value,ordinality from jsonb_array_elements(data->'bahan') with ordinality loop
      target_bahan:=(r->>'bahan_id')::uuid;
      if not exists(select from ck.bahan where id=target_bahan and dihapus_pada is null)
      then raise exception 'Bahan packing tidak ditemukan.'; end if;
      insert into ck.acuan_packing_bahan(acuan_packing_id,urutan,bahan_id,jumlah)
      values(p.id,no,target_bahan,(r->>'jumlah')::numeric);
    end loop;
  end if;
  if not exists(select from ck.acuan_packing_bahan where acuan_packing_id=p.id)
  then raise exception 'Isi setidaknya satu bahan packing.'; end if;
  update ck.produk v set satuan_hasil=s.nama
    from ck.acuan_packing a join ck.satuan_kemasan s on s.id=a.satuan_kemasan_id
    where a.id=p.id and v.acuan_packing_id=a.id and v.satuan_hasil is distinct from s.nama;
  return p.id;
end $$;

create function public.ck_hapus_acuan_packing(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare target uuid:=(data->>'id')::uuid; pemakaian integer;
begin
  perform ck.periksa_akses(true); perform ck.kunci_acuan();
  select count(distinct versi_id) into pemakaian from ck.resep_kemasan where acuan_packing_id=target;
  if pemakaian>0 then raise exception 'Dipakai di % resep.',pemakaian; end if;
  update ck.acuan_packing set dihapus_pada=now(),status='nonaktif' where id=target and dihapus_pada is null;
  if not found then raise exception 'Acuan Packing tidak ditemukan.'; end if;
  perform ck.status_acuan('ACUAN_PACKING',target,'Dihapus');
end $$;

create function ck.draf_acuan(target uuid) returns uuid language plpgsql set search_path='' as $$
declare asal ck.resep_versi; hasil uuid; nomor_baru integer;
begin
  select id into hasil from ck.resep_versi where produk_id=target and status='Draf';
  if found then return hasil; end if;
  select * into asal from ck.resep_versi where produk_id=target and status='Aktif';
  select coalesce(max(nomor),0)+1 into nomor_baru from ck.resep_versi where produk_id=target;
  insert into ck.resep_versi(produk_id,nomor,status,hasil_standar,biaya_tambahan_pct,toleransi_waste_pct,hasil_sampingan_id,catatan)
  values(target,nomor_baru,'Draf',asal.hasil_standar,coalesce(asal.biaya_tambahan_pct,0),coalesce(asal.toleransi_waste_pct,5),
    asal.hasil_sampingan_id,coalesce(asal.catatan,'')) returning id into hasil;
  if asal.id is not null then
    insert into ck.resep_baris(versi_id,urutan,jenis_item,item_id,takaran,menyusut,catatan)
    select hasil,urutan,jenis_item,item_id,takaran,menyusut,catatan from ck.resep_baris where versi_id=asal.id;
    insert into ck.resep_kemasan(versi_id,urutan,acuan_packing_id,isi)
    select hasil,urutan,acuan_packing_id,isi from ck.resep_kemasan where versi_id=asal.id;
  end if;
  perform ck.status_acuan('RESEP',hasil,'Draf');
  return hasil;
end $$;

create function public.ck_acuan_baru(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare target uuid; n text:=btrim(data->>'nama'); unit text:=btrim(data->>'satuan_hasil'); jenis text:=coalesce(data->>'jenis','Produk');
begin
  perform ck.periksa_akses(true); perform ck.kunci_acuan();
  if n is null or length(n) not between 1 and 30 then raise exception 'Isi nama produk maksimal 30 karakter.'; end if;
  if unit is null or length(unit) not between 1 and 15 then raise exception 'Isi satuan hasil maksimal 15 karakter.'; end if;
  if jenis not in ('Produk','Sub Produk') then raise exception 'Jenis produk tidak valid.'; end if;
  if exists(select from ck.produk where lower(btrim(nama))=lower(n) and dihapus_pada is null)
  then raise exception 'Nama produk sudah ada.'; end if;
  insert into ck.produk(kode,nama,satuan_hasil,jenis_produk)
  values('AP-'||nextval('ck.kode_produk_impor'),n,unit,jenis) returning id into target;
  insert into ck.stok_saldo(jenis_item,item_id) values('produk',target);
  perform ck.status_acuan('PRODUK',target,'aktif');
  return jsonb_build_object('produk_id',target,'versi_id',ck.draf_acuan(target));
end $$;

create function public.ck_simpan_draf_resep(data jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare target uuid:=(data->>'produk_id')::uuid; versi uuid:=(data->>'versi_id')::uuid; n text; unit text; jenis text; kategori_baru uuid;
begin
  perform ck.periksa_akses(); perform ck.kunci_acuan();
  if not exists(select from ck.produk where id=target and jenis_produk in ('Produk','Sub Produk') and dihapus_pada is null)
  then raise exception 'Produk tidak ditemukan.'; end if;
  if versi is null then versi:=ck.draf_acuan(target);
  elsif not exists(select from ck.resep_versi where id=versi and produk_id=target and status='Draf')
  then raise exception 'Hanya versi Draf yang bisa diubah.'; end if;
  n:=btrim(data->>'nama'); unit:=btrim(data->>'satuan_hasil'); jenis:=data->>'jenis'; kategori_baru:=(data->>'kategori_id')::uuid;
  if n is not null then
    if length(n) not between 1 and 30 then raise exception 'Isi nama produk maksimal 30 karakter.'; end if;
    if exists(select from ck.produk where lower(btrim(nama))=lower(n) and id<>target and dihapus_pada is null)
    then raise exception 'Nama produk sudah ada.'; end if;
  end if;
  if unit is not null and length(unit) not between 1 and 15 then raise exception 'Isi satuan hasil maksimal 15 karakter.'; end if;
  if jenis is not null and jenis not in ('Produk','Sub Produk') then raise exception 'Jenis produk tidak valid.'; end if;
  if kategori_baru is not null and not exists(select from ck.kategori where id=kategori_baru and ck.kategori.jenis='produk')
  then raise exception 'Pilih kategori yang masih tersedia.'; end if;
  -- Unit dan jenis produk berstok atau berversi aktif tidak diubah diam-diam saat menyunting Draf.
  if exists(select from ck.produk p where p.id=target
    and (coalesce(unit,p.satuan_hasil)<>p.satuan_hasil or coalesce(jenis,p.jenis_produk)<>p.jenis_produk)
    and (exists(select from ck.resep_versi a where a.produk_id=p.id and a.status<>'Draf')
      or exists(select from ck.kartu_stok k where k.jenis_item='produk' and k.item_id=p.id)
      or exists(select from ck.produk v where v.produk_induk_id=p.id and v.acuan_packing_id is not null)))
  then raise exception 'Satuan atau jenis produk yang sudah dipakai tidak dapat diubah.'; end if;
  update ck.produk set nama=coalesce(n,nama),satuan_hasil=coalesce(unit,satuan_hasil),
    jenis_produk=coalesce(jenis,jenis_produk),kategori_id=case when data ? 'kategori_id' then kategori_baru else kategori_id end
    where id=target;
  update ck.resep_versi set
    hasil_standar=case when data ? 'hasil_standar' then (data->>'hasil_standar')::numeric else hasil_standar end,
    biaya_tambahan_pct=case when data ? 'biaya_tambahan_pct' then (data->>'biaya_tambahan_pct')::numeric else biaya_tambahan_pct end,
    toleransi_waste_pct=coalesce((data->>'toleransi_waste_pct')::numeric,toleransi_waste_pct),
    hasil_sampingan_id=case when data ? 'hasil_sampingan_id' then (data->>'hasil_sampingan_id')::uuid else hasil_sampingan_id end,
    catatan=coalesce(data->>'catatan',catatan),
    impor_perlu_tinjau=case when data->>'konfirmasi_tinjau'='true' then false else impor_perlu_tinjau end
  where id=versi;
  perform ck.baris_resep_draf(versi,data);
  return versi;
end $$;

create function public.ck_buang_draf_resep(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare target uuid:=(data->>'versi_id')::uuid;
begin
  perform ck.periksa_akses(); perform ck.kunci_acuan();
  delete from ck.resep_versi where id=target and status='Draf';
  if not found then raise exception 'Hanya versi Draf yang bisa dibuang.'; end if;
  perform ck.status_acuan('RESEP',target,'Dibuang');
end $$;

create function ck.snapshot_acuan(versi uuid) returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object('resep',ck.modal_resep_acuan(versi),'packing',coalesce((
    select jsonb_object_agg(k.acuan_packing_id::text,ck.modal_packing_acuan(k.acuan_packing_id))
    from ck.resep_kemasan k where k.versi_id=versi),'{}'::jsonb))
$$;

create function public.ck_aktifkan_resep(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  target uuid:=(data->>'versi_id')::uuid; alasan text:=btrim(data->>'alasan_perubahan');
  v ck.resep_versi; p ck.produk; lama uuid; b record; varian uuid; nama_varian text;
  hari date:=(now() at time zone 'Asia/Jakarta')::date;
  snap jsonb; modal numeric; tanpa_harga text[]; jumlah_kemasan integer;
begin
  perform ck.periksa_akses(true); perform ck.kunci_acuan();
  select * into v from ck.resep_versi where id=target and status='Draf';
  if not found then raise exception 'Pilih versi Draf untuk diaktifkan.'; end if;
  select * into p from ck.produk where id=v.produk_id and dihapus_pada is null and jenis_produk in ('Produk','Sub Produk');
  if not found then raise exception 'Produk tidak ditemukan.'; end if;
  select count(*) into jumlah_kemasan from ck.resep_kemasan where versi_id=target;
  if p.jenis_produk='Produk' and jumlah_kemasan=0 then raise exception 'Produk wajib memiliki minimal satu Kemasan jual.'; end if;
  if p.jenis_produk='Sub Produk' and jumlah_kemasan>0 then raise exception 'Sub Produk tidak boleh memiliki Kemasan jual.'; end if;
  if coalesce(alasan,'')='' then raise exception 'Isi alasan perubahan sebelum mengaktifkan resep.'; end if;
  if v.hasil_standar is null or v.hasil_standar<=0 or v.biaya_tambahan_pct is null then
    raise exception using message='Isi satuan hasil, hasil standar lebih dari nol, biaya tambahan, dan toleransi 0–100%.';
  end if;
  if not exists(select from ck.resep_baris where versi_id=target) then
    raise exception 'Pilih setidaknya satu bahan atau produk sumber.';
  end if;
  if exists(select from ck.resep_baris where versi_id=target and coalesce(takaran,0)<=0)
    or exists(select from ck.resep_kemasan where versi_id=target and coalesce(isi,0)<=0)
    then raise exception 'Isi semua takaran dan isi per kemasan lebih dari nol.'; end if;
  if v.impor_perlu_tinjau then raise exception 'Tinjau hasil impor sebelum mengaktifkan resep.'; end if;
  if v.hasil_sampingan_id is not null and not exists(
    select from ck.produk x where x.id=v.hasil_sampingan_id and x.id<>p.id and x.jenis_produk='Sub Produk'
      and x.dihapus_pada is null and not exists(select from ck.resep_versi h where h.produk_id=x.id and h.status='Aktif'))
  then raise exception 'Hasil sampingan harus Sub Produk tanpa resep Aktif.'; end if;
  if exists(select from ck.resep_kemasan k join ck.acuan_packing a on a.id=k.acuan_packing_id
    where k.versi_id=target and (a.dihapus_pada is not null or a.status='nonaktif'))
  then raise exception 'Pilih Acuan Packing yang masih tersedia.'; end if;
  snap:=ck.snapshot_acuan(target);
  tanpa_harga:=array(
    select jsonb_array_elements_text(snap#>'{resep,tanpaHarga}')
    union select h.nama::text from ck.resep_kemasan k join ck.acuan_packing_bahan pb using(acuan_packing_id)
      join ck.bahan h on h.id=pb.bahan_id left join ck.stok_saldo s on s.jenis_item='bahan' and s.item_id=pb.bahan_id
      where k.versi_id=target and (s.harga_modal is null or h.dihapus_pada is not null) order by 1);
  if cardinality(tanpa_harga)>0 then raise exception 'Harga belum lengkap %.',array_to_string(tanpa_harga,', '); end if;
  modal:=(snap#>>'{resep,perSatuan}')::numeric;
  if modal is null then raise exception 'Modal resep belum lengkap.'; end if;
  update ck.resep_versi set status='Diganti',berlaku_sampai=hari where produk_id=p.id and status='Aktif' returning id into lama;
  if lama is not null then perform ck.status_acuan('RESEP',lama,'Diganti',alasan); end if;
  for b in select k.urutan,k.acuan_packing_id,k.isi,a.nama,s.nama satuan
    from ck.resep_kemasan k join ck.acuan_packing a on a.id=k.acuan_packing_id
    join ck.satuan_kemasan s on s.id=a.satuan_kemasan_id where k.versi_id=target order by k.urutan loop
    nama_varian:=p.nama || ' ' || b.nama;
    select id into varian from ck.produk where produk_induk_id=p.id and acuan_packing_id=b.acuan_packing_id;
    if not found then
      -- Kaitkan ID varian lama hanya jika nama cocok unik dan induknya sama.
      select case when count(*)=1 then min(id::text)::uuid end into varian from ck.produk
        where produk_induk_id=p.id and acuan_packing_id is null and jenis_produk='Varian'
          and lower(btrim(nama))=lower(nama_varian) and dihapus_pada is null;
      if varian is null and exists(select from ck.produk
        where lower(btrim(nama))=lower(nama_varian) and dihapus_pada is null)
      then raise exception 'Nama varian sudah dipakai atau ambigu: %.',nama_varian; end if;
    end if;
    if varian is null then
      insert into ck.produk(kode,nama,jenis_produk,produk_induk_id,satuan_hasil,acuan_packing_id,status)
      values('AP-'||nextval('ck.kode_produk_impor'),nama_varian,'Varian',p.id,b.satuan,b.acuan_packing_id,p.status)
      returning id into varian;
      insert into ck.stok_saldo(jenis_item,item_id) values('produk',varian);
      perform ck.status_acuan('PRODUK',varian,p.status::text);
    else
      if exists(select from ck.produk x where x.id=varian and x.status<>p.status)
      then perform ck.status_acuan('PRODUK',varian,p.status::text); end if;
      update ck.produk set nama=nama_varian,satuan_hasil=b.satuan,status=p.status,acuan_packing_id=b.acuan_packing_id
        where id=varian and dihapus_pada is null;
      if not found then raise exception 'Varian sudah dihapus.'; end if;
    end if;
    update ck.resep_kemasan set varian_id=varian where versi_id=target and urutan=b.urutan;
  end loop;
  update ck.resep_versi set status='Aktif',harga_beku=snap,modal_standar_per_satuan=modal,
    berlaku_dari=hari,alasan_perubahan=alasan where id=target;
  perform ck.status_acuan('RESEP',target,'Aktif',alasan);
  return jsonb_build_object('versi_id',target,'modal_standar_per_satuan',modal,'peringatan',
    case when v.hasil_standar>p.hasil_real_awal then 'Hasil standar lebih besar dari hasil real awal.' end);
end $$;

create function ck.produk_sudah_dipakai(target uuid) returns boolean language sql stable set search_path='' as $$
  with terkait as (select id from ck.produk where id=target or produk_induk_id=target)
  select exists(select from ck.kartu_stok k join terkait t on t.id=k.item_id where k.jenis_item='produk')
    or exists(select from ck.peristiwa e join terkait t on t.id=e.item_id where e.jenis_item='produk')
    or exists(select from ck.resep_baris b join terkait t on t.id=b.item_id join ck.resep_versi v on v.id=b.versi_id
      where b.jenis_item='produk' and v.produk_id<>target)
    or exists(select from ck.resep_versi v join terkait t on t.id=v.hasil_sampingan_id where v.produk_id<>target)
$$;
create function ck.ubah_status_produk_acuan(target uuid,hapus boolean) returns void language plpgsql set search_path='' as $$
declare p record;
begin
  perform 1 from ck.produk where (id=target or produk_induk_id=target) and dihapus_pada is null order by id for update;
  if not exists(select from ck.produk where id=target and dihapus_pada is null and jenis_produk in ('Produk','Sub Produk'))
  then raise exception 'Produk tidak ditemukan.'; end if;
  if hapus and ck.produk_sudah_dipakai(target) then raise exception 'Produk sudah pernah dipakai. Nonaktifkan produk.'; end if;
  for p in select id,status from ck.produk where (id=target or produk_induk_id=target) and dihapus_pada is null loop
    update ck.produk set status='nonaktif',dihapus_pada=case when hapus then now() end where id=p.id;
    if hapus or p.status<>'nonaktif' then
      perform ck.status_acuan('PRODUK',p.id,case when hapus then 'Dihapus' else 'nonaktif' end);
    end if;
  end loop;
end $$;
create function public.ck_hapus_produk(data jsonb) returns void language plpgsql security definer set search_path='' as $$
begin
  perform ck.periksa_akses(true); perform ck.kunci_acuan();
  perform ck.ubah_status_produk_acuan((data->>'produk_id')::uuid,true);
end $$;
create function public.ck_nonaktifkan_produk(data jsonb) returns void language plpgsql security definer set search_path='' as $$
begin
  perform ck.periksa_akses(true); perform ck.kunci_acuan();
  perform ck.ubah_status_produk_acuan((data->>'produk_id')::uuid,false);
end $$;

create function ck.rincian_versi_acuan(v ck.resep_versi) returns jsonb
language plpgsql stable set search_path='' as $$
declare angka jsonb; galat text;
begin
  begin
    angka:=ck.snapshot_acuan(v.id);
  exception when raise_exception then galat:=sqlerrm;
  end;
  if v.status='Diganti' then angka:=v.harga_beku; end if;
  return to_jsonb(v) || jsonb_build_object('modal',angka,'galat_modal',galat,
    'baris',coalesce((select jsonb_agg(to_jsonb(b) order by b.urutan) from ck.resep_baris b where b.versi_id=v.id),'[]'::jsonb),
    'kemasan',coalesce((select jsonb_agg(to_jsonb(k) || jsonb_build_object('modal_per_kemasan',
      ck.modal_kemasan_acuan(k.isi,angka#>'{resep,pecahan}',(angka->'packing'->>k.acuan_packing_id::text)::numeric))
      order by k.urutan) from ck.resep_kemasan k where k.versi_id=v.id),'[]'::jsonb));
end $$;
create function public.ck_acuan_produksi(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare target uuid:=(data->>'produk_id')::uuid;
begin
  perform ck.periksa_akses();
  return coalesce((select jsonb_agg(to_jsonb(p) || jsonb_build_object('versi',coalesce((
    select jsonb_agg(case when target is null then jsonb_build_object('id',v.id,'nomor',v.nomor,'status',v.status,
      'hasil_standar',v.hasil_standar) else ck.rincian_versi_acuan(v) end order by v.nomor)
    from ck.resep_versi v where v.produk_id=p.id),'[]'::jsonb)) order by p.nama,p.id)
    from ck.produk p where p.dihapus_pada is null and p.jenis_produk in ('Produk','Sub Produk')
      and (target is null or p.id=target)), '[]'::jsonb);
end $$;
create function public.ck_acuan_packing(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare target uuid:=(data->>'id')::uuid;
begin
  perform ck.periksa_akses();
  return coalesce((select jsonb_agg(to_jsonb(p) || jsonb_build_object('satuan',s.nama,'modal',ck.modal_packing_acuan(p.id),
    'bahan',case when target is not null then coalesce((select jsonb_agg(to_jsonb(b) order by b.urutan)
      from ck.acuan_packing_bahan b where b.acuan_packing_id=p.id),'[]'::jsonb) end) order by p.nama,p.id)
    from ck.acuan_packing p join ck.satuan_kemasan s on s.id=p.satuan_kemasan_id
      where p.dihapus_pada is null and (target is null or p.id=target)), '[]'::jsonb);
end $$;

create function ck.cocok_impor_acuan(jenis ck.jenis_item,nama_cari text,sku_cari text) returns uuid
language sql stable set search_path='' as $$
  select case when count(*)=1 then min(id::text)::uuid end from (
    select b.id from ck.bahan b where jenis='bahan' and b.dihapus_pada is null
      and lower(regexp_replace(btrim(b.nama),'[[:space:]]+',' ','g'))=lower(regexp_replace(btrim(nama_cari),'[[:space:]]+',' ','g'))
      and (sku_cari is null or lower(b.sku)=lower(sku_cari) or exists(
        select from ck.sku s where s.bahan_id=b.id and lower(s.sku)=lower(sku_cari)))
    union all
    select p.id from ck.produk p where jenis='produk' and p.dihapus_pada is null and p.jenis_produk in ('Produk','Sub Produk')
      and lower(regexp_replace(btrim(p.nama),'[[:space:]]+',' ','g'))=lower(regexp_replace(btrim(nama_cari),'[[:space:]]+',' ','g'))
  ) cocok
$$;

create function ck.satuan_bahan_impor_acuan(target uuid) returns text
language sql stable set search_path='' as $$
  select case lower(btrim(satuan))
    when 'gram' then 'g' when 'gr' then 'g'
    when 'pc' then 'pcs' when 'kg' then 'kg'
    when 'liter' then 'l' when 'lt' then 'l'
    when 'rcn' then 'renceng' when 'rnc' then 'renceng'
    else lower(btrim(satuan)) end
  from ck.bahan_satuan where bahan_id=target and urutan=1
$$;

create function ck.packing_impor_acuan(usulan jsonb) returns uuid language plpgsql set search_path='' as $$
declare r jsonb; bahan uuid; satuan uuid; target uuid; baris jsonb:='[]'; nama_packing text:=btrim(usulan->>'nama');
begin
  if usulan is null or coalesce((usulan->>'perluTinjau')::boolean,false) or nullif(btrim(usulan->>'satuanKemasan'),'') is null
    or nullif(nama_packing,'') is null or length(nama_packing)>40
    or jsonb_typeof(usulan->'komposisi') is distinct from 'array' or jsonb_array_length(usulan->'komposisi')=0
  then return null; end if;
  for r in select value from jsonb_array_elements(usulan->'komposisi') loop
    bahan:=ck.cocok_impor_acuan('bahan',r->>'nama',r->>'sku');
    if bahan is null or coalesce((r->>'takaran')::numeric,0)<=0
      or ck.satuan_bahan_impor_acuan(bahan) is distinct from lower(r->>'satuanDasar')
    then return null; end if;
    baris:=baris||jsonb_build_array(jsonb_build_object('bahan_id',bahan,'jumlah',(r->>'takaran')::numeric));
  end loop;
  select id into target from ck.acuan_packing where lower(btrim(nama))=lower(nama_packing) and dihapus_pada is null;
  if found then
    if exists(select from ck.acuan_packing a join ck.satuan_kemasan s on s.id=a.satuan_kemasan_id
      where a.id=target and lower(s.nama)=lower(btrim(usulan->>'satuanKemasan')))
      and (select jsonb_object_agg(bahan_id::text,jumlah) from ck.acuan_packing_bahan where acuan_packing_id=target)
        = (select jsonb_object_agg(value->>'bahan_id',value->'jumlah') from jsonb_array_elements(baris))
    then return target; end if;
    return null;
  end if;
  select id into satuan from ck.satuan_kemasan where lower(btrim(nama))=lower(btrim(usulan->>'satuanKemasan'));
  if satuan is null then satuan:=public.ck_atur_satuan_kemasan(jsonb_build_object('aksi','tambah','nama',usulan->>'satuanKemasan')); end if;
  return public.ck_simpan_acuan_packing(jsonb_build_object('nama',nama_packing,'satuan_kemasan_id',satuan,'bahan',baris));
end $$;

create function public.ck_impor_resep_draf(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  input jsonb; packing jsonb; d jsonb; r jsonb; u jsonb; target uuid; sumber uuid; versi uuid; acuan uuid;
  b jsonb; k jsonb; tinjau boolean; jenis ck.jenis_item; jenis_impor text;
  dibuat integer:=0; dilewati integer:=0; perlu_tinjau integer:=0;
begin
  perform ck.periksa_akses(true); perform ck.kunci_acuan();
  input:=case when data ? 'draf' then data->'draf' when data ? 'nama' then jsonb_build_array(data) else data end;
  packing:=coalesce(data->'usulanAcuanPacking','[]'::jsonb);
  if jsonb_typeof(input) is distinct from 'array' or jsonb_typeof(packing) is distinct from 'array'
  then raise exception 'Format impor resep tidak sesuai.'; end if;
  for d in select value from jsonb_array_elements(input) loop
    if d->>'nomor' is distinct from '1' or d->>'status' is distinct from 'Draf'
      or coalesce(d->>'jenis','') not in ('Produk','Sub Produk')
      or jsonb_typeof(d->'baris') is distinct from 'array' or jsonb_typeof(d->'kemasanJual') is distinct from 'array'
    then raise exception 'Format impor resep tidak sesuai.'; end if;
    target:=ck.cocok_impor_acuan('produk',d->>'nama',d->>'sku');
    if target is null then raise exception 'Produk impor tidak ditemukan atau ambigu: %.',d->>'nama'; end if;
    if exists(select from ck.resep_versi where produk_id=target)
      or exists(select from ck.riwayat_status h join ck.produk p on p.id=target
        where h.jenis_dokumen='IMPR_RESEP' and h.dokumen_id=p.id)
    then dilewati:=dilewati+1; continue; end if;
    jenis_impor:=d->>'jenis';
    tinjau:=coalesce((d->>'perluTinjau')::boolean,false);
    if exists(select from ck.produk p where p.id=target and p.jenis_produk<>jenis_impor and ck.produk_sudah_dipakai(p.id))
    then tinjau:=true;
    else update ck.produk p set jenis_produk=d->>'jenis' where p.id=target; end if;
    update ck.produk p set hasil_real_awal=coalesce(p.hasil_real_awal,(d->>'hasilRealAwal')::numeric) where p.id=target;
    if exists(select from ck.produk p where p.id=target and p.satuan_hasil is distinct from d->>'satuanDasar') then tinjau:=true; end if;
    b:='[]'; k:='[]';
    for r in select value from jsonb_array_elements(d->'baris') loop
      if coalesce(r->>'jenis','') not in ('bahan','produk') then tinjau:=true; continue; end if;
      jenis:=(r->>'jenis')::ck.jenis_item;
      sumber:=ck.cocok_impor_acuan(jenis,r->>'nama',r->>'sku');
      if sumber is null then tinjau:=true; continue; end if;
      if r->>'takaran' is null or (jenis='produk' and exists(select from ck.produk p where p.id=sumber and p.satuan_hasil is distinct from r->>'satuanDasar'))
        or (jenis='bahan' and ck.satuan_bahan_impor_acuan(sumber) is distinct from lower(r->>'satuanDasar'))
      then tinjau:=true; r:=jsonb_set(r,'{takaran}','null'::jsonb); end if;
      if exists(select from jsonb_array_elements(b) x where x->>'item_id'=sumber::text and x->>'jenis_item'=jenis::text)
      then tinjau:=true; continue; end if;
      b:=b||jsonb_build_array(jsonb_build_object('jenis_item',jenis,'item_id',sumber,'takaran',r->'takaran'));
    end loop;
    for r in select value from jsonb_array_elements(d->'kemasanJual') loop
      select value into u from jsonb_array_elements(packing) where value->>'id'=r->>'acuanPackingId';
      acuan:=ck.packing_impor_acuan(u);
      if acuan is null or exists(select from jsonb_array_elements(k) x where x->>'acuan_packing_id'=acuan::text)
      then tinjau:=true; continue; end if;
      if r->>'isi' is null or coalesce((r->>'perluTinjau')::boolean,false) then tinjau:=true; end if;
      k:=k||jsonb_build_array(jsonb_build_object('acuan_packing_id',acuan,'isi',r->'isi'));
    end loop;
    versi:=ck.draf_acuan(target);
    update ck.resep_versi set hasil_standar=(d->>'hasilStandar')::numeric,biaya_tambahan_pct=(d->>'biayaTambahanPersen')::numeric,
      toleransi_waste_pct=coalesce((d->>'toleransiWastePersen')::numeric,5),impor_perlu_tinjau=tinjau,
      impor_usulan=d||jsonb_build_object('usulanAcuanPacking',coalesce((
        select jsonb_agg(x.value order by x.ordinality)
        from jsonb_array_elements(packing) with ordinality x
        where exists(select from jsonb_array_elements(d->'kemasanJual') y where y->>'acuanPackingId'=x.value->>'id')
      ),'[]'::jsonb))
      where id=versi;
    perform ck.baris_resep_draf(versi,jsonb_build_object('baris',b,'kemasan',k));
    perform ck.status_acuan('IMPR_RESEP',target,'Draf');
    dibuat:=dibuat+1;
    if tinjau then perlu_tinjau:=perlu_tinjau+1; end if;
  end loop;
  return jsonb_build_object('dibuat',dibuat,'dilewati',dilewati,'perlu_tinjau',perlu_tinjau);
end $$;

create function public.ck_daftar_satuan_kemasan(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform ck.periksa_akses();
  return coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'nama',s.nama,'dipakai',(
    select count(*) from ck.acuan_packing p where p.satuan_kemasan_id=s.id)) order by s.nama,s.id)
    from ck.satuan_kemasan s),'[]'::jsonb);
end $$;

revoke all on function public.ck_atur_satuan_kemasan(jsonb),public.ck_simpan_acuan_packing(jsonb),
  public.ck_hapus_acuan_packing(jsonb),public.ck_acuan_baru(jsonb),public.ck_simpan_draf_resep(jsonb),
  public.ck_buang_draf_resep(jsonb),public.ck_aktifkan_resep(jsonb),public.ck_hapus_produk(jsonb),
  public.ck_nonaktifkan_produk(jsonb),public.ck_impor_resep_draf(jsonb),public.ck_acuan_produksi(jsonb),
  public.ck_acuan_packing(jsonb),public.ck_daftar_satuan_kemasan(jsonb) from public,anon,authenticated;
grant execute on function public.ck_atur_satuan_kemasan(jsonb),public.ck_simpan_acuan_packing(jsonb),
  public.ck_hapus_acuan_packing(jsonb),public.ck_acuan_baru(jsonb),public.ck_simpan_draf_resep(jsonb),
  public.ck_buang_draf_resep(jsonb),public.ck_aktifkan_resep(jsonb),public.ck_hapus_produk(jsonb),
  public.ck_nonaktifkan_produk(jsonb),public.ck_impor_resep_draf(jsonb),public.ck_acuan_produksi(jsonb),
  public.ck_acuan_packing(jsonb),public.ck_daftar_satuan_kemasan(jsonb) to authenticated;
