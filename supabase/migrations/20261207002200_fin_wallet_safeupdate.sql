-- safeupdate mewajibkan WHERE pada koneksi API. Sinkronisasi ini sengaja mencakup semua baris.
create or replace function public.fin_simpan_pengaturan_wallet(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  aksi text:=data->>'aksi';
  k uuid;
begin
  perform fin.periksa_owner();
  select token_id into strict k from fin.pengaturan_wallet where tunggal for update;
  if aksi='putuskan' then
    update fin.pengaturan_wallet set token_id=null,terputus_pada=coalesce(terputus_pada,now()) where tunggal;
    delete from vault.secrets where id=k;
    return;
  end if;
  if aksi is distinct from 'simpan' or jsonb_typeof(data->'akun') is distinct from 'array' then
    raise exception 'Pengaturan Wallet tidak valid.';
  end if;
  if exists(select from jsonb_array_elements_text(data->'akun') x(id)
    where not exists(select from fin.wallet_akun_diizinkan a where a.id_akun=x.id)) then
    raise exception 'Akun Wallet tidak dikenal.';
  end if;
  if data ? 'token' then
    if coalesce(length(btrim(data->>'token')),0) not between 1 and 4096 then
      raise exception 'Token Wallet belum valid.';
    end if;
    -- Pulihkan nama yang dicadangkan bila rahasia lama masih ada tanpa referensi.
    if k is null then
      select id into k from vault.secrets where name='ssn-fin-wallet';
    end if;
    if k is null then
      k:=vault.create_secret(btrim(data->>'token'),'ssn-fin-wallet','Token Wallet untuk pembayaran supplier');
    else
      perform vault.update_secret(k,btrim(data->>'token'));
    end if;
    update fin.pengaturan_wallet set token_id=k,terputus_pada=null where tunggal;
  end if;
  update fin.wallet_akun_diizinkan a set diizinkan=(data->'akun' ? a.id_akun) where true;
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
      update fin.wallet_akun_diizinkan set tersedia=false where true;
      insert into fin.wallet_akun_diizinkan(id_akun,nama,tersedia,diizinkan)
      select id,nama,true,false from jsonb_to_recordset(data->'akun') a(id text,nama text)
      on conflict(id_akun) do update set nama=excluded.nama,tersedia=true;
      delete from fin.wallet_kategori where true;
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
