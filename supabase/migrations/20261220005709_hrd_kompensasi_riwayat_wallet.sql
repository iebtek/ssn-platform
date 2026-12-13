-- Semua versi Kompensasi memakai ID pengajuan dan riwayat Wallet yang sama.
create function fin.p57_kompensasi_tunggu_hapus(p_ajuan uuid) returns boolean
language sql stable set search_path='' as $$
  select exists(select from fin.wallet_bayar lama join fin.wallet_catatan c on c.bayar=lama.id
    where lama.kompensasi=p_ajuan and lama.batal_pada is not null and c.status<>'selesai')
$$;
revoke all on function fin.p57_kompensasi_tunggu_hapus(uuid) from public,anon,authenticated,service_role;

create or replace function fin.wallet_boleh_akun(b fin.wallet_bayar, akun_kirim text) returns boolean
language sql stable set search_path='' as $$
  select case
    when b.kompensasi is not null and b.batal_pada is null
      and fin.p57_kompensasi_tunggu_hapus(b.kompensasi)
      then false
    when b.transfer_karyawan is null then fin.wallet_boleh_pembayaran(b.pembayaran,akun_kirim)
    when b.batal_pada is null and fin.p57_tunggu_hapus_lama(b.transfer_karyawan) then false
    when exists(select from fin.wallet_tes_staging) then coalesce(
      b.transfer_karyawan=(select transfer_karyawan_tes from fin.wallet_tes_staging)
        and akun_kirim=fin.akun_kasir_tes(),false)
    else true end
$$;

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
    and not fin.p57_kompensasi_tunggu_hapus(q0.id)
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


create or replace function public.fin_wallet_p44_tindakan(data jsonb) returns integer
language plpgsql security definer set search_path='' as $$
declare
  w fin.pengaturan_wallet;
  b fin.wallet_bayar;
  p fin.pembayaran;
  t hrd.p57_transfer;
  id_data uuid:=(data->>'id')::uuid;
  aksi text:=data->>'aksi';
  jenis text:=coalesce(data->>'jenis','supplier');
  alasan text:=btrim(coalesce(data->>'alasan',''));
  akun_baru text:=nullif(data->>'akun','');
  kategori_baru text:=nullif(data->>'kategori','');
  peran public.peran:=public.peran_saya();
  hasil integer;
  id_bayar uuid;
  sekarang timestamptz:=statement_timestamp();
begin
  if jenis not in ('supplier','kompensasi','karyawan') or not coalesce(
    case
      when aksi in ('batal','hapus_manual','ulang_hapus') then peran in ('owner','manager')
      when jenis='supplier' then public.fin_boleh_bayar()
      else peran in ('owner','finance')
    end,false) then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  if not coalesce(aksi in ('batal','hapus_manual','ulang_hapus','ulang','ulang_semua','manual'),false) then
    raise exception 'Aksi Wallet tidak valid.';
  end if;
  select * into strict w from fin.pengaturan_wallet where tunggal for update;
  -- Saat worker lama masih terpasang, pertahankan retry Kompensasi lama tanpa
  -- penggantian pengaturan. Worker P44 mengambil alih ketika mulai mengklaim.
  if not w.protokol_p44 and jenis='kompensasi' and aksi='ulang' and peran='finance'
    and akun_baru is null and kategori_baru is null and exists(
      select from hrd.pengajuan_kompensasi k where k.id=id_data and k.biaya_admin=0)
    and not exists(select from fin.wallet_bayar b0 where b0.kompensasi=id_data and b0.batal_pada is null) then
    perform public.hrd_m2_wallet_ulang(data);
    return 1;
  end if;
  if not w.protokol_p44 then
    if w.pekerja_sampai>now() then raise exception 'Kiriman Wallet sedang dikerjakan. Coba lagi sebentar.'; end if;
  end if;

  if aksi='ulang_semua' then
    if jenis<>'supplier' then raise exception 'Aksi Wallet tidak valid.'; end if;
    perform fin.wallet_salin_bayar(p0) from fin.pembayaran p0 where p0.status_wallet='gagal'
      and not exists(select from fin.wallet_bayar b0 where b0.pembayaran=p0.id);
    with diulang as (
      update fin.wallet_catatan c set status='menunggu',mulai=sekarang,coba_pada=sekarang,upaya=0,galat=null
      from fin.wallet_bayar b0 where b0.id=c.bayar and b0.pembayaran is not null and b0.batal_pada is null
        and c.status='gagal' and not exists(select from fin.wallet_catatan k where k.bayar=b0.id and k.klaim=w.pekerja and w.pekerja_sampai>now())
      returning c.bayar
    ) select count(distinct bayar) into hasil from diulang;
    perform fin.bangunkan_wallet();
    return hasil;
  end if;

  if jenis='supplier' then
    select * into p from fin.pembayaran where id=id_data for update;
    if p.id is null then raise exception 'Pembayaran tidak ditemukan.'; end if;
    id_bayar:=fin.wallet_salin_bayar(p);
    select * into b from fin.wallet_bayar where id=id_bayar for update;
  elsif jenis='karyawan' then
    select * into t from hrd.p57_transfer where id=id_data for update;
    select * into b from fin.wallet_bayar where transfer_karyawan=t.id
      and (nullif(data->>'wallet_bayar','') is null or id=(data->>'wallet_bayar')::uuid) for update;
  else
    perform 1 from hrd.pengajuan a where a.id=id_data and a.jenis='kompensasi' for update;
    if not found then raise exception 'Pembayaran tidak ditemukan.'; end if;
    if nullif(data->>'wallet_bayar','') is not null then
      select * into b from fin.wallet_bayar where kompensasi=id_data and id=(data->>'wallet_bayar')::uuid for update;
    else
      if aksi='batal' and exists(select from fin.wallet_bayar where kompensasi=id_data and batal_pada is not null) then
        raise exception 'Pembayaran sudah berubah. Muat ulang.';
      end if;
      id_bayar:=fin.wallet_salin_kompensasi(id_data);
      select * into b from fin.wallet_bayar where id=id_bayar for update;
    end if;
  end if;
  if b.id is null then raise exception 'Pembayaran ini sudah dibatalkan atau tidak ditemukan.'; end if;
  if aksi<>'batal' and exists(select from fin.wallet_catatan c where c.bayar=b.id and c.klaim=w.pekerja
    and w.pekerja_sampai>now()) then raise exception 'Kiriman Wallet sedang dikerjakan. Coba lagi sebentar.'; end if;

  if aksi='batal' then
    if b.batal_pada is not null then raise exception 'Pembayaran ini sudah dibatalkan atau tidak ditemukan.'; end if;
    if char_length(alasan) not between 1 and 500 then raise exception 'Isi alasan pembatalan (maksimal 500 karakter).'; end if;
    update fin.wallet_bayar set batal_pada=sekarang,batal_oleh=auth.uid(),alasan_batal=alasan,
      bukti_transfer=case when jenis='kompensasi' then (select bukti_tf from hrd.pengajuan_kompensasi where id=id_data) end,
      petugas_transfer=case when jenis='kompensasi' then (select petugas from hrd.pengajuan_kompensasi where id=id_data) end
      where id=b.id;
    update fin.wallet_catatan c set status=case
        when c.status='manual' or (jenis in ('karyawan','kompensasi') and c.status='hapus_manual') then 'hapus_manual'
        when c.wallet_id is not null or c.perlu_cocok or (c.klaim=w.pekerja and w.pekerja_sampai>now()) then 'hapus'
        else 'selesai' end,
      jumlah_pengganti=null,mulai=sekarang,coba_pada=sekarang,upaya=0,galat=null where c.bayar=b.id;
    if jenis='supplier' then
      perform f.id from ck.faktur f join fin.pembayaran_faktur pf on pf.faktur_id=f.id
      where pf.pembayaran_id=p.id order by f.id for update of f;
      update fin.pembayaran_faktur set batal_pada=sekarang where pembayaran_id=p.id;
      update ck.faktur f set status_bayar='siap_bayar',diubah_pada=sekarang,diubah_oleh=auth.uid()
      from fin.pembayaran_faktur pf where pf.pembayaran_id=p.id and f.id=pf.faktur_id and f.status_bayar='lunas';
    elsif jenis='karyawan' then
      update hrd.p57_transfer set batal_pada=sekarang where id=t.id;
      if t.shift_id is not null then
        update hrd.freelance_shift set dibayar_pada=null where id=t.shift_id;
      elsif t.voucher_id is not null then
        update hrd.berkah_hasil set dibayar_pada=null where id=t.voucher_id;
      else
        update hrd.p54_transfer_resmi set status='belum_dibayar',sebab=null,pada=null,nominal=null
          where bulan=t.bulan and karyawan_id=t.karyawan_id and tahap=case t.jenis when 'tf1' then 1 else 2 end;
      end if;
    else
      update hrd.pengajuan set status='Disetujui' where id=id_data and status='Ditransfer';
      update hrd.pengajuan_kompensasi set ditransfer=null,petugas=null,bukti_tf=null,biaya_admin=0 where id=id_data;
      -- Hanya proyeksi status lama yang diganti. Riwayat tiap kiriman tetap di skema Finance.
      delete from hrd.wallet_kompensasi where id=id_data;
      insert into hrd.pengajuan_riwayat(pengajuan_id,aksi,pelaku) values(id_data,'Pembayaran dibatalkan',auth.uid());
    end if;
  elsif aksi='ulang' then
    if b.batal_pada is not null or not exists(select from fin.wallet_catatan c where c.bayar=b.id and c.status='gagal') then
      raise exception 'Pembayaran ini tidak perlu dikirim ulang.';
    end if;
    if exists(select from fin.wallet_catatan c where c.bayar=b.id and c.status='tercatat'
      and (coalesce(akun_baru,b.akun) is distinct from coalesce(c.akun_kirim,b.akun)
        or (kategori_baru is not null and kategori_baru is distinct from
          coalesce(b.kategori_id,fin.id_kategori_wallet(b.kategori_nama))))) then
      raise exception 'Gunakan akun dan kategori catatan yang sudah tercatat di Wallet.';
    end if;
    if jenis='karyawan' and (akun_baru is not null or kategori_baru is not null) and exists(
      select from fin.wallet_catatan c where c.bayar=b.id and (c.perlu_cocok or c.jumlah_pengganti is not null)
    ) then raise exception 'Gunakan akun dan kategori catatan yang sudah tercatat di Wallet.'; end if;
    if akun_baru is not null and not exists(select from fin.wallet_akun_diizinkan a where a.id_akun=akun_baru and a.tersedia
      and (case when jenis='supplier' then exists(select from fin.akun_bayar() pilihan where pilihan.id=a.id_akun)
        else not a.diizinkan end)) then raise exception 'Pilih akun sumber yang diizinkan.'; end if;
    if kategori_baru is not null and not exists(select from fin.wallet_kategori where id=kategori_baru) then
      raise exception 'Pilih kategori yang masih tersedia di Wallet.'; end if;
    update fin.wallet_bayar set akun=coalesce(akun_baru,akun),kategori_id=coalesce(kategori_baru,kategori_id)
      where id=b.id;
    update fin.wallet_catatan set status='menunggu',mulai=sekarang,coba_pada=sekarang,upaya=0,galat=null
      where bayar=b.id and status='gagal';
  elsif aksi='manual' then
    if b.batal_pada is not null or not exists(select from fin.wallet_catatan c where c.bayar=b.id and c.status='gagal') then
      raise exception 'Tindakan tidak tersedia untuk pembayaran ini.';
    end if;
    update fin.wallet_catatan set status='manual',galat=null where bayar=b.id and status in ('gagal','menunggu');
  elsif aksi='ulang_hapus' then
    update fin.wallet_catatan set status='hapus',mulai=sekarang,coba_pada=sekarang,upaya=0,galat=null
      where bayar=b.id and status='gagal_hapus';
    if not found then raise exception 'Tindakan tidak tersedia untuk pembayaran ini.'; end if;
  else
    update fin.wallet_catatan set status='selesai',galat=null where bayar=b.id and status in ('gagal_hapus','hapus_manual');
    if not found then raise exception 'Tindakan tidak tersedia untuk pembayaran ini.'; end if;
  end if;
  perform fin.bangunkan_wallet();
  return 1;
end $$;
