-- Tidak ada sesi uji sampai operator Staging membuat satu baris melalui workflow.
create table fin.wallet_tes_staging (
  tunggal boolean primary key default true check (tunggal),
  pembayaran_tes uuid references fin.pembayaran(id)
);
create table fin.wallet_jadwal_ditahan (
  pembayaran_id uuid primary key references fin.pembayaran(id) on delete cascade,
  coba_pada timestamptz not null
);
alter table fin.wallet_tes_staging enable row level security;
alter table fin.wallet_jadwal_ditahan enable row level security;
revoke all on fin.wallet_tes_staging,fin.wallet_jadwal_ditahan from public,anon,authenticated,service_role;

create function fin.akun_kasir_tes() returns text
language sql stable set search_path='' as $$
  select min(id_akun) from fin.wallet_akun_diizinkan
  where tersedia and lower(btrim(nama))='kasir'
  having count(*)=1
$$;
revoke all on function fin.akun_kasir_tes() from public,anon,authenticated;

create or replace function fin.akun_bayar() returns table(id text,nama text)
language sql stable set search_path='' as $$
  select a.id_akun,a.nama from fin.wallet_akun_diizinkan a where a.tersedia and
    case when exists(select from fin.wallet_tes_staging) then a.id_akun=fin.akun_kasir_tes() else a.diizinkan end
  order by a.dipakai_terakhir desc nulls last,a.nama,a.id_akun
$$;

create function fin.tahan_pembayaran_selama_tes() returns trigger
language plpgsql set search_path='' as $$
declare
  tes uuid;
begin
  if new.status_wallet<>'belum_tercatat' or new.transaksi_wallet_id is not null then return new; end if;
  select pembayaran_tes into tes from fin.wallet_tes_staging where tunggal for update;
  if not found or new.id=tes then return new; end if;
  insert into fin.wallet_jadwal_ditahan values(new.id,new.wallet_coba_pada) on conflict do nothing;
  new.wallet_coba_pada:='infinity';
  return new;
end $$;
revoke all on function fin.tahan_pembayaran_selama_tes() from public,anon,authenticated;

create function fin.kunci_pembayaran_tes() returns trigger
language plpgsql set search_path='' as $$
declare
  tes uuid;
begin
  if new.status_wallet<>'belum_tercatat' or new.transaksi_wallet_id is not null then return null; end if;
  select pembayaran_tes into tes from fin.wallet_tes_staging where tunggal for update;
  if not found then return null; end if;
  if tes is null and new.peran_pembayar='owner' and new.total=1000 and new.akun_wallet=fin.akun_kasir_tes()
    and new.catatan ~* '\mTES\M' then
    update fin.wallet_tes_staging set pembayaran_tes=new.id where tunggal;
  else
    update fin.pembayaran set wallet_coba_pada=new.wallet_coba_pada where id=new.id;
  end if;
  return null;
end $$;
revoke all on function fin.kunci_pembayaran_tes() from public,anon,authenticated;
create trigger wallet_tahan_perubahan before update of wallet_coba_pada,status_wallet on fin.pembayaran
for each row execute function fin.tahan_pembayaran_selama_tes();
create trigger wallet_tahan_pembayaran_baru after insert on fin.pembayaran
for each row execute function fin.kunci_pembayaran_tes();
