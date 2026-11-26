create table ck.peristiwa (
  urut bigint generated always as identity primary key, jenis_item ck.jenis_item not null, item_id uuid not null,
  dokumen_id uuid not null, kejadian jsonb not null, foreign key(jenis_item,item_id) references ck.stok_saldo
);
alter table ck.peristiwa enable row level security;
revoke all on ck.peristiwa from public,anon,authenticated;
create index peristiwa_barang on ck.peristiwa(jenis_item,item_id,urut);

create function ck.unit_barang(j ck.jenis_item,k uuid) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('name',b.nama,'base',max(s.satuan) filter(where s.urutan=1),
 'conversions',jsonb_object_agg(s.satuan,s.konversi_ke_dasar),'initialCost',b.harga_modal_awal)
 from ck.bahan b join ck.bahan_satuan s on s.bahan_id=b.id where j='bahan' and b.id=k group by b.id
 union all select jsonb_build_object('name',nama,'base',satuan_hasil,'conversions',
 jsonb_strip_nulls(jsonb_build_object(coalesce(kemasan,''),konversi_per_kemasan)))
 from ck.produk where j='produk' and id=k
$$;
create function ck.nomor(pref text,tgl date) returns text language plpgsql set search_path='' as $$
declare n integer;
begin
 insert into ck.nomor_dokumen values(pref,tgl,1) on conflict(awalan,tanggal) do update set terakhir=ck.nomor_dokumen.terakhir+1
 returning terakhir into n;
 return pref||'-'||to_char(tgl,'YYYYMMDD')||'-'||lpad(n::text,3,'0');
end $$;

create function ck.catat_pergerakan(j ck.jenis_item,k uuid,d uuid,e jsonb,pelaku uuid) returns jsonb language plpgsql set search_path='' as $$
declare
  item jsonb:=ck.unit_barang(j,k); events jsonb; hasil jsonb; ent jsonb; h jsonb;
  lama bigint; saldo numeric; sumber uuid; posisi uuid; jenis text; patokan date;
begin
  select coalesce(jsonb_agg(kejadian order by urut),'[]') into events from ck.peristiwa where jenis_item=j and item_id=k;
  hasil:=ck.buku(item,events||e);
  if jsonb_array_length(hasil->'errors')>0 then
    raise exception using message='STOK_MINUS',detail=(hasil->'errors')::text;
  end if;
  insert into ck.peristiwa(jenis_item,item_id,dokumen_id,kejadian) values(j,k,d,e);
  select count(*),coalesce(sum(perubahan),0) into lama,saldo from ck.kartu_stok where jenis_item=j and item_id=k;
  for ent in select value from jsonb_array_elements(hasil->'entries') with ordinality where ordinality>lama loop
    select dokumen_id,kejadian->>'kind' into strict sumber,jenis from ck.peristiwa
      where jenis_item=j and item_id=k and kejadian->>'id'=ent->>'document';
    select dokumen_id into strict posisi from ck.peristiwa where jenis_item=j and item_id=k and kejadian->>'id'=ent->>'position';
    saldo:=saldo+(ent->>'change')::numeric;
    insert into ck.kartu_stok(jenis_item,item_id,tanggal,jenis_mutasi,kolom_daftar,perubahan,stok_setelah,jenis_dokumen,dokumen_id,posisi_id,dibuat_oleh)
    values(j,k,(ent->>'date')::date,jenis,case ent->>'column' when 'opening' then 'Awal' when 'invoices' then 'Faktur'
      when 'waste' then 'Terbuang' when 'counted' then 'Selisih Hitung' else 'Telat Input' end,
      (ent->>'change')::numeric,saldo,jenis,sumber,posisi,pelaku);
  end loop;
  select max(o.tanggal) into patokan from ck.stok_opname o join ck.stok_opname_baris b on b.opname_id=o.id
    where b.jenis_item=j and b.item_id=k and b.stok_fisik is not null and o.status='Tersimpan';
  update ck.stok_saldo set saldo=(hasil->>'balance')::numeric,harga_modal=(hasil->>'cost')::numeric,
    terakhir_opname=patokan,diperbarui_pada=now(),status_stok=case when (hasil->>'balance')::numeric<0 then 'Minus'
    when j='bahan' and exists(select from ck.bahan where id=k and monitor and min_stok>(hasil->>'balance')::numeric)
    then 'Di bawah Min' else 'Normal' end where jenis_item=j and item_id=k;
  if j='bahan' then
    update ck.riwayat_harga_bahan set void=true where bahan_id=k and not void;
    for h in select value from jsonb_array_elements(hasil->'history') loop
      insert into ck.riwayat_harga_bahan(bahan_id,tanggal,faktur_id,harga_faktur_per_dasar,harga_modal_sebelum,
        harga_modal_sesudah,selisih,persen_naik)
      select k,f.tanggal,f.id,(h->>'invoicePrice')::numeric,(h->>'before')::numeric,(h->>'after')::numeric,
        (h->>'difference')::numeric,(h->>'percent')::numeric from ck.faktur f where f.nomor=h->>'document'
      on conflict(bahan_id,faktur_id) do update set harga_modal_sebelum=excluded.harga_modal_sebelum,
        harga_modal_sesudah=excluded.harga_modal_sesudah,selisih=excluded.selisih,persen_naik=excluded.persen_naik,void=false;
    end loop;
  end if;
  return hasil;
end $$;

create function ck.status_po(p uuid) returns void language plpgsql set search_path='' as $$
declare baru text;
begin
 if p is null then return; end if;
 select case when not exists(select from ck.faktur where po_id=p and status='Diterima') then 'Menunggu'
   when exists(select from ck.purchase_order_baris b where b.po_id=p and b.qty_dasar >
     (select coalesce(sum(fb.qty_dasar),0) from ck.faktur_baris fb join ck.faktur f on f.id=fb.faktur_id
       where fb.po_baris_id=b.id and f.status='Diterima')) then 'Diproses' else 'Diterima' end into baru;
 update ck.purchase_order set status=baru,diubah_oleh=auth.uid(),diubah_pada=now() where id=p and status<>baru and status not in ('Void','Draf');
 if found then insert into ck.riwayat_status(jenis_dokumen,dokumen_id,status,oleh) values('PO',p,baru,auth.uid()); end if;
end $$;

create function ck.dokumen(pref text,data jsonb,batal boolean, limbah_hapus boolean default false) returns jsonb language plpgsql set search_path='' as $$
declare
 tbl text; fk text; d uuid; tgl date; no_doc text;
 p uuid; v_supplier uuid; lama text; baru text; pelaku uuid:=auth.uid(); daftar jsonb:=data->'baris';
 ln record; x jsonb; k uuid; j ck.jenis_item; unit text; barang jsonb; faktor numeric; qty numeric; dasar numeric;
 harga numeric; subtotal numeric; total numeric:=0; e jsonb; hasil jsonb; peringatan jsonb:='[]';
 detail_galat text; galat_baris jsonb:='[]';
 po_line ck.purchase_order_baris; diterima numeric; fisik numeric; hitung record; n integer:=0; ref uuid;
begin
 perform ck.periksa_akses();
 d:=nullif(data->>'id','')::uuid; tgl:=(data->>'tanggal')::date;
 select a,b into strict tbl,fk from (values ('PO','purchase_order','po_id'),('FP','faktur','faktur_id'),
 ('SO','stok_opname','opname_id'),('ST','stok_terbuang','terbuang_id')) z(c,a,b) where c=pref;
 if d is not null then
   execute format('select status,nomor,tanggal from ck.%I where id=$1 for update',tbl) into lama,no_doc,tgl using d;
   if lama is null then raise exception 'TIDAK_DITEMUKAN'; end if;
   if lama='Void' or (not batal and lama<>'Draf') then raise exception 'DOKUMEN_TERKUNCI'; end if;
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
   baru:=case when coalesce((data->>'draf')::boolean,false) then 'Draf' when pref='PO' then 'Menunggu' when pref='FP' then 'Diterima' else 'Tersimpan' end;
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
     if not found or (j='produk' and pref in ('PO','FP')) then raise exception 'BARANG_TIDAK_AKTIF'; end if;
     insert into ck.stok_saldo(jenis_item,item_id) values(j,k) on conflict do nothing;
     perform 1 from ck.stok_saldo where jenis_item=j and item_id=k for update;
     barang:=ck.unit_barang(j,k); unit:=coalesce(x->>'satuan',barang->>'base');
     faktor:=case when unit=barang->>'base' then 1 else (barang->'conversions'->>unit)::numeric end;
     if p is not null then
       select konversi into faktor from ck.purchase_order_baris where po_id=p and id=(x->>'po_baris_id')::uuid and satuan=unit;
     end if;
     if faktor is null then raise exception 'SATUAN_TIDAK_VALID'; end if;
     qty:=coalesce(x->>'qty_diterima',x->>'qty')::numeric; dasar:=qty*faktor; harga:=(x->>'harga_satuan')::numeric;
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
       ref:=(x->>'po_baris_id')::uuid;
       if p is not null then
         select * into po_line from ck.purchase_order_baris where po_id=p and id=ref and bahan_id=k and satuan=unit;
         if not found then raise exception 'BARIS_PO_TIDAK_VALID'; end if;
         select coalesce(sum(fb.qty_dasar),0) into diterima from ck.faktur_baris fb join ck.faktur f on fb.faktur_id=f.id
           where fb.po_baris_id=ref and f.status='Diterima';
         if baru<>'Draf' and diterima+coalesce(dasar,0)>po_line.qty_dasar then raise exception 'MELEBIHI_SISA'; end if;
       elsif ref is not null then raise exception 'BARIS_PO_TIDAK_VALID'; end if;
       insert into ck.faktur_baris(faktur_id,urutan,bahan_id,po_baris_id,satuan,konversi,qty_dipesan,qty_diterima,qty_dasar,harga_satuan,harga_per_dasar,subtotal)
       values(d,ln.ordinality,k,ref,unit,faktor,po_line.qty,qty,dasar,harga,harga/faktor,subtotal);
       if qty>0 then e:=jsonb_build_object('kind','invoice','unit',unit,'factor',faktor,'amount',qty,'price',jsonb_build_object('perUnit',harga)); end if;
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
         hasil:=ck.catat_pergerakan(j,k,d,e||jsonb_build_object('id',no_doc,'date',tgl),pelaku);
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

do $$
declare pasangan record; aksi text; nama text;
begin
 for pasangan in select * from (values ('PO','po'),('FP','faktur'),('SO','opname'),('ST','terbuang')) as v(pref,akhiran) loop
   foreach aksi in array array['simpan','void'] loop
     nama:='ck_'||aksi||'_'||pasangan.akhiran;
     execute format('create function public.%I(data jsonb) returns jsonb language sql security definer set search_path='''' as %L',nama,
       format('select ck.dokumen(%L,data,%L)',pasangan.pref,aksi='void'));
     execute format('revoke all on function public.%I(jsonb) from public,anon',nama);
     execute format('grant execute on function public.%I(jsonb) to authenticated',nama);
   end loop;
 end loop;
end $$;
