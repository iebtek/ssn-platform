-- Versi sebelum perubahan ikut disimpan agar hanya kiriman yang identik aman diulang.
alter table hrd.p57_bukti add column versi_bukti text;
alter table hrd.p57_kompensasi_bukti add column versi_bukti text;

create function hrd.p57_tolak_ulang(tanggal date,biaya bigint) returns void
language plpgsql set search_path='' as $$
begin
  raise exception using errcode='P0001',
    message='Pembayaran sudah tersimpan dengan isian berbeda. Buka Ganti bukti untuk mengubahnya.',
    hint='P57_SUDAH_TERSIMPAN',
    detail=jsonb_build_object('tanggal',tanggal,'biaya_admin',biaya)::text;
end $$;

create function hrd.p57_ulang_simpan(data jsonb) returns uuid
language plpgsql stable set search_path='' as $$
declare
  id_baru uuid:=(data->>'id')::uuid;
  jenis_pilih text:=data->>'jenis';
  bulan_pilih date:=(data->>'bulan')::date;
  orang text:=data->>'karyawan_id';
  shift uuid:=(data->>'shift_id')::uuid;
  voucher bigint:=(data->>'voucher_id')::bigint;
  t hrd.p57_transfer;
  b hrd.p57_bukti;
begin
  select * into t from hrd.p57_transfer where id=id_baru;
  if not found then
    select * into t from hrd.p57_transfer x where x.batal_pada is null
      and x.jenis=jenis_pilih and x.bulan=bulan_pilih and x.karyawan_id is not distinct from orang
      and x.shift_id is not distinct from shift and x.voucher_id is not distinct from voucher;
  end if;
  if t.id is null then return null; end if;
  if (t.jenis,t.bulan,t.karyawan_id,t.shift_id,t.voucher_id)
    is distinct from (jenis_pilih,bulan_pilih,orang,shift,voucher) then
    raise exception 'Permintaan transfer sudah dipakai untuk tagihan lain. Muat ulang.';
  end if;
  if t.batal_pada is not null then
    raise exception 'Pembayaran ini sudah dibatalkan. Muat ulang sebelum membayar.';
  end if;
  select * into strict b from hrd.p57_bukti p where p.transfer_id=t.id order by p.urut desc limit 1;
  if t.id=id_baru and t.dibuat_oleh=auth.uid() and b.pelaku=auth.uid()
    and not exists(select from hrd.p57_bukti awal where awal.transfer_id=t.id and awal.urut<b.urut)
    and b.berkas=data->>'bukti' and t.tanggal=(data->>'tanggal')::date
    and t.biaya_admin=fin.baca_biaya_admin(data) and t.nominal=(data->>'nominal_tampil')::bigint then
    return t.id;
  end if;
  perform hrd.p57_tolak_ulang(t.tanggal,t.biaya_admin);
  return null;
end $$;

-- Edge memeriksa percobaan ulang sebelum menghitung gaji. Sumber hitung P54
-- dapat berubah atau hanya menyimpan riwayat setelah pembayaran pertama.
create function public.hrd_p57_ulang_gaji(data jsonb) returns uuid
language plpgsql stable security definer set search_path='' as $$
begin
  perform hrd.p54_periksa_aktor((data->>'aktor')::uuid,array['owner','finance']::public.peran[]);
  if not coalesce((data->>'jenis') in ('tf1','tf2'),false) then raise exception 'Tagihan gaji tidak valid.'; end if;
  return hrd.p57_ulang_simpan(data);
end $$;
revoke all on function public.hrd_p57_ulang_gaji(jsonb),hrd.p57_tolak_ulang(date,bigint),hrd.p57_ulang_simpan(jsonb)
  from public,anon,authenticated,service_role;
grant execute on function public.hrd_p57_ulang_gaji(jsonb) to service_role;

create or replace function hrd.p57_simpan(data jsonb,p_nominal bigint,p_tanda text) returns uuid
language plpgsql set search_path='' as $$
declare
  kategori hrd.wallet_kategori_transfer;
  voucher hrd.berkah_hasil;
  id_baru uuid:=(data->>'id')::uuid;
  jenis_pilih text:=data->>'jenis';
  orang_pilih text:=data->>'karyawan_id';
  bulan_pilih date:=(data->>'bulan')::date;
  voucher_pilih bigint:=(data->>'voucher_id')::bigint;
  shift_pilih uuid:=(data->>'shift_id')::uuid;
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
  if id_baru is null or jenis_pilih is null or jenis_pilih not in ('tf1','tf2','seblak_berkah','freelance') then
    raise exception 'Tagihan transfer tidak valid.';
  end if;
  perform 1 from fin.pengaturan_wallet where tunggal for update;
  if hrd.p57_ulang_simpan(data) is not null then return id_baru; end if;
  if jenis_pilih='freelance' then
    if voucher_pilih is not null or orang_pilih is not null then raise exception 'Tagihan shift tidak valid.'; end if;
    perform 1 from hrd.freelance_shift s where s.id=shift_pilih
      and hrd.p54_bulan((s.masuk at time zone 'Asia/Jakarta')::date)=bulan_pilih for update;
    if found then
      select s.nominal,s.outlet_id,s.nama,nullif(btrim(s.nomor_rekening),'')
        into nominal_bayar,outlet_pilih,nama_penerima,tujuan
        from hrd.freelance_siap_bayar s where s.id=shift_pilih;
    end if;
    if nominal_bayar is null then raise exception 'Shift ini belum siap dibayar atau sudah dibayar.'; end if;
    label_jenis:='Freelance';
  elsif jenis_pilih='seblak_berkah' then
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
    where jenis=case when tahap_pilih is null then jenis_pilih else 'gaji' end;
  select akun into akun_pilih from hrd.wallet_outlet where outlet_id=outlet_pilih;
  nomor_bayar:='TK-'||to_char(tanggal_tf,'YYYYMMDD')||'-'||nextval('hrd.p57_nomor_transfer');

  insert into hrd.p57_transfer(id,bulan,karyawan_id,jenis,voucher_id,shift_id,outlet_id,nominal,tanggal,biaya_admin,dibuat_oleh)
    values(id_baru,bulan_pilih,orang_pilih,jenis_pilih,voucher_pilih,shift_pilih,outlet_pilih,nominal_bayar,tanggal_tf,biaya,auth.uid());
  insert into hrd.p57_bukti(transfer_id,berkas,tanggal,biaya_admin,pelaku) values(id_baru,bukti,tanggal_tf,biaya,auth.uid());
  insert into fin.wallet_bayar(transfer_karyawan,nomor,akun,kategori_id,kategori_nama,metode,waktu)
    values(id_baru,nomor_bayar,akun_pilih,kategori.kategori_id,kategori.nama_lama,label_jenis,waktu_tf) returning id into id_wallet_bayar;
  insert into fin.wallet_catatan(bayar,admin,jumlah,catatan,status)
    values(id_wallet_bayar,false,nominal_bayar,label_jenis||' · '||nama_penerima||' · '||nomor_bayar,'menunggu');
  if biaya>0 then
    insert into fin.wallet_catatan(bayar,admin,jumlah,catatan,status)
      values(id_wallet_bayar,true,biaya,'Biaya admin · '||nomor_bayar,'menunggu');
  end if;
  if shift_pilih is not null then
    update hrd.freelance_shift set dibayar_pada=waktu_tf where id=shift_pilih;
  elsif tahap_pilih is null then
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

create or replace function public.hrd_p57_ganti_bukti(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  w fin.pengaturan_wallet;
  t hrd.p57_transfer;
  b fin.wallet_bayar;
  terbaru hrd.p57_bukti;
  biaya bigint:=fin.baca_biaya_admin(data);
  tanggal_tf date:=hrd.p57_tanggal_tf(data->>'tanggal');
  waktu_tf timestamptz;
  bukti text:=data->>'bukti';
begin
  perform hrd.periksa(array['owner','finance']::public.peran[]);
  select * into strict w from fin.pengaturan_wallet where tunggal for update;
  select * into t from hrd.p57_transfer where id=(data->>'id')::uuid and batal_pada is null for update;
  if not found then raise exception 'Pembayaran ini sudah dibatalkan atau tidak ditemukan.'; end if;
  select * into strict terbaru from hrd.p57_bukti p where p.transfer_id=t.id order by p.urut desc limit 1;
  if data ? 'nominal_tampil' and t.nominal is distinct from (data->>'nominal_tampil')::bigint then
    perform hrd.p57_tolak_ulang(t.tanggal,t.biaya_admin);
  end if;
  if terbaru.berkas=bukti then
    if terbaru.versi_bukti is not null and terbaru.versi_bukti=data->>'versi_bukti'
      and terbaru.pelaku=auth.uid() and t.tanggal=tanggal_tf and t.biaya_admin=biaya then return; end if;
    perform hrd.p57_tolak_ulang(t.tanggal,t.biaya_admin);
  end if;
  if terbaru.berkas is distinct from data->>'versi_bukti' then
    perform hrd.p57_tolak_ulang(t.tanggal,t.biaya_admin);
  end if;
  select * into strict b from fin.wallet_bayar where transfer_karyawan=t.id for update;
  if exists(select from fin.wallet_catatan c where c.bayar=b.id and c.klaim=w.pekerja and w.pekerja_sampai>now()) then
    raise exception 'Kiriman Wallet sedang dikerjakan. Coba lagi sebentar.';
  end if;
  perform hrd.p57_periksa_bukti(bukti);
  waktu_tf:=(tanggal_tf+(b.waktu at time zone 'Asia/Jakarta')::time) at time zone 'Asia/Jakarta';
  if tanggal_tf<>t.tanggal then
    perform fin.p57_ganti_catatan(b.id,false,t.nominal,null);
    update fin.wallet_bayar set waktu=waktu_tf where id=b.id;
    if t.shift_id is not null then
      update hrd.freelance_shift set dibayar_pada=waktu_tf where id=t.shift_id;
    elsif t.jenis='seblak_berkah' then
      update hrd.berkah_hasil set dibayar_pada=waktu_tf where id=t.voucher_id;
    else
      update hrd.p54_transfer_resmi set pada=waktu_tf where bulan=t.bulan and karyawan_id=t.karyawan_id
        and tahap=case t.jenis when 'tf1' then 1 else 2 end and status='dibayar';
    end if;
  end if;
  if biaya<>t.biaya_admin or tanggal_tf<>t.tanggal then
    perform fin.p57_ganti_catatan(b.id,true,biaya,'Biaya admin · '||b.nomor);
  end if;
  insert into hrd.p57_bukti(transfer_id,berkas,tanggal,biaya_admin,pelaku,versi_bukti)
    values(t.id,bukti,tanggal_tf,biaya,auth.uid(),terbaru.berkas);
  update hrd.p57_transfer set biaya_admin=biaya,tanggal=tanggal_tf where id=t.id;
  perform fin.bangunkan_wallet();
end $$;

create or replace function public.hrd_m2_transfer(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  a hrd.pengajuan;
  k hrd.pengajuan_kompensasi;
  biaya numeric;
  w fin.pengaturan_wallet;
  bukti text:=data->>'bukti';
  tanggal_tf date;
  waktu_tf timestamptz:=statement_timestamp();
  id_bayar uuid;
  alur_p57 boolean:=data ? 'tanggal';
begin
  perform hrd.periksa(case when alur_p57 then array['owner','finance']::public.peran[]
    else array['finance']::public.peran[] end);
  biaya:=fin.baca_biaya_admin(data);
  select * into strict w from fin.pengaturan_wallet where tunggal for update;
  select * into a from hrd.pengajuan where id=(data->>'id')::uuid for update;
  if a.id is null or a.jenis<>'kompensasi' then raise exception 'Transfer hanya untuk kompensasi yang sudah disetujui.'; end if;
  select * into strict k from hrd.pengajuan_kompensasi where id=a.id for update;
  if alur_p57 then
    tanggal_tf:=hrd.p57_tanggal_tf(data->>'tanggal');
    if a.status='Ditransfer' then
      if k.bukti_tf=bukti and k.petugas=auth.uid()
        and not exists(select from hrd.p57_kompensasi_bukti p where p.berkas=bukti and p.versi_bukti is not null)
        and tanggal_tf=(k.ditransfer at time zone 'Asia/Jakarta')::date
        and biaya=k.biaya_admin and k.nominal=(data->>'nominal_tampil')::bigint then return; end if;
      perform hrd.p57_tolak_ulang((k.ditransfer at time zone 'Asia/Jakarta')::date,k.biaya_admin::bigint);
    end if;
  end if;
  if a.status<>'Disetujui' then raise exception 'Transfer hanya untuk kompensasi yang sudah disetujui.'; end if;
  if hrd.m2_periksa_berkas(bukti,'transfer') is not true then raise exception 'Unggah bukti transfer.'; end if;
  if alur_p57 then
    if exists(select from hrd.p57_kompensasi_bukti where berkas=bukti) or
      exists(select from fin.wallet_bayar where bukti_transfer=bukti) then raise exception 'Bukti bayar sudah dipakai.'; end if;
    if (data->>'nominal_tampil')::bigint is distinct from k.nominal then
      raise exception 'Nominal tagihan sudah berubah. Muat ulang sebelum membayar.';
    end if;
    if not exists(select from hrd.p57_rekening(k.penerima,null) r where r.tujuan is not null) then
      raise exception 'Rekening kosong.';
    end if;
    waktu_tf:=(tanggal_tf+(waktu_tf at time zone 'Asia/Jakarta')::time) at time zone 'Asia/Jakarta';
    if not w.protokol_p44 and coalesce(w.pekerja_sampai,'-infinity')<=statement_timestamp() then
      update fin.pengaturan_wallet set protokol_p44=true where tunggal;
      w.protokol_p44:=true;
    end if;
  end if;
  update hrd.pengajuan_kompensasi set bukti_tf=bukti,ditransfer=waktu_tf,petugas=auth.uid(),biaya_admin=biaya where id=a.id;
  update hrd.pengajuan set status='Ditransfer' where id=a.id;
  insert into hrd.pengajuan_riwayat(pengajuan_id,aksi,pelaku) values(a.id,'Ditransfer',auth.uid());
  perform hrd.m2_kabar_hasil(a,'Ditransfer');
  if w.protokol_p44 then
    id_bayar:=fin.wallet_salin_kompensasi(a.id);
    if tanggal_tf is not null then
      insert into hrd.p57_kompensasi_bukti(wallet_bayar,berkas,tanggal,biaya_admin,pelaku)
        values(id_bayar,bukti,tanggal_tf,biaya,auth.uid());
    end if;
  end if;
  perform fin.bangunkan_wallet();
end $$;

create or replace function public.hrd_p57_ganti_bukti_kompensasi(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  w fin.pengaturan_wallet;
  k hrd.pengajuan_kompensasi;
  b fin.wallet_bayar;
  waktu_tf timestamptz;
  tanggal_lama date;
  tanggal_tf date:=hrd.p57_tanggal_tf(data->>'tanggal');
  bukti text:=data->>'bukti';
  biaya bigint:=fin.baca_biaya_admin(data);
begin
  perform hrd.periksa(array['owner','finance']::public.peran[]);
  select * into strict w from fin.pengaturan_wallet where tunggal for update;
  perform 1 from hrd.pengajuan where id=(data->>'id')::uuid and jenis='kompensasi' and status='Ditransfer' for update;
  if not found then raise exception 'Pembayaran ini sudah dibatalkan atau tidak ditemukan.'; end if;
  select * into strict k from hrd.pengajuan_kompensasi where id=(data->>'id')::uuid for update;
  tanggal_lama:=(k.ditransfer at time zone 'Asia/Jakarta')::date;
  if data ? 'nominal_tampil' and k.nominal is distinct from (data->>'nominal_tampil')::bigint then
    perform hrd.p57_tolak_ulang(tanggal_lama,k.biaya_admin::bigint);
  end if;
  if k.bukti_tf=bukti then
    if tanggal_lama=tanggal_tf and biaya=k.biaya_admin and exists(
      select from hrd.p57_kompensasi_bukti p where p.berkas=bukti and p.pelaku=auth.uid()
        and p.versi_bukti=data->>'versi_bukti') then return; end if;
    perform hrd.p57_tolak_ulang(tanggal_lama,k.biaya_admin::bigint);
  end if;
  if k.bukti_tf is distinct from data->>'versi_bukti' then
    perform hrd.p57_tolak_ulang(tanggal_lama,k.biaya_admin::bigint);
  end if;
  if not w.protokol_p44 then raise exception 'Kiriman Wallet sedang dikerjakan. Coba lagi sebentar.'; end if;
  select * into strict b from fin.wallet_bayar where id=fin.wallet_salin_kompensasi(k.id) for update;
  if exists(select from fin.wallet_catatan c where c.bayar=b.id and c.klaim=w.pekerja and w.pekerja_sampai>now()) then
    raise exception 'Kiriman Wallet sedang dikerjakan. Coba lagi sebentar.';
  end if;
  if hrd.m2_periksa_berkas(bukti,'transfer') is not true then raise exception 'Unggah bukti transfer.'; end if;
  if exists(select from hrd.p57_kompensasi_bukti where berkas=bukti) or
    exists(select from fin.wallet_bayar where bukti_transfer=bukti) then raise exception 'Bukti bayar sudah dipakai.'; end if;
  waktu_tf:=(tanggal_tf+(k.ditransfer at time zone 'Asia/Jakarta')::time) at time zone 'Asia/Jakarta';
  if waktu_tf<>k.ditransfer then
    perform fin.p57_ganti_catatan(b.id,false,k.nominal,null);
    update fin.wallet_bayar set waktu=waktu_tf where id=b.id;
  end if;
  if biaya<>k.biaya_admin or waktu_tf<>k.ditransfer then
    perform fin.p57_ganti_catatan(b.id,true,biaya,'Biaya admin · '||b.nomor);
  end if;
  if k.bukti_tf is not null then
    insert into hrd.p57_kompensasi_bukti(wallet_bayar,berkas,tanggal,biaya_admin,pelaku,saat) values(b.id,k.bukti_tf,
      (k.ditransfer at time zone 'Asia/Jakarta')::date,k.biaya_admin,k.petugas,k.ditransfer)
      on conflict(berkas) do nothing;
  end if;
  insert into hrd.p57_kompensasi_bukti(wallet_bayar,berkas,tanggal,biaya_admin,pelaku,versi_bukti)
    values(b.id,bukti,tanggal_tf,biaya,auth.uid(),k.bukti_tf);
  update hrd.pengajuan_kompensasi set bukti_tf=bukti,ditransfer=waktu_tf,biaya_admin=biaya where id=k.id;
  insert into hrd.pengajuan_riwayat(pengajuan_id,aksi,pelaku) values(k.id,'Ganti bukti transfer',auth.uid());
  perform fin.bangunkan_wallet();
end $$;
