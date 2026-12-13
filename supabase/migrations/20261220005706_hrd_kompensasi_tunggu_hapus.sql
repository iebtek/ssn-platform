-- Pembayaran Kompensasi baru tetap mengikuti pembatalan P44. Saat ada
-- bukti P57, antrean menunggu semua catatan yang pernah dibatalkan.
create or replace function fin.wallet_boleh_akun(b fin.wallet_bayar, akun_kirim text) returns boolean
language sql stable set search_path='' as $$
  select case
    when b.kompensasi is not null and b.batal_pada is null
      and exists(select from hrd.p57_kompensasi_bukti p where p.wallet_bayar=b.id)
      and exists(select from fin.wallet_bayar lama join fin.wallet_catatan c on c.bayar=lama.id
        where lama.kompensasi=b.kompensasi and lama.batal_pada is not null and c.status<>'selesai')
      then false
    when b.transfer_karyawan is null then fin.wallet_boleh_pembayaran(b.pembayaran,akun_kirim)
    when b.batal_pada is null and fin.p57_tunggu_hapus_lama(b.transfer_karyawan) then false
    when exists(select from fin.wallet_tes_staging) then coalesce(
      b.transfer_karyawan=(select transfer_karyawan_tes from fin.wallet_tes_staging)
        and akun_kirim=fin.akun_kasir_tes(),false)
    else true end
$$;
