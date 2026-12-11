-- Hanya pembayaran dan akun yang diizinkan dalam sesi tes yang membangunkan
-- pekerja atau dihitung sebagai kiriman tertahan.
create function fin.wallet_boleh_pembayaran(id_bayar uuid, akun text) returns boolean
language sql stable set search_path='' as $$
  select case when exists(select from fin.wallet_tes_staging) then coalesce(
    id_bayar=(select pembayaran_tes from fin.wallet_tes_staging)
      and akun=fin.akun_kasir_tes(),false) else true end
$$;

create or replace function fin.wallet_boleh_akun(b fin.wallet_bayar, akun_kirim text) returns boolean
language sql stable set search_path='' as $$
  select fin.wallet_boleh_pembayaran(b.pembayaran,akun_kirim)
$$;

create function fin.wallet_perlu_bangun(w fin.pengaturan_wallet) returns boolean
language sql stable set search_path='' as $$
  select w.token_id is not null and coalesce(w.pekerja_sampai,'-infinity')<=now() and (
    (w.protokol_p44 and exists(
      select from fin.wallet_catatan c join fin.wallet_bayar b on b.id=c.bayar
      where c.status in ('menunggu','hapus') and c.mulai+interval '24 hours'<=now()
        and fin.wallet_boleh_akun(b,coalesce(c.akun_kirim,b.akun))
    )) or (w.terputus_pada is null and coalesce(w.tahan_sampai,'-infinity')<=now() and (
      w.ambil_daftar_pada<=now() or (w.generasi_daftar=w.generasi and (
        (w.protokol_p44 and exists(
          select from fin.wallet_catatan c join fin.wallet_bayar b on b.id=c.bayar
          where c.status in ('menunggu','hapus') and c.coba_pada<=now()
            and fin.wallet_boleh_akun(b,b.akun) and fin.wallet_boleh_akun(b,coalesce(c.akun_kirim,b.akun))
        )) or exists(
          select from fin.pembayaran p where p.status_wallet='belum_tercatat' and p.transaksi_wallet_id is null
            and (w.protokol_p44 or p.wallet_coba_pada<=now()) and fin.wallet_boleh_pembayaran(p.id,p.akun_wallet)
            and not exists(select from fin.wallet_bayar b where b.pembayaran=p.id)
        ) or exists(
          select from hrd.wallet_kompensasi q
          where q.status='belum' and (w.protokol_p44 or q.coba_pada<=now())
            and fin.wallet_boleh_pembayaran(null,q.akun)
            and not exists(select from fin.wallet_bayar b where b.kompensasi=q.id and b.batal_pada is null)
        )
      ))
    ))
  )
$$;

revoke all on function fin.wallet_boleh_pembayaran(uuid,text),fin.wallet_perlu_bangun(fin.pengaturan_wallet)
from public,anon,authenticated,service_role;

create or replace function fin.bangunkan_wallet() returns void
language plpgsql security definer set search_path='' as $$
declare
  alamat text;
  otorisasi text;
begin
  if to_regnamespace('net') is null or not exists(
    select from fin.pengaturan_wallet w where w.tunggal and fin.wallet_perlu_bangun(w)
  ) then return; end if;
  select decrypted_secret into alamat from vault.decrypted_secrets where name='wallet_project_url';
  select decrypted_secret into otorisasi from vault.decrypted_secrets where name='wallet_cron_secret';
  if nullif(alamat,'') is null or nullif(otorisasi,'') is null then return; end if;
  perform net.http_post(
    url := rtrim(alamat,'/')||'/functions/v1/wallet-kirim',
    headers := jsonb_build_object('Content-Type','application/json','x-wallet-cron',otorisasi),
    body := '{}'::jsonb, timeout_milliseconds := 60000
  );
exception when others then
  -- Pembayaran tetap sah jika pemicu jaringan gagal. Cron memeriksa kembali antrean.
  return;
end $$;

create or replace function public.fin_ringkasan_wallet() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not public.fin_boleh_bayar() then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
  return (select jsonb_build_object('tersambung',token_id is not null and terputus_pada is null,
    'terputus_pada',terputus_pada,
    'menunggu',(select count(*) from fin.pembayaran p where p.status_wallet='belum_tercatat'
      and fin.wallet_boleh_pembayaran(p.id,p.akun_wallet)
      and not exists(select from fin.wallet_bayar b where b.pembayaran=p.id))
    +(select count(*) from hrd.wallet_kompensasi k where k.status='belum'
      and fin.wallet_boleh_pembayaran(null,k.akun)
      and not exists(select from fin.wallet_bayar b where b.kompensasi=k.id and b.batal_pada is null))
    +(select count(distinct c.bayar) from fin.wallet_catatan c join fin.wallet_bayar b on b.id=c.bayar
      where c.status in ('menunggu','hapus')
        and fin.wallet_boleh_akun(b,b.akun) and fin.wallet_boleh_akun(b,coalesce(c.akun_kirim,b.akun))))
    from fin.pengaturan_wallet where tunggal);
end $$;
