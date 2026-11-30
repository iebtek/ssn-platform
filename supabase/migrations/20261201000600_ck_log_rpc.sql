create function ck.waste_produksi(standar numeric,batch numeric,hasil numeric,gagal numeric,toleransi numeric) returns jsonb
language sql immutable strict set search_path='' as $$
  select jsonb_build_object('standar',s,'kurang',greatest(s-hasil,0),'lebih',greatest(hasil-s,0),'total',w,
    'persen',ck.desimal_acuan(row(w*100,s)::ck.pecahan_acuan),
    'diAtas',coalesce(w*100>s*toleransi and s>0,false))
  from (select standar*batch s) x cross join lateral (select greatest(s-hasil,0)+gagal w) y
$$;
create function ck.modal_aktual_produksi(bahan jsonb,persen numeric,hasil numeric) returns jsonb
language sql immutable strict set search_path='' as $$
  select ck.total_modal_acuan(row(coalesce(sum(b.berat_sebelum*b.harga_modal_saat_simpan),0),1),persen,hasil)
  from jsonb_to_recordset(bahan) b(berat_sebelum numeric,harga_modal_saat_simpan numeric)
$$;
create function ck.ukuran_packing_produksi(baris jsonb,dibuang numeric) returns jsonb
language sql immutable strict set search_path='' as $$
  select jsonb_build_object('terpakai',dibuang+coalesce(sum((x->>'isi')::numeric*(x->>'jumlah')::numeric),0),
    'gagal',dibuang+coalesce(sum((x->>'isi')::numeric*(x->>'gagal')::numeric),0))
  from jsonb_array_elements(baris) x
$$;
create function ck.ukuran_log(target uuid) returns table(kejadian integer,terpakai numeric,gagal numeric)
language sql stable set search_path='' as $$
  select count(*)::integer,coalesce(sum(k.jumlah_terbuang+coalesce(p.isi,0)),0),
    coalesce(sum(k.jumlah_terbuang+coalesce(p.gagal,0)),0)
  from ck.log_packing_kejadian k left join lateral (
    select sum(b.isi*b.jumlah) isi,sum(b.isi*b.tidak_lolos) gagal from ck.log_packing b where b.kejadian_id=k.id
  ) p on true where k.log_id=target
$$;

create function ck.kunci_stok_produksi(daftar jsonb) returns void language plpgsql set search_path='' as $$
declare barang record;
begin
  for barang in select distinct (x->>'jenis')::ck.jenis_item jenis,(x->>'id')::uuid id
    from jsonb_array_elements(daftar) x order by 1,2
  loop
    insert into ck.stok_saldo(jenis_item,item_id) values(barang.jenis,barang.id) on conflict do nothing;
    perform 1 from ck.stok_saldo s where s.jenis_item=barang.jenis and s.item_id=barang.id for update;
  end loop;
end $$;

create function ck.mutasi_produksi(log uuid,tahap uuid,j ck.jenis_item,barang uuid,jenis_baru text,dok uuid,tgl date,
  delta ck.jumlah,modal numeric) returns jsonb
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

create function ck.modal_sumber_log(j ck.jenis_item,k uuid) returns numeric language sql stable set search_path='' as $$
  select case when j='produk' and ck.adalah_hasil_sampingan(k) then 0
    else (select harga_modal from ck.stok_saldo where jenis_item=j and item_id=k) end
$$;

create function public.ck_simpan_log_masak(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare target uuid:=(data->>'id')::uuid; rencana uuid:=(data->>'rencana_baris_id')::uuid; prod ck.produk;
  l ck.log_produksi; r ck.rencana_baris; v ck.resep_versi; s record; sebelumnya ck.log_bahan;
  tgl date:=(data->>'tanggal')::date; batch_baru numeric:=(data->>'batch')::numeric;
  hasil ck.jumlah:=(data->>'hasil_real')::numeric; sampingan ck.jumlah; cat text; pic text;
  bahan jsonb:='[]'; daftar jsonb; harga numeric; takaran ck.jumlah; berat ck.jumlah; bersih ck.jumlah;
  input jsonb; modal numeric; ukuran record; waste_baru jsonb; peringatan jsonb:='[]';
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
      where b.id=rencana and b.alasan_void is null and h.status='Aktif' and h.tanggal=tgl;
    if not found then raise exception 'Pilih baris Rencana aktif pada tanggal masak.'; end if;
    if exists(select from ck.log_produksi where rencana_baris_id=rencana and status<>'Void')
    then raise exception 'Baris Rencana sudah memiliki Log.'; end if;
    select * into v from ck.resep_versi where id=r.versi_id;
  else
    select * into v from ck.resep_versi where produk_id=(data->>'produk_id')::uuid and status='Aktif';
  end if;
  select * into prod from ck.produk where id=v.produk_id and jenis_produk in ('Produk','Sub Produk') and dihapus_pada is null;
  if not found or (target is null and prod.status<>'aktif') then raise exception 'Pilih produk dengan resep Aktif.'; end if;
  batch_baru:=coalesce(batch_baru,l.batch,r.batch); hasil:=coalesce(hasil,l.hasil_real);
  sampingan:=coalesce((data->>'hasil_sampingan_qty')::numeric,l.hasil_sampingan_qty,0);
  cat:=coalesce(data->>'catatan',l.catatan,''); pic:=coalesce(btrim(data->>'pic_masak'),l.pic_masak,r.pic);
  if tgl is null or batch_baru is null or batch_baru<1 or batch_baru<>trunc(batch_baru) or batch_baru>2147483647
    then raise exception 'Pilih tanggal dan isi batch minimal 1.'; end if;
  if hasil is null or hasil<0 or sampingan<0 or (sampingan>0 and v.hasil_sampingan_id is null)
    then raise exception 'Hasil masak atau hasil sampingan tidak valid.'; end if;
  if jsonb_typeof(coalesce(data->'bahan','[]'))<>'array' or exists(
    select from jsonb_array_elements(coalesce(data->'bahan','[]')) x
    where not exists(select from ck.resep_baris b where b.versi_id=v.id and b.urutan=(x->>'urutan')::int)
    or (select count(*) from jsonb_array_elements(data->'bahan') y where y->>'urutan'=x->>'urutan')>1)
  then raise exception 'Baris bahan Log tidak valid.'; end if;
  select * into ukuran from ck.ukuran_log(target);
  if ck.sisa_produksi(hasil,1,ukuran.terpakai)<0 then raise exception 'Melebihi sisa belum dikemas Log ini.'; end if;
  waste_baru:=ck.waste_produksi(v.hasil_standar,batch_baru,hasil,ukuran.gagal,v.toleransi_waste_pct);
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
  modal:=(ck.modal_aktual_produksi(bahan,v.biaya_tambahan_pct,hasil)->>'perSatuan')::numeric;
  if target is null then
    insert into ck.log_produksi(nomor,tanggal,rencana_baris_id,produk_id,versi_id,batch,pic_masak,hasil_real,
      hasil_sampingan_id,hasil_sampingan_qty,status,modal_aktual_per_satuan,waste,waste_pct,catatan)
    values(ck.nomor('LP',tgl),tgl,rencana,prod.id,v.id,batch_baru,pic,hasil,v.hasil_sampingan_id,sampingan,'Dimasak',modal,
      (waste_baru->>'total')::numeric,(waste_baru->>'persen')::numeric,cat) returning id into target;
    perform ck.status_acuan('LP',target,'Dimasak');
  else
    update ck.log_produksi set batch=batch_baru,pic_masak=pic,hasil_real=hasil,hasil_sampingan_qty=sampingan,
      modal_aktual_per_satuan=modal,waste=(waste_baru->>'total')::numeric,waste_pct=(waste_baru->>'persen')::numeric,catatan=cat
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
  peringatan:=peringatan||ck.mutasi_produksi(target,target,'produk',prod.id,'production-in',target,tgl,hasil,modal);
  if v.hasil_sampingan_id is not null then
    peringatan:=peringatan||ck.mutasi_produksi(target,target,'produk',v.hasil_sampingan_id,'production-in',target,tgl,sampingan,0); end if;
  return jsonb_build_object('id',target,'modal_aktual_per_satuan',modal,'sisa_belum_dikemas',hasil-ukuran.terpakai,
    'waste',waste_baru,'peringatan',peringatan);
end $$;

create function ck.qc_dokumen_produksi(log uuid,tahap uuid,tgl date,catatan text,buang jsonb) returns uuid
language plpgsql set search_path='' as $$
declare dok ck.stok_terbuang;
begin
  select * into dok from ck.stok_terbuang where packing_kejadian_id=tahap;
  if buang='[]' then
    if dok.status='Tersimpan' then
      update ck.stok_terbuang set status='Void',void_oleh=auth.uid(),void_pada=now(),alasan_void='Koreksi packing',
        diubah_oleh=auth.uid(),diubah_pada=now() where id=dok.id;
      perform ck.status_acuan('ST',dok.id,'Void','Koreksi packing');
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
    1,(x->>'qty')::numeric,(x->>'qty')::numeric,'Gagal QC' from jsonb_array_elements(buang) with ordinality j(x,ordinality);
  if dok.status is distinct from 'Tersimpan' then perform ck.status_acuan('ST',dok.id,'Tersimpan','Gagal QC'); end if;
  return dok.id;
end $$;

create function public.ck_simpan_packing(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare log uuid:=(data->>'log_id')::uuid; tahap uuid:=(data->>'id')::uuid; l ck.log_produksi;
  lama ck.log_packing_kejadian; v ck.resep_versi; terjadi record; acuan record; snap_lama ck.log_packing;
  tgl date:=(data->>'tanggal')::date; dibuang ck.jumlah; cat text; foto jsonb; gambar text;
  jumlah_baru numeric; gagal_baru numeric; ukuran jsonb; limbah jsonb:='[]'; isian jsonb:='[]'; baris jsonb:='[]';
  daftar jsonb; komponen jsonb; modal_curah numeric; modal_pack numeric; qc_dok uuid;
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
    if tgl is not null and tgl<>lama.tanggal then raise exception 'Tanggal packing tersimpan tidak dapat diubah.'; end if;
    tgl:=lama.tanggal;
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
  modal_curah:=coalesce(lama.modal_belum_dikemas,(select harga_modal from ck.stok_saldo
    where jenis_item='produk' and item_id=l.produk_id),0);
  if tahap is null then
    insert into ck.log_packing_kejadian(log_id,tanggal,pic,jumlah_terbuang,catatan_qc,modal_belum_dikemas)
    values(log,tgl,btrim(data->>'pic'),dibuang,cat,modal_curah) returning id into tahap;
  else
    update ck.log_packing_kejadian set pic=coalesce(btrim(data->>'pic'),pic),jumlah_terbuang=dibuang,catatan_qc=cat where id=tahap;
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
      case when delta.jenis='production-qc' then qc_dok else tahap end,tgl,delta.total,delta.harga);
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

create function public.ck_selesaikan_log(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare target uuid:=(data->>'id')::uuid; l ck.log_produksi; ukuran record; cat text:=btrim(data->>'catatan');
begin
  perform ck.periksa_akses(); perform ck.kunci_acuan();
  select * into l from ck.log_produksi where id=target and status in ('Dimasak','Dipacking');
  if not found then raise exception 'Simpan hasil masak sebelum menyelesaikan Log.'; end if;
  select * into ukuran from ck.ukuran_log(target);
  if (select jenis_produk from ck.produk where id=l.produk_id)='Produk' and ukuran.kejadian=0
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

create function public.ck_void_log(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare target uuid:=(data->>'id')::uuid; l ck.log_produksi; alasan text:=btrim(data->>'alasan_void');
  m record; stok_awal numeric; stok_akhir numeric; peringatan jsonb:='[]'; hasil jsonb;
begin
  perform ck.periksa_akses(); perform ck.kunci_acuan();
  if coalesce(alasan,'')='' then raise exception 'ALASAN_VOID_WAJIB'; end if;
  select * into l from ck.log_produksi where id=target and status<>'Void';
  if not found then raise exception 'Log terkunci.'; end if;
  perform ck.kunci_stok_produksi(coalesce((select jsonb_agg(jsonb_build_object('jenis',jenis_item,'id',item_id))
    from ck.log_mutasi where log_id=target),'[]'));
  for m in select * from ck.log_mutasi where log_id=target order by
    case when jenis='production-in' then 1 else 0 end,jenis_item,item_id,tanggal,kode
  loop
    select saldo into stok_awal from ck.stok_saldo where jenis_item=m.jenis_item and item_id=m.item_id;
    hasil:=ck.catat_pergerakan(m.jenis_item,m.item_id,m.dokumen_id,
      jsonb_build_object('kind','void','id','V-'||m.kode,'target',m.kode,'date',m.tanggal),auth.uid());
    stok_akhir:=(hasil->>'balance')::numeric;
    if stok_akhir<0 and stok_akhir<stok_awal then
      peringatan:=peringatan||jsonb_build_object('item_id',m.item_id,'barang',ck.unit_barang(m.jenis_item,m.item_id)->>'name',
        'tanggal',m.tanggal,'saldo_sebelum',stok_awal,'saldo_sesudah',stok_akhir);
    end if;
  end loop;
  for m in update ck.stok_terbuang set status='Void',void_pada=now(),void_oleh=auth.uid(),alasan_void=alasan,
    diubah_pada=now(),diubah_oleh=auth.uid() where log_rujukan_id=target and otomatis_qc and status<>'Void' returning id
  loop
    perform ck.status_acuan('ST',m.id,'Void',alasan);
  end loop;
  update ck.log_produksi set status='Void',alasan_void=alasan where id=target;
  perform ck.status_acuan('LP',target,'Void',alasan);
  perform ck.status_rencana_produksi((select rencana_id from ck.rencana_baris where id=l.rencana_baris_id));
  return jsonb_build_object('id',target,'status','Void','peringatan',peringatan);
end $$;

create function public.ck_log_produksi(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare target uuid:=(data->>'id')::uuid;
begin
  perform ck.periksa_akses();
  return coalesce((select jsonb_agg(to_jsonb(l)||jsonb_build_object(
    'sisa_belum_dikemas',l.hasil_real-u.terpakai,
    'lebih_dari_standar',greatest(l.hasil_real-v.hasil_standar*l.batch,0),
    'bahan',case when target is not null then coalesce((select jsonb_agg(to_jsonb(b) order by b.urutan)
      from ck.log_bahan b where b.log_id=l.id),'[]') end,
    'packing',case when target is not null then coalesce((select jsonb_agg(to_jsonb(k)||jsonb_build_object(
      'baris',coalesce((select jsonb_agg(to_jsonb(p) order by p.varian_id) from ck.log_packing p where p.kejadian_id=k.id),'[]'),
      'foto',coalesce((select jsonb_agg(f.jalur_storage order by f.urutan) from ck.log_foto_qc f where f.kejadian_id=k.id),'[]'),
      'stok_terbuang_id',(select d.id from ck.stok_terbuang d where d.packing_kejadian_id=k.id)
    ) order by k.tanggal,k.dibuat_pada,k.id) from ck.log_packing_kejadian k where k.log_id=l.id),'[]') end)
    order by l.tanggal desc,l.nomor) from ck.log_produksi l join ck.resep_versi v on v.id=l.versi_id
    cross join lateral ck.ukuran_log(l.id) u
    where (target is null or l.id=target) and (data->>'tanggal' is null or l.tanggal=(data->>'tanggal')::date)),'[]');
end $$;

create or replace function public.ck_void_terbuang(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  perform ck.periksa_akses();
  if exists(select from ck.stok_terbuang where id=(data->>'id')::uuid and otomatis_qc)
  then raise exception 'Stok Terbuang Gagal QC hanya dapat di-Void lewat Log Produksi.'; end if;
  return ck.aksi_draf_stok('ST',data,false);
end $$;

revoke all on function public.ck_simpan_log_masak(jsonb),public.ck_simpan_packing(jsonb),
  public.ck_selesaikan_log(jsonb),public.ck_void_log(jsonb),public.ck_log_produksi(jsonb) from public,anon,authenticated;
grant execute on function public.ck_simpan_log_masak(jsonb),public.ck_simpan_packing(jsonb),
  public.ck_selesaikan_log(jsonb),public.ck_void_log(jsonb),public.ck_log_produksi(jsonb) to authenticated;

create or replace function ck.produk_sudah_dipakai(target uuid) returns boolean language sql stable set search_path='' as $$
  with terkait as (select id from ck.produk where id=target or produk_induk_id=target)
  select exists(select from ck.kartu_stok k join terkait t on t.id=k.item_id where k.jenis_item='produk')
    or exists(select from ck.peristiwa e join terkait t on t.id=e.item_id where e.jenis_item='produk')
    or exists(select from ck.resep_baris b join terkait t on t.id=b.item_id join ck.resep_versi v on v.id=b.versi_id
      where b.jenis_item='produk' and v.produk_id<>target)
    or exists(select from ck.resep_versi v join terkait t on t.id=v.hasil_sampingan_id where v.produk_id<>target)
    or exists(select from ck.rencana_baris b join terkait t on t.id=b.produk_id)
    or exists(select from ck.rencana_packing p join terkait t on t.id=p.varian_id)
    or exists(select from ck.log_produksi l join terkait t on t.id=l.produk_id or t.id=l.hasil_sampingan_id)
$$;
