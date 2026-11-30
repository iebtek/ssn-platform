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
        jumlah := (e->>'amount')::numeric*faktor;
        if jumlah <=0 then raise exception 'Jumlah dokumen final harus positif.'; end if;
        if jumlah<>round(jumlah,3) then raise exception 'Jumlah dasar maksimal tiga desimal.'; end if;
        if e->>'kind'='invoice' then
          kolom := 'invoices';
          harga := coalesce((e#>>'{price,perUnit}')::numeric(90,45)/faktor,(e#>>'{price,total}')::numeric(90,45)/jumlah);
          sumber := sumber || jsonb_build_object('harga',harga);
        else kolom := 'waste'; jumlah := -jumlah; end if;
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
    if validasi and sumber->>'kind' not like 'production-%' and (batal and kolom<>'waste' or not batal and kolom='waste') then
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
      aktif:=aktif||jsonb_build_object(sumber->>'id',sumber||jsonb_build_object('change',e->'change','harga',e->'harga'));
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

create or replace function ck.catat_pergerakan(j ck.jenis_item,k uuid,d uuid,e jsonb,pelaku uuid) returns jsonb language plpgsql set search_path='' as $$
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
      when 'production-in' then 'Hasil Produksi' when 'production-out' then 'Pakai Produksi'
      when 'waste' then 'Terbuang' when 'counted' then 'Selisih Hitung' else 'Telat Input' end,
      (ent->>'change')::numeric,saldo,
      coalesce((select case when x.kejadian->>'kind'='production-qc' then 'ST'
        when x.kejadian->>'kind' like 'production-%' then 'LP' end
        from ck.peristiwa x where x.jenis_item=j and x.item_id=k
          and x.kejadian->>'id'=coalesce(e->>'target',e->>'id')),jenis),
      sumber,posisi,pelaku);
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

create function ck.adalah_hasil_sampingan(id_produk uuid) returns boolean
language sql stable set search_path='' as $$
  select exists(select from ck.produk p where p.id=id_produk and p.jenis_produk='Sub Produk' and p.dihapus_pada is null)
    and exists(select from ck.resep_versi v where v.hasil_sampingan_id=id_produk and v.status='Aktif')
    and not exists(select from ck.resep_versi v where v.produk_id=id_produk and v.status='Aktif')
$$;

create or replace function ck.modal_resep_acuan(target uuid,jalur uuid[] default '{}') returns jsonb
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
      if aktif is null and ck.adalah_hasil_sampingan(b.item_id) then nilai:=row(0,1);
      else
      if aktif is null then raise exception '% belum memiliki resep Aktif.',coalesce(sumber,'Produk sumber'); end if;
      anak:=ck.modal_resep_acuan(aktif,jalur||v.produk_id);
      tanpa_harga:=tanpa_harga||array(select jsonb_array_elements_text(anak->'tanpaHarga'));
      if anak#>>'{pecahan,n}' is not null then nilai:=row((anak#>>'{pecahan,n}')::numeric,(anak#>>'{pecahan,d}')::numeric); end if;
      end if;
    end if;
    snapshot:=snapshot||jsonb_build_object(b.item_id::text,to_jsonb(nilai));
    bahan:=ck.tambah_acuan(bahan,row(b.takaran*nilai.n,nilai.d)::ck.pecahan_acuan);
  end loop;
  return ck.total_modal_acuan(bahan,v.biaya_tambahan_pct,v.hasil_standar)
    || jsonb_build_object('harga',snapshot,'tanpaHarga',to_jsonb(array(select distinct x from unnest(tanpa_harga) x order by x)));
end $$;
