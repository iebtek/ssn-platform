create or replace function public.hrd_m2_wallet_simpan(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  pemetaan jsonb := data->'outlet';
  akun_supplier jsonb;
begin
  perform hrd.periksa(array['owner']::public.peran[]);
  if data->>'aksi'='putuskan' then perform public.fin_simpan_pengaturan_wallet(data); return; end if;
  perform 1 from fin.pengaturan_wallet where tunggal for update;
  akun_supplier:=case when data->>'aksi' in ('outlet','sambungan') then
    (select coalesce(jsonb_agg(id_akun),'[]') from fin.wallet_akun_diizinkan where diizinkan)
    else data->'akun' end;
  -- Simpan Sambungan membaca izin supplier terbaru di bawah kunci yang sama dengan Simpan Akun.
  if data->>'aksi'='sambungan' then
    if not (data ? 'token') then return; end if;
    data:=jsonb_build_object('aksi','simpan','akun',akun_supplier,'token',data->'token');
    pemetaan:=null;
  end if;
  if pemetaan is null then
    if exists(select from hrd.wallet_outlet o where akun_supplier ? o.akun) then
      raise exception 'Pilih akun outlet yang tersedia dan terpisah dari akun supplier.';
    end if;
    perform public.fin_simpan_pengaturan_wallet(data);
    return;
  end if;
  if jsonb_typeof(pemetaan) is distinct from 'object' or
    exists(select from jsonb_each_text(pemetaan) p(outlet,akun) where outlet not in ('00','01','02','03','04','05','HO')
      or (nullif(p.akun,'') is not null and (akun_supplier ? p.akun or not exists(
        select from fin.wallet_akun_diizinkan a where a.id_akun=p.akun and a.tersedia)))) then
    raise exception 'Pilih akun outlet yang tersedia dan terpisah dari akun supplier.';
  end if;
  if exists(select from jsonb_each_text(pemetaan) p(outlet,akun) where nullif(p.akun,'') is not null
    group by p.akun having count(*)>1) then
    raise exception 'Tiap outlet harus memakai akun Wallet yang berbeda.';
  end if;
  if data->>'aksi' is distinct from 'outlet' then perform public.fin_simpan_pengaturan_wallet(data); end if;
  delete from hrd.wallet_outlet where outlet_id in ('00','01','02','03','04','05','HO');
  insert into hrd.wallet_outlet(outlet_id,akun)
  select outlet,akun from jsonb_each_text(pemetaan) p(outlet,akun) where nullif(akun,'') is not null;
end $$;
