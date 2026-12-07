-- Validasi memakai harga keputusan server sebelum menyimpan koreksi dan status.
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
    'harga',l.harga_satuan,'hargaPO',ck.harga_po_faktur(p.harga_satuan,p.konversi,l.konversi),'luarPO',q.status,
    'hargaPODasar',p.harga_satuan/p.konversi,'satuanPO',p.satuan,'konversi',l.konversi,'isiSebenarnya',l.isi_sebenarnya,
    'satuanDasar',(select u.satuan from ck.bahan_satuan u where u.bahan_id=l.bahan_id and u.urutan=1),
    'jumlahSatuan',(select count(*) from ck.bahan_satuan u where u.bahan_id=l.bahan_id),
    'notaTerdaftar',exists(select from ck.bahan_satuan u where u.bahan_id=l.bahan_id
      and ck.normal_satuan_nota(u.satuan)=ck.normal_satuan_nota(n.nota->>'satuanNota')),
    'nota',coalesce(case when q.id is not null then jsonb_build_object('hargaNota',q.harga_nota,
      'jumlahNota',q.jumlah_nota,'satuanNota',q.satuan,'jumlahBeda',q.jumlah_nota is distinct from l.qty_diterima) end, (
      select n.nota
    ))) order by l.urutan),'[]') into baris
  from ck.faktur_baris l join ck.bahan m on m.id=l.bahan_id left join ck.purchase_order_baris p on p.id=l.po_baris_id
  left join ck.faktur_luar_po q on q.id=l.id
  left join lateral (select x as nota from jsonb_array_elements(b.kecocokan) x where x->>'id'=l.id::text limit 1) n on true
  where l.faktur_id=f.id and l.qty_diterima>0;
  select baris||coalesce(jsonb_agg(jsonb_build_object('id',q.id,'nama',m.nama,'satuan',q.satuan,'jumlah',0,
    'harga',q.harga,'luarPO',q.status,'nota',jsonb_build_object('hargaNota',q.harga_nota,'jumlahNota',q.jumlah_nota,
    'satuanNota',q.satuan)) order by q.dibuat_pada,q.id),'[]')
  into baris from ck.faktur_luar_po q join ck.bahan m on m.id=q.bahan_id where q.faktur_id=f.id and q.status='menunggu';
  select coalesce(jsonb_agg(to_jsonb(n)||jsonb_build_object('bahanId',s.id,'poLain',ck.po_lain_barang(f,s.id),'subtotal',n.jumlah*n.harga)
    order by n.indeks),'[]')
  into luar from ck.gabung_baris_nota(b.hasil) n
  left join lateral (select m.id from ck.bahan m where m.status='aktif' and m.dihapus_pada is null
    and lower(btrim(m.nama))=lower(n.nama) order by m.id limit 1) s on true
  where n.faktur_baris_id is null and not exists(
    select from ck.purchase_order_baris l join ck.bahan m on m.id=l.bahan_id
    where l.po_id=f.po_id and lower(btrim(m.nama))=lower(n.nama)
  ) and not exists(
    select from ck.faktur_baris l join ck.bahan m on m.id=l.bahan_id
    where f.po_id is null and l.faktur_id=f.id and lower(btrim(m.nama))=lower(n.nama)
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
  perlu_cek_manual boolean:=false;
  total_bayar numeric:=0;
  total_nota_baris numeric:=0;
  total_nota numeric;
  rincian_nota jsonb;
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

  for l in select x.*,ck.harga_po_faktur(p.harga_satuan,p.konversi,x.konversi) as harga_po,q.harga_nota,q.jumlah_nota from ck.faktur_baris x
    left join ck.purchase_order_baris p on p.id=x.po_baris_id
    left join ck.faktur_luar_po q on q.id=x.id
    where x.faktur_id=k and x.qty_diterima>0 order by x.bahan_id loop
      dasar:=coalesce(l.harga_po,l.harga_satuan);
      if f.alasan_tanpa_nota is null then
        select x into nota_baris from jsonb_array_elements(b.kecocokan) x where x->>'id'=l.id::text;
        total_nota_baris:=total_nota_baris + ck.subtotal(
          coalesce(l.jumlah_nota,(nota_baris->>'jumlahNota')::numeric),
          coalesce(l.harga_nota,(nota_baris->>'hargaNota')::numeric));
        perlu_cek_manual:=perlu_cek_manual or coalesce((nota_baris->>'tidakAdaDiNota')::boolean,false)
          or coalesce((nota_baris->>'tidakTerbaca')::boolean,false)
          or coalesce(l.harga_nota,(nota_baris->>'hargaNota')::numeric) is null
          or coalesce(l.jumlah_nota,(nota_baris->>'jumlahNota')::numeric) is null;
        harga_nota:=case when nota_baris->>'satuanBeda'='true' then null
          else coalesce(l.harga_nota,coalesce((nota_baris->>'hargaSatuanFaktur')::numeric,(nota_baris->>'hargaNota')::numeric)) end;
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
      total_bayar:=total_bayar+ck.subtotal(l.qty_diterima,harga);
      perubahan:=perubahan||jsonb_build_array(jsonb_build_object('id',l.id,'bahan',l.bahan_id,
        'lama',l.harga_satuan,'baru',harga));
      if harga is distinct from l.harga_satuan then
        stok:=stok||jsonb_build_array(jsonb_build_object('jenis','bahan','id',l.bahan_id));
      end if;
    end loop;
    for l in select * from ck.faktur_luar_po where faktur_id=k and status='menunggu' loop
      perlu_cek_manual:=true;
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
    if f.alasan_tanpa_nota is null and alasan is null then
      total_nota:=coalesce((b.hasil->>'total')::numeric,total_nota_baris);
      rincian_nota:=public.ck_rincian_cek_nota(jsonb_build_object('id',k));
      if perlu_cek_manual or total_nota<>total_bayar
        or jsonb_array_length(rincian_nota->'barangLuar')>0
        or jsonb_array_length(rincian_nota->'barangDitolak')>0 then
        raise exception 'Isi alasan bila ada barang yang tidak bisa dicek ke nota atau total berbeda dari nota.';
      end if;
    end if;
    perform ck.kunci_stok_produksi(stok);
    for l in select * from jsonb_to_recordset(perubahan) as x(id uuid,bahan uuid,lama numeric,baru numeric)
      where lama is distinct from baru order by bahan loop
      update ck.faktur_baris set harga_satuan=l.baru,harga_per_dasar=case when isi_sebenarnya is null then l.baru/konversi else l.baru*qty_diterima/qty_dasar end,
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
  elsif baca.faktur_id is not null and f.alasan_tanpa_nota is null and alasan_baca is null
    and (data->'hasil'->>'total')::numeric<>f.total then
    alasan_baca:='Total berbeda dari nota';
  elsif baca.faktur_id is not null and f.alasan_tanpa_nota is null and alasan_baca is null
    and exists(select from jsonb_array_elements(data->'kecocokan') x
      where x->>'tidakAdaDiNota'='true' or x->>'tidakTerbaca'='true') then
    alasan_baca:='Barang perlu dicek manual';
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
