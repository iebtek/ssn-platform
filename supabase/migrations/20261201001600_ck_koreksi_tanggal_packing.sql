-- Saat tanggal berubah, nolkan dampak lama lalu terbitkan dampak baru dalam transaksi yang sama.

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
    select dokumen_id,case when kejadian ? 'nomor_log_koreksi' then 'production-adjust' else kejadian->>'kind' end
      into strict sumber,jenis from ck.peristiwa
      where jenis_item=j and item_id=k and kejadian->>'id'=ent->>'document';
    select dokumen_id into strict posisi from ck.peristiwa where jenis_item=j and item_id=k and kejadian->>'id'=ent->>'position';
    saldo:=saldo+(ent->>'change')::numeric;
    insert into ck.kartu_stok(jenis_item,item_id,tanggal,jenis_mutasi,kolom_daftar,perubahan,stok_setelah,jenis_dokumen,dokumen_id,posisi_id,catatan,dibuat_oleh)
    values(j,k,(ent->>'date')::date,jenis,case ent->>'column' when 'opening' then 'Awal' when 'invoices' then 'Faktur'
      when 'sales' then 'Terjual' when 'production-in' then 'Hasil Produksi' when 'production-out' then 'Pakai Produksi'
      when 'waste' then 'Terbuang' when 'counted' then 'Selisih Hitung' else 'Telat Input' end,
      (ent->>'change')::numeric,saldo,
      coalesce((select case when x.kejadian->>'kind'='production-qc' then 'ST'
        when x.kejadian->>'kind'='sale' then 'PJ' when x.kejadian->>'kind' like 'production-%' then 'LP' end
        from ck.peristiwa x where x.jenis_item=j and x.item_id=k
          and x.kejadian->>'id'=coalesce(e->>'target',e->>'id')),jenis),
      sumber,posisi,case when e ? 'nomor_log_koreksi' then 'Koreksi '||(e->>'nomor_log_koreksi') end,pelaku);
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

create function ck.mutasi_produksi(log uuid,tahap uuid,j ck.jenis_item,barang uuid,jenis_baru text,dok uuid,tgl date,
  delta ck.jumlah,modal numeric,nomor_koreksi text) returns jsonb
language plpgsql set search_path='' as $$
declare lama ck.log_mutasi; awalan text; kode_baru text:='LP-'||gen_random_uuid(); event jsonb;
  sebelum numeric; sesudah numeric; nilai jsonb;
begin
  select * into lama from ck.log_mutasi m where m.log_id=log and m.tahap_id=tahap
    and m.jenis_item=j and m.item_id=barang and m.jenis=jenis_baru;
  if lama.kode is null and (delta=0 or tgl<(select mulai from ck.aturan_stok_produksi))
  then return '[]'; end if;
  if lama.kode is not null and (delta,modal) is not distinct from (lama.perubahan,lama.harga)
  then return '[]'; end if;
  awalan:=case when lama.kode is null then jenis_baru else 'production-adjust' end;
  select saldo into strict sebelum from ck.stok_saldo where jenis_item=j and item_id=barang;
  event:=jsonb_build_object('kind',awalan,'id',kode_baru,'date',tgl,'change',delta,'harga',modal,'target',lama.kode);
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

create or replace function ck.mutasi_produksi(log uuid,tahap uuid,j ck.jenis_item,barang uuid,jenis_baru text,dok uuid,tgl date,
  delta ck.jumlah,modal numeric) returns jsonb language sql set search_path='' as $$
  select ck.mutasi_produksi(log,tahap,j,barang,jenis_baru,dok,tgl,delta,modal,null)
$$;

create or replace function public.ck_simpan_packing(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare log uuid:=(data->>'log_id')::uuid; tahap uuid:=(data->>'id')::uuid; l ck.log_produksi;
  lama ck.log_packing_kejadian; v ck.resep_versi; terjadi record; acuan record; snap_lama ck.log_packing;
  tgl date:=(data->>'tanggal')::date; dibuang ck.jumlah; cat text; foto jsonb; gambar text;
  jumlah_baru numeric; gagal_baru numeric; ukuran jsonb; limbah jsonb:='[]'; isian jsonb:='[]'; baris jsonb:='[]';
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
    varian:=(terjadi.r->>'varian_id')::uuid; jumlah_baru:=(terjadi.r->>'jumlah')::numeric;
    gagal_baru:=coalesce((terjadi.r->>'tidak_lolos')::numeric,0);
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
  sisa:=ck.sisa_produksi(l.hasil_real,1,lainnya.terpakai+(ukuran->>'terpakai')::numeric);
  if sisa<0 then raise exception 'Melebihi sisa belum dikemas Log ini.'; end if;
  waste_baru:=ck.waste_produksi(v.hasil_standar,l.batch,l.hasil_real,lainnya.gagal+(ukuran->>'gagal')::numeric,v.toleransi_waste_pct);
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
  modal_curah:=coalesce(lama.modal_belum_dikemas,(select harga_modal from ck.stok_saldo
    where jenis_item='produk' and item_id=l.produk_id),0);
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
      case when delta.jenis='production-qc' then qc_dok else tahap end,tgl,delta.total,delta.harga,nomor_koreksi);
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
