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

create or replace function public.fin_wallet_p44_selesai(data jsonb) returns void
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
      when 'kategori_ambigu' then 'Nama kategori ganda di Wallet. Pilih kategori yang tepat.'
      when 'jumlah_nol' then 'Nominal transaksi Wallet harus lebih dari nol.'
      when 'hierarki_kategori' then 'Wallet tidak memberi informasi induk kategori Beban Karyawan.'
      when 'id_hapus_tidak_valid' then 'ID catatan Wallet tidak valid untuk penghapusan.'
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
