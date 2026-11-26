-- Satu aliran per barang. events berurutan menurut simpan, bukan tanggal efektif.
create function ck.entri(nomor text,pos jsonb,delta numeric,kolom text) returns jsonb
language sql immutable set search_path='' as $$
 select jsonb_build_object('document',nomor,'position',pos->>'id','date',pos->>'date','column',kolom,'change',delta)
$$;

create function ck.posisi(baris jsonb) returns table(pos text,tgl text,kolom text,delta numeric)
language sql immutable set search_path='' as $$
 select e->>'position',min(e->>'date'),(array_agg(e->>'column' order by n))[1],sum((e->>'change')::numeric)
 from jsonb_array_elements(baris) with ordinality as r(e,n) group by e->>'position'
$$;

create function ck.desimal(n numeric) returns text language sql immutable strict set search_path='' as $$
 select trim_scale(round(n,12))::text
$$;
create function ck.format_angka(n numeric) returns text language sql immutable strict set search_path='' as $$
 select case when round(n,3)<0 then '-' else '' end ||
 translate(to_char(trunc(abs(round(n,3))),'FM999,999,999,999,999,999,990'),',','.') ||
 case when trim_scale(round(abs(n),3))::text like '%.%' then ','||split_part(trim_scale(round(abs(n),3))::text,'.',2) else '' end
$$;

create function ck.buku(item jsonb,events jsonb,validasi boolean default true) returns jsonb
language plpgsql immutable set search_path='' as $$
declare
  baris jsonb := '[]'; aktif jsonb := '{}'; galat jsonb := '[]'; peringatan jsonb := '[]';
  diterima jsonb := '[]'; abaikan text[] := '{}'; riwayat jsonb := '[]';
  e jsonb; sumber jsonb; tujuan jsonb; tambah jsonb; ent jsonb; posisi record;
  nomor text; batal boolean; kolom text; jumlah numeric; efek numeric; sistem numeric;
  saldo numeric; minimum numeric; cek boolean; harga numeric; modal numeric := (item->>'initialCost')::numeric;
  lama numeric; tersedia numeric; faktor numeric; satuan text; pesan text; rincian jsonb;
  buku_harga jsonb; saldo_akhir numeric;
begin
  for e in select value from jsonb_array_elements(events) loop
    if coalesce((e->>'draft')::boolean,false) then continue; end if;
    nomor := e->>'id'; batal := e->>'kind'='void';
    if batal then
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
        jumlah := (e->>'amount')::numeric*faktor;
        if jumlah <=0 then raise exception 'Jumlah dokumen final harus positif.'; end if;
        if jumlah<>round(jumlah,3) then raise exception 'Jumlah dasar maksimal tiga desimal.'; end if;
        if e->>'kind'='invoice' then
          kolom := 'invoices';
          harga := coalesce((e#>>'{price,perUnit}')::numeric(90,45)/faktor,(e#>>'{price,total}')::numeric(90,45)/jumlah);
          sumber := sumber || jsonb_build_object('harga',harga);
        else kolom := 'waste'; jumlah := -jumlah; end if;
      else raise exception 'JENIS_TIDAK_VALID';
      end case;
      sumber := sumber || jsonb_build_object('column',kolom,'change',jumlah);
    end if;
    efek := case when batal then -jumlah else jumlah end;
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
    if validasi and (batal and kolom<>'waste' or not batal and kolom='waste') then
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
    for posisi in select p.* from ck.posisi(baris) p order by tgl,(p.kolom='opening') desc,pos collate "C" loop
      harga:=(aktif->posisi.pos->>'harga')::numeric;
      if harga is not null then
        lama:=modal;
        modal:=ck.modal(saldo,modal,posisi.delta,harga);
        riwayat:=riwayat||jsonb_build_object('document',posisi.pos,'invoicePrice',ck.desimal(harga),'before',ck.desimal(lama),
          'after',ck.desimal(modal),'difference',ck.desimal(modal-lama),'percent',ck.desimal((modal-lama)*100/nullif(lama,0)));
      end if;
      saldo:=saldo+posisi.delta;
    end loop;
  end if;
  return jsonb_build_object('balance',saldo_akhir,'entries',baris,'errors',galat,'warnings',peringatan,'cost',ck.desimal(modal),'history',riwayat);
end $$;

create function ck.periode(baris jsonb,mulai date,akhir date) returns jsonb language sql immutable set search_path='' as $$
 with gerak as (
   select case when (e->>'date')::date<mulai then 'opening' else e->>'column' end as kolom,(e->>'change')::numeric as n
   from jsonb_array_elements(baris) a(e) where (e->>'date')::date<=akhir
 ), rekap as (
   select coalesce(sum(n) filter(where kolom='opening'),0) as awal,coalesce(sum(n) filter(where kolom='invoices'),0) as masuk,
   coalesce(-sum(n) filter(where kolom='waste'),0) as keluar,coalesce(sum(n) filter(where kolom='counted'),0) as hitung,
   coalesce(sum(n) filter(where kolom='late'),0) as telat from gerak
 ) select jsonb_build_object('opening',awal,'incoming',masuk,'outgoing',keluar,'counted',hitung,'late',telat,
   'adjustment',hitung+telat,'closing',awal+masuk-keluar+hitung+telat) from rekap
$$;
