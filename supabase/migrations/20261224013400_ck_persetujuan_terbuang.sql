-- P132: validasi pengajuan tanpa mutasi, keputusan hanya pada dokumen yang masih menunggu.
alter table ck.stok_terbuang drop constraint stok_terbuang_status_check;
alter table ck.stok_terbuang add constraint stok_terbuang_status_check
  check (status in ('Draf','Tersimpan','Void','Menunggu persetujuan','Disetujui','Ditolak'));

create or replace function ck.dokumen(pref text,data jsonb,batal boolean, limbah_hapus boolean default false) returns jsonb language plpgsql set search_path='' as $$
declare
 tbl text; fk text; d uuid; tgl date; no_doc text;
 p uuid; v_supplier uuid; lama text; baru text; pelaku uuid:=auth.uid(); daftar jsonb:=data->'baris';
 ln record; x jsonb; k uuid; j ck.jenis_item; unit text; barang jsonb; faktor numeric; qty numeric; dasar numeric;
 isi numeric; harga numeric; subtotal numeric; total numeric:=0; e jsonb; hasil jsonb; peringatan jsonb:='[]';
 detail_galat text; peristiwa_lama jsonb; galat_baris jsonb:='[]';
 po_line ck.purchase_order_baris; diterima numeric; fisik numeric; hitung record; n integer:=0; ref uuid;
begin
 perform ck.periksa_akses();
 d:=nullif(data->>'id','')::uuid; tgl:=(data->>'tanggal')::date;
 select a,b into strict tbl,fk from (values ('PO','purchase_order','po_id'),('FP','faktur','faktur_id'),
 ('SO','stok_opname','opname_id'),('ST','stok_terbuang','terbuang_id')) z(c,a,b) where c=pref;
 if d is not null then
   execute format('select status,nomor,tanggal from ck.%I where id=$1 for update',tbl) into lama,no_doc,tgl using d;
   if lama is null then raise exception 'TIDAK_DITEMUKAN'; end if;
   if lama='Void' or (not batal and lama<>'Draf' and not (
     pref='ST' and lama='Ditolak' and coalesce((data->>'perbaiki')::boolean,false)
     and coalesce((data->>'draf')::boolean,false)
   )) then raise exception 'DOKUMEN_TERKUNCI'; end if;
   if not batal then tgl:=coalesce((data->>'tanggal')::date,tgl); end if;
 elsif batal then raise exception 'TIDAK_DITEMUKAN';
 else d:=gen_random_uuid(); no_doc:=ck.nomor(pref,tgl); end if;
 if batal then
   if nullif(btrim(data->>'alasan_void'),'') is null then raise exception 'ALASAN_VOID_WAJIB'; end if;
   if pref='PO' and exists(select from ck.faktur where po_id=d and status<>'Void') then raise exception 'MASIH_DIPAKAI'; end if;
   if pref='FP' then select po_id into p from ck.faktur where id=d; end if;
   if p is not null then perform 1 from ck.purchase_order where id=p for update; end if;
   execute format('update ck.%I set status=''Void'',void_oleh=$2,void_pada=now(),alasan_void=$3,diubah_oleh=$2,diubah_pada=now() where id=$1',tbl)
     using d,pelaku,data->>'alasan_void';
   for ln in select ev.* from ck.peristiwa ev where ev.dokumen_id=d order by jenis_item,item_id loop
     perform 1 from ck.stok_saldo where jenis_item=ln.jenis_item and item_id=ln.item_id for update;
     hasil:=ck.catat_pergerakan(ln.jenis_item,ln.item_id,d,jsonb_build_object('kind','void','id','V-'||no_doc,'target',no_doc),pelaku);
     if ln.jenis_item='bahan' and (hasil->>'balance')::numeric>0 and exists(
       select from ck.bahan where id=ln.item_id and dihapus_pada is not null) then
       perform ck.dokumen('ST',jsonb_build_object('tanggal',current_date,'catatan','Void '||no_doc,
         'baris',jsonb_build_array(jsonb_build_object('item_id',ln.item_id,'qty',hasil->>'balance',
         'alasan','Lainnya','catatan','Penyesuaian bahan terhapus'))),false,true);
     end if;
   end loop;
   baru:='Void';
 else
   baru:=case when coalesce((data->>'draf')::boolean,false) then 'Draf' when pref='PO' then 'Menunggu' when pref='FP' then 'Diterima'
     when pref='ST' and not limbah_hapus then 'Menunggu persetujuan' else 'Tersimpan' end;
   if jsonb_typeof(daftar) is distinct from 'array' or (baru<>'Draf' and jsonb_array_length(daftar)=0) then raise exception 'BARIS_WAJIB'; end if;
   if pref in ('FP','PO') then
     v_supplier:=(data->>'supplier_id')::uuid;
     if pref='FP' then
       p:=(data->>'po_id')::uuid;
       if p is not null then
         select supplier_id into v_supplier from ck.purchase_order where id=p and status in ('Menunggu','Diproses','Diterima') for update;
         if not found then raise exception 'PO_TIDAK_AKTIF'; end if;
       end if;
     end if;
     perform 1 from ck.supplier where id=v_supplier and status='aktif' and dihapus_pada is null for share;
     if not found then raise exception 'SUPPLIER_TIDAK_AKTIF'; end if;
   end if;
   if lama is null then
     if pref='FP' then
       insert into ck.faktur(id,nomor,tanggal,status,supplier_id,po_id,sumber,dibuat_oleh,catatan)
       values(d,no_doc,tgl,baru,v_supplier,p,case when p is null then 'Tanpa PO' else 'PO' end,pelaku,data->>'catatan');
     else
       execute format('insert into ck.%I(id,nomor,tanggal,status,dibuat_oleh,catatan) values($1,$2,$3,$4,$5,$6)',tbl)
       using d,no_doc,tgl,baru,pelaku,data->>'catatan';
     end if;
   else
     execute format('update ck.%I set tanggal=$2,status=$3,diubah_pada=now(),diubah_oleh=$4,catatan=$5 where id=$1',tbl)
       using d,tgl,baru,pelaku,data->>'catatan';
     execute format('delete from ck.%I where %I=$1',tbl||'_baris',fk) using d;
     if pref='FP' then update ck.faktur set po_id=p,sumber=case when p is null then 'Tanpa PO' else 'PO' end where id=d; end if;
   end if;
   if exists(select from jsonb_array_elements(daftar) a(v) group by coalesce(v->>'jenis_item','bahan'),
        coalesce(v->>'item_id',v->>'bahan_id') having count(*)>1) then raise exception 'BARANG_KEMBAR'; end if;
   for ln in select value,ordinality from jsonb_array_elements(daftar) with ordinality order by
     coalesce(value->>'jenis_item','bahan')::ck.jenis_item,coalesce(value->>'item_id',value->>'bahan_id')::uuid loop
     x:=ln.value; k:=coalesce(x->>'item_id',x->>'bahan_id')::uuid; j:=coalesce(x->>'jenis_item','bahan')::ck.jenis_item;
     if j='bahan' then perform 1 from ck.bahan where id=k and ((status='aktif' and dihapus_pada is null) or limbah_hapus) for share;
     else perform 1 from ck.produk where id=k and status='aktif' and jenis_produk is not null for share; end if;
     if not found or (j='produk' and pref in ('PO','FP')) then
       if pref in ('PO','FP') then
         raise exception 'BARANG_TIDAK_AKTIF' using detail=jsonb_build_object('nama',
           case when j='bahan' then (select nama from ck.bahan where id=k)
                else (select nama from ck.produk where id=k) end)::text;
       end if;
       raise exception 'BARANG_TIDAK_AKTIF';
     end if;
     if baru<>'Menunggu persetujuan' then
       insert into ck.stok_saldo(jenis_item,item_id) values(j,k) on conflict do nothing;
     end if;
     perform 1 from ck.stok_saldo where jenis_item=j and item_id=k for update;
     barang:=ck.unit_barang(j,k); unit:=coalesce(x->>'satuan',barang->>'base');
     faktor:=case when unit=barang->>'base' then 1 else (barang->'conversions'->>unit)::numeric end;
     if pref='FP' then
       ref:=(x->>'po_baris_id')::uuid;
       if p is not null then
         select * into po_line from ck.purchase_order_baris where po_id=p and id=ref and bahan_id=k;
         if not found then raise exception 'BARIS_PO_TIDAK_VALID'; end if;
         -- Satuan pada PO lama masih dapat diterima sekalipun sudah dihapus dari master.
         if po_line.satuan=unit then faktor:=coalesce(faktor,po_line.konversi); end if;
       elsif ref is not null then raise exception 'BARIS_PO_TIDAK_VALID'; end if;
     end if;
     if faktor is null then raise exception 'SATUAN_TIDAK_VALID'; end if;
     qty:=coalesce(x->>'qty_diterima',x->>'qty')::numeric;
     dasar:=qty*faktor;
     harga:=(x->>'harga_satuan')::numeric;
     isi:=null;
     if pref='FP' then
       if nullif(x->>'isi_sebenarnya','') is not null then
         isi:=(x->>'isi_sebenarnya')::numeric;
         if unit=barang->>'base' or not coalesce(qty>0,false) or isi<=0 or isi>=1e15 or isi<>round(isi,3) then
           raise exception 'Isi sebenarnya harus positif, maksimal tiga desimal, dan satuan harus berbeda dari satuan pokok.';
         end if;
         dasar:=isi;
         faktor:=isi/qty;
       end if;
       if p is not null then
         select coalesce(sum(fb.qty_dasar),0) into diterima from ck.faktur_baris fb join ck.faktur f on f.id=fb.faktur_id
           where fb.po_baris_id=ref and f.status='Diterima';
         if baru<>'Draf' and diterima+coalesce(dasar,0)>po_line.qty_dasar then raise exception 'MELEBIHI_SISA'; end if;
         if harga is null and x->>'nominal' is null then
           harga:=ck.harga_po_faktur(po_line.harga_satuan,po_line.konversi,faktor);
         end if;
       end if;
     end if;
     if pref='FP' and harga is null and x->>'nominal' is not null and qty>0 then
       harga:=(x->>'nominal')::numeric(90,45)/qty;
     end if;
     subtotal:=ck.subtotal(qty,harga); e:=null;
     if pref='PO' and baru<>'Draf' and harga is null then raise exception 'HARGA_WAJIB'; end if;
     if pref='ST' and baru<>'Draf' and x->>'alasan' is null then raise exception 'ALASAN_WAJIB'; end if;
     if pref<>'SO' and baru<>'Draf' and (pref<>'FP' or p is null) and coalesce(qty,0)<=0 then raise exception 'JUMLAH_WAJIB'; end if;
     if pref='PO' then
       insert into ck.purchase_order_baris(po_id,urutan,bahan_id,satuan,konversi,qty,qty_dasar,harga_satuan,subtotal)
       values(d,ln.ordinality,k,unit,faktor,qty,dasar,harga,subtotal);
     elsif pref='FP' then
       insert into ck.faktur_baris(faktur_id,urutan,bahan_id,po_baris_id,satuan,konversi,qty_dipesan,qty_diterima,qty_dasar,harga_satuan,harga_per_dasar,subtotal,isi_sebenarnya)
       values(d,ln.ordinality,k,ref,unit,faktor,po_line.qty,qty,dasar,harga,
         case when isi is null then harga/faktor else harga*qty/dasar end,subtotal,isi);
       if qty>0 then
         e:=jsonb_build_object('kind','invoice','unit',unit,'factor',faktor,'amount',qty,'price',jsonb_build_object('perUnit',harga));
         if isi is not null then e:=e||jsonb_build_object('baseAmount',dasar); end if;
       end if;
     elsif pref='ST' then
       insert into ck.stok_terbuang_baris(terbuang_id,urutan,jenis_item,item_id,satuan,konversi,qty,qty_dasar,alasan,catatan)
       values(d,ln.ordinality,j,k,unit,faktor,qty,dasar,x->>'alasan',x->>'catatan');
       e:=jsonb_build_object('kind','waste','unit',unit,'factor',faktor,'amount',qty);
     else
       fisik:=null;
       for hitung in select * from jsonb_each_text(x->'rincian_satuan') loop
         faktor:=case when hitung.key=barang->>'base' then 1 else (barang->'conversions'->>hitung.key)::numeric end;
         if faktor is null then raise exception 'SATUAN_TIDAK_VALID'; end if;
         if nullif(hitung.value,'') is not null then
           qty:=hitung.value::numeric*faktor;
           if qty<0 or qty<>round(qty,3) then raise exception 'JUMLAH_TIDAK_VALID'; end if;
           fisik:=coalesce(fisik,0)+qty;
         end if;
       end loop;
       insert into ck.stok_opname_baris(opname_id,urutan,jenis_item,item_id,rincian_satuan,stok_fisik,catatan)
       values(d,ln.ordinality,j,k,x->'rincian_satuan',fisik,x->>'catatan');
       if fisik is not null then e:=jsonb_build_object('kind','count','physical',fisik); end if;
     end if;
     if baru<>'Draf' and e is not null then
       if pref='FP' and harga is null then raise exception 'HARGA_WAJIB'; end if;
       begin
         e:=e||jsonb_build_object('id',no_doc,'date',tgl);
         if baru='Menunggu persetujuan' then
           select coalesce(jsonb_agg(kejadian order by urut),'[]') into peristiwa_lama
             from ck.peristiwa where jenis_item=j and item_id=k;
           hasil:=ck.buku(barang,peristiwa_lama||e);
           if jsonb_array_length(hasil->'errors')>0 then
             raise exception using message='STOK_MINUS',detail=(hasil->'errors')::text;
           end if;
         else
           hasil:=ck.catat_pergerakan(j,k,d,e,pelaku);
         end if;
       exception when raise_exception then
         if sqlerrm<>'STOK_MINUS' then raise; end if;
         get stacked diagnostics detail_galat=pg_exception_detail;
         galat_baris:=galat_baris||jsonb_build_object('urutan',ln.ordinality,'item_id',k,'galat',detail_galat::jsonb);
         continue;
       end;
       if hasil->'warnings' ? no_doc then peringatan:='["Faktur bertanggal mundur. Harga modal dihitung ulang."]'; end if;
       if pref='SO' then
         update ck.stok_opname_baris b set selisih=s.perubahan,stok_sistem=fisik-s.perubahan from ck.kartu_stok s
         where b.opname_id=d and b.urutan=ln.ordinality and s.jenis_item=j and s.item_id=k and s.dokumen_id=d and s.posisi_id=d;
       end if;
       n:=n+1;
     end if;
     total:=total+coalesce(subtotal,0);
   end loop;
   if galat_baris<>'[]' then raise exception using message='STOK_MINUS',detail=galat_baris::text; end if;
   if baru<>'Draf' and pref in ('FP','SO') and n=0 then raise exception 'JUMLAH_WAJIB'; end if;
   if pref in ('FP','PO') then
     execute format('update ck.%I set total=$2,supplier_id=$3 where id=$1',tbl) using d,total,v_supplier;
   end if;
 end if;
 insert into ck.riwayat_status(jenis_dokumen,dokumen_id,status,oleh,catatan) values(pref,d,baru,pelaku,data->>'alasan_void');
 if pref='FP' then perform ck.status_po(p); end if;
 return jsonb_build_object('id',d,'nomor',no_doc,'status',baru,'peringatan',peringatan);
end $$;

create or replace function public.ck_simpan_terbuang(data jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  dokumen uuid := nullif(data->>'id', '')::uuid;
  draf boolean := coalesce((data->>'draf')::boolean, false);
  status_lama text;
  hasil jsonb;
  foto_lama jsonb;
  nama_tanpa_foto text;
begin
  perform ck.periksa_akses();
  if coalesce((data->>'perbaiki')::boolean, false) and (dokumen is null or not draf) then
    raise exception 'DOKUMEN_TERKUNCI';
  end if;
  if dokumen is not null then
    select status into status_lama from ck.stok_terbuang where id = dokumen for update;
    if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
    if status_lama <> 'Draf' and not (
      status_lama = 'Ditolak' and draf and coalesce((data->>'perbaiki')::boolean, false)
    ) then raise exception 'DOKUMEN_TERKUNCI'; end if;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'jenis_item', b.jenis_item,
    'item_id', b.item_id, 'foto_path', o.name)), '[]'::jsonb) into foto_lama
  from ck.stok_terbuang_baris b
  left join storage.objects o
    on o.bucket_id = 'ck-terbuang-foto' and o.name = dokumen || '/' || b.id || '.jpg'
  where b.terbuang_id = dokumen;

  if not draf and jsonb_typeof(data->'baris') = 'array' then
    select string_agg(coalesce(bahan.nama, produk.nama, barang.id::text), ', ' order by x.urutan)
    into nama_tanpa_foto
    from jsonb_array_elements(data->'baris') with ordinality x(baris, urutan)
    cross join lateral (select
      coalesce(x.baris->>'item_id', x.baris->>'bahan_id')::uuid as id,
      coalesce(x.baris->>'jenis_item', 'bahan')::ck.jenis_item as jenis) barang
    left join ck.bahan bahan on barang.jenis = 'bahan' and bahan.id = barang.id
    left join ck.produk produk on barang.jenis = 'produk' and produk.id = barang.id
    where not exists (
      select from jsonb_to_recordset(foto_lama) f(jenis_item ck.jenis_item, item_id uuid, foto_path text)
      where f.jenis_item = barang.jenis and f.item_id = barang.id and f.foto_path is not null
    );
    if nama_tanpa_foto is not null then
      raise exception using message = 'FOTO_TERBUANG_WAJIB', detail = nama_tanpa_foto;
    end if;
  end if;

  hasil := ck.dokumen('ST', data, false);
  dokumen := (hasil->>'id')::uuid;

  update ck.stok_terbuang_baris b set id = lama.id, foto_path = lama.foto_path
  from jsonb_to_recordset(foto_lama) lama(id uuid, jenis_item ck.jenis_item, item_id uuid, foto_path text)
  where b.terbuang_id = dokumen and b.jenis_item = lama.jenis_item and b.item_id = lama.item_id;

  if hasil->>'status'='Menunggu persetujuan' then
    update ck.stok_terbuang set diubah_pada=clock_timestamp() where id=dokumen;
  end if;
  return hasil || jsonb_build_object('baris', coalesce((
    select jsonb_agg(jsonb_build_object('id', b.id, 'item_id', b.item_id) order by b.urutan)
    from ck.stok_terbuang_baris b
    where b.terbuang_id = dokumen
  ), '[]'::jsonb));
end
$$;

create or replace function public.ck_putuskan_terbuang(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  dok ck.stok_terbuang;
  baris ck.stok_terbuang_baris;
  keputusan text:=data->>'keputusan';
  alasan text:=regexp_replace(data->>'alasan','^[[:space:]]+|[[:space:]]+$','','g');
  pelaku uuid:=auth.uid();
  berikut text;
  detail_galat text;
  galat_baris jsonb:='[]';
begin
  if not coalesce(public.peran_saya() in ('purchasing','manager','owner'),false) then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  select * into dok from ck.stok_terbuang where id=(data->>'id')::uuid for update;
  if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  if dok.status<>'Menunggu persetujuan' or dok.diubah_pada is null
    or dok.diubah_pada is distinct from (case
      when pg_input_is_valid(data->>'diubah_pada','timestamptz') then (data->>'diubah_pada')::timestamptz
    end) then
    raise exception 'Status dokumen berubah. Muat ulang.';
  end if;

  if keputusan='tolak' then
    if nullif(alasan,'') is null then raise exception 'Isi alasan penolakan.'; end if;
    berikut:='Ditolak';
  elsif keputusan='setujui' then
    berikut:='Disetujui';
    alasan:=null;
    for baris in select * from ck.stok_terbuang_baris where terbuang_id=dok.id order by jenis_item,item_id loop
      if baris.jenis_item='bahan' then
        perform 1 from ck.bahan where id=baris.item_id and status='aktif' and dihapus_pada is null for share;
      else
        perform 1 from ck.produk where id=baris.item_id and status='aktif' and jenis_produk is not null for share;
      end if;
      if not found then
        raise exception 'Barang % sudah tidak aktif. Tolak dokumen agar bisa diperbaiki.',
          coalesce(ck.unit_barang(baris.jenis_item,baris.item_id)->>'name',baris.item_id::text);
      end if;
      -- Sejak Ajukan lolos, barang sudah mempunyai stok. Kunci dengan urutan yang sama dengan ck.dokumen.
      perform 1 from ck.stok_saldo where jenis_item=baris.jenis_item and item_id=baris.item_id for update;
      begin
        perform ck.catat_pergerakan(baris.jenis_item,baris.item_id,dok.id,
          jsonb_build_object('kind','waste','id',dok.nomor,'date',dok.tanggal,
            'unit',baris.satuan,'factor',baris.konversi,'amount',baris.qty),pelaku);
      exception when raise_exception then
        if sqlerrm<>'STOK_MINUS' then raise; end if;
        get stacked diagnostics detail_galat=pg_exception_detail;
        galat_baris:=galat_baris||jsonb_build_object('urutan',baris.urutan,'item_id',baris.item_id,'galat',detail_galat::jsonb);
      end;
    end loop;
    if galat_baris<>'[]' then raise exception using message='STOK_MINUS',detail=galat_baris::text; end if;
  else
    raise exception 'Keputusan tidak valid.';
  end if;
  update ck.stok_terbuang set status=berikut,diubah_oleh=pelaku,diubah_pada=clock_timestamp() where id=dok.id;
  insert into ck.riwayat_status(jenis_dokumen,dokumen_id,status,oleh,catatan)
    values('ST',dok.id,berikut,pelaku,alasan);
  return jsonb_build_object('id',dok.id,'nomor',dok.nomor,'status',berikut);
end $$;

revoke all on function public.ck_putuskan_terbuang(jsonb) from public, anon, authenticated;
grant execute on function public.ck_putuskan_terbuang(jsonb) to authenticated;

create or replace function public.ck_void_terbuang(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare dok ck.stok_terbuang;
begin
  perform ck.periksa_akses();
  select * into dok from ck.stok_terbuang where id=(data->>'id')::uuid for update;
  if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  if dok.otomatis_qc then
    raise exception 'Stok Terbuang Tidak layak hanya dapat di-Void lewat Log Produksi.';
  end if;
  if dok.otomatis_sistem then
    raise exception 'Stok Terbuang penyesuaian Void Faktur tidak bisa di-Void langsung.';
  end if;
  if dok.status not in ('Tersimpan','Disetujui') then raise exception 'VOID_HANYA_FINAL'; end if;
  return ck.dokumen('ST',data,true);
end $$;

-- Ubah hanya dua pembaca Terbuang. Pertahankan pembungkus Opname dan hak baca Finance.
do $$
declare
  definisi text:=pg_get_functiondef('ck.ck_beranda(jsonb)'::regprocedure);
  lama text:=definisi;
begin
  definisi:=regexp_replace(definisi, 't[.]status[[:space:]]*=[[:space:]]*''Tersimpan''',
    't.status in (''Tersimpan'',''Disetujui'')', 'g');
  if definisi=lama then raise exception 'Filter Stok Terbuang pada Beranda tidak ditemukan'; end if;
  execute definisi;
end $$;

-- Lindungi riwayat penolakan di bawah kunci dokumen yang sama dengan pengajuan.
create or replace function ck.aksi_draf_stok(pref text, data jsonb, hapus boolean)
returns jsonb language plpgsql set search_path = '' as $$
declare
  tabel text;
  kunci_baris text;
  dokumen uuid;
  status_lama text;
begin
  perform ck.periksa_akses();
  dokumen := nullif(data->>'id', '')::uuid;
  select t, fk into strict tabel, kunci_baris
    from (values ('SO', 'stok_opname', 'opname_id'),
                 ('ST', 'stok_terbuang', 'terbuang_id')) as jenis(p, t, fk)
   where p = pref;
  execute format('select status from ck.%I where id = $1 for update', tabel)
    into status_lama using dokumen;

  if status_lama is null then raise exception 'TIDAK_DITEMUKAN'; end if;
  if not hapus then
    if status_lama <> 'Tersimpan' then raise exception 'VOID_HANYA_FINAL'; end if;
    return ck.dokumen(pref, data, true);
  end if;
  if status_lama <> 'Draf' then raise exception 'DOKUMEN_TERKUNCI'; end if;
  if pref='ST' and exists(select from ck.riwayat_status
    where jenis_dokumen='ST' and dokumen_id=dokumen and status='Ditolak') then
    raise exception 'Draf pernah ditolak. Riwayat penolakan harus disimpan.';
  end if;

  execute format('delete from ck.%I where %I = $1', tabel || '_baris', kunci_baris)
    using dokumen;
  delete from ck.riwayat_status where jenis_dokumen = pref and dokumen_id = dokumen;
  execute format('delete from ck.%I where id = $1', tabel) using dokumen;
  return jsonb_build_object('id', dokumen);
end
$$;

create or replace view public.ck_stok_terbuang with (security_barrier = true) as
select d.id, d.nomor, d.tanggal, d.status, d.otomatis_qc, d.log_rujukan_id, d.catatan, d.dibuat_oleh,
       d.dibuat_pada, d.diubah_oleh, d.diubah_pada, d.void_oleh, d.void_pada, d.alasan_void, d.otomatis_sistem,
       array(
         select coalesce(b.nama, p.nama)::text
         from ck.stok_terbuang_baris r
         left join ck.bahan b on r.jenis_item = 'bahan' and b.id = r.item_id
         left join ck.produk p on r.jenis_item = 'produk' and p.id = r.item_id
         where r.terbuang_id = d.id
         order by r.urutan
       ) as barang,
       l.nomor::text as log_rujukan_nomor,
       exists(select from ck.riwayat_status r where r.jenis_dokumen='ST'
         and r.dokumen_id=d.id and r.status='Ditolak') as pernah_ditolak
from ck.stok_terbuang d
left join ck.log_produksi l on d.otomatis_qc and l.id = d.log_rujukan_id
where public.boleh_buka_ck();
