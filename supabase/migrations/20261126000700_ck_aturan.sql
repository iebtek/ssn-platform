create function ck.faktor(item jsonb,satuan text) returns numeric language plpgsql immutable set search_path='' as $$
declare f numeric;
begin
 f:=case when satuan=item->>'base' then 1 else (item->'conversions'->>satuan)::numeric end;
 if f is null then raise exception 'Satuan belum terdaftar.'; end if;
 if f<=0 then raise exception 'Isi satuan harus positif.'; end if;
 return f;
end $$;
create function ck.jumlah_dasar(item jsonb,jumlah numeric,satuan text) returns numeric language plpgsql immutable set search_path='' as $$
declare hasil numeric:=jumlah*ck.faktor(item,satuan);
begin
 if jumlah<0 then raise exception 'Angka harus nol atau positif.'; end if;
 if hasil<>round(hasil,3) then raise exception 'Jumlah dasar maksimal tiga desimal.'; end if;
 return hasil;
end $$;
create function ck.harga_faktur(item jsonb,satuan text,harga jsonb,dasar numeric) returns numeric language plpgsql immutable set search_path='' as $$
begin
 if harga ? 'perUnit' then return (harga->>'perUnit')::numeric(90,45)/ck.faktor(item,satuan); end if;
 if dasar is null then raise exception 'Jumlah wajib untuk harga dari nominal.'; end if;
 if dasar<=0 then raise exception 'Penyebut harus positif.'; end if;
 return (harga->>'total')::numeric(90,45)/dasar;
end $$;
create function ck.modal(saldo numeric,lama numeric,jumlah numeric,harga numeric) returns numeric language sql immutable set search_path='' as $$
 select case when saldo<=0 or lama is null then harga else (saldo*lama+jumlah*harga)::numeric(100,50)/(saldo+jumlah) end
$$;
create function ck.rupiah(n numeric) returns text language sql immutable set search_path='' as $$
 select case when round(n,3)<0 then '−Rp' else 'Rp' end || ck.format_angka(abs(n))
$$;
create function ck.angka_id(v text) returns numeric language sql immutable set search_path='' as $$
 select case when btrim(v) ~ '^(\d+|\d{1,3}(\.\d{3})+)(,\d{1,3})?$' then replace(replace(btrim(v),'.',''),',','.')::numeric end
$$;
create function ck.hitung_unit(item jsonb,input jsonb) returns jsonb language sql immutable set search_path='' as $$
 with satuan as (select key u,value::numeric f from jsonb_each_text(item->'conversions'||jsonb_build_object(item->>'base',1))),
 rincian as (select u,f,nullif(input->>u,'')::numeric n from satuan)
 select jsonb_build_object('total',sum(ck.jumlah_dasar(item,n,u)),'details',jsonb_agg(jsonb_build_object('unit',u,'amount',n) order by f desc,u)) from rincian
$$;
create function ck.format_modal(item jsonb,harga numeric) returns text language sql immutable set search_path='' as $$
 select string_agg(ck.rupiah(harga*value::numeric)||'/'||key,' · ' order by value::numeric,key)
 from jsonb_each_text(item->'conversions'||jsonb_build_object(item->>'base',1))
$$;
create function ck.sisa_po(pesanan json,keadaan text,faktur jsonb,isian jsonb) returns jsonb language plpgsql immutable set search_path='' as $$
declare baris jsonb:='[]'; p record; dipesan numeric; lalu numeric; masuk numeric; sisa numeric;
  ada boolean; simpan boolean:=false; lengkap boolean:=true; lebih boolean:=false; status text:=keadaan; terakhir jsonb;
begin
 select coalesce(jsonb_object_agg(e->>'id',e order by n),'{}') into terakhir from jsonb_array_elements(faktur) with ordinality a(e,n);
 select exists(select from jsonb_each(terakhir) where value->>'state'='Final') into ada;
 for p in select * from json_each_text(pesanan) loop
   dipesan:=p.value::numeric;
   select coalesce(sum((value->'amounts'->>p.key)::numeric),0) into lalu from jsonb_each(terakhir) where value->>'state'='Final';
   masuk:=coalesce((isian->>p.key)::numeric,0); sisa:=dipesan-lalu-masuk;
   lengkap:=lengkap and dipesan=lalu; lebih:=lebih or sisa<0; simpan:=simpan or masuk>0;
   baris:=baris||jsonb_build_object('id',p.key,'ordered',dipesan,'received',lalu,'current',masuk,'remaining',greatest(0,sisa),
    'error',case when sisa<0 then 'Diterima melebihi sisa.' end);
 end loop;
 if keadaan='Final' then status:=case when not ada then 'Menunggu' when lengkap then 'Diterima' else 'Diproses' end; end if;
 return jsonb_build_object('status',status,'canSave',keadaan='Final' and simpan and not lebih,'lines',baris);
end $$;

create function ck.status_min(saldo numeric,min_stok numeric) returns text language sql immutable set search_path='' as $$
 select case when saldo<min_stok then 'Di bawah Min' else 'Normal' end
$$;
create function ck.subtotal(qty numeric,harga numeric) returns numeric language sql immutable set search_path='' as $$
 select round(qty*harga)
$$;
