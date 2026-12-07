-- Bawa metode pembayaran tersimpan ke pekerja dan tampilkan pesan label yang aman.
create or replace function public.fin_wallet_ambil(data jsonb) returns jsonb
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
    'bayar',jsonb_build_object('akun',p.akun_wallet,'metode',p.metode,'kategori',case when cardinality(kandidat)=1 then kandidat[1] end,
      'kategori_ambigu',coalesce(cardinality(kandidat)>1,false),'total',p.total,
      'waktu',((p.tanggal+(p.dibuat_pada at time zone 'Asia/Jakarta')::time) at time zone 'Asia/Jakarta'),
      'catatan',p.wallet_catatan,'cocokkan',p.wallet_perlu_cocok,'boleh_post',p.wallet_upaya<4)
  );
end $$;

create or replace function public.fin_wallet_selesai(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  w fin.pengaturan_wallet;
  p fin.pembayaran;
  hasil text:=data->>'hasil';
  kode text:=data->>'kode';
  cocok boolean:=coalesce((data->>'cocokkan')::boolean,false);
  tunggu interval:=make_interval(secs=>greatest(0,coalesce((data->>'tunggu')::double precision,0)));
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
        when 'label_hilang' then 'Label '||case p.metode when 'qris' then 'QRIS'
          when 'transfer' then 'Transfer' else 'Tunai' end||' tidak ada di Wallet'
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
