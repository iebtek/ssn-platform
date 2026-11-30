-- Katalog sudah bergabung ke saldo. Pakai modal yang ikut terbaca, dengan aturan hasil sampingan yang sama.
create or replace function public.ck_data_produksi(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform ck.periksa_akses();
  return jsonb_build_object(
    'versi', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id',v.id,'produk_id',p.id,'nama',p.nama,'jenis',p.jenis_produk,'satuan',p.satuan_hasil,
        'nomor',v.nomor,'aktif',v.status='Aktif' and p.status='aktif','hasil_standar',v.hasil_standar,
        'toleransi',v.toleransi_waste_pct,'biaya',v.biaya_tambahan_pct,'sampingan',v.hasil_sampingan_id,
        'bahan',coalesce((select jsonb_agg(to_jsonb(r) order by r.urutan) from ck.resep_baris r where r.versi_id=v.id),'[]'),
        'kemasan',coalesce((select jsonb_agg(jsonb_build_object(
          'id',vp.id,'nama',a.nama,'produk',vp.nama,'satuan',s.nama,'isi',k.isi,
          'aktif',vp.status='aktif' and vp.dihapus_pada is null,
          'bahan',coalesce((select jsonb_agg(jsonb_build_object('id',b.bahan_id,'jumlah',b.jumlah)
            order by b.urutan) from ck.acuan_packing_bahan b where b.acuan_packing_id=a.id),'[]'))
          order by k.urutan)
          from ck.resep_kemasan k join ck.produk vp on vp.id=k.varian_id
          join ck.acuan_packing a on a.id=k.acuan_packing_id
          join ck.satuan_kemasan s on s.id=a.satuan_kemasan_id where k.versi_id=v.id),'[]')
      ) order by p.nama,v.nomor)
      from ck.resep_versi v join ck.produk p on p.id=v.produk_id
      where (v.status='Aktif' and p.dihapus_pada is null)
        or exists(select from ck.rencana_baris r where r.versi_id=v.id)
        or exists(select from ck.log_produksi l where l.versi_id=v.id)
    ),'[]'),
    'barang',coalesce((
      select jsonb_agg(jsonb_build_object('id',x.item_id,'nama',x.nama,'satuan',x.satuan,
        'saldo',x.saldo,'harga',coalesce(x.harga,0)))
      from (
        select b.id item_id,'bahan'::ck.jenis_item jenis_item,b.nama,u.satuan,coalesce(s.saldo,0) saldo,s.harga_modal harga
        from ck.bahan b left join ck.bahan_satuan u on u.bahan_id=b.id and u.urutan=1
        left join ck.stok_saldo s on s.jenis_item='bahan' and s.item_id=b.id
        union all
        select p.id,'produk'::ck.jenis_item,p.nama,p.satuan_hasil,coalesce(s.saldo,0),
          case when p.jenis_produk='Sub Produk' and ck.adalah_hasil_sampingan(p.id) then 0 else s.harga_modal end
        from ck.produk p left join ck.stok_saldo s on s.jenis_item='produk' and s.item_id=p.id
      ) x
    ),'[]')
  );
end $$;

-- Daftar Rencana tetap membawa PIC dan rencana kemasan untuk membuka Log.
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
          'prioritas',b.prioritas,'alasan_void',b.alasan_void,'packing',(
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

-- Daftar Log cukup membawa status dan angka yang dipakai tabel. Detail tetap membaca semua kolom.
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
    'sisa_belum_dikemas',l.hasil_real-u.terpakai,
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
