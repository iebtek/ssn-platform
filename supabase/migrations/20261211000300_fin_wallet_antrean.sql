-- Satu pembayaran memiliki satu atau dua catatan Wallet, masing-masing dengan
-- klaim, jadwal ulang, ID, dan status tersendiri.
alter table fin.pengaturan_wallet add column protokol_p44 boolean not null default false;
create table fin.wallet_bayar (
  id uuid primary key default gen_random_uuid(),
  pembayaran uuid unique references fin.pembayaran(id),
  kompensasi uuid references hrd.pengajuan_kompensasi(id),
  nomor text not null unique,
  akun text,
  kategori_id text,
  kategori_nama text not null,
  metode text,
  waktu timestamptz not null,
  batal_pada timestamptz,
  batal_oleh uuid references auth.users,
  alasan_batal text,
  check ((pembayaran is null) <> (kompensasi is null))
);
create unique index wallet_kompensasi_aktif on fin.wallet_bayar(kompensasi) where batal_pada is null;
create table fin.wallet_catatan (
  bayar uuid not null references fin.wallet_bayar(id),
  admin boolean not null,
  jumlah numeric not null,
  catatan text not null,
  catatan_lama text,
  status text not null check (status in ('menunggu','gagal','tercatat','manual','hapus','gagal_hapus','hapus_manual','selesai')),
  wallet_id text unique,
  akun_kirim text,
  perlu_cocok boolean not null default false,
  upaya integer not null default 0,
  mulai timestamptz not null default now(),
  coba_pada timestamptz not null default now(),
  klaim uuid unique,
  galat text,
  primary key (bayar,admin)
);
create index wallet_catatan_siap on fin.wallet_catatan(coba_pada,bayar) where status in ('menunggu','hapus');
alter table fin.wallet_bayar enable row level security;
alter table fin.wallet_catatan enable row level security;
revoke all on fin.wallet_bayar,fin.wallet_catatan from public,anon,authenticated,service_role;

-- Pemanggil memegang kunci pengaturan, sehingga pemindahan tidak berlomba
-- dengan klaim protokol lama. Setelah pindah, riwayat sumber tetap tersedia.
create function fin.wallet_salin_bayar(p fin.pembayaran) returns uuid
language plpgsql set search_path='' as $$
declare
  id_bayar uuid;
begin
  insert into fin.wallet_bayar(pembayaran,nomor,akun,kategori_id,kategori_nama,metode,waktu)
  values(p.id,p.nomor,p.akun_wallet,p.kategori_wallet_id,p.kategori_wallet,p.metode,
    (p.tanggal+(p.dibuat_pada at time zone 'Asia/Jakarta')::time) at time zone 'Asia/Jakarta')
  on conflict(pembayaran) do nothing returning id into id_bayar;
  if id_bayar is null then return (select id from fin.wallet_bayar where pembayaran=p.id); end if;
  insert into fin.wallet_catatan(bayar,admin,jumlah,catatan,catatan_lama,status,wallet_id,akun_kirim,perlu_cocok,galat)
  values (id_bayar,false,p.total,fin.ringkas_catatan_wallet(p.catatan,p.nomor),
    coalesce(p.wallet_catatan_lama,p.wallet_catatan),
    case p.status_wallet when 'tercatat' then 'tercatat' when 'gagal' then 'gagal' else 'menunggu' end,
    p.transaksi_wallet_id,case when p.wallet_perlu_cocok or p.transaksi_wallet_id is not null then p.akun_wallet end,
    p.wallet_perlu_cocok,p.wallet_pesan);
  if p.biaya_admin>0 then
    insert into fin.wallet_catatan(bayar,admin,jumlah,catatan,status)
    values (id_bayar,true,p.biaya_admin,'Biaya admin · '||p.nomor,'menunggu');
  end if;
  return id_bayar;
end $$;

create function fin.wallet_salin_kompensasi(id_ajuan uuid) returns uuid
language plpgsql set search_path='' as $$
declare
  k record;
  id_bayar uuid;
  putaran integer;
  nomor_bayar text;
begin
  select id into id_bayar from fin.wallet_bayar where kompensasi=id_ajuan and batal_pada is null;
  if found then return id_bayar; end if;
  select a.nomor,a.outlet_id,c.nominal,c.ditransfer,c.biaya_admin,
    q.status,q.akun,q.wallet_id,q.perlu_cocok,q.galat,o.akun as akun_outlet,t.kategori_id,t.nama_lama
  into strict k from hrd.pengajuan a join hrd.pengajuan_kompensasi c on c.id=a.id
  left join hrd.wallet_kompensasi q on q.id=a.id
  left join hrd.wallet_outlet o on o.outlet_id=a.outlet_id
  cross join hrd.wallet_kategori_transfer t where t.jenis='kompensasi' and a.id=id_ajuan;
  if k.ditransfer is null then return null; end if;
  select count(*)+1 into putaran from fin.wallet_bayar where kompensasi=id_ajuan;
  nomor_bayar:=k.nomor||case when putaran=1 then '' else '.'||putaran::text end;
  insert into fin.wallet_bayar(kompensasi,nomor,akun,kategori_id,kategori_nama,waktu)
  values(id_ajuan,nomor_bayar,coalesce(k.akun,k.akun_outlet),k.kategori_id,k.nama_lama,k.ditransfer) returning id into id_bayar;
  insert into fin.wallet_catatan(bayar,admin,jumlah,catatan,status,wallet_id,akun_kirim,perlu_cocok,galat)
  values(id_bayar,false,k.nominal,'Kompensasi HRD · '||nomor_bayar,
    case k.status when 'tercatat' then 'tercatat' when 'gagal' then 'gagal' else 'menunggu' end,k.wallet_id,k.akun,
    coalesce(k.perlu_cocok,false),k.galat);
  if k.biaya_admin>0 then
    insert into fin.wallet_catatan(bayar,admin,jumlah,catatan,status)
    values(id_bayar,true,k.biaya_admin,'Biaya admin · '||nomor_bayar,'menunggu');
  end if;
  return id_bayar;
end $$;

create function fin.wallet_boleh_akun(b fin.wallet_bayar, akun_kirim text) returns boolean
language sql stable set search_path='' as $$
  select case when exists(select from fin.wallet_tes_staging) then coalesce(
    b.pembayaran=(select pembayaran_tes from fin.wallet_tes_staging)
      and akun_kirim=fin.akun_kasir_tes(),false) else true end
$$;

create function fin.wallet_status_bayar(b fin.wallet_bayar) returns text
language sql stable set search_path='' as $$
  select case
    when bool_or(status='hapus') then 'menghapus'
    when bool_or(status='gagal_hapus') then 'gagal_hapus'
    when bool_or(status='hapus_manual') then 'hapus_manual'
    when b.batal_pada is not null then 'dibatalkan'
    when bool_or(status='gagal') then 'gagal'
    when bool_or(status='menunggu') then 'belum_tercatat'
    when bool_or(status='manual') then 'manual'
    else 'tercatat' end
  from fin.wallet_catatan where bayar=b.id
$$;

create function public.fin_wallet_p44_ambil(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  w fin.pengaturan_wallet;
  b fin.wallet_bayar;
  c fin.wallet_catatan;
  k uuid:=gen_random_uuid();
  token_wallet text;
  kategori text;
  akun text;
begin
  select * into strict w from fin.pengaturan_wallet where tunggal for update;
  if w.pekerja_sampai>statement_timestamp() then return null; end if;
  update fin.pengaturan_wallet set protokol_p44=true where tunggal and not protokol_p44;

  perform fin.wallet_salin_bayar(p) from fin.pembayaran p
  where not exists(select from fin.wallet_bayar b0 where b0.pembayaran=p.id);
  perform fin.wallet_salin_kompensasi(k0.id) from hrd.pengajuan_kompensasi k0
  where k0.ditransfer is not null and not exists(select from fin.wallet_bayar b0 where b0.kompensasi=k0.id and b0.batal_pada is null);

  -- Kedaluwarsa diperiksa juga saat token terputus. Bukti ketidakpastian tetap disimpan.
  update fin.wallet_catatan c0 set status=case c0.status when 'hapus' then 'gagal_hapus' else 'gagal' end,
    galat='Wallet belum selesai setelah 24 jam.',klaim=null
    where c0.status in ('menunggu','hapus') and c0.mulai+interval '24 hours'<=statement_timestamp()
      and (not exists(select from fin.wallet_tes_staging) or exists(
        select from fin.wallet_bayar b0 where b0.id=c0.bayar and fin.wallet_boleh_akun(b0,coalesce(c0.akun_kirim,b0.akun))));

  if w.token_id is null or w.terputus_pada is not null or w.tahan_sampai>statement_timestamp() then return null; end if;
  if w.ambil_daftar_pada<=statement_timestamp() then return public.fin_wallet_ambil('{"versi_catatan":3}'); end if;
  if w.generasi_daftar is distinct from w.generasi then return null; end if;

  select c0.* into c from fin.wallet_catatan c0 join fin.wallet_bayar b0 on b0.id=c0.bayar
    where c0.status in ('menunggu','hapus') and c0.coba_pada<=statement_timestamp()
      and fin.wallet_boleh_akun(b0,coalesce(c0.akun_kirim,b0.akun))
      and fin.wallet_boleh_akun(b0,b0.akun)
    order by (c0.status='hapus') desc,c0.coba_pada,c0.admin,c0.bayar limit 1 for update of c0;
  if not found then return null; end if;
  select * into strict b from fin.wallet_bayar where id=c.bayar;
  akun:=coalesce(c.akun_kirim,b.akun);
  if c.status='menunggu' and (akun is null or not exists(
    select from fin.wallet_akun_diizinkan a where a.id_akun=akun and a.tersedia)) and not c.perlu_cocok then
    update fin.wallet_catatan set status='gagal',galat='Akun Wallet tidak tersedia.' where bayar=c.bayar and admin=c.admin;
    return null;
  end if;

  select decrypted_secret into token_wallet from vault.decrypted_secrets where id=w.token_id;
  if token_wallet is null then return null; end if;
  update fin.pengaturan_wallet set pekerja=k,pekerja_sampai=clock_timestamp()+interval '5 minutes',
    pembayaran_aktif=null where tunggal;
  update fin.wallet_catatan set klaim=k,upaya=upaya+1,perlu_cocok=case when status='menunggu' then true else perlu_cocok end,
    akun_kirim=coalesce(akun_kirim,akun) where bayar=c.bayar and admin=c.admin;
  if c.status='hapus' and c.wallet_id is not null then
    return jsonb_build_object('p44',true,'klaim',k,'generasi',w.generasi,'token',token_wallet,'hapus_id',c.wallet_id);
  end if;

  select id into kategori from fin.wallet_kategori where id=b.kategori_id;
  if b.kategori_id is null then kategori:=fin.id_kategori_wallet(b.kategori_nama); end if;
  return jsonb_build_object('p44',true,'klaim',k,'generasi',w.generasi,'token',token_wallet,'bayar',jsonb_build_object(
    'akun',akun,'metode',coalesce(b.metode,'transfer'),'kompensasi',b.kompensasi is not null,'kategori',kategori,
    'kategori_diatur',b.kategori_id is not null,'kategori_ambigu',false,'total',c.jumlah,'waktu',b.waktu,
    'catatan',c.catatan,'catatan_lama',c.catatan_lama,'penanda',case when c.admin then c.catatan else ' · '||b.nomor end,
    'admin',c.admin,'cocokkan',c.perlu_cocok or c.status='hapus',
    'boleh_post',c.status='menunggu' and not c.perlu_cocok,'hapus',c.status='hapus'));
end $$;

create function public.fin_wallet_p44_selesai(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  w fin.pengaturan_wallet;
  c fin.wallet_catatan;
  hasil text:=data->>'hasil';
  pesan text;
  berikut text;
  cocok boolean:=coalesce((data->>'cocokkan')::boolean,false);
  tunggu interval:=make_interval(secs=>greatest(0,coalesce((data->>'tunggu')::double precision,0)));
begin
  select * into w from fin.pengaturan_wallet where tunggal and pekerja=(data->>'klaim')::uuid for update;
  if not found then return; end if;
  select * into c from fin.wallet_catatan where klaim=w.pekerja for update;
  if not found then return; end if;
  if hasil is null or hasil not in ('tercatat','dihapus','ulang','gagal','terputus') then raise exception 'Hasil Wallet tidak valid.'; end if;
  if hasil='tercatat' then
    if nullif(data->>'id_wallet','') is null then raise exception 'ID transaksi Wallet wajib.'; end if;
    berikut:=case when c.status='hapus' then 'hapus' else 'tercatat' end;
  elsif hasil='dihapus' then
    if c.status<>'hapus' then raise exception 'Catatan Wallet tidak sedang dihapus.'; end if;
    berikut:='selesai';
  elsif hasil='gagal' and c.status='hapus' and nullif(data->>'kode','') in ('kategori_hilang','akun_hilang','ditolak')
    and not cocok and c.wallet_id is null then
    -- Klaim POST yang bertabrakan dengan pembatalan ditolak pasti tanpa menyimpan.
    berikut:='selesai';
  elsif hasil='gagal' or c.mulai+interval '24 hours'<=statement_timestamp() then
    berikut:=case when c.status='hapus' then 'gagal_hapus' else 'gagal' end;
    pesan:=case data->>'kode'
      when 'kategori_hilang' then 'Kategori tidak ada di Wallet.'
      when 'akun_hilang' then 'Akun Wallet tidak tersedia.'
      when 'label_hilang' then 'Label metode tidak ada di Wallet.'
      when 'masih_dirujuk' then 'Catatan masih dirujuk di Wallet.'
      when 'hapus_tidak_pasti' then 'Penghapusan belum dapat dipastikan. Periksa di Wallet.'
      when 'ditolak' then 'Wallet menolak transaksi.'
      else 'Wallet belum selesai setelah dicoba ulang.' end;
  else berikut:=c.status;
  end if;
  update fin.wallet_catatan set status=berikut,klaim=null,galat=pesan,
    wallet_id=case when hasil='tercatat' then data->>'id_wallet' else wallet_id end,
    perlu_cocok=cocok,akun_kirim=case when wallet_id is not null or cocok or hasil='tercatat' then akun_kirim else null end,
    coba_pada=case when hasil in ('tercatat','dihapus') then statement_timestamp() else least(mulai+interval '24 hours',
      statement_timestamp()+greatest(tunggu,make_interval(secs=>least(3600,15*(1<<least(upaya,8)))))) end
    where bayar=c.bayar and admin=c.admin;
  if not c.admin and berikut in ('menunggu','tercatat','gagal') then
    update fin.pembayaran p set status_wallet=case berikut when 'menunggu' then 'belum_tercatat' else berikut end,
      transaksi_wallet_id=k.wallet_id,wallet_perlu_cocok=k.perlu_cocok,wallet_pesan=k.galat
      from fin.wallet_bayar b0 join fin.wallet_catatan k on k.bayar=b0.id and not k.admin
      where b0.id=c.bayar and b0.batal_pada is null and p.id=b0.pembayaran;
    update hrd.wallet_kompensasi q set status=case berikut when 'menunggu' then 'belum' else berikut end,
      wallet_id=k.wallet_id,akun=coalesce(k.akun_kirim,b0.akun),perlu_cocok=k.perlu_cocok,galat=k.galat
      from fin.wallet_bayar b0 join fin.wallet_catatan k on k.bayar=b0.id and not k.admin
      where b0.id=c.bayar and b0.batal_pada is null and q.id=b0.kompensasi;
  end if;
  update fin.pengaturan_wallet set pekerja=null,pekerja_sampai=null,pembayaran_aktif=null,
    terputus_pada=case when hasil='terputus' and w.generasi=(data->>'generasi')::uuid then coalesce(terputus_pada,statement_timestamp()) else terputus_pada end,
    tahan_sampai=case when tunggu>interval '0' then greatest(tahan_sampai,statement_timestamp()+tunggu) else tahan_sampai end
    where tunggal;
end $$;

revoke all on function fin.wallet_salin_bayar(fin.pembayaran),fin.wallet_salin_kompensasi(uuid),
  fin.wallet_boleh_akun(fin.wallet_bayar,text),fin.wallet_status_bayar(fin.wallet_bayar),
  public.fin_wallet_p44_ambil(jsonb),public.fin_wallet_p44_selesai(jsonb) from public,anon,authenticated,service_role;
grant execute on function public.fin_wallet_p44_ambil(jsonb),public.fin_wallet_p44_selesai(jsonb) to service_role;

create or replace function public.fin_wallet_ambil(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  w fin.pengaturan_wallet;
  p fin.pembayaran;
  token_wallet text;
  k uuid:=gen_random_uuid();
  kandidat text[];
begin
  -- Saat migrasi mendahului deploy, pekerja lama belum bisa mencocokkan dua versi.
  if coalesce(data->>'versi_catatan','') not in ('2','3') then return null; end if;
  select * into w from fin.pengaturan_wallet where tunggal for update;
  if w.token_id is null or w.terputus_pada is not null
    or w.tahan_sampai>now() or w.pekerja_sampai>now() then return null; end if;

  if (w.protokol_p44 and data->>'versi_catatan'='2') or
    (data->>'versi_catatan'='3' and w.ambil_daftar_pada>now()) then return null; end if;
  if w.ambil_daftar_pada>now() then
    if w.generasi_daftar is distinct from w.generasi then return null; end if;
    select * into p from fin.pembayaran p0 where status_wallet='belum_tercatat'
      and transaksi_wallet_id is null and wallet_coba_pada<=now()
      and not exists(select from fin.wallet_bayar b0 where b0.pembayaran=p0.id)
    order by tanggal,dibuat_pada,id limit 1 for update;
    if p.id is null then return null; end if;
  end if;
  select decrypted_secret into token_wallet from vault.decrypted_secrets where id=w.token_id;
  if token_wallet is null then return null; end if;

  update fin.pengaturan_wallet set pekerja=k,pekerja_sampai=clock_timestamp()+interval '5 minutes',
    pembayaran_aktif=p.id where tunggal;
  if p.id is null then return jsonb_build_object('klaim',k,'generasi',w.generasi,'token',token_wallet); end if;

  update fin.pembayaran set wallet_perlu_cocok=true,
    wallet_upaya=least(wallet_upaya+1,4),
    wallet_catatan=coalesce(wallet_catatan,fin.ringkas_catatan_wallet(catatan,nomor))
    where id=p.id returning wallet_catatan into p.wallet_catatan;
  select array_agg(id order by id) into kandidat from fin.wallet_kategori where case when p.kategori_wallet_id is not null then id=p.kategori_wallet_id else nama=p.kategori_wallet end;
  return jsonb_build_object(
    'klaim',k,'generasi',w.generasi,'token',token_wallet,
    'bayar',jsonb_build_object('akun',p.akun_wallet,'metode',p.metode,'kategori',case when cardinality(kandidat)=1 then kandidat[1] end,
      'kategori_ambigu',coalesce(cardinality(kandidat)>1,false),'total',p.total,
      'waktu',((p.tanggal+(p.dibuat_pada at time zone 'Asia/Jakarta')::time) at time zone 'Asia/Jakarta'),
      'catatan',p.wallet_catatan,'catatan_lama',p.wallet_catatan_lama,
      'cocokkan',p.wallet_perlu_cocok,'boleh_post',p.wallet_upaya<4)
  );
end $$;

create or replace function public.hrd_m2_wallet_ambil(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  w fin.pengaturan_wallet;
  q hrd.wallet_kompensasi;
  rincian record;
  token_wallet text;
  kategori hrd.wallet_kategori_transfer;
  k uuid := gen_random_uuid();
begin
  select * into w from fin.pengaturan_wallet where tunggal for update;
  if w.protokol_p44 or exists(select from fin.wallet_tes_staging) then return null; end if;
  if w.token_id is null or w.terputus_pada is not null or w.tahan_sampai>now() or w.pekerja_sampai>now()
    or w.generasi_daftar is distinct from w.generasi then return null; end if;
  select * into q from hrd.wallet_kompensasi q0 where status='belum' and coba_pada<=now()
    and not exists(select from fin.wallet_bayar b0 where b0.kompensasi=q0.id and b0.batal_pada is null)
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
  select * into strict kategori from hrd.wallet_kategori_transfer where jenis='kompensasi';
  return jsonb_build_object('klaim',k,'generasi',w.generasi,'token',token_wallet,'bayar',jsonb_build_object(
    'kompensasi',true,'akun',rincian.akun,'metode','transfer','kategori',
    (select id from fin.wallet_kategori where id=kategori.kategori_id),
    'kategori_diatur',kategori.kategori_id is not null,'kategori_ambigu',false,
    'total',rincian.nominal,'waktu',rincian.ditransfer,'catatan','Kompensasi HRD · '||rincian.nomor,
    'cocokkan',q.perlu_cocok,'boleh_post',q.upaya<4));
end $$;

create or replace function fin.bangunkan_wallet() returns void
language plpgsql security definer set search_path='' as $$
declare
  alamat text;
  otorisasi text;
begin
  if to_regnamespace('net') is null or not exists (
    select from fin.pengaturan_wallet w where w.token_id is not null and ((w.terputus_pada is null and coalesce(w.tahan_sampai,'-infinity')<=now()) or exists(
        select from fin.wallet_catatan c where c.status in ('menunggu','hapus') and c.mulai+interval '24 hours'<=now()
      ))
      and coalesce(w.pekerja_sampai,'-infinity')<=now()
      and (w.ambil_daftar_pada<=now() or (w.protokol_p44 and (exists(
        select from fin.wallet_catatan c where c.status in ('menunggu','hapus') and c.coba_pada<=now()
      ) or exists(
        select from fin.pembayaran p where not exists(select from fin.wallet_bayar b where b.pembayaran=p.id)
      ) or exists(
        select from hrd.pengajuan_kompensasi k where k.ditransfer is not null and not exists(
          select from fin.wallet_bayar b where b.kompensasi=k.id and b.batal_pada is null)
      ))) or (w.generasi_daftar=w.generasi and exists (
        select from fin.pembayaran where not w.protokol_p44 and status_wallet='belum_tercatat'
          and transaksi_wallet_id is null and wallet_coba_pada<=now()
      )) or (w.generasi_daftar=w.generasi and exists (
        select from hrd.wallet_kompensasi where not w.protokol_p44 and status='belum' and coba_pada<=now()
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
