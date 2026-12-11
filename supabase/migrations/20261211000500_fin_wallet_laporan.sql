create function fin.wallet_galat_bayar(id_bayar uuid) returns text
language sql stable set search_path='' as $$
  select string_agg(case when admin then 'Biaya admin: ' else '' end || galat,' · ' order by admin)
  from fin.wallet_catatan where bayar=id_bayar and galat is not null
$$;
revoke all on function fin.wallet_galat_bayar(uuid) from public,anon,authenticated;

create or replace function public.fin_laporan_pembayaran() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not coalesce(public.peran_saya()::text in ('owner','manager','finance','purchasing'),false) then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  return (select coalesce(jsonb_agg(jsonb_build_object(
    'id',p.id,'nomor',p.nomor,'tanggal',p.tanggal,'supplier',s.nama,
    'faktur',(select coalesce(jsonb_agg(f.nomor order by f.nomor),'[]')
      from fin.pembayaran_faktur l join ck.faktur f on f.id=l.faktur_id where l.pembayaran_id=p.id),
    'metode',p.metode,'akun',coalesce(a.nama,b.akun,p.akun_wallet),'akun_id',coalesce(b.akun,p.akun_wallet),
    'kategori_id',coalesce(b.kategori_id,p.kategori_wallet_id,fin.id_kategori_wallet(p.kategori_wallet)),
    'total',p.total,'biaya_admin',p.biaya_admin,'peran',p.peran_pembayar,
    'nama_pembayar',nullif(u.raw_user_meta_data->>'full_name',''),
    'status_wallet',case when b.id is null then p.status_wallet else fin.wallet_status_bayar(b) end,
    'pesan_wallet',case when b.id is null then p.wallet_pesan else fin.wallet_galat_bayar(b.id) end,'bukti',p.bukti,
    'batal_pada',b.batal_pada,'alasan_batal',b.alasan_batal
  ) order by p.tanggal desc,p.nomor desc),'[]')
  from fin.pembayaran p join ck.supplier s on s.id=p.supplier_id join auth.users u on u.id=p.dibuat_oleh
  left join fin.wallet_bayar b on b.pembayaran=p.id
  left join fin.wallet_akun_diizinkan a on a.id_akun=coalesce(b.akun,p.akun_wallet));
end $$;

create or replace function public.fin_info_bayar(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform ck.periksa_baca();
  return (select jsonb_build_object('nomor',p.nomor,'tanggal',p.tanggal,'metode',p.metode,
    'status_wallet',case when b.id is null then p.status_wallet else fin.wallet_status_bayar(b) end,
    'pesan_wallet',case when b.id is null then p.wallet_pesan else fin.wallet_galat_bayar(b.id) end,
    'bukti',p.bukti,'total',p.total,'jumlah',(select count(*) from fin.pembayaran_faktur x where x.pembayaran_id=p.id),
    'pelaku',coalesce(nullif(u.raw_user_meta_data->>'full_name',''),'Pengguna'))
    from fin.pembayaran_faktur pf join fin.pembayaran p on p.id=pf.pembayaran_id join auth.users u on u.id=p.dibuat_oleh
    left join fin.wallet_bayar b on b.pembayaran=p.id
    where pf.faktur_id=(data->>'faktur')::uuid and pf.batal_pada is null);
end $$;

create or replace function public.fin_ringkasan_wallet() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not public.fin_boleh_bayar() then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
  return (select jsonb_build_object('tersambung',token_id is not null and terputus_pada is null,
    'terputus_pada',terputus_pada,
    'menunggu',(select count(*) from fin.pembayaran p where p.status_wallet='belum_tercatat'
      and not exists(select from fin.wallet_bayar b where b.pembayaran=p.id))
    +(select count(*) from hrd.wallet_kompensasi k where k.status='belum'
      and not exists(select from fin.wallet_bayar b where b.kompensasi=k.id and b.batal_pada is null))
    +(select count(distinct bayar) from fin.wallet_catatan where status in ('menunggu','hapus')))
    from fin.pengaturan_wallet where tunggal);
end $$;

create or replace function public.hrd_m2_wallet_status(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform hrd.periksa(array['owner','manager','finance']::public.peran[]);
  return coalesce((select jsonb_object_agg(a.id,jsonb_build_object(
    'wallet_status',case when b.id is not null then fin.wallet_status_bayar(b) else q.status end,
    'wallet_galat',case when b.id is not null then fin.wallet_galat_bayar(b.id) else q.galat end,
    'akun_wallet',w.nama,'akun_id',coalesce(b.akun,q.akun,o.akun),'kategori_id',b.kategori_id,
    'wallet_bayar',b.id,'biaya_admin',k.biaya_admin,'dibayar_pada',k.ditransfer,
    'wallet_hapus_lama',coalesce((select jsonb_agg(jsonb_build_object('id',lama.id,'nomor',lama.nomor,
        'status',fin.wallet_status_bayar(lama)) order by lama.batal_pada)
      from fin.wallet_bayar lama where lama.kompensasi=a.id and lama.batal_pada is not null
        and lama.id is distinct from b.id and fin.wallet_status_bayar(lama) in ('hapus_manual','gagal_hapus')), '[]'::jsonb)
    )) from hrd.pengajuan a join hrd.pengajuan_kompensasi k on k.id=a.id
    left join hrd.wallet_kompensasi q on q.id=a.id left join hrd.wallet_outlet o on o.outlet_id=a.outlet_id
    left join lateral (select x.* from fin.wallet_bayar x where x.kompensasi=a.id
      and (x.batal_pada is null or k.ditransfer is null) order by x.batal_pada desc nulls first limit 1) b on true
    left join fin.wallet_akun_diizinkan w on w.id_akun=coalesce(b.akun,q.akun,o.akun)
    where a.status in ('Disetujui','Ditransfer')),'{}'::jsonb);
end $$;
