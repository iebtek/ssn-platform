create or replace function public.boleh_buka_ck() returns boolean
language sql stable security definer set search_path='' as $$
  select coalesce(public.peran_saya() in ('owner','manager','inventory','purchasing'),false)
$$;

create or replace function public.boleh_lihat_harga() returns boolean
language sql stable security definer set search_path='' as $$
  select public.boleh_buka_ck()
$$;

create or replace function ck.periksa_akses(hapus boolean default false) returns void
language plpgsql stable set search_path='' as $$
begin
  if not public.boleh_buka_ck() or (hapus and public.peran_saya() in ('inventory','purchasing')) then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
end $$;

create function ck.periksa_purchasing() returns void
language plpgsql stable set search_path='' as $$
begin
  perform ck.periksa_akses();
  if public.peran_saya() not in ('owner','manager','purchasing') then
    raise exception using errcode='42501',message='Aksi pembelian ini hanya dapat dilakukan Owner, Manager, atau Purchasing.';
  end if;
end $$;
revoke all on function ck.periksa_purchasing() from public,anon,authenticated;

create or replace function public.ck_simpan_po(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  perform ck.periksa_purchasing();
  return ck.dokumen('PO',data,false);
end $$;

create function public.ck_izin_kirim_po(data jsonb) returns void
language plpgsql stable security definer set search_path='' as $$
begin
  perform ck.periksa_purchasing();
  if not exists(select from ck.purchase_order where id=(data->>'id')::uuid and status<>'Draf') then
    raise exception 'TIDAK_DITEMUKAN';
  end if;
end $$;
revoke all on function public.ck_izin_kirim_po(jsonb) from public,anon;
grant execute on function public.ck_izin_kirim_po(jsonb) to authenticated;

create or replace function public.ck_void_po(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  perform ck.periksa_purchasing();
  if ck.kunci_dokumen_pembelian('PO', (data->>'id')::uuid)='Draf' then
    raise exception 'DOKUMEN_TERKUNCI';
  end if;
  return ck.dokumen('PO', data, true);
end $$;

create or replace function public.ck_void_faktur(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  perform ck.periksa_purchasing();
  if ck.kunci_dokumen_pembelian('FP', (data->>'id')::uuid)='Draf' then
    raise exception 'DOKUMEN_TERKUNCI';
  end if;
  return ck.dokumen('FP', data, true);
end $$;

create or replace function public.ck_hapus_po_draf(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  k uuid;
begin
  perform ck.periksa_purchasing();
  k := nullif(data->>'id', '')::uuid;
  if ck.kunci_dokumen_pembelian('PO', k)<>'Draf' then
    raise exception 'DOKUMEN_TERKUNCI';
  end if;
  delete from ck.purchase_order_baris where po_id=k;
  delete from ck.riwayat_status where jenis_dokumen='PO' and dokumen_id=k;
  delete from ck.purchase_order where id=k;
  return jsonb_build_object('id', k);
end $$;


create or replace function ck.simpan_bahan(data jsonb, pakai_kode boolean, impor_awal boolean) returns uuid language plpgsql set search_path='' as $$
declare
  hasil uuid;
  nama_baru text:=btrim(data->>'nama');
  nama_lama text;
  kode_baru text;
  sku_bahan text:=nullif(btrim(data->>'sku'),'');
  dasar text;
  v_kategori uuid;
  unit record;
  satuan_id uuid;
  harga_lama jsonb:='{}';
  batasi_harga boolean:=not coalesce(public.peran_saya() in ('owner','manager','purchasing'),false);
begin
  perform ck.periksa_akses();
  -- Ambil kunci tulis sebelum kunci baris agar urutannya sama dengan impor.
  lock table ck.bahan in row exclusive mode;
  if data->>'id' is not null then
    select id,nama::text into hasil,nama_lama from ck.bahan
      where id=(data->>'id')::uuid and dihapus_pada is null for update;
    if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  end if;
  if not impor_awal and char_length(nama_baru)>30 and nama_baru is distinct from nama_lama then
    raise exception 'Nama lebih dari 30 karakter';
  end if;
  v_kategori:=nullif(data->>'kategori_id','')::uuid;
  if jsonb_typeof(data->'satuan') is distinct from 'array' or jsonb_array_length(data->'satuan') not between 1 and 3 then
    raise exception 'SATUAN_TIDAK_VALID';
  end if;
  if batasi_harga then
    select coalesce(jsonb_object_agg(satuan,harga_beli),'{}') into harga_lama
      from ck.bahan_satuan where bahan_id=hasil and harga_beli is not null;
    if exists (
      select from jsonb_array_elements(data->'satuan') u
      where u ? 'harga_beli' and (u->>'harga_beli')::numeric is distinct from
        (harga_lama->>btrim(u->>'satuan'))::numeric
    ) or exists (
      select from jsonb_object_keys(harga_lama) s(nama)
      where not exists(select from jsonb_array_elements(data->'satuan') u where btrim(u->>'satuan')=s.nama)
    ) then
      raise exception using errcode='42501',message='Harga beli hanya dapat diubah Owner, Manager, atau Purchasing.';
    end if;
  end if;
  if v_kategori is null and nullif(btrim(data->>'kategori_baru'),'') is not null then
    insert into ck.kategori(nama,jenis) values(btrim(data->>'kategori_baru'),'bahan')
      on conflict(lower(btrim(nama))) do update set nama=ck.kategori.nama returning id into v_kategori;
  end if;
  if v_kategori is not null and not exists(select from ck.kategori where id=v_kategori and jenis='bahan') then
    raise exception 'KATEGORI_TIDAK_VALID';
  end if;
  if data->>'id' is null then
    kode_baru:='BHN-' || lpad(nextval('ck.kode_bahan')::text,4,'0');
    if pakai_kode then sku_bahan:=kode_baru; end if;
    insert into ck.bahan(kode,sku,nama,kategori_id,monitor,min_stok,frekuensi_opname,status,bisa_dijual)
      values(kode_baru,sku_bahan,nama_baru,v_kategori,coalesce((data->>'monitor')::boolean,false),
        coalesce((data->>'min_stok')::numeric,0),data->'frekuensi_opname',coalesce(data->>'status','aktif')::ck.status_induk,coalesce((data->>'bisa_dijual')::boolean,false))
      returning id into hasil;
    insert into ck.stok_saldo(jenis_item,item_id) values('bahan',hasil);
  else
    select satuan into dasar from ck.bahan_satuan where bahan_id=hasil and urutan=1;
    if dasar is distinct from btrim(data#>>'{satuan,0,satuan}') then raise exception 'SATUAN_DASAR_TERKUNCI'; end if;
    update ck.bahan set sku=btrim(data->>'sku'),nama=nama_baru,kategori_id=v_kategori,
      monitor=coalesce((data->>'monitor')::boolean,false),min_stok=coalesce((data->>'min_stok')::numeric,0),
      frekuensi_opname=data->'frekuensi_opname',status=coalesce(data->>'status','aktif')::ck.status_induk,
      bisa_dijual=coalesce((data->>'bisa_dijual')::boolean,bisa_dijual,false) where id=hasil;
    delete from ck.sku where bahan_id=hasil;
    delete from ck.bahan_satuan where bahan_id=hasil;
  end if;
  perform ck.daftarkan_sku(sku_bahan,hasil,null);
  for unit in select * from jsonb_array_elements(data->'satuan') with ordinality loop
    insert into ck.bahan_satuan(bahan_id,urutan,satuan,konversi_ke_dasar,harga_beli,sku,status)
    values(hasil,unit.ordinality,btrim(unit.value->>'satuan'),(unit.value->>'konversi_ke_dasar')::numeric,
      (case when batasi_harga then harga_lama->>btrim(unit.value->>'satuan') else unit.value->>'harga_beli' end)::numeric,
      nullif(btrim(unit.value->>'sku'),''),coalesce(unit.value->>'status','aktif')::ck.status_induk)
      returning id into satuan_id;
    if nullif(btrim(unit.value->>'sku'),'') is not null then
      perform ck.daftarkan_sku(unit.value->>'sku',hasil,satuan_id);
    end if;
  end loop;
  update ck.stok_saldo s set status_stok=case when saldo<0 then 'Minus' when b.monitor and saldo<b.min_stok
    then 'Di bawah Min' else 'Normal' end from ck.bahan b where b.id=hasil and s.item_id=b.id and s.jenis_item='bahan';
  return hasil;
end $$;

-- Purchasing mengikuti batas Inventory untuk harga jual di Nota Penjualan.
create or replace function ck.tulis_penjualan(data jsonb, final boolean) returns jsonb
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
  inventory:=public.peran_saya() in ('inventory','purchasing');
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
