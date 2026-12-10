create table hrd.wallet_outlet (
  outlet_id text primary key references hrd.outlet(id) check (outlet_id in ('01','02','03','04','05')),
  akun text not null unique references fin.wallet_akun_diizinkan(id_akun)
);
create table hrd.wallet_kompensasi (
  id uuid primary key references hrd.pengajuan_kompensasi(id),
  status text not null default 'belum' check (status in ('belum','gagal','tercatat')),
  akun text,
  klaim uuid,
  wallet_id text unique,
  galat text,
  upaya integer not null default 0,
  perlu_cocok boolean not null default false,
  coba_pada timestamptz not null default statement_timestamp()
);
alter table hrd.wallet_outlet enable row level security;
alter table hrd.wallet_kompensasi enable row level security;
revoke all on hrd.wallet_outlet,hrd.wallet_kompensasi from public,anon,authenticated,service_role;

create function public.hrd_m2_wallet_pengaturan(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform hrd.periksa(array['owner']::public.peran[]);
  return (select jsonb_agg(jsonb_build_object('outlet',o.id,'nama',o.nama,'akun',w.akun) order by o.id)
    from hrd.outlet o left join hrd.wallet_outlet w on w.outlet_id=o.id
    where o.id in ('01','02','03','04','05'));
end $$;

create function public.hrd_m2_wallet_simpan(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  pemetaan jsonb := data->'outlet';
begin
  perform hrd.periksa(array['owner']::public.peran[]);
  if data->>'aksi'='putuskan' then perform public.fin_simpan_pengaturan_wallet(data); return; end if;
  if jsonb_typeof(pemetaan) is distinct from 'object' or
    exists(select from jsonb_each_text(pemetaan) p(outlet,akun) where outlet not in ('01','02','03','04','05')
      or (nullif(p.akun,'') is not null and (data->'akun' ? p.akun or not exists(
        select from fin.wallet_akun_diizinkan a where a.id_akun=p.akun and a.tersedia)))) then
    raise exception 'Pilih akun outlet yang tersedia dan terpisah dari akun supplier.';
  end if;
  if exists(select from jsonb_each_text(pemetaan) p(outlet,akun) where nullif(p.akun,'') is not null
    group by p.akun having count(*)>1) then
    raise exception 'Tiap outlet harus memakai akun Wallet yang berbeda.';
  end if;
  perform public.fin_simpan_pengaturan_wallet(data);
  delete from hrd.wallet_outlet where outlet_id in ('01','02','03','04','05');
  insert into hrd.wallet_outlet(outlet_id,akun)
  select outlet,akun from jsonb_each_text(pemetaan) p(outlet,akun) where nullif(akun,'') is not null;
end $$;

create or replace function fin.akun_bayar() returns table(id text,nama text)
language sql stable set search_path='' as $$
  select a.id_akun,a.nama from fin.wallet_akun_diizinkan a where a.tersedia
    and case when exists(select from fin.wallet_tes_staging) then a.id_akun=fin.akun_kasir_tes() else a.diizinkan end
    and not exists(select from hrd.wallet_outlet o where o.akun=a.id_akun)
  order by a.dipakai_terakhir desc nulls last,a.nama,a.id_akun
$$;

create function public.hrd_m2_wallet_status(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform hrd.periksa(array['owner','manager','finance']::public.peran[]);
  return coalesce((select jsonb_object_agg(a.id,jsonb_build_object('wallet_status',q.status,'wallet_galat',q.galat,
    'akun_wallet',w.nama)) from hrd.pengajuan a join hrd.pengajuan_kompensasi k on k.id=a.id
    left join hrd.wallet_kompensasi q on q.id=a.id left join hrd.wallet_outlet o on o.outlet_id=a.outlet_id
    left join fin.wallet_akun_diizinkan w on w.id_akun=coalesce(q.akun,o.akun)
    where a.status in ('Disetujui','Ditransfer')),'{}'::jsonb);
end $$;

create function hrd.m2_antre_wallet() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if old.ditransfer is null and new.ditransfer is not null then
    insert into hrd.wallet_kompensasi(id) values(new.id) on conflict do nothing;
    perform fin.bangunkan_wallet();
  end if;
  return new;
end $$;
create trigger antre_wallet_kompensasi after update of ditransfer on hrd.pengajuan_kompensasi
for each row execute function hrd.m2_antre_wallet();

create function public.hrd_m2_wallet_ambil(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  w fin.pengaturan_wallet;
  q hrd.wallet_kompensasi;
  rincian record;
  token_wallet text;
  k uuid := gen_random_uuid();
begin
  select * into w from fin.pengaturan_wallet where tunggal for update;
  if w.token_id is null or w.terputus_pada is not null or w.tahan_sampai>now() or w.pekerja_sampai>now()
    or w.generasi_daftar is distinct from w.generasi then return null; end if;
  select * into q from hrd.wallet_kompensasi where status='belum' and coba_pada<=now()
    order by coba_pada,id limit 1 for update;
  if not found then return null; end if;
  select k.nominal,k.ditransfer,a.nomor,coalesce(q.akun,o.akun) akun into strict rincian
    from hrd.pengajuan_kompensasi k join hrd.pengajuan a on a.id=k.id
    left join hrd.wallet_outlet o on o.outlet_id=a.outlet_id where k.id=q.id;
  if rincian.akun is null then
    update hrd.wallet_kompensasi set status='gagal',galat='Akun Wallet outlet belum dipilih.' where id=q.id;
    return null;
  end if;
  select decrypted_secret into token_wallet from vault.decrypted_secrets where id=w.token_id;
  if token_wallet is null then return null; end if;
  update fin.pengaturan_wallet set pekerja=k,pekerja_sampai=clock_timestamp()+interval '5 minutes',
    pembayaran_aktif=null where tunggal;
  update hrd.wallet_kompensasi set akun=rincian.akun,klaim=k,perlu_cocok=true,upaya=least(upaya+1,4) where id=q.id;
  return jsonb_build_object('klaim',k,'generasi',w.generasi,'token',token_wallet,'bayar',jsonb_build_object(
    'kompensasi',true,'akun',rincian.akun,'metode','transfer','kategori',null,'kategori_ambigu',false,
    'total',rincian.nominal,'waktu',rincian.ditransfer,'catatan','Kompensasi HRD · '||rincian.nomor,
    'cocokkan',q.perlu_cocok,'boleh_post',q.upaya<4));
end $$;

create function public.hrd_m2_wallet_selesai(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  w fin.pengaturan_wallet;
  q hrd.wallet_kompensasi;
  hasil text := data->>'hasil';
  kode text := data->>'kode';
  cocok boolean := coalesce((data->>'cocokkan')::boolean,false);
  tunggu interval:=make_interval(secs=>greatest(0,coalesce((data->>'tunggu')::double precision,0)));
begin
  select * into w from fin.pengaturan_wallet where tunggal and pekerja=(data->>'klaim')::uuid for update;
  if not found then return; end if;
  select * into q from hrd.wallet_kompensasi where klaim=w.pekerja for update;
  if not found then return; end if;
  if hasil='tercatat' and nullif(data->>'id_wallet','') is not null then
    update hrd.wallet_kompensasi set status='tercatat',wallet_id=data->>'id_wallet',galat=null,perlu_cocok=false,klaim=null where id=q.id;
  elsif hasil='terputus' or (hasil='ulang' and q.upaya<4) then
    update hrd.wallet_kompensasi set perlu_cocok=cocok,klaim=null,
      coba_pada=now()+greatest(tunggu,interval '1 minute') where id=q.id;
  else
    update hrd.wallet_kompensasi set status='gagal',perlu_cocok=cocok,klaim=null,
      galat=case kode when 'kategori_hilang' then 'Kategori Beban Karyawan tidak ada di Wallet.'
        when 'kategori_ambigu' then 'Ada lebih dari satu kategori induk Beban Karyawan di Wallet.'
        when 'hierarki_kategori' then 'Wallet tidak memberi informasi induk kategori Beban Karyawan.'
        when 'tidak_pasti' then 'Catatan belum terkonfirmasi di Wallet. Coba lagi untuk memeriksa.'
        else 'Wallet belum bisa mencatat kompensasi.' end where id=q.id;
  end if;
  update fin.pengaturan_wallet set pekerja=null,pekerja_sampai=null,pembayaran_aktif=null,
    terputus_pada=case when hasil='terputus' and w.generasi=(data->>'generasi')::uuid then coalesce(terputus_pada,now()) else terputus_pada end,
    tahan_sampai=case when tunggu>interval '0' then greatest(tahan_sampai,now()+tunggu) else tahan_sampai end
  where tunggal;
end $$;

create function public.hrd_m2_wallet_ulang(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
begin
  perform hrd.periksa(array['finance']::public.peran[]);
  update hrd.wallet_kompensasi set status='belum',galat=null,upaya=0,coba_pada=now(),
    akun=case when perlu_cocok then akun else null end
    where id=(data->>'id')::uuid and status='gagal';
  if not found then raise exception 'Hanya catatan Wallet yang gagal bisa dicoba lagi.'; end if;
  perform fin.bangunkan_wallet();
end $$;

revoke all on function hrd.m2_antre_wallet(),public.hrd_m2_wallet_pengaturan(jsonb),public.hrd_m2_wallet_simpan(jsonb),
  public.hrd_m2_wallet_status(jsonb),public.hrd_m2_wallet_ulang(jsonb),public.hrd_m2_wallet_ambil(jsonb),
  public.hrd_m2_wallet_selesai(jsonb) from public,anon,authenticated,service_role;
grant execute on function public.hrd_m2_wallet_pengaturan(jsonb),public.hrd_m2_wallet_simpan(jsonb),
  public.hrd_m2_wallet_status(jsonb),public.hrd_m2_wallet_ulang(jsonb) to authenticated;
grant execute on function public.hrd_m2_wallet_ambil(jsonb),public.hrd_m2_wallet_selesai(jsonb) to service_role;

create or replace function fin.bangunkan_wallet() returns void
language plpgsql security definer set search_path='' as $$
declare
  alamat text;
  otorisasi text;
begin
  if to_regnamespace('net') is null or not exists (
    select from fin.pengaturan_wallet w where w.token_id is not null and w.terputus_pada is null
      and coalesce(w.tahan_sampai,'-infinity')<=now()
      and coalesce(w.pekerja_sampai,'-infinity')<=now()
      and (w.ambil_daftar_pada<=now() or (w.generasi_daftar=w.generasi and exists (
        select from fin.pembayaran where status_wallet='belum_tercatat'
          and transaksi_wallet_id is null and wallet_coba_pada<=now()
      )) or (w.generasi_daftar=w.generasi and exists (
        select from hrd.wallet_kompensasi where status='belum' and coba_pada<=now()
      )))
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
