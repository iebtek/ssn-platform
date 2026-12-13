-- Keputusan Owner 13 Des: satu tagihan per shift P51.
alter table hrd.p57_transfer alter column karyawan_id drop not null;
alter table hrd.p57_transfer add column shift_id uuid references hrd.freelance_shift(id);
alter table hrd.p57_transfer drop constraint p57_transfer_jenis_check;
alter table hrd.p57_transfer add check (jenis in ('tf1','tf2','seblak_berkah','freelance'));
alter table hrd.p57_transfer add check ((jenis='freelance')=(shift_id is not null)
  and (shift_id is null)=(karyawan_id is not null));
create unique index p57_shift_aktif on hrd.p57_transfer(shift_id) where shift_id is not null and batal_pada is null;

alter table hrd.p57_salin_rekening alter column karyawan_id drop not null;
alter table hrd.p57_salin_rekening add column shift_id uuid references hrd.freelance_shift(id);
alter table hrd.p57_salin_rekening add check (num_nonnulls(karyawan_id,shift_id)=1);

create or replace function public.hrd_p57_salin_rekening(data jsonb) returns text
language plpgsql security definer set search_path='' as $$
declare
  orang text:=data->>'karyawan_id';
  voucher bigint:=(data->>'voucher_id')::bigint;
  rekening text;
  shift_pilih uuid:=(data->>'shift_id')::uuid;
begin
  perform hrd.periksa(array['owner','finance']::public.peran[]);
  if shift_pilih is not null then
    select nullif(btrim(f.nomor_rekening),'') into rekening from hrd.freelance_shift s
      join hrd.freelance f on f.id=s.freelance_id where s.id=shift_pilih and s.keputusan='disetujui';
    if rekening is null then raise exception 'Tujuan transfer tidak tersedia.'; end if;
    insert into hrd.p57_salin_rekening(shift_id,pelaku) values(shift_pilih,auth.uid());
    return rekening;
  end if;
  if voucher is not null and not exists(select from hrd.berkah_hasil h
    where h.id=voucher and h.karyawan_id=orang and h.status='layak') then
    raise exception 'Tujuan transfer tidak tersedia.';
  end if;
  select r.tujuan into rekening from hrd.p57_rekening(orang,voucher) r;
  if rekening is null then raise exception 'Tujuan transfer tidak tersedia.'; end if;
  insert into hrd.p57_salin_rekening(karyawan_id,voucher_id,pelaku) values(orang,voucher,auth.uid());
  return rekening;
end $$;

create or replace function public.hrd_p57_baca(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  bulan_pilih date:=(data->>'bulan')::date;
  boleh_rekening boolean:=public.peran_saya() in ('owner','finance');
begin
  perform hrd.periksa(array['owner','finance','manager']::public.peran[]);
  perform hrd.p54_periksa_bulan(bulan_pilih);
  return jsonb_build_object(
    'rekening',coalesce((select jsonb_agg(jsonb_build_object('id',k.id,
      'bank',case when boleh_rekening then r.bank end,
      'akhir',case when boleh_rekening then right(r.tujuan,4) end,
      'lengkap',r.tujuan is not null,'akun',a.nama))
      from hrd.karyawan k
      cross join lateral hrd.p57_rekening(k.id,null) r
      left join hrd.wallet_outlet o on o.outlet_id=k.outlet_id
      left join fin.wallet_akun_diizinkan a on a.id_akun=o.akun),'[]'),
    'voucher',coalesce((select jsonb_agg(jsonb_build_object('id',h.id,'karyawan_id',h.karyawan_id,
      'voucher',h.voucher,'nama',h.nama,'jabatan',k.jabatan,'outlet_id',h.outlet_id,'outlet',o.nama,
      'nominal',v.nominal,'bank',case when boleh_rekening then r.bank end,
      'akhir',case when boleh_rekening then right(r.tujuan,4) end,
      'lengkap',r.tujuan is not null,'akun',a.nama,'dibayar_pada',h.dibayar_pada)
      order by h.voucher,h.nama,h.id)
      from hrd.berkah_hasil h join hrd.berkah_voucher v using(bulan,voucher)
      join hrd.karyawan k on k.id=h.karyawan_id join hrd.outlet o on o.id=h.outlet_id
      cross join lateral hrd.p57_rekening(h.karyawan_id,h.id) r
      left join hrd.wallet_outlet wo on wo.outlet_id=h.outlet_id
      left join fin.wallet_akun_diizinkan a on a.id_akun=wo.akun
      where h.bulan=bulan_pilih and h.status='layak'),'[]'),
    'freelance',coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'nama',f.nama,
      'outlet_id',s.outlet_id,'outlet',o.nama,'nominal',s.nominal_disetujui,'mulai',s.masuk,
      'bank',case when boleh_rekening then f.bank end,
      'akhir',case when boleh_rekening then right(f.nomor_rekening,4) end,
      'lengkap',nullif(btrim(f.nomor_rekening),'') is not null,'akun',a.nama,'dibayar_pada',s.dibayar_pada)
      order by s.masuk,s.id)
      from hrd.freelance_shift s join hrd.freelance f on f.id=s.freelance_id
      join hrd.outlet o on o.id=s.outlet_id
      left join hrd.wallet_outlet wo on wo.outlet_id=s.outlet_id
      left join fin.wallet_akun_diizinkan a on a.id_akun=wo.akun
      where s.keputusan='disetujui' and hrd.p54_bulan((s.masuk at time zone 'Asia/Jakarta')::date)=bulan_pilih),'[]'),
    'transfer',coalesce((select jsonb_agg(jsonb_build_object('id',t.id,'karyawan_id',t.karyawan_id,
      'jenis',t.jenis,'voucher_id',t.voucher_id,'shift_id',t.shift_id,'nominal',t.nominal,'batal',t.batal_pada is not null,
      'tanggal',t.tanggal,'biaya_admin',t.biaya_admin,'nomor',w.nomor,'wallet_bayar',w.id,
      'akun',a.nama,'akun_id',w.akun,'kategori_id',w.kategori_id,
      'status_wallet',fin.wallet_status_bayar(w),'pesan_wallet',fin.wallet_galat_bayar(w.id),
      'bukti',case when boleh_rekening then b.berkas end) order by t.dibuat_pada desc,t.id)
      from hrd.p57_transfer t join fin.wallet_bayar w on w.transfer_karyawan=t.id
      left join fin.wallet_akun_diizinkan a on a.id_akun=w.akun
      join lateral (select p.berkas from hrd.p57_bukti p where p.transfer_id=t.id order by p.urut desc limit 1) b on true
      where t.bulan=bulan_pilih and (t.batal_pada is null or fin.wallet_status_bayar(w)<>'dibatalkan')),'[]'));
end $$;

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
  if exists(select from hrd.p57_transfer t join hrd.p57_bukti b on b.transfer_id=t.id
    where t.id=id_baru and t.jenis=jenis_pilih and t.karyawan_id is not distinct from orang_pilih and t.bulan=bulan_pilih
      and t.shift_id is not distinct from shift_pilih
      and t.voucher_id is not distinct from voucher_pilih and t.dibuat_oleh=auth.uid() and b.berkas=bukti) then
    return id_baru;
  end if;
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
  insert into hrd.p57_bukti(transfer_id,berkas,tanggal,biaya_admin,pelaku) values(t.id,bukti,tanggal_tf,biaya,auth.uid());
  update hrd.p57_transfer set biaya_admin=biaya,tanggal=tanggal_tf where id=t.id;
  perform fin.bangunkan_wallet();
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
        when c.status='manual' or (jenis='karyawan' and c.status='hapus_manual') then 'hapus_manual'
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

create or replace function fin.p57_tunggu_hapus_lama(p_transfer uuid) returns boolean
language sql stable set search_path='' as $$
  select exists(
    select from hrd.p57_transfer baru join hrd.p57_transfer lama on
      lama.bulan=baru.bulan and lama.jenis=baru.jenis and lama.karyawan_id is not distinct from baru.karyawan_id
      and lama.shift_id is not distinct from baru.shift_id
      and lama.voucher_id is not distinct from baru.voucher_id and lama.batal_pada is not null
    join fin.wallet_bayar b on b.transfer_karyawan=lama.id
    join fin.wallet_catatan c on c.bayar=b.id and c.status<>'selesai'
    where baru.id=p_transfer
  )
$$;
revoke all on function fin.p57_tunggu_hapus_lama(uuid) from public,anon,authenticated,service_role;

create function public.hrd_p57_bayar_freelance(data jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
begin
  if data->>'jenis' is distinct from 'freelance' then raise exception 'Tagihan shift tidak valid.'; end if;
  return hrd.p57_simpan(data,null,null);
end $$;
revoke all on function public.hrd_p57_bayar_freelance(jsonb) from public,anon,authenticated,service_role;
grant execute on function public.hrd_p57_bayar_freelance(jsonb) to authenticated;
