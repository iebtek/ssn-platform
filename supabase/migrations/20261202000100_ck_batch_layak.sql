-- P12a: batas batch dan hasil layak per tahap. Riwayat buku stok yang sudah ada dipertahankan.
drop index ck.log_rencana_satu;
create index log_rencana_aktif on ck.log_produksi(rencana_baris_id) where status<>'Void';

alter table ck.rencana_baris
  add column batch_void integer not null default 0 check(batch_void between 0 and batch),
  add column alasan_void_sisa ck.teks;

alter table ck.log_produksi
  add column tidak_layak_masak ck.jumlah not null default 0 check(tidak_layak_masak between 0 and hasil_real),
  add column stok_terbuang_masak_id uuid unique references ck.stok_terbuang;

-- jumlah tetap total kemasan. Kolom baru juga menafsirkan baris lama tanpa menulis ulang mutasi stok.
alter table ck.log_packing
  add column layak_jual integer generated always as (jumlah-tidak_lolos) stored,
  add column tidak_layak integer generated always as (tidak_lolos) stored;

alter table ck.stok_terbuang_baris drop constraint stok_terbuang_baris_alasan_check;
alter table ck.stok_terbuang_baris add constraint stok_terbuang_baris_alasan_check
  check(alasan in ('Kedaluwarsa','Rusak','Gagal QC','Tidak layak','Lainnya'));
update ck.stok_terbuang_baris set alasan='Tidak layak' where alasan='Gagal QC';

create table ck.log_foto_masak (
  log_id uuid not null references ck.log_produksi,
  urutan integer not null check(urutan between 1 and 3),
  jalur_storage text not null unique,
  primary key(log_id,urutan)
);
alter table ck.log_foto_masak enable row level security;
revoke all on ck.log_foto_masak from public,anon,authenticated;
create or replace function public.foto_qc_terpakai(jalur text) returns boolean
language sql stable security definer set search_path='' as $$
  select public.boleh_buka_ck() and (exists(select from ck.log_foto_qc where jalur_storage=jalur)
    or exists(select from ck.log_foto_masak where jalur_storage=jalur))
$$;

create function ck.progres_batch_rencana(target uuid, kecuali uuid default null)
returns table(dimasak bigint, selesai bigint) language sql stable set search_path='' as $$
  select coalesce(sum(batch),0), coalesce(sum(batch) filter(where status='Selesai'),0)
  from ck.log_produksi where rencana_baris_id=target and status<>'Void' and id is distinct from kecuali
$$;
revoke all on function ck.progres_batch_rencana(uuid,uuid) from public,anon,authenticated;

create or replace function ck.status_rencana_produksi(target uuid) returns void
language plpgsql set search_path='' as $$
declare lama text; baru text;
begin
  if target is null then return; end if;
  select status into lama from ck.rencana_produksi where id=target;
  if lama in ('Void','Draf') then return; end if;
  select case when count(*)=0 then 'Void'
    when bool_and(p.selesai+b.batch_void>=b.batch and p.dimasak=p.selesai) then 'Selesai' else 'Aktif' end
  into baru from ck.rencana_baris b cross join lateral ck.progres_batch_rencana(b.id) p
  where b.rencana_id=target and b.alasan_void is null;
  if baru is distinct from lama then
    update ck.rencana_produksi set status=baru where id=target;
    perform ck.status_acuan('RP',target,baru);
  end if;
end $$;

create or replace function public.ck_simpan_rencana(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare h ck.rencana_produksi; bar ck.rencana_baris; resep ck.resep_versi; prod ck.produk;
  target uuid:=(data->>'id')::uuid; tgl date:=(data->>'tanggal')::date;
  status_baru text:=case when coalesce((data->>'draf')::boolean,false) then 'Draf' else 'Aktif' end;
  r jsonb; p jsonb; varian uuid; isi numeric; jumlah numeric; dipakai numeric; batch_baru numeric;
  baris_id uuid; pic_baru text; dilihat uuid[]:='{}';
begin
  perform ck.periksa_akses(); perform ck.kunci_acuan();
  if tgl is null or tgl < (now() at time zone 'Asia/Jakarta')::date
  then raise exception 'Tanggal produksi sebelum hari ini tidak boleh disimpan.'; end if;
  if jsonb_typeof(data->'baris') is distinct from 'array' or jsonb_array_length(data->'baris')=0
  then raise exception 'Pilih minimal satu produk.'; end if;
  if target is not null then
    select * into h from ck.rencana_produksi where id=target;
    if not found then raise exception 'Rencana tidak ditemukan.'; end if;
    if h.tanggal<>tgl then raise exception 'Tanggal Rencana tidak dapat diubah.'; end if;
  else
    select * into h from ck.rencana_produksi where tanggal=tgl;
    if found then raise exception 'Rencana pada tanggal ini sudah ada.'; end if;
  end if;
  if h.status in ('Void','Selesai') or (h.status='Aktif' and status_baru='Draf')
  then raise exception 'Rencana terkunci.'; end if;
  if h.id is null then
    insert into ck.rencana_produksi(nomor,tanggal,status,catatan)
    values(ck.nomor('RP',tgl),tgl,status_baru,data->>'catatan') returning id into target;
    perform ck.status_acuan('RP',target,status_baru);
  else
    update ck.rencana_produksi set status=status_baru,catatan=data->>'catatan' where id=target;
    if h.status<>status_baru then perform ck.status_acuan('RP',target,status_baru); end if;
  end if;

  for r in select value from jsonb_array_elements(data->'baris') loop
    select * into prod from ck.produk where id=(r->>'produk_id')::uuid;
    if not found then raise exception 'Produk Rencana tidak ditemukan.'; end if;
    if prod.id=any(dilihat) then raise exception 'Produk Rencana kembar.'; end if;
    dilihat:=array_append(dilihat,prod.id);
    select * into bar from ck.rencana_baris where rencana_id=target and produk_id=prod.id;
    if bar.alasan_void is not null then raise exception 'Baris Rencana sudah Void.'; end if;
    if coalesce(bar.batch_void,0)>0 or exists(select from ck.log_produksi l where l.rencana_baris_id=bar.id and l.status<>'Void') then
      if (r-'produk_id')='{}'::jsonb then continue; end if;
      raise exception 'Rencana terkunci oleh Log tersimpan.';
    end if;
    select * into resep from ck.resep_versi where produk_id=prod.id and status='Aktif';
    if resep.id is null or prod.status<>'aktif' or prod.dihapus_pada is not null or prod.jenis_produk not in ('Produk','Sub Produk')
    then raise exception '% belum bisa dipilih. Gunakan Produk atau Sub Produk dengan versi Aktif.',prod.nama; end if;
    batch_baru:=(r->>'batch')::numeric; pic_baru:=btrim(r->>'pic');
    if batch_baru is null or batch_baru<1 or batch_baru<>trunc(batch_baru) or batch_baru>2147483647
    then raise exception 'Batch minimal 1 dan harus bilangan bulat untuk %.',prod.nama; end if;
    if status_baru='Aktif' and coalesce(pic_baru,'')='' then raise exception 'Isi PIC untuk setiap produk yang akan dimasak.'; end if;
    if length(pic_baru)>40 then raise exception 'PIC maksimal 40 karakter.'; end if;
    insert into ck.rencana_baris(rencana_id,produk_id,versi_id,batch,pic,prioritas)
    values(target,prod.id,resep.id,batch_baru,nullif(pic_baru,''),r->>'prioritas')
    on conflict(rencana_id,produk_id) do update set versi_id=excluded.versi_id,batch=excluded.batch,pic=excluded.pic,
      prioritas=excluded.prioritas returning id into baris_id;
    delete from ck.rencana_packing where rencana_baris_id=baris_id;
    dipakai:=0;
    for p in select value from jsonb_array_elements(coalesce(r->'packing','[]')) loop
      if prod.jenis_produk='Sub Produk' then raise exception 'Sub Produk tidak punya kemasan jual.'; end if;
      varian:=(p->>'varian_id')::uuid; jumlah:=coalesce((p->>'jumlah')::numeric,0);
      select k.isi into isi from ck.resep_kemasan k join ck.produk v on v.id=k.varian_id
        where k.versi_id=resep.id and k.varian_id=varian and v.status='aktif' and v.dihapus_pada is null;
      if not found or jumlah<0 or jumlah<>trunc(jumlah) or jumlah>2147483647
      then raise exception 'Jumlah kemasan harus berupa bilangan bulat yang valid.'; end if;
      dipakai:=dipakai+isi*jumlah;
      insert into ck.rencana_packing values(baris_id,varian,jumlah);
    end loop;
    if ck.sisa_produksi(resep.hasil_standar,batch_baru,dipakai)<0
    then raise exception 'Total isi kemasan % melebihi hasil standar.',prod.nama; end if;
  end loop;
  if exists(select from ck.rencana_baris b join ck.log_produksi l on l.rencana_baris_id=b.id
    where b.rencana_id=target and not(b.produk_id=any(dilihat)) and l.status<>'Void')
  then raise exception 'Rencana terkunci oleh Log tersimpan.'; end if;
  delete from ck.rencana_baris b where b.rencana_id=target and not(b.produk_id=any(dilihat))
    and b.alasan_void is null and b.batch_void=0 and not exists(select from ck.log_produksi where rencana_baris_id=b.id);
  if exists(select from ck.rencana_baris b where b.rencana_id=target and not(b.produk_id=any(dilihat)) and b.alasan_void is null)
  then raise exception 'Baris Rencana memiliki riwayat Log. Gunakan Void.'; end if;
  return jsonb_build_object('id',target,'status',status_baru);
end $$;

create or replace function public.ck_void_rencana(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare target uuid:=(data->>'id')::uuid; alasan text:=btrim(data->>'alasan_void'); baris record; jumlah integer:=0;
begin
  perform ck.periksa_akses(); perform ck.kunci_acuan();
  if coalesce(alasan,'')='' then raise exception 'ALASAN_VOID_WAJIB'; end if;
  if not exists(select from ck.rencana_produksi where id=target and status in ('Aktif','Draf')) then raise exception 'Rencana terkunci.'; end if;
  if data ? 'baris' and exists(select from jsonb_array_elements_text(data->'baris') x(value)
    where not exists(select from ck.rencana_baris b where b.id=x.value::uuid and b.rencana_id=target and b.alasan_void is null))
  then raise exception 'Baris Rencana tidak ditemukan.'; end if;
  for baris in select b.id,b.batch,b.batch_void,p.dimasak from ck.rencana_baris b
    cross join lateral ck.progres_batch_rencana(b.id) p
    where b.rencana_id=target and b.alasan_void is null
      and (not (data ? 'baris') or data->'baris' ? b.id::text)
  loop
    if baris.dimasak+baris.batch_void>=baris.batch then
      if data ? 'baris' then raise exception 'Rencana terkunci oleh Log tersimpan.'; end if;
      continue;
    end if;
    update ck.rencana_baris set
      alasan_void=case when baris.dimasak=0 then alasan end,
      alasan_void_sisa=case when baris.dimasak>0 then alasan end,
      batch_void=baris.batch-baris.dimasak,void_oleh=auth.uid(),void_pada=now() where id=baris.id;
    perform ck.status_acuan('RP_BARIS',baris.id,'Void',alasan);
    jumlah:=jumlah+1;
  end loop;
  if jumlah=0 then raise exception 'Tidak ada baris Rencana yang bisa di-Void.'; end if;
  if not exists(select from ck.rencana_baris where rencana_id=target and alasan_void is null) then
    update ck.rencana_produksi set status='Void' where id=target;
    perform ck.status_acuan('RP',target,'Void',alasan);
  else perform ck.status_rencana_produksi(target); end if;
  return jsonb_build_object('id',target,'jumlah_void',jumlah);
end $$;

create or replace function ck.qc_dokumen_produksi(log uuid,tahap uuid,tgl date,catatan text,buang jsonb) returns uuid
language plpgsql set search_path='' as $$
declare dok ck.stok_terbuang; koreksi text:=case when tahap is null then 'Koreksi masak' else 'Koreksi packing' end;
begin
  select * into dok from ck.stok_terbuang where id=(select l.stok_terbuang_masak_id from ck.log_produksi l where l.id=log and tahap is null)
     or packing_kejadian_id=tahap;
  if buang='[]' then
    if dok.status='Tersimpan' then
      update ck.stok_terbuang set status='Void',void_oleh=auth.uid(),void_pada=now(),alasan_void=koreksi,
        diubah_oleh=auth.uid(),diubah_pada=now() where id=dok.id;
      perform ck.status_acuan('ST',dok.id,'Void',koreksi);
    end if;
    return dok.id;
  end if;
  if dok.id is null then
    insert into ck.stok_terbuang(nomor,tanggal,status,otomatis_qc,log_rujukan_id,packing_kejadian_id,catatan,dibuat_oleh)
    values(ck.nomor('ST',tgl),tgl,'Tersimpan',true,log,tahap,catatan,auth.uid()) returning id into dok.id;
  else
    update ck.stok_terbuang set status='Tersimpan',catatan=qc_dokumen_produksi.catatan,void_oleh=null,void_pada=null,
      alasan_void=null,diubah_oleh=auth.uid(),diubah_pada=now() where id=dok.id;
    delete from ck.stok_terbuang_baris where terbuang_id=dok.id;
  end if;
  insert into ck.stok_terbuang_baris(terbuang_id,urutan,jenis_item,item_id,satuan,konversi,qty,qty_dasar,alasan)
  select dok.id,ordinality,'produk',(x->>'id')::uuid,ck.unit_barang('produk',(x->>'id')::uuid)->>'base',
    1,(x->>'qty')::numeric,(x->>'qty')::numeric,'Tidak layak' from jsonb_array_elements(buang) with ordinality j(x,ordinality);
  if dok.status is distinct from 'Tersimpan' then perform ck.status_acuan('ST',dok.id,'Tersimpan','Tidak layak'); end if;
  return dok.id;
end $$;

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

create or replace function ck.mutasi_produksi(log uuid,tahap uuid,j ck.jenis_item,barang uuid,jenis_baru text,dok uuid,tgl date,
  delta ck.jumlah,modal numeric,nomor_koreksi text, penolakan numeric) returns jsonb
language plpgsql set search_path='' as $$
declare lama ck.log_mutasi; awalan text; kode_baru text:='LP-'||gen_random_uuid(); event jsonb;
  sebelum numeric; sesudah numeric; nilai jsonb;
begin
  select * into lama from ck.log_mutasi m where m.log_id=log and m.tahap_id=tahap
    and m.jenis_item=j and m.item_id=barang and m.jenis=jenis_baru;
  if lama.kode is null and (delta=0 or tgl<(select mulai from ck.aturan_stok_produksi))
  then return '[]'; end if;
  if lama.kode is not null and (delta,modal) is not distinct from (lama.perubahan,lama.harga)
    and coalesce(penolakan,0)=coalesce((select (kejadian->>'tidak_layak')::numeric from ck.peristiwa
      where jenis_item=j and item_id=barang and (kejadian->>'id'=lama.kode or kejadian->>'target'=lama.kode)
      order by urut desc limit 1),0)
  then return '[]'; end if;
  awalan:=case when lama.kode is null then jenis_baru else 'production-adjust' end;
  select saldo into strict sebelum from ck.stok_saldo where jenis_item=j and item_id=barang;
  event:=jsonb_build_object('kind',awalan,'id',kode_baru,'date',tgl,'change',delta,'harga',modal,'target',lama.kode);
  if penolakan is not null then event:=event||jsonb_build_object('tidak_layak',penolakan); end if;
  if nomor_koreksi is not null then
    event:=event||jsonb_build_object('nomor_log_koreksi',nomor_koreksi);
  end if;
  nilai:=ck.catat_pergerakan(j,barang,dok,event,auth.uid());
  insert into ck.log_mutasi(log_id,tahap_id,jenis_item,item_id,jenis,dokumen_id,tanggal,kode,perubahan,harga)
  values(log,tahap,j,barang,jenis_baru,dok,tgl,kode_baru,delta,modal)
  on conflict(log_id,tahap_id,jenis_item,item_id,jenis) do update set perubahan=excluded.perubahan,harga=excluded.harga;
  sesudah:=(nilai->>'balance')::numeric;
  if sesudah<0 and sesudah<sebelum then
    return jsonb_build_array(jsonb_build_object('item_id',barang,'barang',ck.unit_barang(j,barang)->>'name',
      'tanggal',tgl,'saldo_sebelum',sebelum,'saldo_sesudah',sesudah));
  end if;
  return '[]';
end $$;
revoke all on function ck.mutasi_produksi(uuid,uuid,ck.jenis_item,uuid,text,uuid,date,ck.jumlah,numeric,text,numeric) from public,anon,authenticated;

create or replace function ck.mutasi_produksi(log uuid,tahap uuid,j ck.jenis_item,barang uuid,jenis_baru text,dok uuid,tgl date,
  delta ck.jumlah,modal numeric,nomor_koreksi text) returns jsonb language sql set search_path='' as $$
  select ck.mutasi_produksi(log,tahap,j,barang,jenis_baru,dok,tgl,delta,modal,nomor_koreksi,null)
$$;

create or replace function public.ck_simpan_log_masak(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare target uuid:=(data->>'id')::uuid; rencana uuid:=(data->>'rencana_baris_id')::uuid; prod ck.produk;
  l ck.log_produksi; r ck.rencana_baris; v ck.resep_versi; s record; sebelumnya ck.log_bahan;
  tgl date:=(data->>'tanggal')::date; batch_baru numeric:=(data->>'batch')::numeric;
  hasil ck.jumlah:=(data->>'hasil_real')::numeric; sampingan ck.jumlah; cat text; pic text;
  bahan jsonb:='[]'; daftar jsonb; harga numeric; takaran ck.jumlah; berat ck.jumlah; bersih ck.jumlah;
  input jsonb; modal numeric; penolakan ck.jumlah; batch_tersedia bigint;
  foto jsonb; gambar text; dok_qc uuid; ukuran record; waste_baru jsonb; peringatan jsonb:='[]';
begin
  perform ck.periksa_akses(); perform ck.kunci_acuan();
  if target is not null then
    select * into l from ck.log_produksi where id=target;
    if not found or l.status not in ('Dimasak','Dipacking') then raise exception 'Log terkunci.'; end if;
    if tgl is distinct from l.tanggal and tgl is not null then raise exception 'Tanggal masak tersimpan tidak dapat diubah.'; end if;
    if (rencana is not null and rencana is distinct from l.rencana_baris_id) or
      (data ? 'produk_id' and (data->>'produk_id')::uuid is distinct from l.produk_id)
    then raise exception 'Produk dan Rencana Log tersimpan tidak dapat diubah.'; end if;
    tgl:=l.tanggal; rencana:=l.rencana_baris_id;
    select * into v from ck.resep_versi where id=l.versi_id;
  elsif rencana is not null then
    select b.* into r from ck.rencana_baris b join ck.rencana_produksi h on h.id=b.rencana_id
      where b.id=rencana and b.alasan_void is null and h.status='Aktif';
    if not found then raise exception 'Pilih baris Rencana aktif.'; end if;
    select * into v from ck.resep_versi where id=r.versi_id;
  else
    select * into v from ck.resep_versi where produk_id=(data->>'produk_id')::uuid and status='Aktif';
  end if;
  select * into prod from ck.produk where id=v.produk_id and jenis_produk in ('Produk','Sub Produk') and dihapus_pada is null;
  if not found or (target is null and prod.status<>'aktif') then raise exception 'Pilih produk dengan resep Aktif.'; end if;
  hasil:=coalesce(hasil,l.hasil_real);
  if rencana is not null then
    select b.batch-b.batch_void-p.dimasak into batch_tersedia
    from ck.rencana_baris b cross join lateral ck.progres_batch_rencana(b.id,target) p where b.id=rencana;
    if batch_tersedia<=0 or coalesce(batch_baru,l.batch,batch_tersedia)>batch_tersedia then raise exception 'Batch masak melebihi sisa batch Rencana.'; end if;
  end if;
  batch_baru:=coalesce(batch_baru,l.batch,batch_tersedia);
  penolakan:=coalesce((data->>'tidak_layak_masak')::numeric,l.tidak_layak_masak,0);
  sampingan:=coalesce((data->>'hasil_sampingan_qty')::numeric,l.hasil_sampingan_qty,0);
  cat:=coalesce(data->>'catatan',l.catatan,''); pic:=coalesce(btrim(data->>'pic_masak'),l.pic_masak,r.pic);
  if tgl is null or batch_baru is null or batch_baru<1 or batch_baru<>trunc(batch_baru) or batch_baru>2147483647
    then raise exception 'Pilih tanggal dan isi batch minimal 1.'; end if;
  if hasil is null or hasil<0 or sampingan<0 or (sampingan>0 and v.hasil_sampingan_id is null)
    then raise exception 'Hasil masak atau hasil sampingan tidak valid.'; end if;
  if penolakan<0 or penolakan>hasil then raise exception 'Tidak layak tidak boleh melebihi hasil real.'; end if;
  if penolakan>0 and btrim(cat)='' then raise exception 'Isi Catatan bila ada hasil masak Tidak layak.'; end if;
  foto:=coalesce(data->'foto',(select jsonb_agg(jalur_storage order by urutan) from ck.log_foto_masak where log_id=target),'[]');
  if jsonb_typeof(foto)<>'array' or jsonb_array_length(foto)>3 then raise exception 'Maksimal 3 foto.'; end if;
  if penolakan>0 and jsonb_array_length(foto)=0 then raise exception 'Tambahkan minimal 1 foto bila ada hasil masak Tidak layak.'; end if;
  for gambar in select value from jsonb_array_elements_text(foto) loop
    if not exists(select from storage.objects where bucket_id='foto-qc' and name=gambar for share)
      or exists(select from ck.log_foto_qc where jalur_storage=gambar)
      or (not exists(select from ck.log_foto_masak where log_id=target and jalur_storage=gambar)
        and (split_part(gambar,'/',1) is distinct from auth.uid()::text
          or exists(select from ck.log_foto_masak where jalur_storage=gambar)))
    then raise exception 'Foto tidak tersedia untuk hasil masak ini.'; end if;
  end loop;
  if jsonb_typeof(coalesce(data->'bahan','[]'))<>'array' or exists(
    select from jsonb_array_elements(coalesce(data->'bahan','[]')) x
    where not exists(select from ck.resep_baris b where b.versi_id=v.id and b.urutan=(x->>'urutan')::int)
    or (select count(*) from jsonb_array_elements(data->'bahan') y where y->>'urutan'=x->>'urutan')>1)
  then raise exception 'Baris bahan Log tidak valid.'; end if;
  select * into ukuran from ck.ukuran_log(target);
  if ck.sisa_produksi(hasil-penolakan,1,ukuran.terpakai)<0 then raise exception 'Melebihi sisa belum dikemas Log ini.'; end if;
  waste_baru:=ck.waste_produksi(v.hasil_standar,batch_baru,hasil,penolakan+ukuran.gagal,v.toleransi_waste_pct);
  if (ck.waste_produksi(v.hasil_standar,batch_baru,hasil,0,v.toleransi_waste_pct)->>'diAtas')::boolean and btrim(cat)=''
  then raise exception 'Isi Catatan bila waste di atas toleransi.'; end if;

  select coalesce(jsonb_agg(jsonb_build_object('jenis',jenis_item,'id',item_id)),'[]') into daftar
    from ck.resep_baris where versi_id=v.id;
  daftar:=daftar||jsonb_build_array(jsonb_build_object('jenis','produk','id',prod.id));
  if v.hasil_sampingan_id is not null then
    daftar:=daftar||jsonb_build_array(jsonb_build_object('jenis','produk','id',v.hasil_sampingan_id)); end if;
  if not (coalesce(tgl<(select mulai from ck.aturan_stok_produksi),false) and target is null) then perform ck.kunci_stok_produksi(daftar); end if;
  for s in select * from ck.resep_baris where versi_id=v.id order by urutan loop
    select * into sebelumnya from ck.log_bahan where log_id=target and urutan=s.urutan;
    select value into input from jsonb_array_elements(data->'bahan') where (value->>'urutan')::int=s.urutan;
    takaran:=s.takaran*batch_baru;
    berat:=coalesce((input->>'berat_sebelum')::numeric,
      case when sebelumnya.berat_sebelum<>sebelumnya.takaran_resep then sebelumnya.berat_sebelum end,takaran);
    bersih:=case when s.menyusut then coalesce((input->>'berat_sesudah')::numeric,sebelumnya.berat_sesudah) end;
    if berat<0 or bersih<0 or bersih>berat then
      raise exception 'Berat setelah diproses tidak boleh melebihi berat sebelum diproses.';
    end if;
    harga:=coalesce(sebelumnya.harga_modal_saat_simpan,ck.modal_sumber_log(s.jenis_item,s.item_id));
    if harga is null then raise exception 'Harga belum lengkap %.',ck.unit_barang(s.jenis_item,s.item_id)->>'name'; end if;
    bahan:=bahan||jsonb_build_array(jsonb_build_object('urutan',s.urutan,'jenis_item',s.jenis_item,'item_id',s.item_id,
      'takaran_resep',takaran,'berat_sebelum',berat,'berat_sesudah',bersih,'harga_modal_saat_simpan',harga));
  end loop;
  modal:=(ck.modal_aktual_produksi(bahan,v.biaya_tambahan_pct,hasil-penolakan)->>'perSatuan')::numeric;
  if target is null then
    insert into ck.log_produksi(nomor,tanggal,rencana_baris_id,produk_id,versi_id,batch,pic_masak,hasil_real,
      hasil_sampingan_id,hasil_sampingan_qty,status,modal_aktual_per_satuan,waste,waste_pct,catatan,tidak_layak_masak)
    values(ck.nomor('LP',tgl),tgl,rencana,prod.id,v.id,batch_baru,pic,hasil,v.hasil_sampingan_id,sampingan,'Dimasak',modal,
      (waste_baru->>'total')::numeric,(waste_baru->>'persen')::numeric,cat,penolakan) returning id into target;
    perform ck.status_acuan('LP',target,'Dimasak');
  else
    update ck.log_produksi set batch=batch_baru,pic_masak=pic,hasil_real=hasil,hasil_sampingan_qty=sampingan,
      modal_aktual_per_satuan=modal,waste=(waste_baru->>'total')::numeric,waste_pct=(waste_baru->>'persen')::numeric,catatan=cat,tidak_layak_masak=penolakan
    where id=target;
  end if;
  insert into ck.log_bahan(log_id,urutan,jenis_item,item_id,takaran_resep,berat_sebelum,berat_sesudah,harga_modal_saat_simpan)
  select target,x.* from jsonb_to_recordset(bahan) x(urutan integer,jenis_item ck.jenis_item,item_id uuid,takaran_resep numeric,
    berat_sebelum numeric,berat_sesudah numeric,harga_modal_saat_simpan numeric)
  on conflict(log_id,urutan) do update set takaran_resep=excluded.takaran_resep,berat_sebelum=excluded.berat_sebelum,
    berat_sesudah=excluded.berat_sesudah;
  for s in select * from ck.log_bahan where log_id=target order by jenis_item,item_id loop
    peringatan:=peringatan||ck.mutasi_produksi(target,target,s.jenis_item,s.item_id,'production-out',target,tgl,
      -s.berat_sebelum,s.harga_modal_saat_simpan);
  end loop;
  peringatan:=peringatan||ck.mutasi_produksi(target,target,'produk',prod.id,'production-in',target,tgl,hasil,modal,null,penolakan);
  delete from ck.log_foto_masak where log_id=target;
  insert into ck.log_foto_masak(log_id,urutan,jalur_storage)
    select target,ordinality,value from jsonb_array_elements_text(foto) with ordinality;
  if not coalesce(tgl<(select mulai from ck.aturan_stok_produksi),false) or l.stok_terbuang_masak_id is not null then
    dok_qc:=ck.qc_dokumen_produksi(target,null,tgl,cat,case when penolakan>0
      then jsonb_build_array(jsonb_build_object('id',prod.id,'qty',penolakan)) else '[]'::jsonb end);
    if dok_qc is not null then
      update ck.log_produksi set stok_terbuang_masak_id=dok_qc where id=target;
      peringatan:=peringatan||ck.mutasi_produksi(target,target,'produk',prod.id,'production-qc',dok_qc,tgl,-penolakan,modal);
    end if;
  end if;
  if v.hasil_sampingan_id is not null then
    peringatan:=peringatan||ck.mutasi_produksi(target,target,'produk',v.hasil_sampingan_id,'production-in',target,tgl,sampingan,0); end if;
  return jsonb_build_object('id',target,'modal_aktual_per_satuan',modal,'sisa_belum_dikemas',hasil-penolakan-ukuran.terpakai,
    'waste',waste_baru,'peringatan',peringatan);
end $$;

create or replace function public.ck_simpan_packing(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare log uuid:=(data->>'log_id')::uuid; tahap uuid:=(data->>'id')::uuid; l ck.log_produksi;
  lama ck.log_packing_kejadian; v ck.resep_versi; terjadi record; acuan record; snap_lama ck.log_packing;
  tgl date:=(data->>'tanggal')::date; dibuang ck.jumlah; cat text; foto jsonb; gambar text;
  jumlah_baru numeric; gagal_baru numeric; layak_baru numeric; ukuran jsonb; limbah jsonb:='[]'; isian jsonb:='[]'; baris jsonb:='[]';
  daftar jsonb; komponen jsonb; modal_curah numeric; modal_pack numeric; qc_dok uuid;
  pindah_tanggal boolean:=false; nomor_koreksi text; dok_lama uuid;
  varian uuid; delta record; mutasi jsonb:='[]'; lainnya record; sisa numeric; waste_baru jsonb; qc text; peringatan jsonb:='[]';
begin
  perform ck.periksa_akses(); perform ck.kunci_acuan();
  select * into l from ck.log_produksi where id=log and status in ('Dimasak','Dipacking');
  if not found then raise exception 'Log terkunci.'; end if;
  if (select jenis_produk from ck.produk where id=l.produk_id)='Sub Produk' then raise exception 'Sub Produk tidak punya kemasan jual.'; end if;
  select * into v from ck.resep_versi where id=l.versi_id;
  if tahap is not null then
    select * into lama from ck.log_packing_kejadian k where k.id=tahap and k.log_id=log;
    if not found then raise exception 'Kejadian packing tidak ditemukan.'; end if;
    tgl:=coalesce(tgl,lama.tanggal);
    pindah_tanggal:=tgl<>lama.tanggal;
    if pindah_tanggal then nomor_koreksi:=l.nomor; end if;
  end if;
  if tgl is null or tgl<l.tanggal then raise exception 'Tanggal packing tidak boleh sebelum tanggal masak.'; end if;
  dibuang:=coalesce((data->>'jumlah_terbuang')::numeric,lama.jumlah_terbuang,0);
  cat:=coalesce(data->>'catatan_qc',lama.catatan_qc,'');
  if dibuang<0 or jsonb_typeof(coalesce(data->'baris','[]'))<>'array' then raise exception 'Jumlah packing tidak valid.'; end if;

  daftar:=jsonb_build_array(jsonb_build_object('jenis','produk','id',l.produk_id));
  for terjadi in select r from jsonb_array_elements(coalesce(data->'baris','[]')) r loop
    varian:=(terjadi.r->>'varian_id')::uuid;
    if terjadi.r ? 'layak_jual' or terjadi.r ? 'tidak_layak' then
      layak_baru:=coalesce((terjadi.r->>'layak_jual')::numeric,0);
      gagal_baru:=coalesce((terjadi.r->>'tidak_layak')::numeric,0);
      if layak_baru<0 or layak_baru<>trunc(layak_baru) then raise exception 'Jumlah Layak jual harus bilangan bulat nonnegatif.'; end if;
      jumlah_baru:=layak_baru+gagal_baru;
    else
      jumlah_baru:=(terjadi.r->>'jumlah')::numeric;
      gagal_baru:=coalesce((terjadi.r->>'tidak_lolos')::numeric,0);
    end if;
    if jumlah_baru is null or jumlah_baru<0 or jumlah_baru<>trunc(jumlah_baru) or jumlah_baru>2147483647
      or gagal_baru<0 or gagal_baru<>trunc(gagal_baru) or gagal_baru>jumlah_baru
      then raise exception 'Jumlah packing harus bulat. Tidak lolos QC tidak boleh melebihi jumlah dipacking.'; end if;
    if jumlah_baru=0 then continue; end if;
    if exists(select from jsonb_array_elements(isian) r where r->>'varian_id'=varian::text) then raise exception 'Varian packing kembar.'; end if;
    select k.isi,k.acuan_packing_id into acuan from ck.resep_kemasan k where k.versi_id=l.versi_id and k.varian_id=varian;
    if not found then raise exception 'Varian tidak terdaftar pada versi resep Log.'; end if;
    select * into snap_lama from ck.log_packing p where p.kejadian_id=tahap and p.varian_id=varian;
    isian:=isian||jsonb_build_array(jsonb_build_object('varian_id',varian,'isi',acuan.isi,
      'acuan_packing_id',acuan.acuan_packing_id,'jumlah',jumlah_baru,'gagal',gagal_baru,
      'komposisi_snapshot',snap_lama.komposisi_snapshot,'modal_per_kemasan',snap_lama.modal_per_kemasan));
    daftar:=daftar||jsonb_build_array(jsonb_build_object('jenis','produk','id',varian))||
      coalesce((select jsonb_agg(jsonb_build_object('jenis','bahan','id',b.bahan_id))
        from ck.acuan_packing_bahan b where b.acuan_packing_id=acuan.acuan_packing_id),'[]');
    if snap_lama.komposisi_snapshot is not null then
      daftar:=daftar||coalesce((select jsonb_agg(jsonb_build_object('jenis','bahan','id',x->>'id'))
        from jsonb_array_elements(snap_lama.komposisi_snapshot) x),'[]');
    end if;
  end loop;
  ukuran:=ck.ukuran_packing_produksi(isian,dibuang);
  if (ukuran->>'terpakai')::numeric=0 then raise exception 'Isi jumlah dipacking atau jumlah terbuang karena gagal QC.'; end if;
  select coalesce(sum((ck.ukuran_packing_produksi(coalesce(p.baris,'[]'),k.jumlah_terbuang)->>'terpakai')::numeric),0) terpakai,
    coalesce(sum((ck.ukuran_packing_produksi(coalesce(p.baris,'[]'),k.jumlah_terbuang)->>'gagal')::numeric),0) gagal
    into lainnya from ck.log_packing_kejadian k left join lateral (
      select jsonb_agg(jsonb_build_object('isi',b.isi,'jumlah',b.jumlah,'gagal',b.tidak_lolos)) baris
      from ck.log_packing b where b.kejadian_id=k.id
    ) p on true where k.log_id=log and k.id is distinct from tahap;
  sisa:=ck.sisa_produksi(l.hasil_real-l.tidak_layak_masak,1,lainnya.terpakai+(ukuran->>'terpakai')::numeric);
  if sisa<0 then raise exception 'Melebihi sisa belum dikemas Log ini.'; end if;
  waste_baru:=ck.waste_produksi(v.hasil_standar,l.batch,l.hasil_real,l.tidak_layak_masak+lainnya.gagal+(ukuran->>'gagal')::numeric,v.toleransi_waste_pct);
  if ((ukuran->>'gagal')::numeric>0 or coalesce((data->>'diisi_terbuang')::boolean,false) or (waste_baru->>'diAtas')::boolean)
    and btrim(cat)='' then
    raise exception 'Isi Catatan QC bila ada yang terbuang karena gagal QC, kemasan tidak lolos QC, atau waste di atas toleransi.';
  end if;
  foto:=coalesce(data->'foto',(select jsonb_agg(jalur_storage order by urutan) from ck.log_foto_qc where kejadian_id=tahap),'[]');
  if jsonb_typeof(foto)<>'array' or jsonb_array_length(foto)>3 then raise exception 'Maksimal 3 foto QC.'; end if;
  if ((ukuran->>'gagal')::numeric>0 or coalesce((data->>'diisi_terbuang')::boolean,false)) and jsonb_array_length(foto)=0
  then raise exception 'Tambahkan minimal 1 Foto QC bila ada yang terbuang karena gagal QC atau kemasan tidak lolos QC.'; end if;
  for gambar in select value from jsonb_array_elements_text(foto) loop
    if not exists(select from storage.objects where bucket_id='foto-qc' and name=gambar for share)
      or exists(select from ck.log_foto_masak where jalur_storage=gambar)
      or (not exists(select from ck.log_foto_qc f where f.kejadian_id=tahap and f.jalur_storage=gambar)
        and (split_part(gambar,'/',1) is distinct from auth.uid()::text or exists(select from ck.log_foto_qc where jalur_storage=gambar)))
    then raise exception 'Foto QC tidak tersedia untuk kejadian ini.'; end if;
  end loop;

  daftar:=daftar||coalesce((select jsonb_agg(jsonb_build_object('jenis',m.jenis_item,'id',m.item_id))
    from ck.log_mutasi m where m.log_id=log and m.tahap_id=tahap),'[]');
  perform ck.kunci_stok_produksi(daftar);
  if pindah_tanggal then
    -- Batalkan nilai lama memakai posisi asli agar Telat Input dihitung pada tanggal lama.
    for delta in select * from ck.log_mutasi m where m.log_id=log and m.tahap_id=tahap
      order by case when jenis='production-in' then 1 else 0 end,jenis_item,item_id,jenis
    loop
      perform ck.mutasi_produksi(log,tahap,delta.jenis_item,delta.item_id,delta.jenis,
        delta.dokumen_id,delta.tanggal,0,delta.harga,nomor_koreksi);
    end loop;
    delete from ck.log_mutasi m where m.log_id=log and m.tahap_id=tahap;
    dok_lama:=ck.qc_dokumen_produksi(log,tahap,lama.tanggal,cat,'[]');
    update ck.stok_terbuang set packing_kejadian_id=null where id=dok_lama;
  end if;
  modal_curah:=coalesce(lama.modal_belum_dikemas,l.modal_aktual_per_satuan,0);
  if tahap is null then
    insert into ck.log_packing_kejadian(log_id,tanggal,pic,jumlah_terbuang,catatan_qc,modal_belum_dikemas)
    values(log,tgl,btrim(data->>'pic'),dibuang,cat,modal_curah) returning id into tahap;
  else
    update ck.log_packing_kejadian set tanggal=tgl,pic=coalesce(btrim(data->>'pic'),pic),jumlah_terbuang=dibuang,catatan_qc=cat where id=tahap;
  end if;
  delete from ck.log_foto_qc where kejadian_id=tahap;
  insert into ck.log_foto_qc(kejadian_id,urutan,jalur_storage)
    select tahap,ordinality,value from jsonb_array_elements_text(foto) with ordinality;
  delete from ck.log_packing where kejadian_id=tahap;
  if dibuang>0 then limbah:=jsonb_build_array(jsonb_build_object('id',l.produk_id,'qty',dibuang)); end if;
  for terjadi in select * from jsonb_to_recordset(isian) r(varian_id uuid,isi numeric,acuan_packing_id uuid,
    jumlah integer,gagal integer,komposisi_snapshot jsonb,modal_per_kemasan numeric)
  loop
    komponen:=terjadi.komposisi_snapshot;
    if komponen is null then
      select jsonb_agg(jsonb_build_object('id',b.bahan_id,'takaran',b.jumlah,'modal',s.harga_modal) order by b.urutan)
      into komponen from ck.acuan_packing_bahan b left join ck.stok_saldo s on s.jenis_item='bahan' and s.item_id=b.bahan_id
      where b.acuan_packing_id=terjadi.acuan_packing_id;
    end if;
    if komponen is null or exists(select from jsonb_array_elements(komponen) x where x->>'modal' is null)
    then raise exception 'Harga modal bahan packing belum lengkap.'; end if;
    select coalesce(terjadi.modal_per_kemasan,terjadi.isi*modal_curah+sum((x->>'takaran')::numeric*(x->>'modal')::numeric))
      into modal_pack from jsonb_array_elements(komponen) x;
    insert into ck.log_packing(kejadian_id,varian_id,acuan_packing_id,isi,jumlah,tidak_lolos,komposisi_snapshot,modal_per_kemasan)
    values(tahap,terjadi.varian_id,terjadi.acuan_packing_id,terjadi.isi,terjadi.jumlah,terjadi.gagal,komponen,modal_pack);
    mutasi:=mutasi||jsonb_build_array(
      jsonb_build_object('j','produk','id',l.produk_id,'jenis','production-out','delta',-terjadi.isi*terjadi.jumlah,'modal',modal_curah),
      jsonb_build_object('j','produk','id',terjadi.varian_id,'jenis','production-in','delta',terjadi.jumlah,'modal',modal_pack));
    select mutasi||coalesce(jsonb_agg(jsonb_build_object('j','bahan','id',x->>'id','jenis','production-out',
      'delta',-(x->>'takaran')::numeric*terjadi.jumlah,'modal',(x->>'modal')::numeric)),'[]')
      into mutasi from jsonb_array_elements(komponen) x;
    if terjadi.gagal>0 then
      limbah:=limbah||jsonb_build_array(jsonb_build_object('id',terjadi.varian_id,'qty',terjadi.gagal));
      mutasi:=mutasi||jsonb_build_array(jsonb_build_object('j','produk','id',terjadi.varian_id,'jenis','production-qc',
        'delta',-terjadi.gagal,'modal',modal_pack));
    end if;
  end loop;
  if dibuang>0 then
    mutasi:=mutasi||jsonb_build_array(jsonb_build_object('j','produk','id',l.produk_id,'jenis','production-qc','delta',-dibuang,'modal',modal_curah));
  end if;
  if not coalesce(tgl<(select mulai from ck.aturan_stok_produksi),false)
    or exists(select from ck.log_mutasi m where m.log_id=log and m.tahap_id=tahap)
  then qc_dok:=ck.qc_dokumen_produksi(log,tahap,tgl,cat,limbah); end if;
  for delta in with baru as (
    select j,id,jenis,sum(x.delta) total,min(modal) harga from jsonb_to_recordset(mutasi) x(j ck.jenis_item,id uuid,jenis text,delta numeric,modal numeric)
    group by j,id,jenis
  ), lalu as (select * from ck.log_mutasi m where m.log_id=log and m.tahap_id=tahap)
  select coalesce(b.j,m.jenis_item) j,coalesce(b.id,m.item_id) id,coalesce(b.jenis,m.jenis) jenis,
    coalesce(b.total,0) total,coalesce(b.harga,m.harga) harga
  from baru b full join lalu m on m.jenis_item=b.j and m.item_id=b.id and m.jenis=b.jenis
  order by case coalesce(b.jenis,m.jenis) when 'production-in' then 0 when 'production-out' then 1 else 2 end,1,2
  loop
    peringatan:=peringatan||ck.mutasi_produksi(log,tahap,delta.j,delta.id,delta.jenis,
      case when delta.jenis='production-qc' then qc_dok else tahap end,tgl,delta.total,delta.harga,nomor_koreksi,
      case when delta.jenis='production-in' then coalesce((select p.tidak_lolos from ck.log_packing p
        where p.kejadian_id=tahap and p.varian_id=delta.id),0) end);
  end loop;
  qc:=case when lainnya.gagal+(ukuran->>'gagal')::numeric=0 then 'Lolos'
    when lainnya.terpakai+(ukuran->>'terpakai')::numeric>lainnya.gagal+(ukuran->>'gagal')::numeric
      then 'Lolos sebagian' else 'Tidak lolos' end;
  update ck.log_produksi set status='Dipacking',waste=(waste_baru->>'total')::numeric,waste_pct=(waste_baru->>'persen')::numeric,
    status_qc=qc where id=log;
  if l.status<>'Dipacking' then perform ck.status_acuan('LP',log,'Dipacking'); end if;
  return jsonb_build_object('id',tahap,'log_id',log,'status','Dipacking','status_qc',qc,'stok_terbuang_id',qc_dok,
    'sisa_belum_dikemas',sisa,'waste',waste_baru,'peringatan',peringatan);
end $$;

create or replace function public.ck_selesaikan_log(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare target uuid:=(data->>'id')::uuid; l ck.log_produksi; ukuran record; cat text:=btrim(data->>'catatan');
begin
  perform ck.periksa_akses(); perform ck.kunci_acuan();
  select * into l from ck.log_produksi where id=target and status in ('Dimasak','Dipacking');
  if not found then raise exception 'Simpan hasil masak sebelum menyelesaikan Log.'; end if;
  select * into ukuran from ck.ukuran_log(target);
  if (select jenis_produk from ck.produk where id=l.produk_id)='Produk' and ukuran.kejadian=0 and l.hasil_real>l.tidak_layak_masak
  then raise exception 'Simpan packing sebelum menyelesaikan Log.'; end if;
  if l.waste_pct>(select toleransi_waste_pct from ck.resep_versi where id=l.versi_id)
    and btrim(coalesce(cat,'')||coalesce(l.catatan,''))=''
    and not exists(select from ck.log_packing_kejadian k where k.log_id=target and btrim(coalesce(k.catatan_qc,''))<>'')
    then raise exception 'Isi Catatan bila waste di atas toleransi.'; end if;
  update ck.log_produksi set status='Selesai',catatan_selesai=cat where id=target;
  perform ck.status_acuan('LP',target,'Selesai');
  perform ck.status_rencana_produksi((select rencana_id from ck.rencana_baris where id=l.rencana_baris_id));
  return jsonb_build_object('id',target,'status','Selesai');
end $$;

create or replace function public.ck_rencana(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare target uuid:=(data->>'id')::uuid;
begin
  perform ck.periksa_akses();
  if target is null and coalesce(data->'ringkas'='true'::jsonb,false) then
    return coalesce((select jsonb_agg(jsonb_build_object(
      'id',h.id,'nomor',h.nomor,'tanggal',h.tanggal,'status',h.status,'baris',coalesce((
        select jsonb_agg(jsonb_build_object(
          'id',b.id,'produk_id',b.produk_id,'versi_id',b.versi_id,'batch',b.batch,'pic',b.pic,
          'prioritas',b.prioritas,'alasan_void',b.alasan_void,'batch_void',b.batch_void,'packing',(
            select coalesce(jsonb_agg(jsonb_build_object('varian_id',p.varian_id,'jumlah',p.jumlah) order by p.varian_id),'[]')
            from ck.rencana_packing p where p.rencana_baris_id=b.id
          )
        ) order by b.dibuat_pada,b.id)
        from ck.rencana_baris b where b.rencana_id=h.id
      ),'[]')
    ) order by h.tanggal desc)
    from ck.rencana_produksi h where data->>'tanggal' is null or h.tanggal=(data->>'tanggal')::date),'[]');
  end if;
  return coalesce((select jsonb_agg(to_jsonb(h)||jsonb_build_object('dibuat_nama',(select nama from public.profil where id=h.dibuat_oleh),'baris',coalesce((
    select jsonb_agg(to_jsonb(b)||jsonb_build_object('void_nama',(select nama from public.profil where id=b.void_oleh),'packing',(
      select coalesce(jsonb_agg(to_jsonb(k) order by k.varian_id),'[]') from ck.rencana_packing k where k.rencana_baris_id=b.id
    ),'sisa_belum_dikemas',ck.sisa_produksi(v.hasil_standar,b.batch,coalesce((
      select sum(k.jumlah*x.isi) from ck.rencana_packing k join ck.resep_kemasan x on x.versi_id=b.versi_id and x.varian_id=k.varian_id
      where k.rencana_baris_id=b.id),0))) order by b.dibuat_pada,b.id)
    from ck.rencana_baris b join ck.resep_versi v on v.id=b.versi_id where b.rencana_id=h.id
  ),'[]'),'kebutuhan',case when target is not null then ck.kebutuhan_rencana(h.id) end) order by h.tanggal desc)
  from ck.rencana_produksi h where (target is null or h.id=target)
    and (data->>'tanggal' is null or h.tanggal=(data->>'tanggal')::date)),'[]');
end $$;

create or replace function public.ck_log_produksi(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare target uuid:=(data->>'id')::uuid;
begin
  perform ck.periksa_akses();
  if target is null and coalesce(data->'ringkas'='true'::jsonb,false) then
    return coalesce((select jsonb_agg(jsonb_build_object(
      'id',l.id,'nomor',l.nomor,'tanggal',l.tanggal,'produk_id',l.produk_id,'rencana_baris_id',l.rencana_baris_id,
      'batch',l.batch,'hasil_real',l.hasil_real,'status',l.status,'status_qc',l.status_qc,'alasan_void',l.alasan_void
    ) order by l.tanggal desc,l.nomor)
    from ck.log_produksi l where data->>'tanggal' is null or l.tanggal=(data->>'tanggal')::date),'[]');
  end if;
  return coalesce((select jsonb_agg(to_jsonb(l)||jsonb_build_object(
    'dibuat_nama',(select nama from public.profil where id=l.dibuat_oleh),
    'sisa_belum_dikemas',l.hasil_real-l.tidak_layak_masak-u.terpakai,
    'foto_masak',case when target is not null then coalesce((select jsonb_agg(f.jalur_storage order by f.urutan)
      from ck.log_foto_masak f where f.log_id=l.id),'[]') end,
    'stok_terbuang_masak_nomor',(select d.nomor from ck.stok_terbuang d
      where d.id=l.stok_terbuang_masak_id and (d.status='Tersimpan' or l.status='Void')),
    'lebih_dari_standar',greatest(l.hasil_real-v.hasil_standar*l.batch,0),
    'bahan',case when target is not null then coalesce((select jsonb_agg(to_jsonb(b) order by b.urutan)
      from ck.log_bahan b where b.log_id=l.id),'[]') end,
    'packing',case when target is not null then coalesce((select jsonb_agg(to_jsonb(k)||jsonb_build_object(
      'baris',coalesce((select jsonb_agg(to_jsonb(p) order by p.varian_id) from ck.log_packing p where p.kejadian_id=k.id),'[]'),
      'foto',coalesce((select jsonb_agg(f.jalur_storage order by f.urutan) from ck.log_foto_qc f where f.kejadian_id=k.id),'[]'),
      'stok_terbuang_id',d.id,'stok_terbuang_nomor',d.nomor
    ) order by k.tanggal,k.dibuat_pada,k.id) from ck.log_packing_kejadian k left join ck.stok_terbuang d on d.packing_kejadian_id=k.id and (d.status='Tersimpan' or l.status='Void') where k.log_id=l.id),'[]') end)
    order by l.tanggal desc,l.nomor) from ck.log_produksi l join ck.resep_versi v on v.id=l.versi_id
    cross join lateral ck.ukuran_log(l.id) u
    where (target is null or l.id=target) and (data->>'tanggal' is null or l.tanggal=(data->>'tanggal')::date)),'[]');
end $$;

create or replace function public.ck_beranda(data jsonb default '{}'::jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  hari date := (now() at time zone 'Asia/Jakarta')::date;
  larang_harga boolean := not public.boleh_lihat_harga();
begin
  perform ck.periksa_akses();
  return (
    with
    stok as (
      select s.item_id as id, coalesce(b.nama,p.nama) as nama, coalesce(u.satuan,p.satuan_hasil) as satuan,
        s.jenis_item as jenis, s.saldo, b.min_stok as minimum, s.status_stok as status
      from ck.stok_saldo s
      left join ck.bahan b on s.jenis_item='bahan' and b.id=s.item_id and b.status='aktif' and b.dihapus_pada is null
      left join ck.bahan_satuan u on u.bahan_id=b.id and u.urutan=1
      left join ck.produk p on s.jenis_item='produk' and p.id=s.item_id and p.status='aktif' and p.dihapus_pada is null
      where s.status_stok in ('Minus','Di bawah Min') and coalesce(b.id,p.id) is not null
    ),
    hitung as (
      select distinct on (r.item_id) r.item_id, o.tanggal, o.nomor
      from ck.stok_opname_baris r join ck.stok_opname o on o.id=r.opname_id
      where r.jenis_item='bahan' and r.stok_fisik is not null and o.status='Tersimpan' and o.tanggal<=hari
      order by r.item_id,o.tanggal desc,o.nomor desc
    ),
    jadwal as (
      select b.id,b.nama,b.frekuensi_opname as jadwal,h.tanggal as terakhir,h.nomor
      from ck.bahan b left join hitung h on h.item_id=b.id
      where b.status='aktif' and b.dihapus_pada is null and jsonb_typeof(b.frekuensi_opname)='object'
    ),
    penyesuaian as (
      select k.jenis_dokumen,k.dokumen_id,k.posisi_id,max(k.dibuat_pada) as waktu
      from ck.kartu_stok k
      where k.kolom_daftar='Telat Input'
      group by k.jenis_dokumen,k.dokumen_id,k.posisi_id,k.jenis_item,k.item_id
      having sum(k.perubahan)<>0
    ),
    telat as (
      select distinct on (k.jenis_dokumen,k.dokumen_id)
        k.dokumen_id as id,
        case k.jenis_dokumen when 'invoice' then 'Faktur' when 'waste' then 'Terbuang' else 'Log' end as jenis,
        coalesce(f.nomor,t.nomor) as nomor, coalesce(f.tanggal,t.tanggal) as tanggal,
        (k.waktu at time zone 'Asia/Jakarta')::date as simpan, o.tanggal as opname
      from penyesuaian k
      left join ck.faktur f on k.jenis_dokumen='invoice' and f.id=k.dokumen_id and f.status='Diterima'
      left join ck.stok_terbuang t on k.jenis_dokumen='waste' and t.id=k.dokumen_id and t.status='Tersimpan'
      join ck.stok_opname o on o.id=k.posisi_id and o.status='Tersimpan'
      where (k.waktu at time zone 'Asia/Jakarta')::date between hari-6 and hari
        and coalesce(f.id,t.id) is not null
      order by k.jenis_dokumen,k.dokumen_id,k.waktu desc,o.tanggal desc
    ),
    saldo_lalu as (
      select jenis_item,item_id,greatest(sum(perubahan),0) as saldo
      from ck.kartu_stok where tanggal<=hari-7 and not larang_harga group by jenis_item,item_id
    ),
    harga_lalu as (
      select distinct on (h.bahan_id) h.bahan_id,h.harga_modal_sesudah
      from ck.riwayat_harga_bahan h join ck.faktur f on f.id=h.faktur_id
      where h.tanggal<=hari-7 and not h.void and not larang_harga
      order by h.bahan_id,h.tanggal desc,f.dibuat_pada desc,f.nomor desc
    ),
    pembelian as (
      select tanggal,sum(total) as nilai from ck.faktur
      where status='Diterima' and tanggal between hari-89 and hari and not larang_harga
      group by tanggal
    ),
    penjualan as (
      select n.tanggal,sum(n.total) as nilai from ck.penjualan n
      where n.status='Final' and n.tanggal between hari-89 and hari and not larang_harga
      group by n.tanggal
    ),
    log_aktif as (
      select l.*,p.nama,p.satuan_hasil,v.hasil_standar,v.toleransi_waste_pct
      from ck.log_produksi l join ck.produk p on p.id=l.produk_id
      join ck.resep_versi v on v.id=l.versi_id where l.status<>'Void' and l.tanggal<=hari
    ),
    log_hari as (select * from log_aktif where tanggal=hari),
    rencana_hari as (
      select b.id,h.nomor,p.nama,b.batch,b.batch_void
      from ck.rencana_produksi h join ck.rencana_baris b on b.rencana_id=h.id
      join ck.produk p on p.id=b.produk_id
      where h.tanggal=hari and h.status in ('Aktif','Selesai') and b.alasan_void is null
    ),
    rencana as (
      select r.id,r.nomor,r.nama,r.batch,
        case when prog.selesai+r.batch_void>=r.batch and prog.dimasak=prog.selesai then 'Selesai'
          else coalesce((select l.status from log_hari l where l.rencana_baris_id=r.id and l.status<>'Selesai'
            order by case l.status when 'Dipacking' then 1 when 'Dimasak' then 2 else 3 end,l.id limit 1),'Belum dicatat') end status
      from rencana_hari r cross join lateral ck.progres_batch_rencana(r.id) prog
      union all
      select l.id,l.nomor,l.nama,l.batch,l.status from log_hari l
      where not exists(select from rencana_hari r where r.id=l.rencana_baris_id)
    ),
    packing as (
      select k.log_id,sum(k.jumlah_terbuang+coalesce(b.isi,0)) terpakai,
        sum(k.jumlah_terbuang+coalesce(b.gagal,0)) gagal
      from ck.log_packing_kejadian k left join lateral (
        select sum(p.isi*p.jumlah) isi,sum(p.isi*p.tidak_lolos) gagal from ck.log_packing p where p.kejadian_id=k.id
      ) b on true where k.tanggal<=hari group by k.log_id
    ),
    belum as (
      select l.id,l.nomor,l.nama,l.satuan_hasil satuan,l.tanggal,l.hasil_real-l.tidak_layak_masak-coalesce(p.terpakai,0) sisa
      from log_aktif l left join packing p on p.log_id=l.id
      where l.tanggal<hari and l.status<>'Selesai' and l.hasil_real-l.tidak_layak_masak>coalesce(p.terpakai,0)
    ),
    butuh as (
      select k.item_id kunci,sum(k.jumlah) butuh
      from ck.rencana_produksi h cross join lateral jsonb_to_recordset(ck.kebutuhan_rencana(h.id))
        as k(jenis_item text,item_id uuid,jumlah numeric)
      where h.tanggal between hari and hari+1 and h.status='Aktif' and k.jenis_item='bahan'
      group by k.item_id
    ),
    kurang as (
      select b.id,b.nama,u.satuan,k.butuh,coalesce(s.saldo,0) stok,k.butuh-coalesce(s.saldo,0) kurang
      from butuh k join ck.bahan b on b.id=k.kunci and b.dihapus_pada is null
      left join ck.bahan_satuan u on u.bahan_id=b.id and u.urutan=1
      left join ck.stok_saldo s on s.jenis_item='bahan' and s.item_id=b.id
      where k.butuh>coalesce(s.saldo,0)
    ),
    waste as (
      select l.produk_id id,l.nama,
        coalesce(sum(greatest(l.hasil_standar*l.batch-l.hasil_real,0)+l.tidak_layak_masak+coalesce(p.gagal,0))*100
          /nullif(sum(l.hasil_standar*l.batch),0),0) persen,
        (array_agg(l.toleransi_waste_pct order by l.tanggal desc,l.id))[1] toleransi
      from log_aktif l left join packing p on p.log_id=l.id
      where l.tanggal>=hari-6 group by l.produk_id,l.nama
    ),
    naik as (
      select distinct on (h.bahan_id) h.bahan_id as id,b.nama,h.persen_naik as persen
      from ck.riwayat_harga_bahan h join ck.bahan b on b.id=h.bahan_id
      where not h.void and h.persen_naik>0 and h.tanggal between hari-29 and hari and not larang_harga
        and b.status='aktif' and b.dihapus_pada is null
      order by h.bahan_id,h.persen_naik desc
    )
    select jsonb_build_object(
      'hari',hari, 'waktu',now(),
      'stok',coalesce((select jsonb_agg(to_jsonb(stok) order by (status='Minus') desc,nama,id) from stok),'[]'),
      'jadwal',coalesce((select jsonb_agg(to_jsonb(j) order by j.nama,j.id) from jadwal j),'[]'),
      'telat',coalesce((select jsonb_agg(to_jsonb(telat) order by simpan desc,nomor) from telat),'[]'),
      'nilaiStok',case when not larang_harga then coalesce((select sum(greatest(saldo,0)*harga_modal) from ck.stok_saldo),0) end,
      'nilaiLalu',case when not larang_harga then coalesce((select sum(s.saldo*coalesce(h.harga_modal_sesudah,b.harga_modal_awal)) from saldo_lalu s
        left join ck.bahan b on s.jenis_item='bahan' and b.id=s.item_id left join harga_lalu h on h.bahan_id=b.id),0) end,
      'produksi',jsonb_build_object(
        'hariIni', (select jsonb_build_object('batchRencana',(select coalesce(sum(batch),0) from rencana_hari),
          'batchDimasak',coalesce(sum(batch),0),'log',count(*)+(select count(*) from rencana_hari r
            where not exists(select from log_hari l where l.rencana_baris_id=r.id)),
          'selesai',count(*) filter(where status='Selesai'),'dimasak',count(*) filter(where status='Dimasak'),
          'dipacking',count(*) filter(where status='Dipacking')) from log_hari),
        'rencana',coalesce((select jsonb_agg(to_jsonb(r) order by nama,id) from rencana r),'[]'),
        'kurang',coalesce((select jsonb_agg(to_jsonb(k) order by nama,id) from kurang k),'[]'),
        'belumDikemas',coalesce((select jsonb_agg(to_jsonb(b) order by tanggal,nama,id) from belum b),'[]'),
        'kini',(select jsonb_build_object('batch',coalesce(sum(batch),0),'selesai',count(*) filter(where status='Selesai'),
          'produk',count(distinct produk_id)) from log_aktif where tanggal>=date_trunc('month',hari)::date),
        'batchLalu',coalesce((select sum(batch) from log_aktif where tanggal>=date_trunc('month',hari-interval '1 month')::date
          and tanggal<date_trunc('month',hari)::date),0),
        'waste',coalesce((select jsonb_agg(to_jsonb(w)||jsonb_build_object('diAtas',persen>toleransi) order by persen desc,id) from waste w),'[]')
      ),
      'penjualan',coalesce((select jsonb_agg(to_jsonb(penjualan) order by tanggal) from penjualan),'[]'),
      'pembelian',coalesce((select jsonb_agg(to_jsonb(pembelian) order by tanggal) from pembelian),'[]'),
      'naik',coalesce((select jsonb_agg(to_jsonb(naik) order by persen desc,nama,id) from naik),'[]'),
      'terbuang',case when not larang_harga then coalesce((
        select sum(r.qty_dasar*s.harga_modal) from ck.stok_terbuang_baris r join ck.stok_terbuang t on t.id=r.terbuang_id
        join ck.stok_saldo s on s.jenis_item=r.jenis_item and s.item_id=r.item_id
        where t.status='Tersimpan' and t.tanggal between date_trunc('month',hari)::date and hari
      ),0) end
    )
  );
end $$;

-- Hitung ulang status historis. Baris stok dan riwayat transaksi lama tetap utuh.
update ck.rencana_produksi h set status='Aktif'
where h.status='Selesai' and exists(
  select from ck.rencana_baris b cross join lateral ck.progres_batch_rencana(b.id) p
  where b.rencana_id=h.id and b.alasan_void is null and p.selesai+b.batch_void<b.batch
);

create or replace function public.ck_void_terbuang(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  perform ck.periksa_akses();
  if exists(select from ck.stok_terbuang where id=(data->>'id')::uuid and otomatis_qc)
  then raise exception 'Stok Terbuang Tidak layak hanya dapat di-Void lewat Log Produksi.'; end if;
  return ck.aksi_draf_stok('ST',data,false);
end $$;
