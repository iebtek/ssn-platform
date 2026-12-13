create sequence hrd.p57_nomor_transfer;

create function hrd.p57_tanda_gaji(p_bulan date) returns text
language sql stable set search_path='' as $$
  select hrd.p54_tanda(p_bulan,coalesce(
    (select jsonb_build_object('ditutup',snapshot) from hrd.p54_periode_tutup where bulan=p_bulan),
    hrd.p54_masukan(p_bulan)))
$$;

create function public.hrd_p57_tanda_gaji(data jsonb) returns text
language plpgsql stable security definer set search_path='' as $$
declare
  bulan_pilih date:=(data->>'bulan')::date;
begin
  perform hrd.p54_periksa_aktor((data->>'aktor')::uuid,array['owner','finance']::public.peran[]);
  perform hrd.p54_periksa_bulan(bulan_pilih);
  return hrd.p57_tanda_gaji(bulan_pilih);
end $$;

create function hrd.p57_periksa_bukti(berkas text) returns void
language plpgsql set search_path='' as $$
begin
  if split_part(berkas,'/',1) is distinct from auth.uid()::text
    or not exists(select from storage.objects o where o.bucket_id='hrd-bukti-transfer' and o.name=berkas for update) then
    raise exception 'Unggah bukti bayar terlebih dahulu.';
  end if;
  if exists(select from hrd.p57_bukti b where b.berkas=p57_periksa_bukti.berkas) then
    raise exception 'Bukti bayar sudah dipakai.';
  end if;
end $$;

create function hrd.p57_tanggal_tf(p_tanggal text) returns date
language plpgsql stable set search_path='' as $$
begin
  if not coalesce(p_tanggal ~ '^\d{4}-\d{2}-\d{2}$',false)
    or p_tanggal::date>(statement_timestamp() at time zone 'Asia/Jakarta')::date then
    raise exception 'Tanggal TF wajib diisi dan tidak boleh setelah hari ini.';
  end if;
  return p_tanggal::date;
end $$;

create function hrd.p57_simpan(data jsonb,p_nominal bigint,p_tanda text) returns uuid
language plpgsql set search_path='' as $$
declare
  kategori hrd.wallet_kategori_transfer;
  voucher hrd.berkah_hasil;
  id_baru uuid:=(data->>'id')::uuid;
  jenis_pilih text:=data->>'jenis';
  orang_pilih text:=data->>'karyawan_id';
  bulan_pilih date:=(data->>'bulan')::date;
  voucher_pilih bigint:=(data->>'voucher_id')::bigint;
  tahap_pilih integer;
  nominal_bayar bigint:=p_nominal;
  outlet_pilih text;
  nama_penerima text;
  akun_pilih text;
  tujuan text;
  biaya bigint:=fin.baca_biaya_admin(data);
  tanggal_tf date:=hrd.p57_tanggal_tf(data->>'tanggal');
  waktu_tf timestamptz:=(tanggal_tf + (statement_timestamp() at time zone 'Asia/Jakarta')::time) at time zone 'Asia/Jakarta';
  bukti text:=data->>'bukti';
  label_jenis text;
  nomor_bayar text;
  id_wallet_bayar uuid;
begin
  perform hrd.periksa(array['owner','finance']::public.peran[]);
  perform hrd.p54_periksa_bulan(bulan_pilih);
  if id_baru is null or jenis_pilih is null or jenis_pilih not in ('tf1','tf2','seblak_berkah') then
    raise exception 'Tagihan transfer tidak valid.';
  end if;
  perform 1 from fin.pengaturan_wallet where tunggal for update;
  if exists(select from hrd.p57_transfer t join hrd.p57_bukti b on b.transfer_id=t.id
    where t.id=id_baru and t.jenis=jenis_pilih and t.karyawan_id=orang_pilih and t.bulan=bulan_pilih
      and t.voucher_id is not distinct from voucher_pilih and t.dibuat_oleh=auth.uid() and b.berkas=bukti) then
    return id_baru;
  end if;
  if jenis_pilih='seblak_berkah' then
    select * into voucher from hrd.berkah_hasil h
      where h.id=voucher_pilih and h.karyawan_id=orang_pilih and h.bulan=bulan_pilih for update;
    select s.nominal,s.outlet_id,s.nama,s.tujuan into nominal_bayar,outlet_pilih,nama_penerima,tujuan
      from hrd.berkah_siap_bayar s where s.id=voucher.id;
    if not found then raise exception 'Voucher ini belum siap dibayar atau sudah dibayar.'; end if;
    label_jenis:='Seblak Berkah';
  else
    if voucher_pilih is not null or p_tanda is null then raise exception 'Tagihan gaji tidak valid.'; end if;
    perform hrd.p48_kunci_periode(bulan_pilih);
    if p_tanda is distinct from hrd.p57_tanda_gaji(bulan_pilih) then
      raise exception 'Tagihan gaji sudah berubah. Muat ulang sebelum membayar.';
    end if;
    tahap_pilih:=case jenis_pilih when 'tf1' then 1 else 2 end;
    if exists(select from hrd.p54_transfer_resmi t where (t.bulan,t.karyawan_id,t.tahap)=(bulan_pilih,orang_pilih,tahap_pilih)
      and t.status='dibayar') then raise exception 'Tagihan ini sudah dibayar.'; end if;
    select k.outlet_id,k.nama_lengkap,r.tujuan into outlet_pilih,nama_penerima,tujuan
      from hrd.karyawan k cross join lateral hrd.p57_rekening(k.id,null) r where k.id=orang_pilih;
    label_jenis:='Gaji TF '||tahap_pilih;
  end if;
  if nominal_bayar is null or nominal_bayar<=0 or outlet_pilih is null then raise exception 'Tagihan belum siap dibayar.'; end if;
  if tujuan is null then raise exception 'Rekening kosong.'; end if;
  if (data->>'nominal_tampil')::bigint is distinct from nominal_bayar then
    raise exception 'Nominal tagihan sudah berubah. Muat ulang sebelum membayar.';
  end if;
  perform hrd.p57_periksa_bukti(bukti);
  select * into strict kategori from hrd.wallet_kategori_transfer
    where jenis=case when tahap_pilih is null then 'seblak_berkah' else 'gaji' end;
  select akun into akun_pilih from hrd.wallet_outlet where outlet_id=outlet_pilih;
  nomor_bayar:='TK-'||to_char(tanggal_tf,'YYYYMMDD')||'-'||nextval('hrd.p57_nomor_transfer');

  insert into hrd.p57_transfer(id,bulan,karyawan_id,jenis,voucher_id,outlet_id,nominal,tanggal,biaya_admin,dibuat_oleh)
    values(id_baru,bulan_pilih,orang_pilih,jenis_pilih,voucher_pilih,outlet_pilih,nominal_bayar,tanggal_tf,biaya,auth.uid());
  insert into hrd.p57_bukti(transfer_id,berkas,tanggal,biaya_admin,pelaku) values(id_baru,bukti,tanggal_tf,biaya,auth.uid());
  insert into fin.wallet_bayar(transfer_karyawan,nomor,akun,kategori_id,kategori_nama,metode,waktu)
    values(id_baru,nomor_bayar,akun_pilih,kategori.kategori_id,kategori.nama_lama,label_jenis,waktu_tf) returning id into id_wallet_bayar;
  insert into fin.wallet_catatan(bayar,admin,jumlah,catatan,status)
    values(id_wallet_bayar,false,nominal_bayar,label_jenis||' · '||nama_penerima||' · '||nomor_bayar,'menunggu');
  if biaya>0 then
    insert into fin.wallet_catatan(bayar,admin,jumlah,catatan,status)
      values(id_wallet_bayar,true,biaya,'Biaya admin · '||nomor_bayar,'menunggu');
  end if;
  if tahap_pilih is null then
    update hrd.berkah_hasil set dibayar_pada=waktu_tf where id=voucher_pilih;
  else
    insert into hrd.p54_transfer_resmi(bulan,karyawan_id,tahap,status,pada,nominal)
      values(bulan_pilih,orang_pilih,tahap_pilih,'dibayar',waktu_tf,nominal_bayar)
      on conflict(bulan,karyawan_id,tahap) do update set status='dibayar',sebab=null,pada=excluded.pada,nominal=excluded.nominal;
    if tahap_pilih=1 then
      insert into hrd.p54_tf1_beku(bulan,karyawan_id,nominal) values(bulan_pilih,orang_pilih,nominal_bayar)
        on conflict(bulan,karyawan_id) do nothing;
    end if;
  end if;
  perform fin.bangunkan_wallet();
  return id_baru;
end $$;

create function public.hrd_p57_bayar_voucher(data jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
begin
  if data->>'jenis' is distinct from 'seblak_berkah' then raise exception 'Tagihan voucher tidak valid.'; end if;
  return hrd.p57_simpan(data,null,null);
end $$;

create function public.hrd_p57_bayar_gaji(data jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
begin
  perform hrd.p54_periksa_aktor((data->>'aktor')::uuid,array['owner','finance']::public.peran[]);
  if not coalesce((data->>'jenis') in ('tf1','tf2'),false) then raise exception 'Tagihan gaji tidak valid.'; end if;
  return hrd.p57_simpan(data,(data->>'nominal')::bigint,data->>'tanda');
end $$;

-- Jumlah pengganti baru boleh dikirim setelah penghapusan catatan sebelumnya
-- dikonfirmasi oleh pekerja P44 atau petugas. Nol berarti cukup dihapus.
alter table fin.wallet_catatan add column jumlah_pengganti numeric
  check (jumlah_pengganti is null or jumlah_pengganti>=0);

create function fin.p57_catatan_pengganti() returns trigger
language plpgsql set search_path='' as $$
begin
  if exists(select from fin.wallet_bayar where id=new.bayar and transfer_karyawan is not null and batal_pada is null) then
    new.status:=case when new.jumlah_pengganti>0 then 'menunggu' else 'selesai' end;
    new.jumlah:=new.jumlah_pengganti;
    new.jumlah_pengganti:=null;
    new.wallet_id:=null;
    new.akun_kirim:=null;
    new.perlu_cocok:=false;
    new.klaim:=null;
    new.mulai:=statement_timestamp();
    new.coba_pada:=statement_timestamp();
    new.upaya:=0;
  else
    new.jumlah_pengganti:=null;
  end if;
  return new;
end $$;
create trigger p57_catatan_pengganti before update on fin.wallet_catatan for each row
when (new.status='selesai' and new.jumlah_pengganti is not null) execute function fin.p57_catatan_pengganti();

create function fin.p57_ganti_catatan(p_bayar uuid,p_admin boolean,p_jumlah bigint,p_catatan text) returns void
language plpgsql set search_path='' as $$
begin
  update fin.wallet_catatan c set
    status=case when c.status in ('manual','hapus_manual') then 'hapus_manual'
      when c.status='gagal_hapus' then c.status
      when c.wallet_id is not null or c.perlu_cocok then 'hapus'
      when p_jumlah>0 then 'menunggu' else 'selesai' end,
    jumlah_pengganti=case when c.status in ('manual','hapus_manual','gagal_hapus')
      or c.wallet_id is not null or c.perlu_cocok then p_jumlah end,
    jumlah=case when c.status in ('manual','hapus_manual','gagal_hapus')
      or c.wallet_id is not null or c.perlu_cocok then c.jumlah else p_jumlah end,
    mulai=statement_timestamp(),coba_pada=statement_timestamp(),upaya=0,galat=null
    where c.bayar=p_bayar and c.admin=p_admin;
  if not found and p_jumlah>0 then
    insert into fin.wallet_catatan(bayar,admin,jumlah,catatan,status) values(p_bayar,p_admin,p_jumlah,p_catatan,'menunggu');
  end if;
end $$;

create function public.hrd_p57_ganti_bukti(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  w fin.pengaturan_wallet;
  t hrd.p57_transfer;
  b fin.wallet_bayar;
  berkas_terbaru text;
  biaya bigint:=fin.baca_biaya_admin(data);
  tanggal_tf date:=hrd.p57_tanggal_tf(data->>'tanggal');
  waktu_tf timestamptz;
  bukti text:=data->>'bukti';
begin
  perform hrd.periksa(array['owner','finance']::public.peran[]);
  select * into strict w from fin.pengaturan_wallet where tunggal for update;
  select * into t from hrd.p57_transfer where id=(data->>'id')::uuid and batal_pada is null for update;
  if not found then raise exception 'Pembayaran ini sudah dibatalkan atau tidak ditemukan.'; end if;
  select p.berkas into berkas_terbaru from hrd.p57_bukti p where p.transfer_id=t.id order by p.urut desc limit 1;
  if berkas_terbaru=bukti then return; end if;
  if berkas_terbaru is distinct from data->>'versi_bukti' then raise exception 'Pembayaran sudah berubah. Muat ulang.'; end if;
  select * into strict b from fin.wallet_bayar where transfer_karyawan=t.id for update;
  if exists(select from fin.wallet_catatan c where c.bayar=b.id and c.klaim=w.pekerja and w.pekerja_sampai>now()) then
    raise exception 'Kiriman Wallet sedang dikerjakan. Coba lagi sebentar.';
  end if;
  perform hrd.p57_periksa_bukti(bukti);
  waktu_tf:=(tanggal_tf+(b.waktu at time zone 'Asia/Jakarta')::time) at time zone 'Asia/Jakarta';
  if tanggal_tf<>t.tanggal then
    perform fin.p57_ganti_catatan(b.id,false,t.nominal,null);
    update fin.wallet_bayar set waktu=waktu_tf where id=b.id;
    if t.jenis='seblak_berkah' then
      update hrd.berkah_hasil set dibayar_pada=waktu_tf where id=t.voucher_id;
    else
      update hrd.p54_transfer_resmi set pada=waktu_tf where bulan=t.bulan and karyawan_id=t.karyawan_id
        and tahap=case t.jenis when 'tf1' then 1 else 2 end and status='dibayar';
    end if;
  end if;
  if biaya<>t.biaya_admin or tanggal_tf<>t.tanggal then
    perform fin.p57_ganti_catatan(b.id,true,biaya,'Biaya admin · '||b.nomor);
  end if;
  insert into hrd.p57_bukti(transfer_id,berkas,tanggal,biaya_admin,pelaku) values(t.id,bukti,tanggal_tf,biaya,auth.uid());
  update hrd.p57_transfer set biaya_admin=biaya,tanggal=tanggal_tf where id=t.id;
  perform fin.bangunkan_wallet();
end $$;

revoke all on function hrd.p57_tanda_gaji(date),hrd.p57_periksa_bukti(text),hrd.p57_tanggal_tf(text),
  hrd.p57_simpan(jsonb,bigint,text),fin.p57_catatan_pengganti(),fin.p57_ganti_catatan(uuid,boolean,bigint,text)
  from public,anon,authenticated,service_role;
revoke all on function public.hrd_p57_tanda_gaji(jsonb),public.hrd_p57_bayar_gaji(jsonb),
  public.hrd_p57_bayar_voucher(jsonb),public.hrd_p57_ganti_bukti(jsonb) from public,anon,authenticated,service_role;
grant execute on function public.hrd_p57_tanda_gaji(jsonb),public.hrd_p57_bayar_gaji(jsonb) to service_role;
grant execute on function public.hrd_p57_bayar_voucher(jsonb),public.hrd_p57_ganti_bukti(jsonb) to authenticated;
