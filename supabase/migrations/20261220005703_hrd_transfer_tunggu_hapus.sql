-- Bayar ulang boleh dicatat segera di aplikasi. Wallet menunggu catatan
-- percobaan sebelumnya selesai dihapus, termasuk saat pemulihan manual.
create function fin.p57_tunggu_hapus_lama(p_transfer uuid) returns boolean
language sql stable set search_path='' as $$
  select exists(
    select from hrd.p57_transfer baru join hrd.p57_transfer lama on
      (lama.bulan,lama.karyawan_id,lama.jenis)=(baru.bulan,baru.karyawan_id,baru.jenis)
      and lama.voucher_id is not distinct from baru.voucher_id and lama.batal_pada is not null
    join fin.wallet_bayar b on b.transfer_karyawan=lama.id
    join fin.wallet_catatan c on c.bayar=b.id and c.status<>'selesai'
    where baru.id=p_transfer
  )
$$;
revoke all on function fin.p57_tunggu_hapus_lama(uuid) from public,anon,authenticated,service_role;

create or replace function fin.wallet_boleh_akun(b fin.wallet_bayar, akun_kirim text) returns boolean
language sql stable set search_path='' as $$
  select case
    when b.transfer_karyawan is null then fin.wallet_boleh_pembayaran(b.pembayaran,akun_kirim)
    when b.batal_pada is null and fin.p57_tunggu_hapus_lama(b.transfer_karyawan) then false
    when exists(select from fin.wallet_tes_staging) then coalesce(
      b.transfer_karyawan=(select transfer_karyawan_tes from fin.wallet_tes_staging)
        and akun_kirim=fin.akun_kasir_tes(),false)
    else true end
$$;
