-- Jumlah satuan pokok yang benar-benar diterima disimpan per Faktur.
alter table ck.faktur_baris add column isi_sebenarnya ck.jumlah
  check (isi_sebenarnya is null or (isi_sebenarnya>0 and isi_sebenarnya=qty_dasar));

create or replace view public.ck_faktur_baris with (security_barrier=true) as
select id,faktur_id,urutan,po_baris_id,bahan_id,satuan,konversi,qty_dipesan,qty_diterima,qty_dasar,
  case when public.boleh_lihat_harga() then harga_satuan end as harga_satuan,
  case when public.boleh_lihat_harga() then harga_per_dasar end as harga_per_dasar,
  case when public.boleh_lihat_harga() then subtotal end as subtotal,
  catatan,isi_sebenarnya
from ck.faktur_baris where public.boleh_buka_ck();

-- Pertahankan kolom lama dalam satuan PO. Kolom baru dipakai penerimaan dalam satuan pokok.
create or replace view public.ck_sisa_po with (security_barrier=true) as
select b.id as po_baris_id,b.po_id,b.bahan_id,b.satuan,b.qty as dipesan,
  sum(coalesce(f.qty_dasar,0))/b.konversi as sudah_diterima,
  greatest((b.qty_dasar-sum(coalesce(f.qty_dasar,0)))/b.konversi,0) as sisa,
  b.qty_dasar as dipesan_dasar,sum(coalesce(f.qty_dasar,0)) as diterima_dasar,
  (select satuan from ck.bahan_satuan where bahan_id=b.bahan_id and urutan=1) as satuan_dasar
from ck.purchase_order_baris b left join (
  select l.po_baris_id,l.qty_dasar from ck.faktur_baris l join ck.faktur d on d.id=l.faktur_id where d.status='Diterima'
) f on f.po_baris_id=b.id where public.boleh_buka_ck() group by b.id;

create function ck.harga_po_faktur(harga numeric, faktor_po numeric, faktor_faktur numeric) returns numeric
language sql immutable set search_path='' as $$
  select case when faktor_po=faktor_faktur then harga else round(harga*faktor_faktur/faktor_po,3) end
$$;
revoke all on function ck.harga_po_faktur(numeric,numeric,numeric) from public,anon,authenticated;

create or replace function ck.buku(item jsonb,events jsonb,validasi boolean default true) returns jsonb
language plpgsql immutable set search_path='' as $$
declare
  baris jsonb := '[]'; aktif jsonb := '{}'; galat jsonb := '[]'; peringatan jsonb := '[]';
  diterima jsonb := '[]'; abaikan text[] := '{}'; riwayat jsonb := '[]';
  e jsonb; sumber jsonb; tujuan jsonb; tambah jsonb; ent jsonb; posisi record;
  nomor text; batal boolean; koreksi boolean; kolom text; jumlah numeric; efek numeric; sistem numeric;
  saldo numeric; minimum numeric; cek boolean; harga numeric; modal numeric := (item->>'initialCost')::numeric;
  lama numeric; tersedia numeric; faktor numeric; satuan text; pesan text; rincian jsonb;
  buku_harga jsonb; saldo_akhir numeric;
begin
  for e in select value from jsonb_array_elements(events) loop
    if coalesce((e->>'draft')::boolean,false) then continue; end if;
    nomor := e->>'id'; batal := e->>'kind'='void'; koreksi := e->>'kind'='production-adjust';
    if batal or koreksi then
      sumber := aktif->(e->>'target');
      if sumber is null then raise exception 'DOKUMEN_TIDAK_AKTIF'; end if;
      kolom := sumber->>'column'; jumlah := (sumber->>'change')::numeric;
    else
      sumber := e;
      case e->>'kind'
      when 'count' then
        kolom := case when baris='[]' then 'opening' else 'counted' end;
        select coalesce(sum(delta),0) into sistem from ck.posisi(baris) p
          where tgl<e->>'date' or (tgl=e->>'date' and (p.kolom is distinct from 'counted' or pos collate "C"<nomor));
        jumlah := (e->>'physical')::numeric-sistem;
      when 'invoice','waste' then
        satuan := e->>'unit';
        faktor := coalesce((e->>'factor')::numeric,case when satuan=item->>'base' then 1 else (item->'conversions'->>satuan)::numeric end);
        if faktor is null then raise exception 'Satuan belum terdaftar.'; end if;
        jumlah := coalesce(case when e->>'kind'='invoice' then (e->>'baseAmount')::numeric end,(e->>'amount')::numeric*faktor);
        if jumlah <=0 then raise exception 'Jumlah dokumen final harus positif.'; end if;
        if jumlah<>round(jumlah,3) then raise exception 'Jumlah dasar maksimal tiga desimal.'; end if;
        if e->>'kind'='invoice' then
          kolom := 'invoices';
          harga := coalesce(case when e ? 'baseAmount' then (e#>>'{price,perUnit}')::numeric(90,45)*(e->>'amount')::numeric/jumlah
            else (e#>>'{price,perUnit}')::numeric(90,45)/faktor end,(e#>>'{price,total}')::numeric(90,45)/jumlah);
          sumber := sumber || jsonb_build_object('harga',harga);
        else kolom := 'waste'; jumlah := -jumlah; end if;
      when 'sale' then
        kolom:='sales';
        jumlah:=(e->>'change')::ck.jumlah;
        if jumlah>=0 then raise exception 'Jumlah jual harus positif.'; end if;
      when 'production-in','production-out','production-qc' then
        kolom:=case e->>'kind' when 'production-in' then 'production-in' when 'production-out' then 'production-out' else 'waste' end;
        jumlah:=(e->>'change')::ck.jumlah;
      else raise exception 'JENIS_TIDAK_VALID';
      end case;
      sumber := sumber || jsonb_build_object('column',kolom,'change',jumlah);
    end if;
    efek := case when batal then -jumlah when koreksi then (e->>'change')::ck.jumlah-jumlah else jumlah end;
    tambah := jsonb_build_array(ck.entri(nomor,sumber,efek,kolom));
    select value into tujuan from jsonb_each(aktif)
      where value->>'column'='counted' and (value->>'date'>sumber->>'date' or
        (value->>'date'=sumber->>'date' and (kolom<>'counted' or value->>'id' collate "C">sumber->>'id')))
      order by value->>'date',value->>'id' collate "C" limit 1;
    if tujuan is not null and efek<>0 then tambah:=tambah||ck.entri(nomor,tujuan,-efek,'late'); end if;
    if batal and kolom='counted' then
      for ent in select value from jsonb_array_elements(baris) where value->>'position'=sumber->>'id' and value->>'column'='late' loop
        tambah:=tambah||ck.entri(ent->>'document',sumber,-(ent->>'change')::numeric,'late');
        if tujuan is not null then tambah:=tambah||ck.entri(ent->>'document',tujuan,(ent->>'change')::numeric,'late'); end if;
      end loop;
    end if;
    if validasi and sumber->>'kind'<>'sale' and sumber->>'kind' not like 'production-%' and (batal and kolom<>'waste' or not batal and kolom='waste') then
      saldo:=0; minimum:=0; cek:=false;
      for posisi in select p.* from ck.posisi(baris||tambah) p order by tgl,
        case p.kolom when 'opening' then -1 when 'counted' then 1 else 0 end,pos collate "C" loop
        saldo:=saldo+posisi.delta;
        cek:=cek or posisi.pos=sumber->>'id';
        if cek then
          minimum:=least(minimum,saldo);
          if posisi.tgl=sumber->>'date' and posisi.pos=tambah#>>'{1,position}' then
            minimum:=least(minimum,saldo-(tambah#>>'{1,change}')::numeric);
          end if;
        end if;
      end loop;
      if minimum<0 then
        satuan:=coalesce(sumber->>'unit',item->>'base');
        faktor:=coalesce((sumber->>'factor')::numeric,(item->'conversions'->>satuan)::numeric,1);
        jumlah:=abs(jumlah); tersedia:=jumlah+minimum;
        pesan:=case when batal then 'Stok '||(item->>'name')||' akan minus. Catat koreksinya dulu.'
         else 'Stok '||(item->>'name')||' tersedia '||ck.format_angka(tersedia)||' '||(item->>'base')||
           case when satuan<>item->>'base' then ' ('||ck.format_angka(tersedia/faktor)||' '||satuan||')' else '' end||
           ', jumlah dibuang '||ck.format_angka(jumlah)||' '||(item->>'base')||
           case when satuan<>item->>'base' then ' ('||ck.format_angka(jumlah/faktor)||' '||satuan||')' else '' end||'.' end;
        rincian:=jsonb_build_object('document',nomor,'item',item->>'name','unit',satuan,'base',item->>'base',
          'available',tersedia,'requested',jumlah,'availableInUnit',ck.desimal(tersedia/faktor),
          'requestedInUnit',ck.desimal(jumlah/faktor),'message',pesan);
        if batal and sumber->>'kind'='count' then rincian:=rincian||'{"code":"STOK_MINUS"}'::jsonb; end if;
        galat:=galat||rincian; continue;
      end if;
    end if;
    if not batal and kolom='invoices' and exists(select from jsonb_each(aktif) where value->>'kind'='invoice' and value->>'date'>sumber->>'date') then
      peringatan:=peringatan||to_jsonb(nomor);
    end if;
    if batal then
      aktif:=aktif-(sumber->>'id');
      if kolom='invoices' then abaikan:=abaikan||array[nomor,sumber->>'id']; end if;
    elsif koreksi then
      aktif:=aktif||jsonb_build_object(sumber->>'id',sumber||jsonb_build_object('change',e->'change','harga',e->'harga','tidak_layak',e->'tidak_layak'));
    else aktif:=aktif||jsonb_build_object(nomor,sumber); end if;
    baris:=baris||tambah; diterima:=diterima||e;
  end loop;
  select coalesce(sum(delta),0) into saldo_akhir from ck.posisi(baris);
  if cardinality(abaikan)>0 then
    select ck.buku(item,coalesce(jsonb_agg(value order by n),'[]'),false) into buku_harga
      from jsonb_array_elements(diterima) with ordinality a(value,n) where not(value->>'id'=any(abaikan));
    modal:=(buku_harga->>'cost')::numeric; riwayat:=buku_harga->'history';
  else
    saldo:=0;
    for posisi in select p.* from ck.posisi(baris) p order by tgl,
      case when p.kolom='opening' then -1 when p.kolom='counted' and exists(
        select from jsonb_array_elements(diterima) x where x->>'kind' like 'production-%') then 1 else 0 end,
      case when exists(select from jsonb_array_elements(diterima) x where x->>'kind' like 'production-%')
        then (select ordinality from jsonb_array_elements(diterima) with ordinality e(value,ordinality) where e.value->>'id'=p.pos) end,
      pos collate "C" loop
      harga:=(aktif->posisi.pos->>'harga')::numeric;
      if harga is not null and posisi.kolom in ('invoices','production-in') then
        lama:=modal;
        if posisi.kolom='production-in' then
          select posisi.delta+coalesce(sum((x->>'change')::numeric),0) into tersedia
            from jsonb_array_elements(baris) x where x->>'column'='late'
              and (x->>'document'=posisi.pos or exists(select from jsonb_array_elements(diterima) c
                where c->>'id'=x->>'document' and c->>'target'=posisi.pos));
          -- Kuantitas kotor tetap punya pasangan Terbuang di kartu stok. Rata-rata hanya menerima bagian layak.
          tersedia:=tersedia-coalesce((aktif->posisi.pos->>'tidak_layak')::numeric,0);
          if tersedia>0 then modal:=ck.modal(saldo,modal,tersedia,harga); end if;
        else modal:=ck.modal(saldo,modal,posisi.delta,harga); end if;
        if posisi.kolom='invoices' then riwayat:=riwayat||jsonb_build_object('document',posisi.pos,'invoicePrice',ck.desimal(harga),'before',ck.desimal(lama),
          'after',ck.desimal(modal),'difference',ck.desimal(modal-lama),'percent',ck.desimal((modal-lama)*100/nullif(lama,0))); end if;
      end if;
      saldo:=saldo+posisi.delta;
    end loop;
  end if;
  return jsonb_build_object('balance',saldo_akhir,'entries',baris,'errors',galat,'warnings',peringatan,'cost',ck.desimal(modal),'history',riwayat);
end $$;

create or replace function ck.dokumen(pref text,data jsonb,batal boolean, limbah_hapus boolean default false) returns jsonb language plpgsql set search_path='' as $$
declare
 tbl text; fk text; d uuid; tgl date; no_doc text;
 p uuid; v_supplier uuid; lama text; baru text; pelaku uuid:=auth.uid(); daftar jsonb:=data->'baris';
 ln record; x jsonb; k uuid; j ck.jenis_item; unit text; barang jsonb; faktor numeric; qty numeric; dasar numeric;
 isi numeric; harga numeric; subtotal numeric; total numeric:=0; e jsonb; hasil jsonb; peringatan jsonb:='[]';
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
     if not found or (j='produk' and pref in ('PO','FP')) then
       if pref in ('PO','FP') then
         raise exception 'BARANG_TIDAK_AKTIF' using detail=jsonb_build_object('nama',
           case when j='bahan' then (select nama from ck.bahan where id=k)
                else (select nama from ck.produk where id=k) end)::text;
       end if;
       raise exception 'BARANG_TIDAK_AKTIF';
     end if;
     insert into ck.stok_saldo(jenis_item,item_id) values(j,k) on conflict do nothing;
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

  if asal is not null and v_tanpa_nota is null and jsonb_typeof(data->'baris')='array' then
    data:=jsonb_set(data,'{baris}',(
      select coalesce(jsonb_agg(x.b-'nominal'-'harga_satuan' order by x.i),'[]')
      from jsonb_array_elements(data->'baris') with ordinality x(b,i)
    ));
  end if;
  hasil:=ck.dokumen('FP',data,false);
  if final and v_tanpa_nota is not null then
    perlu_cek:=asal is null or exists (
      select from ck.faktur_baris l left join ck.purchase_order_baris p on p.id=l.po_baris_id
      where l.faktur_id=(hasil->>'id')::uuid and l.qty_diterima>0 and l.harga_satuan is distinct from ck.harga_po_faktur(p.harga_satuan,p.konversi,l.konversi)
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
  f_id:=nullif(data->>'id','')::uuid;
  if f_id is null then
    if ulang then
      perform ck.periksa_purchasing();
      raise exception 'TIDAK_DITEMUKAN';
    end if;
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
    if ulang and f.status_bayar='menunggu_baca' and
      extract(epoch from (kini-f.mulai_baca_nota)) > 2*cardinality(f.foto_nota)*ck.rata_baca_per_foto() then
      -- Inventory dapat mengulang pembacaan yang sedang macet.
      null;
    elsif ulang then
      perform ck.periksa_purchasing();
      if f.status_bayar is distinct from 'perlu_cek' or coalesce(f.alasan_bayar,'') not in ('Nota belum terbaca','AI kurang yakin, cek manual') then return null; end if;
    elsif f.status_bayar is distinct from 'menunggu_baca' then return null;
    elsif exists(select from ck.faktur_baca_nota b where b.faktur_id=f_id and b.selesai_pada is null) then return null;
    end if;
    jalur_foto:=f.foto_nota;
    update ck.faktur set status_bayar='menunggu_baca', alasan_bayar=null,mulai_baca_nota=kini where id=f_id;
    select coalesce(jsonb_agg(jsonb_build_object('id',b.id,'nama',m.nama,'satuan',b.satuan,
      'jumlah',coalesce(b.qty_diterima,0),'harga',b.harga_satuan,'konversi',b.konversi,
      'satuanTerdaftar',(select jsonb_object_agg(u.satuan,u.konversi_ke_dasar)
        from ck.bahan_satuan u where u.bahan_id=b.bahan_id and u.status='aktif')) order by b.urutan),'[]')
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

create function ck.normal_satuan_nota(s text) returns text language sql immutable set search_path='' as $$
  select case lower(btrim(s)) when 'kilogram' then 'kg' when 'gram' then 'g' else lower(btrim(s)) end
$$;

create function ck.padankan_satuan_nota(l ck.faktur_baris, n jsonb) returns jsonb
language plpgsql stable set search_path='' as $$
declare faktor_nota numeric; harga numeric; jumlah numeric;
begin
  if n->>'satuanNota' is null or ck.normal_satuan_nota(n->>'satuanNota')=ck.normal_satuan_nota(l.satuan)
    or coalesce((n->>'satuanCampur')::boolean,false) then return n; end if;
  select u.konversi_ke_dasar into faktor_nota from ck.bahan_satuan u
  where u.bahan_id=l.bahan_id and u.status='aktif' and ck.normal_satuan_nota(u.satuan)=ck.normal_satuan_nota(n->>'satuanNota')
  order by u.urutan limit 1;
  if faktor_nota is null then return (n-'hargaSatuanFaktur'-'jumlahSatuanFaktur')||'{"satuanBeda":true}'::jsonb; end if;
  harga:=ck.harga_po_faktur((n->>'hargaNota')::numeric,faktor_nota,l.konversi);
  jumlah:=round((n->>'jumlahNota')::numeric*faktor_nota/l.konversi,3);
  return n||jsonb_build_object('satuanBeda',false,'hargaSatuanFaktur',harga,'jumlahSatuanFaktur',jumlah,
    'hargaBeda',harga is not null and harga<>l.harga_satuan,'jumlahBeda',jumlah is not null and jumlah<>l.qty_diterima);
end $$;
revoke all on function ck.normal_satuan_nota(text),ck.padankan_satuan_nota(ck.faktur_baris,jsonb) from public,anon,authenticated;

create function public.ck_tambah_satuan_nota(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare f ck.faktur; l ck.faktur_baris; baca ck.faktur_baca_nota; n jsonb;
  nama_satuan text; rasio numeric; posisi smallint; faktor numeric;
begin
  perform ck.periksa_purchasing();
  select * into f from ck.faktur where id=(data->>'id')::uuid for update;
  if f.status is distinct from 'Diterima' or not coalesce(f.status_bayar in ('perlu_cek','siap_bayar'),false) then
    raise exception 'Faktur tidak sedang menunggu cek harga.';
  end if;
  select * into baca from ck.faktur_baca_nota where faktur_id=f.id and selesai_pada is not null order by dibuat_pada desc limit 1;
  if baca.id is null or baca.id is distinct from (data->>'upaya')::uuid then
    raise exception 'Nota telah dibaca ulang. Muat ulang Faktur.';
  end if;
  select * into l from ck.faktur_baris where faktur_id=f.id and id=(data->>'baris')::uuid and qty_diterima>0;
  if not found then raise exception 'Baris Faktur tidak ditemukan.'; end if;
  select x into n from jsonb_array_elements(baca.kecocokan) x where x->>'id'=l.id::text;
  nama_satuan:=ck.normal_satuan_nota(n->>'satuanNota');
  if not coalesce((ck.padankan_satuan_nota(l,n)->>'satuanBeda')::boolean,false)
    or coalesce((n->>'satuanCampur')::boolean,false) or nama_satuan is null or char_length(nama_satuan) not between 1 and 15 then
    raise exception 'Satuan nota tidak dapat ditambahkan.';
  end if;
  rasio:=(data->>'rasio')::numeric;
  if rasio is null or rasio<=0 or rasio>=1e15 or rasio<>round(rasio,3) then
    raise exception 'Isi konversi positif, maksimal tiga desimal.';
  end if;
  perform 1 from ck.bahan where id=l.bahan_id and status='aktif' and dihapus_pada is null for update;
  if not found then raise exception 'BARANG_TIDAK_AKTIF'; end if;
  if exists (select from ck.bahan_satuan where bahan_id=l.bahan_id and ck.normal_satuan_nota(satuan)=nama_satuan) then
    raise exception 'Satuan sudah terdaftar di Bahan Baku.';
  end if;
  select min(i)::smallint into posisi from generate_series(2,3) i
  where not exists(select from ck.bahan_satuan where bahan_id=l.bahan_id and urutan=i);
  if posisi is null then raise exception 'Bahan ini sudah memiliki 3 satuan.'; end if;
  faktor:=rasio*l.konversi;
  insert into ck.bahan_satuan(bahan_id,urutan,satuan,konversi_ke_dasar)
  values(l.bahan_id,posisi,nama_satuan,faktor);
  update ck.faktur_baca_nota set kecocokan=(
    select jsonb_agg(case when x->>'id'=l.id::text then ck.padankan_satuan_nota(l,x) else x end order by i)
    from jsonb_array_elements(baca.kecocokan) with ordinality t(x,i)
  ) where id=baca.id;
  update ck.faktur set diubah_pada=clock_timestamp(),diubah_oleh=auth.uid() where id=f.id;
end $$;
revoke all on function public.ck_tambah_satuan_nota(jsonb) from public,anon;
grant execute on function public.ck_tambah_satuan_nota(jsonb) to authenticated;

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

  for l in select x.*,ck.harga_po_faktur(p.harga_satuan,p.konversi,x.konversi) as harga_po,q.harga_nota,q.jumlah_nota from ck.faktur_baris x
    left join ck.purchase_order_baris p on p.id=x.po_baris_id
    left join ck.faktur_luar_po q on q.id=x.id
    where x.faktur_id=k and x.qty_diterima>0 order by x.bahan_id loop
      dasar:=coalesce(l.harga_po,l.harga_satuan);
      if f.alasan_tanpa_nota is null then
        select x into nota_baris from jsonb_array_elements(b.kecocokan) x where x->>'id'=l.id::text;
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
