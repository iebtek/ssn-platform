create or replace function public.fin_laporan_pembayaran() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not coalesce(public.peran_saya()::text in ('owner','manager','finance','purchasing'),false) then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  return (select coalesce(jsonb_agg(jsonb_build_object(
    'id',p.id,'nomor',p.nomor,'tanggal',p.tanggal,'supplier',s.nama,
    'faktur',f.nomor,
    'faktur_rincian',case when public.boleh_buka_ck() then f.rincian end,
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
  left join fin.wallet_akun_diizinkan a on a.id_akun=coalesce(b.akun,p.akun_wallet)
  cross join lateral (
    select coalesce(jsonb_agg(f.nomor order by f.nomor),'[]') as nomor,
      coalesce(jsonb_agg(jsonb_build_object('id',f.id,'nomor',f.nomor) order by f.nomor),'[]') as rincian
    from fin.pembayaran_faktur l join ck.faktur f on f.id=l.faktur_id
    where l.pembayaran_id=p.id
  ) f);
end $$;
