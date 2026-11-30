-- Jalankan sekali pada database ukur kosong. Transaksi dibuat melalui RPC produksi.
begin;
select set_config('request.jwt.claim.sub', :'aktor', true);
do $$
declare
  hari date := (now() at time zone 'Asia/Jakarta')::date;
  bahan uuid[]; supplier uuid[]; pembeli uuid[]; produk uuid[]; varian uuid[];
  unit uuid; kemasan uuid; hasil jsonb; versi uuid; rencana uuid; log uuid;
  i integer; j integer; n integer; tgl date; baris jsonb; dokumen jsonb; r record;
begin
  if exists(select from ck.bahan) or exists(select from ck.produk) or exists(select from ck.supplier)
    or exists(select from ck.rencana_produksi) or exists(select from ck.penjualan) then
    raise exception 'P11m memerlukan database ukur kosong.';
  end if;
  for i in 1..130 loop
    bahan := array_append(bahan, public.ck_simpan_bahan(jsonb_build_object(
      'nama','P11m Bahan '||lpad(i::text,3,'0'),'sku','P11M-B'||i,'bisa_dijual',i<=10,
      'satuan',jsonb_build_array(jsonb_build_object('satuan','g','konversi_ke_dasar',1)))));
    if i<=10 then
      perform public.ck_ubah_harga_jual(jsonb_build_object('jenis_item','bahan','item_id',bahan[i],'harga',120));
    end if;
  end loop;
  for i in 1..30 loop
    supplier := array_append(supplier, public.ck_simpan_supplier(jsonb_build_object('nama','P11m Supplier '||i,'telepon','uji')));
    if i<=10 then
      pembeli := array_append(pembeli, public.ck_simpan_pembeli(jsonb_build_object('nama','P11m Pembeli '||i,'telepon','uji')));
    end if;
  end loop;
  select jsonb_agg(jsonb_build_object('bahan_id',id,'satuan','g','qty',100000,'harga_satuan',50))
    into baris from unnest(bahan) id;
  perform public.ck_simpan_faktur(jsonb_build_object('tanggal',hari-90,'supplier_id',supplier[1],'baris',baris));
  unit := public.ck_atur_satuan_kemasan('{"aksi":"tambah","nama":"P11m Pouch"}');
  kemasan := public.ck_simpan_acuan_packing(jsonb_build_object('nama','P11m Pouch 100 g','satuan_kemasan_id',unit,
    'bahan',jsonb_build_array(jsonb_build_object('bahan_id',bahan[130],'jumlah',1))));
  for i in 1..30 loop
    hasil := public.ck_acuan_baru(jsonb_build_object('nama','P11m Produk '||lpad(i::text,2,'0'),'jenis','Produk','satuan_hasil','g'));
    produk := array_append(produk,(hasil->>'produk_id')::uuid);
    versi := (hasil->>'versi_id')::uuid;
    select jsonb_agg(jsonb_build_object('jenis_item','bahan','item_id',bahan[i+30*g.nomor],'takaran',100))
      into baris from generate_series(0,2) g(nomor);
    perform public.ck_simpan_draf_resep(hasil||jsonb_build_object('hasil_standar',1000,'baris',baris,
      'kemasan',jsonb_build_array(jsonb_build_object('acuan_packing_id',kemasan,'isi',100))));
    perform public.ck_aktifkan_resep(jsonb_build_object('versi_id',versi,'alasan_perubahan','Data ukur P11m'));
    varian := array_append(varian,(select varian_id from ck.resep_kemasan where versi_id=versi));
    perform public.ck_ubah_harga_jual(jsonb_build_object('jenis_item','produk','item_id',varian[i],'harga',12000));
  end loop;

  for i in 1..90 loop
    tgl := hari-90+i;
    for j in 1..3 loop
      n := (i*7+j*13)%128+1;
      select jsonb_agg(jsonb_build_object('bahan_id',bahan[k],'satuan','g','qty',500,'harga_satuan',50+j))
        into baris from generate_series(n,n+2) k;
      dokumen := jsonb_build_object('tanggal',tgl,'supplier_id',supplier[(i+j)%30+1],'baris',baris);
      perform public.ck_simpan_po(dokumen);
      perform public.ck_simpan_faktur(dokumen);
    end loop;
    select jsonb_agg(jsonb_build_object('produk_id',produk[(i+g.nomor*7)%30+1],'batch',1,'pic','Tim uji'))
      into baris from generate_series(1,3) g(nomor);
    -- Rencana historis mewakili dokumen yang dibuat pada harinya. RPC menolak tanggal lampau.
    hasil := public.ck_simpan_rencana(jsonb_build_object('tanggal',hari+1,'baris',baris));
    rencana := (hasil->>'id')::uuid;
    update ck.rencana_produksi set tanggal=tgl,nomor='RPUJI-'||to_char(tgl,'YYYYMMDD') where id=rencana;
    for r in select id,produk_id from ck.rencana_baris where rencana_id=rencana loop
      n := array_position(produk,r.produk_id);
      hasil := public.ck_simpan_log_masak(jsonb_build_object('tanggal',tgl,'rencana_baris_id',r.id,'hasil_real',1000));
      log := (hasil->>'id')::uuid;
      perform public.ck_simpan_packing(jsonb_build_object('log_id',log,'tanggal',tgl,'pic','Tim uji',
        'baris',jsonb_build_array(jsonb_build_object('varian_id',varian[n],'jumlah',10))));
      perform public.ck_selesaikan_log(jsonb_build_object('id',log));
      if n%2=0 then
        perform public.ck_final_penjualan(jsonb_build_object('tanggal',tgl,'pembeli_id',pembeli[n%10+1],
          'baris',jsonb_build_array(jsonb_build_object('jenis_item','produk','item_id',varian[n],'qty',2))));
      end if;
    end loop;
    if i%7=0 then
      select jsonb_agg(jsonb_build_object('item_id',bahan[k],'rincian_satuan',jsonb_build_object('g',100000)))
        into baris from generate_series(i,i+9) k;
      perform public.ck_simpan_opname(jsonb_build_object('tanggal',tgl,'baris',baris));
    end if;
  end loop;
end $$;
commit;
