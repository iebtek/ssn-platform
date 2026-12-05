alter table ck.faktur add column alasan_tanpa_nota text;

create or replace view public.ck_faktur with (security_barrier=true) as
select id, nomor, tanggal, status, supplier_id, po_id, sumber,
  case when public.boleh_lihat_harga() then total end as total,
  catatan, dibuat_oleh, dibuat_pada, diubah_oleh, diubah_pada, void_oleh, void_pada, alasan_void,
  nomor_supplier,
  array(
    select b.nama::text
    from ck.faktur_baris l
    join ck.bahan b on b.id = l.bahan_id
    where l.faktur_id = f.id
    order by l.urutan
  ) as barang, f.peran_pembuat,
  case when f.status_bayar='menunggu_baca' and f.mulai_baca_nota<now()-interval '2 minutes'
    then 'perlu_cek' else f.status_bayar end as status_bayar,
  f.foto_nota, f.nota_lama,
  case when f.status_bayar='menunggu_baca' and f.mulai_baca_nota<now()-interval '2 minutes'
    then 'Nota belum terbaca' else f.alasan_bayar end as alasan_bayar,
  case when public.peran_saya() in ('owner','manager','purchasing') then f.ringkasan_cek end as ringkasan_cek,
  case when public.peran_saya() in ('owner','manager','purchasing') then f.selisih_cek end as selisih_cek,
  f.alasan_tanpa_nota
from ck.faktur f
where public.boleh_buka_ck();

create or replace function public.ck_simpan_faktur(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  hasil jsonb;
  id_faktur uuid;
  asal uuid;
  foto text[];
  awal ck.faktur;
  final boolean;
  nomor_masukan text;
  v_tanpa_nota text;
  perlu_cek boolean;
  hasil_status_bayar text;
begin
  perform ck.periksa_akses();
  id_faktur:=nullif(data->>'id','')::uuid;
  asal:=nullif(data->>'po_id','')::uuid;
  final:=not coalesce((data->>'draf')::boolean,false);
  nomor_masukan:=nullif(btrim(data->>'nomor_supplier'),'');
  if char_length(data->>'nomor_supplier')>50 then raise exception 'NOMOR_SUPPLIER_TERLALU_PANJANG'; end if;
  if id_faktur is not null then
    select * into awal from ck.faktur where id=id_faktur for update;
    if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
    if awal.status<>'Draf' then raise exception 'DOKUMEN_TERKUNCI'; end if;
  end if;
  v_tanpa_nota:=case when data ? 'alasan_tanpa_nota' then btrim(data->>'alasan_tanpa_nota')
    else awal.alasan_tanpa_nota end;
  if final and v_tanpa_nota='' then raise exception 'Isi alasan tidak ada nota.'; end if;
  foto:=coalesce(awal.foto_nota,'{}');
  if data ? 'foto_nota' then
    if jsonb_typeof(data->'foto_nota')<>'array' then raise exception 'Foto nota tidak valid.'; end if;
    foto:=array(select jsonb_array_elements_text(data->'foto_nota'));
  end if;
  if final and cardinality(foto)=0 then
    if v_tanpa_nota is not null then raise exception 'Tambahkan minimal 1 foto barang diterima sebelum Simpan Final.'; end if;
    raise exception 'Tambahkan minimal 1 foto nota supplier sebelum Simpan Final.';
  end if;
  perform ck.periksa_foto_nota(foto,id_faktur);

  if asal is not null and jsonb_typeof(data->'baris')='array' then
    perform 1 from ck.purchase_order where id=asal for update;
    data:=jsonb_set(data,'{baris}',(
      select coalesce(jsonb_agg(case
        when v_tanpa_nota is not null and coalesce(x.b->>'harga_satuan',x.b->>'nominal') is not null then x.b
        else (x.b-'nominal'-'harga_satuan')||jsonb_build_object('harga_satuan',p.harga_satuan)
      end order by x.i),'[]')
      from jsonb_array_elements(data->'baris') with ordinality x(b,i)
      left join ck.purchase_order_baris p on p.po_id=asal and p.id=(x.b->>'po_baris_id')::uuid
    ));
  end if;
  hasil:=ck.dokumen('FP',data,false);
  if final and v_tanpa_nota is not null then
    perlu_cek:=asal is null or exists (
      select from ck.faktur_baris l left join ck.purchase_order_baris p on p.id=l.po_baris_id
      where l.faktur_id=(hasil->>'id')::uuid and l.qty_diterima>0 and l.harga_satuan is distinct from p.harga_satuan
    );
  end if;
  hasil_status_bayar:=case when not final then null when v_tanpa_nota is null then 'menunggu_baca'
    when perlu_cek then 'perlu_cek' else 'siap_bayar' end;
  update ck.faktur f set nomor_supplier=case when data ? 'nomor_supplier' then nomor_masukan else f.nomor_supplier end,
    foto_nota=foto,alasan_tanpa_nota=v_tanpa_nota,status_bayar=hasil_status_bayar,
    alasan_bayar=case when perlu_cek then 'Tanpa nota' end,
    ringkasan_cek=case when perlu_cek then 'Tanpa nota' end,
    mulai_baca_nota=case when hasil_status_bayar='menunggu_baca' then clock_timestamp() end
  where f.id=(hasil->>'id')::uuid;
  return hasil||jsonb_build_object('status_bayar',hasil_status_bayar);
end $$;

create or replace function public.nota_mulai(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  k uuid;
  f ck.faktur;
  f_id uuid;
  jalur_foto text[];
  sebelumnya ck.faktur_baca_nota;
  bahan jsonb:='[]';
  ulang boolean;
  kini timestamptz:=clock_timestamp();
begin
  perform set_config('request.jwt.claim.sub',data->>'pelaku',true);
  perform ck.periksa_akses();
  ulang:=coalesce((data->>'ulang')::boolean,false);
  if ulang then perform ck.periksa_purchasing(); end if;
  f_id:=nullif(data->>'id','')::uuid;
  if f_id is null then
    if ulang then raise exception 'TIDAK_DITEMUKAN'; end if;
    jalur_foto:=array(select jsonb_array_elements_text(data->'foto'));
    if cardinality(jalur_foto)=0 then raise exception 'Foto nota belum ada.'; end if;
    if data->>'draf_id' is not null then
      perform 1 from ck.faktur where id=(data->>'draf_id')::uuid and status='Draf' and po_id is null and alasan_tanpa_nota is null;
      if not found then raise exception 'Faktur tidak dapat dibaca.'; end if;
    end if;
    perform ck.periksa_foto_nota(jalur_foto,nullif(data->>'draf_id','')::uuid);
  else
    select * into f from ck.faktur where id=f_id for update;
    if f.status is distinct from 'Diterima' or cardinality(f.foto_nota)=0 or f.nota_lama or f.alasan_tanpa_nota is not null then
      raise exception 'Faktur tidak dapat dibaca.';
    end if;
    if f.status_bayar='menunggu_baca' and f.mulai_baca_nota<kini-interval '2 minutes' then
      if not ulang then return null; end if;
    elsif ulang then
      if f.status_bayar is distinct from 'perlu_cek' or coalesce(f.alasan_bayar,'') not in ('Nota belum terbaca','AI kurang yakin, cek manual') then return null; end if;
    elsif f.status_bayar is distinct from 'menunggu_baca' then return null;
    elsif exists(select from ck.faktur_baca_nota b where b.faktur_id=f_id and b.selesai_pada is null) then return null;
    end if;
    jalur_foto:=f.foto_nota;
    update ck.faktur set status_bayar='menunggu_baca', alasan_bayar=null,mulai_baca_nota=kini where id=f_id;
    select coalesce(jsonb_agg(jsonb_build_object('id',b.id,'nama',m.nama,'satuan',b.satuan,
      'jumlah',coalesce(b.qty_diterima,0),'harga',b.harga_satuan) order by b.urutan),'[]')
    into bahan from ck.faktur_baris b join ck.bahan m on m.id=b.bahan_id where b.faktur_id=f_id;
  end if;
  if not ulang and f.po_id is null then
    select * into sebelumnya from ck.faktur_baca_nota b
    where b.foto=jalur_foto and b.diminta_oleh=auth.uid() and b.faktur_id is null
      and b.selesai_pada>kini-interval '1 day' and jsonb_typeof(b.hasil)='object'
    order by b.dibuat_pada desc limit 1;
  end if;
  insert into ck.faktur_baca_nota(faktur_id,diminta_oleh,foto,dibuat_pada)
  values(f_id,auth.uid(),jalur_foto,kini) returning id into k;
  return jsonb_build_object('upaya',k,'foto',jalur_foto,'baris',bahan,'hasil',sebelumnya.hasil,
    'contoh',sebelumnya.contoh,'model',sebelumnya.model);
end $$;

create or replace function public.ck_rincian_cek_nota(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare f ck.faktur; b ck.faktur_baca_nota; baris jsonb;
begin
  perform ck.periksa_purchasing();
  select * into f from ck.faktur where id=(data->>'id')::uuid and status='Diterima';
  if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  select * into b from ck.faktur_baca_nota a where a.faktur_id=f.id and a.selesai_pada is not null
    order by a.dibuat_pada desc limit 1;
  select coalesce(jsonb_agg(jsonb_build_object('id',l.id,'nama',m.nama,'satuan',l.satuan,'jumlah',l.qty_diterima,
    'harga',l.harga_satuan,'hargaPO',p.harga_satuan,'nota',(
      select x from jsonb_array_elements(b.kecocokan) x where x->>'id'=l.id::text
    )) order by l.urutan),'[]') into baris
  from ck.faktur_baris l join ck.bahan m on m.id=l.bahan_id left join ck.purchase_order_baris p on p.id=l.po_baris_id where l.faktur_id=f.id and l.qty_diterima>0;
  return jsonb_build_object('id',f.id,'nomor',f.nomor,'tanggal',f.tanggal,'total',f.total,'foto',f.foto_nota,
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
  harga_nota numeric;
  dasar numeric;
  perubahan jsonb:='[]';
  stok jsonb:='[]';
begin
  perform ck.periksa_purchasing();
  keputusan:=data->>'keputusan';
  alasan:=nullif(btrim(data->>'alasan'),'');
  k:=(data->>'id')::uuid;
  if keputusan is null or keputusan not in ('setujui','ubah') then raise exception 'Keputusan tidak valid.'; end if;
  select * into f from ck.faktur where id=k for update;
  if f.status is distinct from 'Diterima' or not coalesce(
    f.status_bayar in ('perlu_cek','siap_bayar') or (f.status_bayar='menunggu_baca' and f.mulai_baca_nota<now()-interval '2 minutes'), false
  ) then raise exception 'Faktur tidak sedang menunggu cek harga.'; end if;
  if data ? 'revisi' and f.diubah_pada is distinct from (data->>'revisi')::timestamptz then
    raise exception 'Harga Faktur telah berubah. Muat ulang Faktur.';
  end if;
  select * into b from ck.faktur_baca_nota a where a.faktur_id=k and a.selesai_pada is not null
    order by a.dibuat_pada desc limit 1;
  if b.id is distinct from nullif(data->>'upaya','')::uuid then raise exception 'Nota telah dibaca ulang. Muat ulang Faktur.'; end if;

  for l in select x.*,p.harga_satuan as harga_po from ck.faktur_baris x
    left join ck.purchase_order_baris p on p.id=x.po_baris_id
    where x.faktur_id=k and x.qty_diterima>0 order by x.bahan_id loop
      dasar:=coalesce(l.harga_po,l.harga_satuan);
      if f.alasan_tanpa_nota is null then
        select (x->>'hargaNota')::numeric into harga_nota from jsonb_array_elements(b.kecocokan) x where x->>'id'=l.id::text;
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
    perform ck.kunci_stok_produksi(stok);
    for l in select * from jsonb_to_recordset(perubahan) as x(id uuid,bahan uuid,lama numeric,baru numeric)
      where lama is distinct from baru order by bahan loop
      update ck.faktur_baris set harga_satuan=l.baru,harga_per_dasar=l.baru/konversi,
        subtotal=ck.subtotal(qty_diterima,l.baru) where id=l.id;
      update ck.peristiwa set kejadian=jsonb_set(kejadian,'{price,perUnit}',to_jsonb(l.baru))
        where dokumen_id=k and jenis_item='bahan' and item_id=l.bahan and kejadian->>'kind'='invoice';
      perform ck.putar_ulang_harga_faktur(l.bahan);
    end loop;
    update ck.faktur set total=(select coalesce(sum(subtotal),0) from ck.faktur_baris where faktur_id=k) where id=k;
  insert into ck.faktur_cek_harga(faktur_id,baca_id,oleh,keputusan,alasan,perubahan)
  values(k,b.id,auth.uid(),keputusan,alasan,perubahan);
  update ck.faktur set status_bayar='siap_bayar',alasan_bayar=null,diubah_oleh=auth.uid(),diubah_pada=now() where id=k;
end $$;
