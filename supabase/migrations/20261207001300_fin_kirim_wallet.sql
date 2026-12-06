alter table fin.pembayaran
  add column wallet_upaya integer not null default 0,
  add column wallet_coba_pada timestamptz not null default now(),
  add column wallet_perlu_cocok boolean not null default false,
  add column wallet_pesan text,
  add column wallet_catatan text;

create index pembayaran_antrean_wallet on fin.pembayaran(tanggal,dibuat_pada,id)
where status_wallet='belum_tercatat' and transaksi_wallet_id is null;

alter table fin.pengaturan_wallet
  add column generasi uuid not null default gen_random_uuid(),
  add column generasi_daftar uuid,
  add column ambil_daftar_pada timestamptz not null default now(),
  add column pekerja uuid,
  add column pekerja_sampai timestamptz,
  add column pembayaran_aktif uuid references fin.pembayaran(id),
  add column tahan_sampai timestamptz,
  add column permintaan timestamptz[] not null default '{}';

alter table fin.wallet_akun_diizinkan add column tersedia boolean not null default true;
create table fin.wallet_kategori (id text primary key, nama text not null);
alter table fin.wallet_kategori enable row level security;
revoke all on fin.wallet_kategori from public,anon,authenticated,service_role;

create function fin.bangunkan_wallet() returns void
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
revoke all on function fin.bangunkan_wallet() from public,anon,authenticated;

create function fin.wallet_token_berganti() returns trigger
language plpgsql set search_path='' as $$
begin
  new.generasi:=gen_random_uuid();
  new.ambil_daftar_pada:=now();
  return new;
end $$;
revoke all on function fin.wallet_token_berganti() from public,anon,authenticated;
create trigger wallet_token_berganti before update of token_id on fin.pengaturan_wallet
for each row execute function fin.wallet_token_berganti();

create function fin.picukan_wallet() returns trigger
language plpgsql set search_path='' as $$
begin
  perform fin.bangunkan_wallet();
  return null;
end $$;
revoke all on function fin.picukan_wallet() from public,anon,authenticated;
create trigger picukan_wallet_bayar after insert on fin.pembayaran
for each statement execute function fin.picukan_wallet();
create trigger picukan_wallet_token after update of token_id on fin.pengaturan_wallet
for each statement execute function fin.picukan_wallet();

do $$
begin
  -- Klon template0 untuk uji bersamaan menjalankan migrasi tanpa pg_cron.
  if current_database()='postgres' and to_regnamespace('cron') is not null then
    perform cron.schedule('fin-kirim-wallet','* * * * *','select fin.bangunkan_wallet()');
  end if;
end $$;

-- Satu pekerja aktif per sambungan. Klaim dan penanda pencocokan diperbarui
-- selagi baris terkunci, sehingga pemicu lain tidak dapat mengambil pembayaran itu.
create function public.fin_wallet_ambil(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  w fin.pengaturan_wallet;
  p fin.pembayaran;
  token_wallet text;
  k uuid:=gen_random_uuid();
  footer text;
  kandidat text[];
begin
  select * into w from fin.pengaturan_wallet where tunggal for update;
  if w.token_id is null or w.terputus_pada is not null
    or w.tahan_sampai>now() or w.pekerja_sampai>now() then return null; end if;

  if w.ambil_daftar_pada>now() then
    if w.generasi_daftar is distinct from w.generasi then return null; end if;
    select * into p from fin.pembayaran where status_wallet='belum_tercatat'
      and transaksi_wallet_id is null and wallet_coba_pada<=now()
    order by tanggal,dibuat_pada,id limit 1 for update;
    if p.id is null then return null; end if;
  end if;
  select decrypted_secret into token_wallet from vault.decrypted_secrets where id=w.token_id;
  if token_wallet is null then return null; end if;

  update fin.pengaturan_wallet set pekerja=k,pekerja_sampai=clock_timestamp()+interval '5 minutes',
    pembayaran_aktif=p.id where tunggal;
  if p.id is null then return jsonb_build_object('klaim',k,'generasi',w.generasi,'token',token_wallet); end if;

  footer:=' · '||p.nomor||coalesce(' · '||nullif(data->>'alamat','')||'?nomor='||p.nomor,'');
  update fin.pembayaran set wallet_perlu_cocok=true,
    wallet_upaya=least(wallet_upaya+1,4),
    wallet_catatan=coalesce(wallet_catatan,left(catatan,greatest(0,255-char_length(footer)))||left(footer,255))
    where id=p.id returning wallet_catatan into p.wallet_catatan;
  select array_agg(id order by id) into kandidat from fin.wallet_kategori where nama=p.kategori_wallet;
  return jsonb_build_object(
    'klaim',k,'generasi',w.generasi,'token',token_wallet,
    'bayar',jsonb_build_object('akun',p.akun_wallet,'kategori',case when cardinality(kandidat)=1 then kandidat[1] end,
      'kategori_ambigu',coalesce(cardinality(kandidat)>1,false),'total',p.total,
      'waktu',((p.tanggal+(p.dibuat_pada at time zone 'Asia/Jakarta')::time) at time zone 'Asia/Jakarta'),
      'catatan',p.wallet_catatan,'cocokkan',p.wallet_perlu_cocok,'boleh_post',p.wallet_upaya<4)
  );
end $$;

-- Batas per jam mempertimbangkan setiap permintaan Wallet, termasuk daftar dan pencocokan.
create function public.fin_wallet_kuota(data jsonb) returns boolean
language plpgsql security definer set search_path='' as $$
declare
  terakhir timestamptz[];
  w fin.pengaturan_wallet;
begin
  select * into w from fin.pengaturan_wallet where tunggal and pekerja=(data->>'klaim')::uuid
    and generasi=(data->>'generasi')::uuid and pekerja_sampai>now() for update;
  if not found or w.tahan_sampai>now() then return false; end if;
  select coalesce(array_agg(t order by t),'{}') into terakhir from unnest(w.permintaan) t
    where t>now()-interval '1 hour';
  if cardinality(terakhir)>=300 then
    update fin.pengaturan_wallet set tahan_sampai=terakhir[1]+interval '1 hour' where tunggal;
    return false;
  end if;
  update fin.pengaturan_wallet set permintaan=array_append(terakhir,now()) where tunggal;
  return true;
end $$;

create function public.fin_wallet_selesai(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  w fin.pengaturan_wallet;
  p fin.pembayaran;
  hasil text:=data->>'hasil';
  kode text:=data->>'kode';
  cocok boolean:=coalesce((data->>'cocokkan')::boolean,false);
  tunggu interval:=make_interval(secs=>greatest(0,least(3600,coalesce((data->>'tunggu')::integer,0))));
  rotasi boolean;
  pesan text;
begin
  select * into w from fin.pengaturan_wallet where tunggal and pekerja=(data->>'klaim')::uuid for update;
  if not found then return; end if;
  rotasi:=w.generasi is distinct from (data->>'generasi')::uuid;
  if hasil is null or hasil not in ('tercatat','ulang','gagal','terputus','daftar') then
    raise exception 'Hasil Wallet tidak valid.';
  end if;

  if w.pembayaran_aktif is null and not rotasi then
    if hasil='daftar' then
      update fin.wallet_akun_diizinkan set tersedia=false;
      insert into fin.wallet_akun_diizinkan(id_akun,nama,tersedia,diizinkan)
      select id,nama,true,false from jsonb_to_recordset(data->'akun') a(id text,nama text)
      on conflict(id_akun) do update set nama=excluded.nama,tersedia=true;
      delete from fin.wallet_kategori;
      insert into fin.wallet_kategori(id,nama) select id,nama from jsonb_to_recordset(data->'kategori') k(id text,nama text);
      update fin.pengaturan_wallet set generasi_daftar=w.generasi,ambil_daftar_pada=now()+interval '1 hour' where tunggal;
    else
      update fin.pengaturan_wallet set ambil_daftar_pada=now()+greatest(tunggu,interval '1 minute') where tunggal;
    end if;
  elsif w.pembayaran_aktif is not null then
    select * into strict p from fin.pembayaran where id=w.pembayaran_aktif for update;
    if hasil='tercatat' then
      if nullif(data->>'id_wallet','') is null then raise exception 'ID transaksi Wallet wajib.'; end if;
      update fin.pembayaran set status_wallet='tercatat',transaksi_wallet_id=data->>'id_wallet',
        wallet_perlu_cocok=false,wallet_pesan=null where id=p.id;
    elsif hasil='terputus' then
      update fin.pembayaran set wallet_upaya=greatest(wallet_upaya-1,0),wallet_perlu_cocok=cocok where id=p.id;
    elsif hasil='ulang' and (cocok or p.wallet_upaya<4) then
      update fin.pembayaran set wallet_perlu_cocok=cocok,
        wallet_coba_pada=now()+greatest(tunggu,make_interval(secs=>15*(1<<greatest(0,p.wallet_upaya-1))))
        where id=p.id;
    else
      pesan:=case kode
        when 'tidak_pasti' then 'Hasil kiriman belum pasti, cek di Wallet sebelum Coba lagi'
        when 'kategori_hilang' then 'Kategori '||p.kategori_wallet||' tidak ada di Wallet'
        when 'kategori_ambigu' then 'Nama kategori '||p.kategori_wallet||' cocok dengan beberapa kategori di Wallet'
        when 'jumlah_nol' then 'Wallet tidak menerima pembayaran bernilai nol'
        when 'ditolak' then 'Wallet menolak pembayaran'
        else 'Wallet belum bisa menerima pembayaran setelah dicoba ulang'
      end;
      update fin.pembayaran set status_wallet='gagal',wallet_pesan=pesan,wallet_perlu_cocok=cocok where id=p.id;
    end if;
  end if;
  update fin.pengaturan_wallet set pekerja=null,pekerja_sampai=null,pembayaran_aktif=null,
    terputus_pada=case when hasil='terputus' and not rotasi then coalesce(terputus_pada,now()) else terputus_pada end,
    tahan_sampai=case when tunggu>interval '0' then greatest(tahan_sampai,now()+tunggu) else tahan_sampai end
  where tunggal;
end $$;

revoke all on function public.fin_wallet_ambil(jsonb),public.fin_wallet_kuota(jsonb),public.fin_wallet_selesai(jsonb)
from public,anon,authenticated;
grant execute on function public.fin_wallet_ambil(jsonb),public.fin_wallet_kuota(jsonb),public.fin_wallet_selesai(jsonb) to service_role;

create function public.fin_coba_lagi_wallet(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not public.fin_boleh_bayar() then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
  if not exists(select from fin.pengaturan_wallet where token_id is not null and terputus_pada is null) then
    raise exception 'Sambungkan Wallet untuk mencoba lagi.';
  end if;
  update fin.pembayaran set status_wallet='belum_tercatat',wallet_upaya=0,wallet_perlu_cocok=true,
    wallet_coba_pada=now(),wallet_pesan=null
    where id=(data->>'id')::uuid and status_wallet='gagal' and transaksi_wallet_id is null;
  if not found then raise exception 'Pembayaran ini tidak perlu dikirim ulang.'; end if;
  perform fin.bangunkan_wallet();
end $$;
revoke all on function public.fin_coba_lagi_wallet(jsonb) from public,anon;
grant execute on function public.fin_coba_lagi_wallet(jsonb) to authenticated;

create or replace function fin.akun_bayar() returns table(id text,nama text)
language sql stable set search_path='' as $$
  select a.id_akun,a.nama from fin.wallet_akun_diizinkan a where a.diizinkan and a.tersedia
  order by a.dipakai_terakhir desc nulls last,a.nama,a.id_akun
$$;

create function public.fin_daftar_kategori_wallet() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not coalesce(public.peran_saya()::text in ('owner','manager','purchasing'),false) then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  return (select coalesce(jsonb_agg(distinct nama order by nama),'[]') from fin.wallet_kategori);
end $$;
revoke all on function public.fin_daftar_kategori_wallet() from public,anon;
grant execute on function public.fin_daftar_kategori_wallet() to authenticated;

-- Pertahankan kontrak baca tahap sebelumnya dan tambahkan keadaan pengiriman.
create or replace function public.fin_ringkasan_wallet() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not public.fin_boleh_bayar() then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
  return (select jsonb_build_object('tersambung',token_id is not null and terputus_pada is null,
    'terputus_pada',terputus_pada,'menunggu',(select count(*) from fin.pembayaran where status_wallet='belum_tercatat'))
    from fin.pengaturan_wallet where tunggal);
end $$;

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
    'metode',p.metode,'akun',coalesce(a.nama,p.akun_wallet),'total',p.total,'peran',p.peran_pembayar,
    'nama_pembayar',nullif(u.raw_user_meta_data->>'full_name',''),
    'status_wallet',p.status_wallet,'pesan_wallet',p.wallet_pesan,'bukti',p.bukti
  ) order by p.tanggal desc,p.nomor desc),'[]')
  from fin.pembayaran p join ck.supplier s on s.id=p.supplier_id
  join auth.users u on u.id=p.dibuat_oleh
  left join fin.wallet_akun_diizinkan a on a.id_akun=p.akun_wallet);
end $$;

create or replace function public.fin_info_bayar(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform ck.periksa_baca();
  return (select jsonb_build_object('nomor',p.nomor,'tanggal',p.tanggal,'metode',p.metode,'status_wallet',p.status_wallet,'pesan_wallet',p.wallet_pesan,
    'bukti',p.bukti,'total',p.total,'jumlah',(select count(*) from fin.pembayaran_faktur x where x.pembayaran_id=p.id),
    'pelaku',coalesce(nullif(u.raw_user_meta_data->>'full_name',''),'Pengguna'))
    from fin.pembayaran_faktur pf join fin.pembayaran p on p.id=pf.pembayaran_id
    join auth.users u on u.id=p.dibuat_oleh
    where pf.faktur_id=(data->>'faktur')::uuid);
end $$;

create or replace function public.fin_pengaturan_wallet() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform fin.periksa_owner();
  return (select jsonb_build_object(
    'status',case when p.terputus_pada is not null then 'terputus'
      when p.token_id is not null then 'tersambung' else 'belum' end,
    'ada_token',p.token_id is not null,'terputus_pada',p.terputus_pada,
    'akun',(select coalesce(jsonb_agg(jsonb_build_object('id',a.id_akun,'nama',a.nama,'diizinkan',a.diizinkan)
      order by a.diizinkan desc,a.nama),'[]') from fin.wallet_akun_diizinkan a where a.tersedia)
  ) from fin.pengaturan_wallet p);
end $$;
