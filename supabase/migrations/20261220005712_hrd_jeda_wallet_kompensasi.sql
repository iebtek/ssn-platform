-- Durasi kirim Kompensasi dimulai ketika semua catatan pembayaran lama bersih.
alter table fin.wallet_catatan add column p57_tertahan_riwayat boolean not null default false;

create function fin.p57_jeda_kirim_kompensasi() returns trigger
language plpgsql set search_path='' as $$
begin
  new.p57_tertahan_riwayat:=new.status='menunggu' and exists(
    select from fin.wallet_bayar b where b.id=new.bayar and b.kompensasi is not null
      and b.batal_pada is null and fin.p57_kompensasi_tunggu_hapus(b.kompensasi));
  return new;
end $$;

create trigger p57_jeda_kirim_kompensasi before insert or update of status on fin.wallet_catatan
for each row execute function fin.p57_jeda_kirim_kompensasi();

create function fin.p57_lepas_kirim_kompensasi() returns trigger
language plpgsql set search_path='' as $$
declare
  ajuan uuid;
  saat timestamptz:=statement_timestamp();
begin
  select kompensasi into ajuan from fin.wallet_bayar where id=new.bayar and batal_pada is not null;
  if ajuan is not null and not fin.p57_kompensasi_tunggu_hapus(ajuan) then
    update fin.wallet_catatan c set p57_tertahan_riwayat=false,mulai=saat,coba_pada=saat
      from fin.wallet_bayar b where c.bayar=b.id and b.kompensasi=ajuan and b.batal_pada is null
        and c.status='menunggu' and c.p57_tertahan_riwayat;
  end if;
  return null;
end $$;

create trigger p57_lepas_kirim_kompensasi after update of status on fin.wallet_catatan
for each row when (old.status<>'selesai' and new.status='selesai')
execute function fin.p57_lepas_kirim_kompensasi();

revoke all on function fin.p57_jeda_kirim_kompensasi(),fin.p57_lepas_kirim_kompensasi()
  from public,anon,authenticated,service_role;

-- Ambil kembali antrean yang kedaluwarsa sebelum sempat diklaim, selama
-- riwayat lama masih menahan pengiriman. Galat lain tetap perlu pemulihan.
update fin.wallet_catatan c set status='menunggu',galat=null
  from fin.wallet_bayar b where c.bayar=b.id and b.kompensasi is not null and b.batal_pada is null
    and fin.p57_kompensasi_tunggu_hapus(b.kompensasi)
    and (c.status='menunggu' or (c.status='gagal' and c.upaya=0 and c.wallet_id is null
      and not c.perlu_cocok and c.galat='Wallet belum selesai setelah 24 jam.'));

create or replace function public.fin_wallet_p44_ambil(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  w fin.pengaturan_wallet;
  b fin.wallet_bayar;
  c fin.wallet_catatan;
  k uuid:=gen_random_uuid();
  token_wallet text;
  kategori text;
  jumlah_kategori bigint:=0;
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
    where c0.status in ('menunggu','hapus') and not c0.p57_tertahan_riwayat
      and c0.mulai+interval '24 hours'<=statement_timestamp()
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

  if b.kategori_id is null then
    select min(id),count(*) into kategori,jumlah_kategori from fin.wallet_kategori where nama=b.kategori_nama;
    if jumlah_kategori<>1 then kategori:=null; end if;
  else
    select id into kategori from fin.wallet_kategori where id=b.kategori_id;
  end if;
  return jsonb_build_object('p44',true,'klaim',k,'generasi',w.generasi,'token',token_wallet,'bayar',jsonb_build_object(
    'akun',akun,'metode',coalesce(b.metode,'transfer'),'kompensasi',b.kompensasi is not null,'kategori',kategori,
    'kategori_diatur',b.kategori_id is not null,'kategori_ambigu',b.pembayaran is not null and jumlah_kategori>1,'total',c.jumlah,'waktu',b.waktu,
    'catatan',c.catatan,'catatan_lama',c.catatan_lama,'penanda',case when c.admin then c.catatan else ' · '||b.nomor end,
    'admin',c.admin,'cocokkan',c.perlu_cocok or c.status='hapus',
    'boleh_post',c.status='menunggu' and not c.perlu_cocok,'hapus',c.status='hapus'));
end $$;
