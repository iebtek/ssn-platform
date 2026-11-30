begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();
create function pg_temp.produksi_harapan(v jsonb) returns jsonb language plpgsql as $$
declare s text;
begin
  if v is null or v='null'::jsonb then return 'null'::jsonb; end if;
  if jsonb_typeof(v)='object' then
    return (select jsonb_object_agg(key,pg_temp.produksi_harapan(value)) from jsonb_each(v));
  end if;
  if jsonb_typeof(v)='boolean' then return v; end if;
  s:=v#>>'{}';
  return to_jsonb(case when strpos(s,'/')>0 then round(split_part(s,'/',1)::numeric(90,45)/split_part(s,'/',2)::numeric,12)
    else s::numeric end);
end $$;
create function pg_temp.produksi_fixture(c jsonb) returns text language plpgsql as $$
declare a jsonb:=c->'args'; f text:=c->>'fn'; r jsonb; m jsonb;
begin
  case f
    when 'sisaPackingRencana' then
      select to_jsonb(ck.sisa_produksi((a->>0)::numeric,(a->>1)::numeric,
        coalesce(sum((x->>'isi')::numeric*(x->>'jumlah')::numeric),0))) into r from jsonb_array_elements(a->2) x;
    when 'sisaBelumDikemas' then
      select to_jsonb(ck.sisa_produksi((a->>0)::numeric,1,coalesce(sum(x::numeric),0)))
        into r from jsonb_array_elements_text(a->1) x;
    when 'hitungPacking' then r:=ck.ukuran_packing_produksi(a->0,(a->>1)::numeric);
    when 'hitungWaste' then r:=ck.waste_produksi((a->>0)::numeric,(a->>1)::numeric,(a->>2)::numeric,(a->>3)::numeric,(a->>4)::numeric);
    when 'modalAktualLog' then
      select ck.modal_aktual_produksi(coalesce(jsonb_agg(jsonb_build_object(
        'berat_sebelum',coalesce((x->>'sebelum')::numeric,(x->>'takaran')::numeric*(a->>1)::numeric),
        'harga_modal_saat_simpan',x->'modal')),'[]'),(a->>2)::numeric,(a->>3)::numeric)
      into m from jsonb_array_elements(a->0) x;
      r:=jsonb_build_object('modalBahan',m->'bahan','tambahan',m->'tambahan','total',m->'batch','perDasar',m->'perSatuan');
  end case;
  return is(r,pg_temp.produksi_harapan(c->'expected'),c->>'name');
end $$;

-- Salinan mekanis subset fixture bersama Rencana dan Log.
select pg_temp.produksi_fixture(value) from jsonb_array_elements($fixture$[
{"name":"Sisa belum dikemas","source":"PRD 191","fn":"sisaPackingRencana","args":[4500,1,[{"isi":150,"jumlah":20}]],"expected":1500},
{"name":"Sisa negatif ditandai","source":"PRD 191","fn":"sisaPackingRencana","args":[4500,1,[{"isi":150,"jumlah":31}]],"expected":-150},
{"name":"Modal aktual Minyak Bawang dua batch","source":"PRD 165 dan 172","fn":"modalAktualLog","args":[[{"barang":"kulitAyam","takaran":3000,"modal":32,"menyusut":true,"sesudah":5100}],2,10,8700],"expected":{"modalBahan":"192000","tambahan":"19200","total":"211200","perDasar":"704/29"}},
{"name":"Hasil real nol tidak dibagi","source":"PRD 165 dan 6.1","fn":"modalAktualLog","args":[[{"barang":"kulitAyam","takaran":3000,"modal":32,"menyusut":true,"sesudah":5100}],2,10,0],"expected":{"modalBahan":"192000","tambahan":"19200","total":"211200","perDasar":null}},
{"name":"Berat sebelum dikoreksi menjadi 5900 g","source":"PRD 172","fn":"modalAktualLog","args":[[{"barang":"kulitAyam","takaran":3000,"modal":32,"menyusut":true,"sesudah":5100,"sebelum":5900}],2,0,8700],"expected":{"modalBahan":"188800","tambahan":"0","total":"188800","perDasar":"1888/87"}},
{"name":"Packing 20 botol, dua gagal, dan 50 g dibuang","source":"PRD 165, 171, 176","fn":"hitungPacking","args":[[{"barang":"minyak:botol150","isi":150,"jumlah":20,"gagal":2,"bahan":[{"barang":"botol150","takaran":1,"modal":2500},{"barang":"segel","takaran":1,"modal":300},{"barang":"label","takaran":1,"modal":200}]}],50],"expected":{"terpakai":"3050","gagal":"350"}},
{"name":"Belum ada packing","source":"PRD 167","fn":"hitungPacking","args":[[],0],"expected":{"terpakai":"0","gagal":"0"}},
{"name":"Sisa setelah dua packing","source":"PRD 167","fn":"sisaBelumDikemas","args":[8700,[3050,2250]],"expected":"3400"},
{"name":"Sisa negatif menunjukkan packing berlebih","source":"PRD 167","fn":"sisaBelumDikemas","args":[8700,[8700,150]],"expected":"-150"},
{"name":"Kekurangan 300 g dan gagal QC 350 g","source":"PRD 171","fn":"hitungWaste","args":[4500,2,8700,350,5],"expected":{"standar":"9000","kurang":"300","lebih":"0","total":"650","persen":"65/9","diAtas":true}},
{"name":"Hasil melebihi standar dan toleransi tepat 5%","source":"PRD 171","fn":"hitungWaste","args":[4500,2,9200,450,5],"expected":{"standar":"9000","kurang":"0","lebih":"200","total":"450","persen":"5","diAtas":false}},
{"name":"Standar krusial nol, persen tidak tersedia","source":"PRD 171 dan 6.1","fn":"hitungWaste","args":[0,2,200,50,5],"expected":{"standar":"0","kurang":"0","lebih":"200","total":"50","persen":null,"diAtas":false}},
{"name":"Bumbu Kencur lebih 875 g tanpa waste","source":"PRD skenario 29 · K4","fn":"hitungWaste","args":[25000,1,25875,0,5],"expected":{"standar":"25000","kurang":"0","lebih":"875","total":"0","persen":"0","diAtas":false}}
]$fixture$::jsonb);
select * from finish();
rollback;
