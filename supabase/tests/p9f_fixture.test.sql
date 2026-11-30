begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

-- Adapter untuk fixture TS. Data bersama berada pada blok di akhir berkas.
create function pg_temp.modal_view(r jsonb,satuan text) returns jsonb language sql as $$
  select (r-'pecahan'-'harga'-'tanpaHarga') || jsonb_build_object('perTampilan',ck.desimal_acuan(
    row((r#>>'{pecahan,n}')::numeric*(case when satuan in ('g','ml') then 100 else 1 end),
      (r#>>'{pecahan,d}')::numeric)::ck.pecahan_acuan))
$$;
create function pg_temp.fixture_bahan(b jsonb,s text) returns void language sql as $$
  insert into ck.bahan(id,nama,sku)
    select md5(s||(x->>'id'))::uuid,x->>'nama','P9F-'||md5(s||(x->>'id')) from jsonb_array_elements(b) x;
  insert into ck.stok_saldo(jenis_item,item_id,harga_modal)
    select 'bahan',md5(s||(x->>'id'))::uuid,(x->>'harga')::numeric from jsonb_array_elements(b) x;
$$;
create function pg_temp.fixture_versi(p jsonb,v jsonb,bs jsonb,s text) returns uuid language plpgsql as $$
declare target uuid; item jsonb; n integer; harga jsonb; x jsonb;
begin
  insert into ck.resep_versi(produk_id,nomor,status,hasil_standar,biaya_tambahan_pct)
  values(md5(s||(p->>'id'))::uuid,(v->>'nomor')::int,'Draf',(v->>'hasil')::numeric,(v->>'addCost')::numeric) returning id into target;
  for item,n in select value,ordinality from jsonb_array_elements(v->'baris') with ordinality loop
    insert into ck.resep_baris(versi_id,urutan,jenis_item,item_id,takaran)
    values(target,n,case when exists(select from jsonb_array_elements(bs) b where b->>'id'=item->>'id')
      then 'bahan'::ck.jenis_item else 'produk'::ck.jenis_item end,md5(s||(item->>'id'))::uuid,(item->>'takaran')::numeric);
  end loop;
  if v->>'status'='Diganti' then
    harga:=v#>'{hargaAktivasi,sumber}';
    select ck.total_modal_acuan(row(case when count(*)=count(a.harga) then coalesce(sum(a.subtotal),0) end,1),
      (v->>'addCost')::numeric,(v->>'hasil')::numeric)
      into x from (select harga->>(i->>'id') harga, (i->>'takaran')::numeric*(harga->>(i->>'id'))::numeric subtotal
      from jsonb_array_elements(v->'baris') i) a;
    update ck.resep_versi set status='Diganti',harga_beku=jsonb_build_object('resep',x),
      modal_standar_per_satuan=coalesce((x->>'perSatuan')::numeric,0),alasan_perubahan='Fixture',berlaku_dari=current_date,
      berlaku_sampai=current_date where id=target;
  elsif v->>'status'='Aktif' then
    update ck.resep_versi set status='Aktif',harga_beku='{}',modal_standar_per_satuan=0,
      alasan_perubahan='Fixture',berlaku_dari=current_date where id=target;
  end if;
  return target;
end $$;

create function pg_temp.jalankan(c jsonb) returns jsonb language plpgsql as $$
declare
  a jsonb:=c->'args'; f text:=c->>'fn'; s text:=c->>'name'; e jsonb:=c->'expected';
  u text; p jsonb; v jsonb; bs jsonb; r jsonb; x jsonb; target uuid; pack uuid; sat uuid; n integer; izin numeric;
begin
  if f='hitungModalAcuan' then
    select ck.total_modal_acuan(row(coalesce(sum(value::numeric),0),1),
      (a->>1)::numeric,(a->>2)::numeric) into r from jsonb_array_elements_text(a->0);
    return pg_temp.modal_view(r,a->>3);
  elsif f='subtotalModalAcuan' then
    izin:=(a->>0)::ck.jumlah;
    if izin<0 then raise exception 'Angka harus nol atau positif.'; end if;
    return to_jsonb(izin*(a->>1)::numeric);
  elsif f='hitungModalKemasanAcuan' then
    return to_jsonb(ck.modal_kemasan_acuan((a->>0)::numeric,jsonb_build_object('n',(a->>1)::numeric,'d',1),(a->>2)::numeric));
  elsif f in ('modalPackingAcuan','modalKemasanVersiAcuan') then
    bs:=case when f='modalPackingAcuan' then a->1 else a->4 end;
    p:=case when f='modalPackingAcuan' then a->0 else a->3 end;
    perform pg_temp.fixture_bahan(bs,s);
    insert into ck.satuan_kemasan(nama) values('unit-'||left(md5(s),8)) returning id into sat;
    insert into ck.acuan_packing(nama,satuan_kemasan_id) values('packing-'||md5(s),sat) returning id into pack;
    insert into ck.acuan_packing_bahan(acuan_packing_id,urutan,bahan_id,jumlah)
      select pack,ordinality,md5(s||(value->>'id'))::uuid,(value->>'takaran')::numeric
        from jsonb_array_elements(p->'baris') with ordinality;
    izin:=ck.modal_packing_acuan(pack);
    if f='modalPackingAcuan' then return to_jsonb(izin); end if;
    if a#>>'{0,status}'='Diganti' then izin:=(a#>'{0,hargaAktivasi,packing}'->>(a#>>'{1,id}'))::numeric; end if;
    return to_jsonb(ck.modal_kemasan_acuan((a#>>'{1,isi}')::numeric,jsonb_build_object('n',(a->>2)::numeric,'d',1),izin));
  end if;

  bs:=a->3;
  perform pg_temp.fixture_bahan(bs,s);
  for p in select distinct on (j->>'id') j
    from jsonb_array_elements(jsonb_build_array(a->0)||(a->2)) j order by j->>'id'
  loop
    insert into ck.produk(id,kode,nama,jenis_produk,satuan_hasil)
      values(md5(s||(p->>'id'))::uuid,'P9F-'||md5(s||(p->>'id')),p->>'nama',p->>'jenis',p->>'satuan');
    if p->>'id' is distinct from a#>>'{0,id}' then
      for v in select value from jsonb_array_elements(p->'versi') loop
        perform pg_temp.fixture_versi(p,v,bs,s);
      end loop;
    end if;
  end loop;
  target:=pg_temp.fixture_versi(a->0,a->1,bs,s);
  u:=coalesce(a#>>'{1,hargaAktivasi,satuan}',a#>>'{0,satuan}');
  return pg_temp.modal_view(ck.modal_resep_acuan(target),u);
exception when check_violation then
  if f='subtotalModalAcuan' then raise exception 'Jumlah dasar maksimal tiga desimal.'; end if;
  raise;
end $$;

create function pg_temp.cek(c jsonb) returns text language plpgsql as $$
declare e jsonb:=c->'expected'; judul text:=c->>'name'; f text:=c->>'fn';
begin
  if c ? 'error' then return throws_ok(format('select pg_temp.jalankan(%L::jsonb)',c),'P0001',c->>'error',judul); end if;
  if f='nilaiResepAcuan' then e:=e->'modal'; end if;
  if f='modalPackingAcuan' then e:=e->'total'; end if;
  if jsonb_typeof(e)='object' then
    select jsonb_object_agg(key,(value#>>'{}')::numeric) into e from jsonb_each(e);
  else e:=to_jsonb((e#>>'{}')::numeric); end if;
  return is(pg_temp.jalankan(c),e,judul);
end $$;

-- Data disalin secara mekanis dari packages/domain/fixtures/produksi-acuan.json.
select pg_temp.cek(value) from jsonb_array_elements($fixture$[
{"name":"Minyak Bawang, modal bahan hingga per 100 g","source":"PRD 165, 171","fn":"hitungModalAcuan","args":[[96000,72000,12000],10,4500,"g"],"expected":{"bahan":"180000","tambahan":"18000","batch":"198000","perSatuan":"44","perTampilan":"4400"}},
{"name":"Per 100 ml tetap tepat untuk pecahan berulang","source":"PRD 165, 171","fn":"hitungModalAcuan","args":[["1.1"],0,3,"ml"],"expected":{"bahan":"1.1","tambahan":"0","batch":"1.1","perSatuan":"0.366666666667","perTampilan":"36.666666666667"}},
{"name":"Hasil nol belum punya modal per satuan","source":"PRD 165, 171","fn":"hitungModalAcuan","args":[[100],0,0],"expected":{"bahan":"100","tambahan":"0","batch":"100","perSatuan":null,"perTampilan":null}},
{"name":"Resep kosong dengan hasil positif","source":"PRD 165, 171","fn":"hitungModalAcuan","args":[[],0,1],"expected":{"bahan":"0","tambahan":"0","batch":"0","perSatuan":"0","perTampilan":"0"}},
{"name":"Takaran tidak boleh lebih dari tiga desimal","source":"PRD 165, 6.3","fn":"subtotalModalAcuan","args":["0.0001",32],"error":"Jumlah dasar maksimal tiga desimal."},
{"name":"Takaran minus ditolak","source":"PRD 165, 6.3","fn":"subtotalModalAcuan","args":[-1,32],"error":"Angka harus nol atau positif."},
{"name":"Takaran tiga desimal menjaga harga tidak bulat","source":"PRD 165, 6.3","fn":"subtotalModalAcuan","args":["0.001","0.12345"],"expected":"0.00012345"},
{"name":"Draf Minyak Bawang memakai harga saat ini","source":"PRD 165, 171","fn":"nilaiResepAcuan","args":[{"id":"minyak-bawang","nama":"[Contoh] Minyak Bawang","jenis":"Produk","satuan":"g","versi":[{"nomor":2,"status":"Aktif","hasil":4500,"addCost":5,"toleransi":5,"baris":[{"id":"kulit-ayam","takaran":3000},{"id":"minyak","takaran":4000},{"id":"bawang-putih","takaran":600}],"kemasan":[{"id":"botol-150","isi":150}],"catatan":"Goreng kulit ayam sampai kering.","dari":"2026-11-20","hargaAktivasi":{"satuan":"g","sumber":{"kulit-ayam":32,"minyak":18,"bawang-putih":20},"packing":{"botol-150":"3000"}}},{"nomor":3,"status":"Draf","hasil":4500,"addCost":10,"toleransi":5,"baris":[{"id":"kulit-ayam","takaran":3000},{"id":"minyak","takaran":4000},{"id":"bawang-putih","takaran":600}],"kemasan":[{"id":"botol-150","isi":150}],"catatan":"Goreng kulit ayam sampai kering."}]},{"nomor":3,"status":"Draf","hasil":4500,"addCost":10,"toleransi":5,"baris":[{"id":"kulit-ayam","takaran":3000},{"id":"minyak","takaran":4000},{"id":"bawang-putih","takaran":600}],"kemasan":[{"id":"botol-150","isi":150}],"catatan":"Goreng kulit ayam sampai kering."},[],[{"id":"kulit-ayam","nama":"[Contoh] Kulit Ayam","harga":32},{"id":"minyak","nama":"[Contoh] Minyak Goreng","harga":18},{"id":"bawang-putih","nama":"[Contoh] Bawang Putih","harga":20},{"id":"botol-150","nama":"[Contoh] Botol 150 ml","harga":2500},{"id":"segel","nama":"[Contoh] Segel Botol","harga":300},{"id":"label","nama":"[Contoh] Label Roll 10×15","harga":200}]],"expected":{"modal":{"bahan":"180000","tambahan":"18000","batch":"198000","perSatuan":"44","perTampilan":"4400"},"subtotal":["96000","72000","12000"],"harga":{"kulit-ayam":32,"minyak":18,"bawang-putih":20},"tanpaHarga":[]}},
{"name":"Tiga tingkat resep tanpa membulatkan harga Adonan Wonton di tengah","source":"PRD 165, 174, 6.1","fn":"nilaiResepAcuan","args":[{"id":"wonton","nama":"[Contoh] Wonton","jenis":"Produk","satuan":"pcs","versi":[{"nomor":1,"status":"Aktif","hasil":1,"addCost":0,"toleransi":5,"baris":[{"id":"antara","takaran":15}],"kemasan":[{"id":"botol-150","isi":150}],"catatan":""}]},{"nomor":1,"status":"Aktif","hasil":1,"addCost":0,"toleransi":5,"baris":[{"id":"antara","takaran":15}],"kemasan":[{"id":"botol-150","isi":150}],"catatan":""},[{"id":"antara","nama":"[Contoh] Adonan Sumber","jenis":"Sub Produk","satuan":"g","versi":[{"nomor":1,"status":"Aktif","hasil":1,"addCost":0,"toleransi":5,"baris":[{"id":"adonan","takaran":2}],"kemasan":[],"catatan":""}]},{"id":"adonan","nama":"[Contoh] Adonan Wonton","jenis":"Sub Produk","satuan":"g","versi":[{"nomor":1,"status":"Aktif","hasil":3,"addCost":0,"toleransi":5,"baris":[{"id":"tapioka","takaran":1}],"kemasan":[],"catatan":""}]}],[{"id":"tapioka","nama":"[Contoh] Tepung Tapioka","harga":"0.1"}]],"expected":{"modal":{"bahan":"1","tambahan":"0","batch":"1","perSatuan":"1","perTampilan":"1"},"subtotal":["1"],"harga":{"antara":"0.066666666667"},"tanpaHarga":[]}},
{"name":"Empat tingkat resep ditolak","source":"PRD 174, 6.1","fn":"nilaiResepAcuan","args":[{"id":"luar","nama":"[Contoh] Resep keempat","jenis":"Sub Produk","satuan":"g","versi":[{"nomor":1,"status":"Aktif","hasil":1,"addCost":0,"toleransi":5,"baris":[{"id":"wonton","takaran":1}],"kemasan":[],"catatan":""}]},{"nomor":1,"status":"Aktif","hasil":1,"addCost":0,"toleransi":5,"baris":[{"id":"wonton","takaran":1}],"kemasan":[],"catatan":""},[{"id":"wonton","nama":"[Contoh] Wonton","jenis":"Produk","satuan":"pcs","versi":[{"nomor":1,"status":"Aktif","hasil":1,"addCost":0,"toleransi":5,"baris":[{"id":"antara","takaran":15}],"kemasan":[{"id":"botol-150","isi":150}],"catatan":""}]},{"id":"antara","nama":"[Contoh] Adonan Sumber","jenis":"Sub Produk","satuan":"g","versi":[{"nomor":1,"status":"Aktif","hasil":1,"addCost":0,"toleransi":5,"baris":[{"id":"adonan","takaran":2}],"kemasan":[],"catatan":""}]},{"id":"adonan","nama":"[Contoh] Adonan Wonton","jenis":"Sub Produk","satuan":"g","versi":[{"nomor":1,"status":"Aktif","hasil":3,"addCost":0,"toleransi":5,"baris":[{"id":"tapioka","takaran":1}],"kemasan":[],"catatan":""}]}],[{"id":"tapioka","nama":"[Contoh] Tepung Tapioka","harga":"0.1"}]],"error":"Resep maksimal 3 tingkat."},
{"name":"Resep yang saling menunjuk ditolak","source":"PRD 174, 6.1","fn":"nilaiResepAcuan","args":[{"id":"wonton","nama":"[Contoh] Wonton","jenis":"Produk","satuan":"pcs","versi":[{"nomor":1,"status":"Aktif","hasil":1,"addCost":0,"toleransi":5,"baris":[{"id":"antara","takaran":15}],"kemasan":[{"id":"botol-150","isi":150}],"catatan":""}]},{"nomor":1,"status":"Aktif","hasil":1,"addCost":0,"toleransi":5,"baris":[{"id":"antara","takaran":15}],"kemasan":[{"id":"botol-150","isi":150}],"catatan":""},[{"id":"antara","nama":"[Contoh] Adonan Sumber","jenis":"Sub Produk","satuan":"g","versi":[{"nomor":1,"status":"Aktif","hasil":1,"addCost":0,"toleransi":5,"baris":[{"id":"wonton","takaran":1}],"kemasan":[],"catatan":""}]}],[]],"error":"Resep berputar. Periksa pilihan sumber."},
{"name":"Produk sumber tanpa versi aktif ditolak","source":"PRD 174, 6.1","fn":"nilaiResepAcuan","args":[{"id":"wonton","nama":"[Contoh] Wonton","jenis":"Produk","satuan":"pcs","versi":[{"nomor":1,"status":"Aktif","hasil":1,"addCost":0,"toleransi":5,"baris":[{"id":"antara","takaran":15}],"kemasan":[{"id":"botol-150","isi":150}],"catatan":""}]},{"nomor":1,"status":"Aktif","hasil":1,"addCost":0,"toleransi":5,"baris":[{"id":"antara","takaran":15}],"kemasan":[{"id":"botol-150","isi":150}],"catatan":""},[{"id":"antara","nama":"[Contoh] Adonan Sumber","jenis":"Sub Produk","satuan":"g","versi":[{"nomor":1,"status":"Draf","hasil":1,"addCost":0,"toleransi":5,"baris":[{"id":"adonan","takaran":2}],"kemasan":[],"catatan":""}]}],[]],"error":"[Contoh] Adonan Sumber belum memiliki resep Aktif."},
{"name":"ID sumber yang tak ditemukan ditolak","source":"PRD 174, 6.1","fn":"nilaiResepAcuan","args":[{"id":"wonton","nama":"[Contoh] Wonton","jenis":"Produk","satuan":"pcs","versi":[{"nomor":1,"status":"Aktif","hasil":1,"addCost":0,"toleransi":5,"baris":[{"id":"antara","takaran":15}],"kemasan":[{"id":"botol-150","isi":150}],"catatan":""}]},{"nomor":1,"status":"Aktif","hasil":1,"addCost":0,"toleransi":5,"baris":[{"id":"antara","takaran":15}],"kemasan":[{"id":"botol-150","isi":150}],"catatan":""},[],[]],"error":"Produk sumber belum memiliki resep Aktif."},
{"name":"Komposisi Botol 150 ml untuk satu kemasan","source":"PRD 170","fn":"modalPackingAcuan","args":[{"id":"botol-150","nama":"[Contoh] Botol 150 ml","baris":[{"id":"botol-150","takaran":1},{"id":"segel","takaran":1},{"id":"label","takaran":1}]},[{"id":"kulit-ayam","nama":"[Contoh] Kulit Ayam","harga":32},{"id":"minyak","nama":"[Contoh] Minyak Goreng","harga":18},{"id":"bawang-putih","nama":"[Contoh] Bawang Putih","harga":20},{"id":"botol-150","nama":"[Contoh] Botol 150 ml","harga":2500},{"id":"segel","nama":"[Contoh] Segel Botol","harga":300},{"id":"label","nama":"[Contoh] Label Roll 10×15","harga":200}]],"expected":{"total":"3000","subtotal":["2500","300","200"],"tanpaHarga":[]}},
{"name":"Harga bahan packing kosong tetap tidak diketahui","source":"PRD 170","fn":"modalPackingAcuan","args":[{"id":"botol-150","nama":"[Contoh] Botol 150 ml","baris":[{"id":"botol-150","takaran":1},{"id":"segel","takaran":1},{"id":"label","takaran":1}]},[{"id":"botol-150","nama":"[Contoh] Botol 150 ml","harga":2500},{"id":"label","nama":"[Contoh] Label Roll 10×15","harga":200},{"id":"segel","nama":"[Contoh] Segel Botol"}]],"expected":{"total":null,"subtotal":["2500",null,"200"],"tanpaHarga":["[Contoh] Segel Botol"]}},
{"name":"Packing kosong berbiaya nol","source":"PRD 170","fn":"modalPackingAcuan","args":[{"id":"botol-150","nama":"[Contoh] Botol 150 ml","baris":[]},[]],"expected":{"total":"0","subtotal":[],"tanpaHarga":[]}},
{"name":"Isi Botol 150 ml ditambah komposisi tanpa biaya tambahan packing","source":"PRD 165, 170","fn":"hitungModalKemasanAcuan","args":[150,44,3000],"expected":"9600"},
{"name":"Modal kemasan belum tersedia bila modal curah kosong","source":"PRD 165, 170","fn":"hitungModalKemasanAcuan","args":[150,null,3000],"expected":null},
{"name":"Versi Diganti memakai harga bahan lama","source":"PRD 165, 6.1","fn":"nilaiResepAcuan","args":[{"id":"minyak-bawang","nama":"[Contoh] Minyak Bawang","jenis":"Produk","satuan":"g","versi":[{"nomor":2,"status":"Aktif","hasil":4500,"addCost":5,"toleransi":5,"baris":[{"id":"kulit-ayam","takaran":3000},{"id":"minyak","takaran":4000},{"id":"bawang-putih","takaran":600}],"kemasan":[{"id":"botol-150","isi":150}],"catatan":"Goreng kulit ayam sampai kering.","dari":"2026-11-20","hargaAktivasi":{"satuan":"g","sumber":{"kulit-ayam":32,"minyak":18,"bawang-putih":20},"packing":{"botol-150":"3000"}}},{"nomor":3,"status":"Draf","hasil":4500,"addCost":10,"toleransi":5,"baris":[{"id":"kulit-ayam","takaran":3000},{"id":"minyak","takaran":4000},{"id":"bawang-putih","takaran":600}],"kemasan":[{"id":"botol-150","isi":150}],"catatan":"Goreng kulit ayam sampai kering."}]},{"nomor":2,"status":"Diganti","hasil":4500,"addCost":5,"toleransi":5,"baris":[{"id":"kulit-ayam","takaran":3000},{"id":"minyak","takaran":4000},{"id":"bawang-putih","takaran":600}],"kemasan":[{"id":"botol-150","isi":150}],"catatan":"Goreng kulit ayam sampai kering.","dari":"2026-11-20","hargaAktivasi":{"satuan":"g","sumber":{"kulit-ayam":32,"minyak":18,"bawang-putih":20},"packing":{"botol-150":"3000"}}},[],[{"id":"kulit-ayam","nama":"[Contoh] Kulit Ayam","harga":40},{"id":"minyak","nama":"[Contoh] Minyak Goreng","harga":18},{"id":"bawang-putih","nama":"[Contoh] Bawang Putih","harga":20},{"id":"botol-150","nama":"[Contoh] Botol 150 ml","harga":2500},{"id":"segel","nama":"[Contoh] Segel Botol","harga":600},{"id":"label","nama":"[Contoh] Label Roll 10×15","harga":200}]],"expected":{"modal":{"bahan":"180000","tambahan":"9000","batch":"189000","perSatuan":"42","perTampilan":"4200"},"subtotal":["96000","72000","12000"],"harga":{"kulit-ayam":32,"minyak":18,"bawang-putih":20},"tanpaHarga":[]}},
{"name":"Versi Aktif memakai harga bahan terkini","source":"PRD 165, 6.1","fn":"nilaiResepAcuan","args":[{"id":"minyak-bawang","nama":"[Contoh] Minyak Bawang","jenis":"Produk","satuan":"g","versi":[{"nomor":2,"status":"Aktif","hasil":4500,"addCost":5,"toleransi":5,"baris":[{"id":"kulit-ayam","takaran":3000},{"id":"minyak","takaran":4000},{"id":"bawang-putih","takaran":600}],"kemasan":[{"id":"botol-150","isi":150}],"catatan":"Goreng kulit ayam sampai kering.","dari":"2026-11-20","hargaAktivasi":{"satuan":"g","sumber":{"kulit-ayam":32,"minyak":18,"bawang-putih":20},"packing":{"botol-150":"3000"}}},{"nomor":3,"status":"Draf","hasil":4500,"addCost":10,"toleransi":5,"baris":[{"id":"kulit-ayam","takaran":3000},{"id":"minyak","takaran":4000},{"id":"bawang-putih","takaran":600}],"kemasan":[{"id":"botol-150","isi":150}],"catatan":"Goreng kulit ayam sampai kering."}]},{"nomor":2,"status":"Aktif","hasil":4500,"addCost":5,"toleransi":5,"baris":[{"id":"kulit-ayam","takaran":3000},{"id":"minyak","takaran":4000},{"id":"bawang-putih","takaran":600}],"kemasan":[{"id":"botol-150","isi":150}],"catatan":"Goreng kulit ayam sampai kering.","dari":"2026-11-20","hargaAktivasi":{"satuan":"g","sumber":{"kulit-ayam":32,"minyak":18,"bawang-putih":20},"packing":{"botol-150":"3000"}}},[],[{"id":"kulit-ayam","nama":"[Contoh] Kulit Ayam","harga":40},{"id":"minyak","nama":"[Contoh] Minyak Goreng","harga":18},{"id":"bawang-putih","nama":"[Contoh] Bawang Putih","harga":20},{"id":"botol-150","nama":"[Contoh] Botol 150 ml","harga":2500},{"id":"segel","nama":"[Contoh] Segel Botol","harga":600},{"id":"label","nama":"[Contoh] Label Roll 10×15","harga":200}]],"expected":{"modal":{"bahan":"204000","tambahan":"10200","batch":"214200","perSatuan":"47.6","perTampilan":"4760"},"subtotal":["120000","72000","12000"],"harga":{"kulit-ayam":40,"minyak":18,"bawang-putih":20},"tanpaHarga":[]}},
{"name":"Draf memakai harga bahan terkini","source":"PRD 165, 6.1","fn":"nilaiResepAcuan","args":[{"id":"minyak-bawang","nama":"[Contoh] Minyak Bawang","jenis":"Produk","satuan":"g","versi":[{"nomor":2,"status":"Aktif","hasil":4500,"addCost":5,"toleransi":5,"baris":[{"id":"kulit-ayam","takaran":3000},{"id":"minyak","takaran":4000},{"id":"bawang-putih","takaran":600}],"kemasan":[{"id":"botol-150","isi":150}],"catatan":"Goreng kulit ayam sampai kering.","dari":"2026-11-20","hargaAktivasi":{"satuan":"g","sumber":{"kulit-ayam":32,"minyak":18,"bawang-putih":20},"packing":{"botol-150":"3000"}}},{"nomor":3,"status":"Draf","hasil":4500,"addCost":10,"toleransi":5,"baris":[{"id":"kulit-ayam","takaran":3000},{"id":"minyak","takaran":4000},{"id":"bawang-putih","takaran":600}],"kemasan":[{"id":"botol-150","isi":150}],"catatan":"Goreng kulit ayam sampai kering."}]},{"nomor":3,"status":"Draf","hasil":4500,"addCost":10,"toleransi":5,"baris":[{"id":"kulit-ayam","takaran":3000},{"id":"minyak","takaran":4000},{"id":"bawang-putih","takaran":600}],"kemasan":[{"id":"botol-150","isi":150}],"catatan":"Goreng kulit ayam sampai kering."},[],[{"id":"kulit-ayam","nama":"[Contoh] Kulit Ayam","harga":40},{"id":"minyak","nama":"[Contoh] Minyak Goreng","harga":18},{"id":"bawang-putih","nama":"[Contoh] Bawang Putih","harga":20},{"id":"botol-150","nama":"[Contoh] Botol 150 ml","harga":2500},{"id":"segel","nama":"[Contoh] Segel Botol","harga":600},{"id":"label","nama":"[Contoh] Label Roll 10×15","harga":200}]],"expected":{"modal":{"bahan":"204000","tambahan":"20400","batch":"224400","perSatuan":"49.866666666667","perTampilan":"4986.666666666667"},"subtotal":["120000","72000","12000"],"harga":{"kulit-ayam":40,"minyak":18,"bawang-putih":20},"tanpaHarga":[]}},
{"name":"Versi Diganti tanpa snapshot tidak memakai harga sekarang","source":"PRD 165, 6.1","fn":"nilaiResepAcuan","args":[{"id":"minyak-bawang","nama":"[Contoh] Minyak Bawang","jenis":"Produk","satuan":"g","versi":[{"nomor":2,"status":"Aktif","hasil":4500,"addCost":5,"toleransi":5,"baris":[{"id":"kulit-ayam","takaran":3000},{"id":"minyak","takaran":4000},{"id":"bawang-putih","takaran":600}],"kemasan":[{"id":"botol-150","isi":150}],"catatan":"Goreng kulit ayam sampai kering.","dari":"2026-11-20","hargaAktivasi":{"satuan":"g","sumber":{"kulit-ayam":32,"minyak":18,"bawang-putih":20},"packing":{"botol-150":"3000"}}},{"nomor":3,"status":"Draf","hasil":4500,"addCost":10,"toleransi":5,"baris":[{"id":"kulit-ayam","takaran":3000},{"id":"minyak","takaran":4000},{"id":"bawang-putih","takaran":600}],"kemasan":[{"id":"botol-150","isi":150}],"catatan":"Goreng kulit ayam sampai kering."}]},{"nomor":2,"status":"Diganti","hasil":4500,"addCost":5,"toleransi":5,"baris":[{"id":"kulit-ayam","takaran":3000},{"id":"minyak","takaran":4000},{"id":"bawang-putih","takaran":600}],"kemasan":[{"id":"botol-150","isi":150}],"catatan":"Goreng kulit ayam sampai kering.","dari":"2026-11-20"},[],[{"id":"kulit-ayam","nama":"[Contoh] Kulit Ayam","harga":32},{"id":"minyak","nama":"[Contoh] Minyak Goreng","harga":18},{"id":"bawang-putih","nama":"[Contoh] Bawang Putih","harga":20},{"id":"botol-150","nama":"[Contoh] Botol 150 ml","harga":2500},{"id":"segel","nama":"[Contoh] Segel Botol","harga":300},{"id":"label","nama":"[Contoh] Label Roll 10×15","harga":200}]],"expected":{"modal":{"bahan":null,"tambahan":null,"batch":null,"perSatuan":null,"perTampilan":null},"subtotal":[null,null,null],"harga":{},"tanpaHarga":[]}},
{"name":"Modal varian Diganti tetap memakai snapshot","source":"PRD 170, 6.1","fn":"modalKemasanVersiAcuan","args":[{"nomor":2,"status":"Diganti","hasil":4500,"addCost":5,"toleransi":5,"baris":[{"id":"kulit-ayam","takaran":3000},{"id":"minyak","takaran":4000},{"id":"bawang-putih","takaran":600}],"kemasan":[{"id":"botol-150","isi":150}],"catatan":"Goreng kulit ayam sampai kering.","dari":"2026-11-20","hargaAktivasi":{"satuan":"g","sumber":{"kulit-ayam":32,"minyak":18,"bawang-putih":20},"packing":{"botol-150":"3000"}}},{"id":"botol-150","isi":150},42,{"id":"botol-150","nama":"[Contoh] Botol 150 ml","baris":[{"id":"botol-150","takaran":1},{"id":"segel","takaran":1},{"id":"label","takaran":1}]},[{"id":"kulit-ayam","nama":"[Contoh] Kulit Ayam","harga":40},{"id":"minyak","nama":"[Contoh] Minyak Goreng","harga":18},{"id":"bawang-putih","nama":"[Contoh] Bawang Putih","harga":20},{"id":"botol-150","nama":"[Contoh] Botol 150 ml","harga":2500},{"id":"segel","nama":"[Contoh] Segel Botol","harga":600},{"id":"label","nama":"[Contoh] Label Roll 10×15","harga":200}]],"expected":"9300"},
{"name":"Modal varian Aktif mengikuti harga packing sekarang","source":"PRD 170, 6.1","fn":"modalKemasanVersiAcuan","args":[{"nomor":2,"status":"Aktif","hasil":4500,"addCost":5,"toleransi":5,"baris":[{"id":"kulit-ayam","takaran":3000},{"id":"minyak","takaran":4000},{"id":"bawang-putih","takaran":600}],"kemasan":[{"id":"botol-150","isi":150}],"catatan":"Goreng kulit ayam sampai kering.","dari":"2026-11-20","hargaAktivasi":{"satuan":"g","sumber":{"kulit-ayam":32,"minyak":18,"bawang-putih":20},"packing":{"botol-150":"3000"}}},{"id":"botol-150","isi":150},"47.6",{"id":"botol-150","nama":"[Contoh] Botol 150 ml","baris":[{"id":"botol-150","takaran":1},{"id":"segel","takaran":1},{"id":"label","takaran":1}]},[{"id":"kulit-ayam","nama":"[Contoh] Kulit Ayam","harga":40},{"id":"minyak","nama":"[Contoh] Minyak Goreng","harga":18},{"id":"bawang-putih","nama":"[Contoh] Bawang Putih","harga":20},{"id":"botol-150","nama":"[Contoh] Botol 150 ml","harga":2500},{"id":"segel","nama":"[Contoh] Segel Botol","harga":600},{"id":"label","nama":"[Contoh] Label Roll 10×15","harga":200}]],"expected":"10440"},
{"name":"Draf mengikuti harga packing sekarang","source":"PRD 170, 6.1","fn":"modalKemasanVersiAcuan","args":[{"nomor":3,"status":"Draf","hasil":4500,"addCost":10,"toleransi":5,"baris":[{"id":"kulit-ayam","takaran":3000},{"id":"minyak","takaran":4000},{"id":"bawang-putih","takaran":600}],"kemasan":[{"id":"botol-150","isi":150}],"catatan":"Goreng kulit ayam sampai kering."},{"id":"botol-150","isi":150},"49.5",{"id":"botol-150","nama":"[Contoh] Botol 150 ml","baris":[{"id":"botol-150","takaran":1},{"id":"segel","takaran":1},{"id":"label","takaran":1}]},[{"id":"kulit-ayam","nama":"[Contoh] Kulit Ayam","harga":40},{"id":"minyak","nama":"[Contoh] Minyak Goreng","harga":18},{"id":"bawang-putih","nama":"[Contoh] Bawang Putih","harga":20},{"id":"botol-150","nama":"[Contoh] Botol 150 ml","harga":2500},{"id":"segel","nama":"[Contoh] Segel Botol","harga":600},{"id":"label","nama":"[Contoh] Label Roll 10×15","harga":200}]],"expected":"10725"}
]$fixture$::jsonb);
select * from finish();
rollback;
