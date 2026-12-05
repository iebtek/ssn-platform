create table ck.faktur_luar_po (
  id uuid primary key default gen_random_uuid(),
  faktur_id uuid not null references ck.faktur,
  baca_id uuid not null references ck.faktur_baca_nota,
  indeks_nota integer not null check(indeks_nota>=0),
  bahan_id uuid not null references ck.bahan,
  satuan ck.teks not null,
  konversi ck.positif not null,
  jumlah_nota ck.jumlah,
  harga_nota ck.uang not null,
  harga ck.uang,
  alasan text not null check(btrim(alasan)<>''),
  status text not null default 'menunggu' check(status in ('menunggu','diterima','ditolak')),
  dibuat_oleh uuid not null references auth.users,
  dibuat_pada timestamptz not null default now(),
  diputuskan_oleh uuid references auth.users,
  diputuskan_pada timestamptz,
  unique(faktur_id,baca_id,indeks_nota)
);
alter table ck.faktur_luar_po enable row level security;
create unique index faktur_luar_po_bahan on ck.faktur_luar_po(faktur_id,bahan_id) where status<>'ditolak';

create function ck.gabung_baris_nota(hasil jsonb) returns table(indeks integer,nama text,satuan text,jumlah numeric,harga numeric,faktur_baris_id text)
language sql immutable set search_path='' as $$
  with sumber as (
    select urut, btrim(b->>'nama') nama, btrim(b->>'satuan') satuan,
      case lower(btrim(b->>'satuan')) when 'kilogram' then 'kg' when 'gram' then 'g' else lower(btrim(b->>'satuan')) end unit,
      (b->>'jumlah')::numeric jumlah,(b->>'harga')::numeric harga,b->>'faktur_baris_id' faktur_baris_id
    from jsonb_array_elements(coalesce(hasil->'baris','[]')) with ordinality baris(b,urut)
  )
  select (min(urut)-1)::integer,(array_agg(nama order by urut))[1],(array_agg(satuan order by urut))[1],
    case when bool_and(jumlah is not null) then sum(jumlah) end,
    case when count(*)=1 then min(harga)
      when bool_and(jumlah>0 and jumlah is not null and harga is not null) then round(sum(jumlah*harga)/sum(jumlah),3) end,
    sumber.faktur_baris_id
  from sumber group by lower(nama),unit,sumber.faktur_baris_id order by min(urut)
$$;
revoke all on function ck.gabung_baris_nota(jsonb) from public,anon,authenticated;

create function ck.po_lain_barang(f ck.faktur, bahan uuid) returns text
language sql stable set search_path='' as $$
  select p.nomor::text from ck.purchase_order p join ck.purchase_order_baris l on l.po_id=p.id
  where p.supplier_id=f.supplier_id and p.id is distinct from f.po_id
    and p.status in ('Menunggu','Diproses') and l.bahan_id=bahan
  order by p.tanggal,p.nomor limit 1
$$;
revoke all on function ck.po_lain_barang(ck.faktur,uuid) from public,anon,authenticated;

create function public.ck_barang_luar_po(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare hasil jsonb;
begin
  perform ck.periksa_akses();
  select coalesce(jsonb_agg(jsonb_build_object('id',l.id,'nama',b.nama,'satuan',l.satuan,
    'status',l.status,'jumlahNota',l.jumlah_nota) order by l.dibuat_pada,l.id),'[]')
  into hasil from ck.faktur_luar_po l join ck.bahan b on b.id=l.bahan_id
  where l.faktur_id=(data->>'id')::uuid;
  return hasil;
end $$;

create function public.ck_tambah_barang_luar_po(data jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare
  f ck.faktur; baca ck.faktur_baca_nota; sumber jsonb; unit ck.bahan_satuan;
  id_hasil uuid; lain text; harga numeric; sebab text:=nullif(btrim(data->>'alasan'),'');
  bahan uuid:=(data->>'bahan_id')::uuid; indeks_input integer:=(data->>'indeks')::integer;
begin
  perform ck.periksa_purchasing();
  if sebab is null then raise exception 'Isi alasan menambahkan barang di luar PO.'; end if;
  select * into f from ck.faktur where id=(data->>'id')::uuid for update;
  if f.status is distinct from 'Diterima' or f.status_bayar is distinct from 'perlu_cek' or f.po_id is null then
    raise exception 'Faktur tidak sedang menunggu cek harga dari PO.';
  end if;
  select * into baca from ck.faktur_baca_nota where faktur_id=f.id and selesai_pada is not null order by dibuat_pada desc,id desc limit 1;
  if baca.id is distinct from (data->>'upaya')::uuid then raise exception 'Muat ulang Faktur.'; end if;
  if indeks_input is null or indeks_input<0 then raise exception 'Baris nota tidak ditemukan.'; end if;
  select to_jsonb(n) into sumber from ck.gabung_baris_nota(baca.hasil) n where n.indeks=indeks_input;
  if sumber->>'faktur_baris_id' is not null then raise exception 'Barang sudah cocok dengan Faktur ini.'; end if;
  harga:=(sumber->>'harga')::numeric;
  if sumber is null or harga is null or harga::text in ('NaN','Infinity','-Infinity') or harga<0 then
    raise exception 'Harga nota barang ini belum terbaca.';
  end if;
  if exists(select from ck.faktur_baris l join ck.bahan b on b.id=l.bahan_id
    where l.faktur_id=f.id and (b.id=bahan or lower(btrim(b.nama))=lower(btrim(sumber->>'nama')))) or
    exists(select from ck.purchase_order_baris where po_id=f.po_id and bahan_id=bahan) then
    raise exception 'Barang sudah ada di Faktur atau PO ini.';
  end if;
  lain:=ck.po_lain_barang(f,bahan);
  if lain is null then
    select ck.po_lain_barang(f,b.id) into lain from ck.bahan b
    where lower(btrim(b.nama))=lower(btrim(sumber->>'nama')) and ck.po_lain_barang(f,b.id) is not null
    order by b.id limit 1;
  end if;
  if lain is not null then raise exception 'Barang ada di %.',lain; end if;
  select s.* into unit from ck.bahan_satuan s join ck.bahan b on b.id=s.bahan_id
  where s.bahan_id=bahan and s.status='aktif' and b.status='aktif' and b.dihapus_pada is null
    and lower(s.satuan)=case lower(btrim(sumber->>'satuan')) when 'kilogram' then 'kg' when 'gram' then 'g'
      else lower(btrim(sumber->>'satuan')) end
  limit 1;
  if unit.id is null then raise exception 'Satuan nota belum terdaftar untuk bahan ini.'; end if;
  insert into ck.faktur_luar_po(faktur_id,baca_id,indeks_nota,bahan_id,satuan,konversi,jumlah_nota,harga_nota,harga,alasan,dibuat_oleh)
  values(f.id,baca.id,indeks_input,bahan,unit.satuan,unit.konversi_ke_dasar,(sumber->>'jumlah')::numeric,harga,harga,sebab,auth.uid())
  returning id into id_hasil;
  update ck.faktur set diubah_oleh=auth.uid(),diubah_pada=now() where id=f.id;
  return id_hasil;
end $$;

create function public.ck_putuskan_barang_luar_po(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare f ck.faktur; l ck.faktur_luar_po; terima boolean; jumlah numeric; siap boolean;
begin
  perform ck.periksa_akses();
  if public.peran_saya() not in ('inventory','owner','manager') then
    raise exception using errcode='42501',message='Aksi ini hanya untuk Inventory, Owner, atau Manager.';
  end if;
  select * into f from ck.faktur where id=(data->>'id')::uuid for update;
  select * into l from ck.faktur_luar_po where id=(data->>'baris')::uuid and faktur_id=f.id for update;
  if f.status is distinct from 'Diterima' or f.status_bayar is distinct from 'perlu_cek' or l.status is distinct from 'menunggu' then
    raise exception 'Barang tidak sedang menunggu konfirmasi.';
  end if;
  terima:=(data->>'terima')::boolean;
  if terima is null then raise exception 'Keputusan tidak valid.'; end if;
  if terima then
    jumlah:=(data->>'jumlah')::numeric;
    if jumlah is null or jumlah::text in ('NaN','Infinity','-Infinity') or jumlah<=0 or
      jumlah<>round(jumlah,3) or jumlah*l.konversi<>round(jumlah*l.konversi,3) then
      raise exception 'Isi jumlah diterima yang benar.';
    end if;
    perform ck.kunci_stok_produksi(jsonb_build_array(jsonb_build_object('jenis','bahan','id',l.bahan_id)));
    insert into ck.faktur_baris(id,faktur_id,urutan,bahan_id,satuan,konversi,qty_diterima,qty_dasar,harga_satuan,harga_per_dasar,subtotal)
    select l.id,f.id,coalesce(max(b.urutan),0)+1,l.bahan_id,l.satuan,l.konversi,jumlah,jumlah*l.konversi,
      l.harga,l.harga/l.konversi,ck.subtotal(jumlah,l.harga)
    from ck.faktur_baris b where b.faktur_id=f.id;
    perform ck.catat_pergerakan('bahan',l.bahan_id,f.id,jsonb_build_object('kind','invoice','unit',l.satuan,
      'factor',l.konversi,'amount',jumlah,'price',jsonb_build_object('perUnit',l.harga),'id',f.nomor,'date',f.tanggal),auth.uid());
  end if;
  update ck.faktur_luar_po set status=case when terima then 'diterima' else 'ditolak' end,
    diputuskan_oleh=auth.uid(),diputuskan_pada=now() where id=l.id;
  siap:=not exists(select from ck.faktur_luar_po where faktur_id=f.id and status='menunggu')
    and exists(select from ck.faktur_cek_harga where faktur_id=f.id and baca_id=(
      select id from ck.faktur_baca_nota where faktur_id=f.id and selesai_pada is not null order by dibuat_pada desc,id desc limit 1
    ));
  update ck.faktur set total=(select coalesce(sum(subtotal),0) from ck.faktur_baris where faktur_id=f.id),
    status_bayar=case when siap then 'siap_bayar' else 'perlu_cek' end,
    alasan_bayar=case when siap then null when alasan_bayar='Menunggu konfirmasi Inventory'
      and not exists(select from ck.faktur_luar_po where faktur_id=f.id and status='menunggu') then 'Barang di luar PO'
      else alasan_bayar end,diubah_oleh=auth.uid(),diubah_pada=now() where id=f.id;
end $$;

revoke all on function public.ck_barang_luar_po(jsonb),public.ck_tambah_barang_luar_po(jsonb),public.ck_putuskan_barang_luar_po(jsonb) from public,anon;
grant execute on function public.ck_barang_luar_po(jsonb),public.ck_tambah_barang_luar_po(jsonb),public.ck_putuskan_barang_luar_po(jsonb) to authenticated;

create or replace function public.ck_rincian_cek_nota(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare f ck.faktur; b ck.faktur_baca_nota; baris jsonb; luar jsonb; ditolak jsonb;
begin
  perform ck.periksa_purchasing();
  select * into f from ck.faktur where id=(data->>'id')::uuid and status='Diterima';
  if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  select * into b from ck.faktur_baca_nota a where a.faktur_id=f.id and a.selesai_pada is not null
    order by a.dibuat_pada desc limit 1;
  select coalesce(jsonb_agg(jsonb_build_object('id',l.id,'nama',m.nama,'satuan',l.satuan,'jumlah',l.qty_diterima,
    'harga',l.harga_satuan,'hargaPO',p.harga_satuan,'luarPO',q.status,
    'nota',coalesce(case when q.id is not null then jsonb_build_object('hargaNota',q.harga_nota,
      'jumlahNota',q.jumlah_nota,'satuanNota',q.satuan,'jumlahBeda',q.jumlah_nota is distinct from l.qty_diterima) end, (
      select x from jsonb_array_elements(b.kecocokan) x where x->>'id'=l.id::text
    ))) order by l.urutan),'[]') into baris
  from ck.faktur_baris l join ck.bahan m on m.id=l.bahan_id left join ck.purchase_order_baris p on p.id=l.po_baris_id
  left join ck.faktur_luar_po q on q.id=l.id where l.faktur_id=f.id and l.qty_diterima>0;
  select baris||coalesce(jsonb_agg(jsonb_build_object('id',q.id,'nama',m.nama,'satuan',q.satuan,'jumlah',0,
    'harga',q.harga,'luarPO',q.status,'nota',jsonb_build_object('hargaNota',q.harga_nota,'jumlahNota',q.jumlah_nota,
    'satuanNota',q.satuan)) order by q.dibuat_pada,q.id),'[]')
  into baris from ck.faktur_luar_po q join ck.bahan m on m.id=q.bahan_id where q.faktur_id=f.id and q.status='menunggu';
  select coalesce(jsonb_agg(to_jsonb(n)||jsonb_build_object('bahanId',s.id,'poLain',ck.po_lain_barang(f,s.id),'subtotal',n.jumlah*n.harga)
    order by n.indeks),'[]')
  into luar from ck.gabung_baris_nota(b.hasil) n
  left join lateral (select m.id from ck.bahan m where m.status='aktif' and m.dihapus_pada is null
    and lower(btrim(m.nama))=lower(n.nama) order by m.id limit 1) s on true
  where f.po_id is not null and n.faktur_baris_id is null and not exists(
    select from ck.purchase_order_baris l join ck.bahan m on m.id=l.bahan_id
    where l.po_id=f.po_id and lower(btrim(m.nama))=lower(n.nama)
  ) and not exists(
    select from ck.faktur_luar_po q where q.faktur_id=f.id and q.baca_id=b.id and q.indeks_nota=n.indeks
  );
  select coalesce(jsonb_agg(m.nama order by q.diputuskan_pada,q.id),'[]') into ditolak
  from ck.faktur_luar_po q join ck.bahan m on m.id=q.bahan_id where q.faktur_id=f.id and q.status='ditolak';
  return jsonb_build_object('id',f.id,'nomor',f.nomor,'tanggal',f.tanggal,'total',f.total,'totalNota',b.hasil->'total',
    'barangLuar',luar,'barangDitolak',ditolak,'foto',f.foto_nota,
    'supplier',(select nama from ck.supplier where id=f.supplier_id),
    'po',(select nomor from ck.purchase_order where id=f.po_id),
    'dibuat',f.dibuat_pada,'peran',f.peran_pembuat,'selesai',b.selesai_pada,'contoh',coalesce(b.contoh,false),
    'status',(select status_bayar from public.ck_faktur where id=f.id),
    'alasan',(select alasan_bayar from public.ck_faktur where id=f.id),
    'upaya',b.id,'revisi',f.diubah_pada,'alasanTanpaNota',f.alasan_tanpa_nota,'penyebab',b.penyebab,'baris',baris);
end $$;

create or replace function public.ck_putuskan_harga_nota(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  f ck.faktur;
  b ck.faktur_baca_nota;
  l record;
  k uuid;
  keputusan text;
  alasan text;
  harga numeric;
  harga_tambahan numeric;
  harga_nota numeric;
  dasar numeric;
  perubahan jsonb:='[]';
  stok jsonb:='[]';
  nota_baris jsonb;
  ada_menunggu boolean;
begin
  perform ck.periksa_purchasing();
  keputusan:=data->>'keputusan';
  alasan:=nullif(btrim(data->>'alasan'),'');
  k:=(data->>'id')::uuid;
  if keputusan is null or keputusan not in ('setujui','ubah') then raise exception 'Keputusan tidak valid.'; end if;
  select * into f from ck.faktur where id=k for update;
  if f.status is distinct from 'Diterima' or not coalesce(
    f.status_bayar in ('perlu_cek','siap_bayar'), false
  ) then raise exception 'Faktur tidak sedang menunggu cek harga.'; end if;
  if data ? 'revisi' and f.diubah_pada is distinct from (data->>'revisi')::timestamptz then
    raise exception 'Harga Faktur telah berubah. Muat ulang Faktur.';
  end if;
  select * into b from ck.faktur_baca_nota a where a.faktur_id=k and a.selesai_pada is not null
    order by a.dibuat_pada desc limit 1;
  if b.id is distinct from nullif(data->>'upaya','')::uuid then raise exception 'Nota telah dibaca ulang. Muat ulang Faktur.'; end if;

  for l in select x.*,p.harga_satuan as harga_po,q.harga_nota,q.jumlah_nota from ck.faktur_baris x
    left join ck.purchase_order_baris p on p.id=x.po_baris_id
    left join ck.faktur_luar_po q on q.id=x.id
    where x.faktur_id=k and x.qty_diterima>0 order by x.bahan_id loop
      dasar:=coalesce(l.harga_po,l.harga_satuan);
      if f.alasan_tanpa_nota is null then
        select x into nota_baris from jsonb_array_elements(b.kecocokan) x where x->>'id'=l.id::text;
        harga_nota:=case when nota_baris->>'satuanBeda'='true' then null
          else coalesce(l.harga_nota,(nota_baris->>'hargaNota')::numeric) end;
        if alasan is null and (nota_baris->>'satuanBeda'='true' or nota_baris->>'jumlahBeda'='true'
          or (l.jumlah_nota is not null and l.jumlah_nota<>l.qty_diterima)) then
          raise exception 'Isi alasan jika jumlah atau satuan nota berbeda.';
        end if;
      end if;
      harga:=case when keputusan='setujui' then dasar else (data->'harga'->>l.id::text)::numeric end;
      if harga is null or harga::text in ('NaN','Infinity','-Infinity') or harga<0 then
        raise exception 'Isi harga yang benar untuk setiap barang.';
      end if;
      if keputusan='ubah' and harga is distinct from coalesce(harga_nota,dasar) and alasan is null then
        if f.alasan_tanpa_nota is not null then
          if f.po_id is not null then raise exception 'Isi alasan jika harga berbeda dari PO.'; end if;
          raise exception 'Isi alasan jika harga berbeda dari Faktur.';
        end if;
        raise exception 'Isi alasan jika harga berbeda dari nota.';
      end if;
      perubahan:=perubahan||jsonb_build_array(jsonb_build_object('id',l.id,'bahan',l.bahan_id,
        'lama',l.harga_satuan,'baru',harga));
      if harga is distinct from l.harga_satuan then
        stok:=stok||jsonb_build_array(jsonb_build_object('jenis','bahan','id',l.bahan_id));
      end if;
    end loop;
    for l in select * from ck.faktur_luar_po where faktur_id=k and status='menunggu' loop
      harga:=case when keputusan='setujui' then l.harga_nota else (data->'harga'->>l.id::text)::numeric end;
      if harga is null or harga::text in ('NaN','Infinity','-Infinity') or harga<0 then
        raise exception 'Isi harga yang benar untuk setiap barang.';
      end if;
      if harga<>l.harga_nota and alasan is null then raise exception 'Isi alasan jika harga berbeda dari nota.'; end if;
      perubahan:=perubahan||jsonb_build_array(jsonb_build_object('id',l.id,'bahan',l.bahan_id,
        'lama',l.harga,'baru',harga));
      harga_tambahan:=harga;
      update ck.faktur_luar_po set harga=harga_tambahan where id=l.id;
    end loop;
    perform ck.kunci_stok_produksi(stok);
    for l in select * from jsonb_to_recordset(perubahan) as x(id uuid,bahan uuid,lama numeric,baru numeric)
      where lama is distinct from baru order by bahan loop
      update ck.faktur_baris set harga_satuan=l.baru,harga_per_dasar=l.baru/konversi,
        subtotal=ck.subtotal(qty_diterima,l.baru) where id=l.id;
      if not found then continue; end if;
      update ck.peristiwa set kejadian=jsonb_set(kejadian,'{price,perUnit}',to_jsonb(l.baru))
        where dokumen_id=k and jenis_item='bahan' and item_id=l.bahan and kejadian->>'kind'='invoice';
      perform ck.putar_ulang_harga_faktur(l.bahan);
    end loop;
    update ck.faktur set total=(select coalesce(sum(subtotal),0) from ck.faktur_baris where faktur_id=k) where id=k;
  insert into ck.faktur_cek_harga(faktur_id,baca_id,oleh,keputusan,alasan,perubahan)
  values(k,b.id,auth.uid(),keputusan,alasan,perubahan);
  select exists(select from ck.faktur_luar_po where faktur_id=k and status='menunggu') into ada_menunggu;
  update ck.faktur set status_bayar=case when ada_menunggu then 'perlu_cek' else 'siap_bayar' end,
    alasan_bayar=case when ada_menunggu then 'Menunggu konfirmasi Inventory' end,
    diubah_oleh=auth.uid(),diubah_pada=now() where id=k;
end $$;

create or replace function public.nota_selesai(data jsonb) returns boolean
language plpgsql security definer set search_path='' as $$
declare
  baca ck.faktur_baca_nota;
  f ck.faktur;
  k uuid:=(data->>'upaya')::uuid;
  penyebab_baca text:=data->>'penyebab';
  alasan_baca text:=data->>'alasan';
  ada_menunggu boolean;
begin
  select * into baca from ck.faktur_baca_nota where id=k;
  if not found then return false; end if;
  if baca.faktur_id is not null then
    select * into f from ck.faktur where id=baca.faktur_id for update;
    if f.status is distinct from 'Diterima' or f.status_bayar is distinct from 'menunggu_baca'
      or exists(select from ck.faktur_baca_nota x where x.faktur_id=f.id and x.dibuat_pada>baca.dibuat_pada)
      then return false; end if;
    if exists(
      select from jsonb_array_elements(coalesce(data->'hasil'->'baris','[]')) x
      where x->>'faktur_baris_id' is not null and not exists(
        select from ck.faktur_baris l where l.faktur_id=f.id and l.id::text=x->>'faktur_baris_id'
      )
    ) then raise exception 'ID baris nota tidak sesuai Faktur.'; end if;
  end if;
  if penyebab_baca='yakin_rendah' then
    alasan_baca:='AI kurang yakin, cek manual';
  elsif penyebab_baca not in ('berhasil','yakin_rendah') then
    alasan_baca:='Nota belum terbaca';
  end if;
  update ck.faktur_baca_nota set selesai_pada=clock_timestamp(),model=data->>'model',
    contoh=coalesce((data->>'contoh')::boolean,false),hasil=data->'hasil',kecocokan=data->'kecocokan',alasan=alasan_baca,penyebab=penyebab_baca
  where id=k and selesai_pada is null;
  if not found then return false; end if;
  if baca.faktur_id is not null then
    select exists(select from ck.faktur_luar_po where faktur_id=f.id and status='menunggu') into ada_menunggu;
    update ck.faktur set status_bayar=case when alasan_baca is null and not ada_menunggu then 'siap_bayar' else 'perlu_cek' end,
      alasan_bayar=case when ada_menunggu then coalesce(alasan_baca,'Menunggu konfirmasi Inventory') else alasan_baca end,ringkasan_cek=data->>'ringkasan',selisih_cek=(data->>'selisih')::numeric
    where id=baca.faktur_id;
  end if;
  return true;
end $$;
