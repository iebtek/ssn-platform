create function public.ck_ubah_harga_jual(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare daftar jsonb:=coalesce(data->'baris',jsonb_build_array(data)); b record; hasil jsonb:='[]';
begin
  if public.peran_saya() is distinct from 'owner' then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  perform ck.kunci_acuan();
  for b in select * from jsonb_to_recordset(daftar) x(jenis_item ck.jenis_item,item_id uuid,harga ck.uang)
    order by jenis_item,item_id
  loop
    if b.jenis_item='bahan' then
      perform 1 from ck.bahan where id=b.item_id for share;
    end if;
    if not exists(select from ck.katalog_penjualan k where (k.jenis_item,k.item_id)=(b.jenis_item,b.item_id)) then
      raise exception 'Pilih barang yang bisa dijual.';
    end if;
    insert into ck.harga_jual as h(jenis_item,item_id,harga,diubah_oleh,diubah_pada)
    values(b.jenis_item,b.item_id,b.harga,auth.uid(),now())
    on conflict(jenis_item,item_id) do update set harga=excluded.harga,diubah_oleh=excluded.diubah_oleh,diubah_pada=excluded.diubah_pada
      where h.harga is distinct from excluded.harga;
    hasil:=hasil||jsonb_build_object('jenis_item',b.jenis_item,'item_id',b.item_id,'harga',b.harga);
  end loop;
  return jsonb_build_object('baris',hasil);
end $$;

create function ck.tulis_penjualan(data jsonb, final boolean) returns jsonb
language plpgsql set search_path='' as $$
declare
  nota ck.penjualan; pembeli ck.pembeli; target uuid:=nullif(data->>'id','')::uuid;
  tanggal_nota date; pembeli_nota uuid; baris jsonb; baru jsonb:='[]';
  b record; katalog ck.katalog_penjualan; lama ck.penjualan_baris;
  inventory boolean; manual boolean; pelaku_harga uuid; harga_master ck.uang; harga_baris ck.uang; qty ck.jumlah;
  sebelumnya numeric; total_nota numeric:=0; subtotal_baris numeric;
  status_baru text:=case when final then 'Final' else 'Draf' end;
  diperbarui jsonb:='[]'; peringatan jsonb:='[]'; hasil jsonb; saldo_tanggal numeric; saldo_akhir numeric;
  kata_wajib constant text:='Pilih barang dan isi jumlah serta Harga Jual pada setiap baris.';
begin
  perform ck.periksa_akses();
  perform ck.kunci_acuan();
  inventory:=public.peran_saya()='inventory';
  if target is not null then
    select * into nota from ck.penjualan p where p.id=target for update;
    if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
    if nota.status<>'Draf' then raise exception 'DOKUMEN_TERKUNCI'; end if;
  end if;
  tanggal_nota:=coalesce((data->>'tanggal')::date,nota.tanggal);
  if tanggal_nota is null then raise exception 'Tanggal Nota wajib diisi.'; end if;

  pembeli_nota:=coalesce((data->>'pembeli_id')::uuid,nota.pembeli_id);
  select * into pembeli from ck.pembeli p where p.id=pembeli_nota and p.dihapus_pada is null
    and (p.status='aktif' or p.id=nota.pembeli_id) for share;
  if not found then raise exception 'Pilih Pembeli yang masih aktif.'; end if;

  baris:=coalesce(data->'baris',(select jsonb_agg(to_jsonb(x) order by x.urutan)
    from ck.penjualan_baris x where x.penjualan_id=target),'[]');
  if jsonb_typeof(baris)<>'array' then raise exception 'Baris Nota harus berupa daftar.'; end if;
  if final and jsonb_array_length(baris)=0 then raise exception '%',kata_wajib; end if;
  if exists (select from jsonb_array_elements(baris) x
    group by (x->>'jenis_item')::ck.jenis_item,(x->>'item_id')::uuid having count(*)>1) then
    raise exception 'BARANG_KEMBAR';
  end if;

  -- Kunci master bahan dalam urutan tetap. Mutasi saldo dikunci terpisah sesudah validasi.
  for b in select value x,ordinality urutan,(value->>'jenis_item')::ck.jenis_item jenis,(value->>'item_id')::uuid id
    from jsonb_array_elements(baris) with ordinality order by jenis,id
  loop
    if b.jenis='bahan' then
      perform 1 from ck.bahan where id=b.id for share;
    end if;
    select * into katalog from ck.katalog_penjualan k where (k.jenis_item,k.item_id)=(b.jenis,b.id);
    if not found then raise exception 'Pilih barang yang bisa dijual.'; end if;
    if coalesce(b.x->>'satuan',katalog.satuan)<>katalog.satuan then raise exception 'SATUAN_TIDAK_VALID'; end if;
    qty:=(b.x->>'qty')::ck.jumlah;
    if qty<0 or (final and coalesce(qty,0)<=0) then raise exception '%',kata_wajib; end if;

    select * into lama from ck.penjualan_baris l where l.penjualan_id=target and (l.jenis_item,l.item_id)=(b.jenis,b.id);
    select h.harga into harga_master from ck.harga_jual h where (h.jenis_item,h.item_id)=(b.jenis,b.id);
    manual:=coalesce((b.x->>'harga_diubah')::boolean,false);
    pelaku_harga:=null;
    harga_baris:=harga_master;
    if inventory then
      if manual and (lama.harga_diubah is not true or (b.x->>'harga')::numeric is distinct from lama.harga) then
        raise exception 'Harga baris hanya bisa diubah Owner atau Manager.';
      end if;
      manual:=coalesce(lama.harga_diubah,false);
      if manual then
        harga_baris:=lama.harga;
        pelaku_harga:=lama.harga_diubah_oleh;
      end if;
    elsif manual then
      harga_baris:=(b.x->>'harga')::ck.uang;
      pelaku_harga:=case when lama.harga_diubah and harga_baris is not distinct from lama.harga
        then lama.harga_diubah_oleh else auth.uid() end;
    end if;
    if final and harga_baris is null then
      if inventory then
        raise exception 'Ada barang yang belum punya Harga Jual. Minta Owner mengisi Harga Produk, lalu tambahkan ulang barang itu.';
      end if;
      raise exception '%',kata_wajib;
    end if;

    -- Nilai kiriman hanya dipakai untuk pesan refresh, tidak pernah menjadi harga otomatis.
    sebelumnya:=case when b.x ? 'harga' then (b.x->>'harga')::numeric else lama.harga end;
    if not manual and (b.x ? 'harga' or lama.penjualan_id is not null) and sebelumnya is distinct from harga_baris then
      diperbarui:=diperbarui||jsonb_build_object('item_id',b.id,'jenis_item',b.jenis,'barang',katalog.nama,
        'lama',sebelumnya,'baru',harga_baris);
    end if;
    subtotal_baris:=coalesce(round(qty*harga_baris),0);
    total_nota:=total_nota+subtotal_baris;
    baru:=baru||jsonb_build_object('urutan',b.urutan,'jenis_item',b.jenis,'item_id',b.id,'nama_barang',katalog.nama,
      'satuan',katalog.satuan,'qty',qty,'harga_jual_master',harga_master,'harga',harga_baris,'subtotal',subtotal_baris,
      'harga_diubah',manual,'harga_diubah_oleh',pelaku_harga);
  end loop;

  if target is null then
    insert into ck.penjualan(nomor,tanggal,pembeli_id,status,dibuat_oleh)
    values(ck.nomor('PJ',tanggal_nota),tanggal_nota,pembeli.id,status_baru,auth.uid()) returning id into target;
  end if;
  update ck.penjualan set tanggal=tanggal_nota,pembeli_id=pembeli.id,status=status_baru,total=total_nota,
    catatan=case when data ? 'catatan' then data->>'catatan' else nota.catatan end,
    pembeli_nama=case when final then pembeli.nama end,pembeli_telepon=case when final then pembeli.telepon end,
    diubah_oleh=auth.uid(),diubah_pada=now(),final_oleh=case when final then auth.uid() end,final_pada=case when final then now() end
    where id=target returning * into nota;
  delete from ck.penjualan_baris where penjualan_id=target;
  insert into ck.penjualan_baris(penjualan_id,urutan,jenis_item,item_id,nama_barang,satuan,konversi,qty,qty_dasar,
    harga_jual_master,harga,subtotal,harga_diubah,harga_diubah_oleh)
  select target,r.urutan,r.jenis_item,r.item_id,r.nama_barang,r.satuan,1,r.qty,r.qty,
    r.harga_jual_master,r.harga,r.subtotal,r.harga_diubah,r.harga_diubah_oleh
  from jsonb_populate_recordset(null::ck.penjualan_baris,baru) r;

  if final and not exists(select from ck.aturan_stok_produksi a where tanggal_nota<a.mulai) then
    perform ck.kunci_stok_produksi((select jsonb_agg(jsonb_build_object('jenis',x.jenis_item,'id',x.item_id))
      from ck.penjualan_baris x where x.penjualan_id=target));
    for b in select * from ck.penjualan_baris x where x.penjualan_id=target order by jenis_item,item_id loop
      hasil:=ck.catat_pergerakan(b.jenis_item,b.item_id,target,
        jsonb_build_object('kind','sale','id',nota.nomor,'date',tanggal_nota,'change',-b.qty_dasar),auth.uid());
      saldo_akhir:=(hasil->>'balance')::numeric;
      select coalesce(sum(p.delta),0) into saldo_tanggal from ck.posisi(hasil->'entries') p
        where p.tgl<tanggal_nota::text or (p.tgl=tanggal_nota::text and p.kolom<>'counted');
      saldo_tanggal:=least(saldo_tanggal,saldo_akhir);
      if saldo_tanggal<0 then
        peringatan:=peringatan||jsonb_build_object('item_id',b.item_id,'jenis_item',b.jenis_item,'barang',b.nama_barang,
          'tanggal',tanggal_nota,'satuan',b.satuan,'jumlah_diminta',b.qty,'saldo_sebelum',saldo_tanggal+b.qty,
          'saldo_sesudah',saldo_tanggal,'kurang',-saldo_tanggal);
      end if;
    end loop;
  end if;
  perform ck.status_acuan('PJ',target,status_baru);
  return jsonb_build_object('id',target,'nomor',nota.nomor,'status',status_baru,'total',total_nota,
    'harga_diperbarui',diperbarui,'peringatan',peringatan);
end $$;

create function public.ck_simpan_penjualan(data jsonb) returns jsonb
language sql security definer set search_path='' as $$ select ck.tulis_penjualan(data,false) $$;
create function public.ck_final_penjualan(data jsonb) returns jsonb
language sql security definer set search_path='' as $$ select ck.tulis_penjualan(data,true) $$;

create function public.ck_void_penjualan(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare target uuid:=(data->>'id')::uuid; nota ck.penjualan; alasan text:=btrim(data->>'alasan_void'); b record;
begin
  perform ck.periksa_akses();
  perform ck.kunci_acuan();
  if coalesce(alasan,'')='' then raise exception 'ALASAN_VOID_WAJIB'; end if;
  select * into nota from ck.penjualan where id=target for update;
  if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  if nota.status<>'Final' then raise exception 'VOID_HANYA_FINAL'; end if;
  -- Nota sebelum cut-off tidak punya peristiwa yang perlu dibalik.
  perform ck.kunci_stok_produksi(coalesce((select jsonb_agg(jsonb_build_object('jenis',e.jenis_item,'id',e.item_id))
    from ck.peristiwa e where e.dokumen_id=target and e.kejadian->>'kind'='sale'),'[]'));
  for b in select e.jenis_item,e.item_id from ck.peristiwa e
    where e.dokumen_id=target and e.kejadian->>'kind'='sale' order by e.jenis_item,e.item_id
  loop
    perform ck.catat_pergerakan(b.jenis_item,b.item_id,target,
      jsonb_build_object('kind','void','id','V-'||nota.nomor,'target',nota.nomor,'date',nota.tanggal),auth.uid());
  end loop;
  update ck.penjualan set status='Void',void_oleh=auth.uid(),void_pada=now(),alasan_void=alasan,
    diubah_oleh=auth.uid(),diubah_pada=now() where id=target;
  perform ck.status_acuan('PJ',target,'Void',alasan);
  return jsonb_build_object('id',target,'nomor',nota.nomor,'status','Void');
end $$;

create function public.ck_hapus_penjualan_draf(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare target uuid:=(data->>'id')::uuid; status_lama text;
begin
  perform ck.periksa_akses();
  select status into status_lama from ck.penjualan where id=target for update;
  if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  if status_lama<>'Draf' then raise exception 'DOKUMEN_TERKUNCI'; end if;
  delete from ck.riwayat_status where jenis_dokumen='PJ' and dokumen_id=target;
  delete from ck.penjualan where id=target;
  return jsonb_build_object('id',target);
end $$;

create or replace function public.ck_hapus_pembeli(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare target uuid:=(data->>'id')::uuid;
begin
  perform ck.periksa_akses(true);
  perform 1 from ck.pembeli where id=target and dihapus_pada is null for update;
  if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  if exists(select from ck.penjualan where pembeli_id=target) then
    raise exception 'Pembeli sudah dipakai di Penjualan. Nonaktifkan pembeli.';
  end if;
  update ck.pembeli set dihapus_pada=now() where id=target;
end $$;

revoke all on function ck.tulis_penjualan(jsonb,boolean), public.ck_ubah_harga_jual(jsonb),
  public.ck_simpan_penjualan(jsonb),public.ck_final_penjualan(jsonb),public.ck_void_penjualan(jsonb),
  public.ck_hapus_penjualan_draf(jsonb) from public,anon,authenticated;
grant execute on function public.ck_ubah_harga_jual(jsonb),public.ck_simpan_penjualan(jsonb),
  public.ck_final_penjualan(jsonb),public.ck_void_penjualan(jsonb),public.ck_hapus_penjualan_draf(jsonb) to authenticated;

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
  or exists(select from ck.penjualan_baris b join terkait t on t.id=b.item_id where b.jenis_item='produk')
$$;
