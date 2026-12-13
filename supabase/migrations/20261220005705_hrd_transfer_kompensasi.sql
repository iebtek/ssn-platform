-- Bukti Kompensasi tetap di bucket M2 agar tautan lama dan akses Crew/HRD
-- melalui Pengajuan saya tetap berlaku.
update storage.buckets set allowed_mime_types=array_append(allowed_mime_types,'application/pdf')
  where id='hrd-bukti-pengajuan' and not ('application/pdf'=any(allowed_mime_types));
drop policy hrd_unggah_bukti_pengajuan on storage.objects;
create policy hrd_unggah_bukti_pengajuan on storage.objects for insert to authenticated with check (
  bucket_id='hrd-bukti-pengajuan' and (
    (name ~ '^ajuan/[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp)$' and public.hrd_m2_boleh_foto(name,true))
    or (name ~ '^transfer/[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp|pdf)$'
      and split_part(name,'/',2)=auth.uid()::text and public.peran_saya() in ('finance','owner'))
  )
);

create table hrd.p57_kompensasi_bukti (
  wallet_bayar uuid not null references fin.wallet_bayar(id),
  berkas text primary key,
  tanggal date not null,
  biaya_admin bigint not null,
  pelaku uuid,
  saat timestamptz not null default statement_timestamp()
);
alter table hrd.p57_kompensasi_bukti enable row level security;
revoke all on hrd.p57_kompensasi_bukti from public,anon,authenticated,service_role;

create function public.hrd_p57_kompensasi(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  bulan_pilih date:=(data->>'bulan')::date;
  boleh_rekening boolean:=public.peran_saya() in ('owner','finance');
begin
  perform hrd.periksa(array['owner','manager','finance']::public.peran[]);
  perform hrd.p54_periksa_bulan(bulan_pilih);
  return coalesce((select jsonb_agg(jsonb_build_object(
    'id',a.id,'nomor',a.nomor,'karyawan_id',k.penerima,'nama',p.nama_lengkap,'jabatan',p.jabatan,'mulai',a.tanggal,
    'outlet_id',a.outlet_id,'outlet',o.nama,'nominal',k.nominal,'dibayar_pada',k.ditransfer,'biaya_admin',k.biaya_admin,
    'bank',case when boleh_rekening then r.bank end,'akhir',case when boleh_rekening then right(r.tujuan,4) end,
    'lengkap',r.tujuan is not null,'akun',wa.nama,'akun_id',coalesce(b.akun,q.akun,wo.akun),'kategori_id',b.kategori_id,
    'wallet_bayar',b.id,'nomor_bayar',coalesce(b.nomor,a.nomor),
    'status_wallet',case when b.id is not null then fin.wallet_status_bayar(b)
      when q.status='belum' then 'belum_tercatat' else q.status end,
    'pesan_wallet',coalesce(fin.wallet_galat_bayar(b.id),q.galat),
    'bukti',case when boleh_rekening then k.bukti_tf end,
    'pemulihan',coalesce((select jsonb_agg(jsonb_build_object('wallet_bayar',lama.id,'nomor',lama.nomor,
      'status_wallet',fin.wallet_status_bayar(lama)) order by lama.batal_pada desc)
      from fin.wallet_bayar lama where lama.kompensasi=a.id and lama.batal_pada is not null
        and fin.wallet_status_bayar(lama)<>'dibatalkan'),'[]'))
    order by a.tanggal desc,a.nomor)
    from hrd.pengajuan a join hrd.pengajuan_kompensasi k on k.id=a.id
    join hrd.karyawan p on p.id=k.penerima join hrd.outlet o on o.id=a.outlet_id
    cross join lateral hrd.p57_rekening(k.penerima,null) r
    left join hrd.wallet_kompensasi q on q.id=a.id
    left join fin.wallet_bayar b on b.kompensasi=a.id and b.batal_pada is null
    left join hrd.wallet_outlet wo on wo.outlet_id=a.outlet_id
    left join fin.wallet_akun_diizinkan wa on wa.id_akun=coalesce(b.akun,q.akun,wo.akun)
    where a.status in ('Disetujui','Ditransfer')
      and (a.tanggal>=bulan_pilih and a.tanggal<bulan_pilih+interval '1 month'
        or k.ditransfer is null and a.tanggal<bulan_pilih
        or k.ditransfer is not null and hrd.p54_bulan((k.ditransfer at time zone 'Asia/Jakarta')::date)=bulan_pilih)),'[]');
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
begin
  perform hrd.periksa(array['owner','finance']::public.peran[]);
  biaya:=fin.baca_biaya_admin(data);
  select * into strict w from fin.pengaturan_wallet where tunggal for update;
  select * into a from hrd.pengajuan where id=(data->>'id')::uuid for update;
  if a.id is null or a.jenis<>'kompensasi' then raise exception 'Transfer hanya untuk kompensasi yang sudah disetujui.'; end if;
  select * into strict k from hrd.pengajuan_kompensasi where id=a.id for update;
  if a.status='Ditransfer' and k.bukti_tf=bukti and k.petugas=auth.uid() then return; end if;
  if a.status<>'Disetujui' then raise exception 'Transfer hanya untuk kompensasi yang sudah disetujui.'; end if;
  if hrd.m2_periksa_berkas(bukti,'transfer') is not true then raise exception 'Unggah bukti transfer.'; end if;
  if data ? 'tanggal' then
    if exists(select from hrd.p57_kompensasi_bukti where berkas=bukti) or
      exists(select from fin.wallet_bayar where bukti_transfer=bukti) then raise exception 'Bukti bayar sudah dipakai.'; end if;
    if (data->>'nominal_tampil')::bigint is distinct from k.nominal then
      raise exception 'Nominal tagihan sudah berubah. Muat ulang sebelum membayar.';
    end if;
    if not exists(select from hrd.p57_rekening(k.penerima,null) r where r.tujuan is not null) then
      raise exception 'Rekening kosong.';
    end if;
    tanggal_tf:=hrd.p57_tanggal_tf(data->>'tanggal');
    waktu_tf:=(tanggal_tf+(waktu_tf at time zone 'Asia/Jakarta')::time) at time zone 'Asia/Jakarta';
    if not w.protokol_p44 and coalesce(w.pekerja_sampai,'-infinity')<=statement_timestamp() then
      update fin.pengaturan_wallet set protokol_p44=true where tunggal;
      w.protokol_p44:=true;
    end if;
  elsif public.peran_saya()='owner' then
    raise exception 'Tanggal TF wajib diisi dan tidak boleh setelah hari ini.';
  end if;
  update hrd.pengajuan_kompensasi set bukti_tf=bukti,ditransfer=waktu_tf,petugas=auth.uid(),biaya_admin=biaya where id=a.id;
  update hrd.pengajuan set status='Ditransfer' where id=a.id;
  insert into hrd.pengajuan_riwayat(pengajuan_id,aksi,pelaku) values(a.id,'Ditransfer',auth.uid());
  perform hrd.m2_kabar_hasil(a,'Ditransfer');
  if w.protokol_p44 then
    id_bayar:=fin.wallet_salin_kompensasi(a.id);
    if tanggal_tf is not null then
      insert into hrd.p57_kompensasi_bukti values(id_bayar,bukti,tanggal_tf,biaya,auth.uid(),statement_timestamp());
    end if;
  end if;
  perform fin.bangunkan_wallet();
end $$;

create function public.hrd_p57_ganti_bukti_kompensasi(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  w fin.pengaturan_wallet;
  k hrd.pengajuan_kompensasi;
  b fin.wallet_bayar;
  waktu_tf timestamptz;
  tanggal_tf date:=hrd.p57_tanggal_tf(data->>'tanggal');
  bukti text:=data->>'bukti';
  biaya bigint:=fin.baca_biaya_admin(data);
begin
  perform hrd.periksa(array['owner','finance']::public.peran[]);
  select * into strict w from fin.pengaturan_wallet where tunggal for update;
  perform 1 from hrd.pengajuan where id=(data->>'id')::uuid and jenis='kompensasi' and status='Ditransfer' for update;
  if not found then raise exception 'Pembayaran ini sudah dibatalkan atau tidak ditemukan.'; end if;
  select * into strict k from hrd.pengajuan_kompensasi where id=(data->>'id')::uuid for update;
  if k.bukti_tf=bukti then return; end if;
  if k.bukti_tf is distinct from data->>'versi_bukti' then raise exception 'Pembayaran sudah berubah. Muat ulang.'; end if;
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
    insert into hrd.p57_kompensasi_bukti values(b.id,k.bukti_tf,
      (k.ditransfer at time zone 'Asia/Jakarta')::date,k.biaya_admin,k.petugas,k.ditransfer)
      on conflict(berkas) do nothing;
  end if;
  insert into hrd.p57_kompensasi_bukti values(b.id,bukti,tanggal_tf,biaya,auth.uid(),statement_timestamp());
  update hrd.pengajuan_kompensasi set bukti_tf=bukti,ditransfer=waktu_tf,biaya_admin=biaya where id=k.id;
  insert into hrd.pengajuan_riwayat(pengajuan_id,aksi,pelaku) values(k.id,'Ganti bukti transfer',auth.uid());
  perform fin.bangunkan_wallet();
end $$;

revoke all on function public.hrd_p57_kompensasi(jsonb),public.hrd_p57_ganti_bukti_kompensasi(jsonb) from public,anon;
grant execute on function public.hrd_p57_kompensasi(jsonb),public.hrd_p57_ganti_bukti_kompensasi(jsonb) to authenticated;

create or replace function fin.p57_catatan_pengganti() returns trigger
language plpgsql set search_path='' as $$
begin
  if exists(select from fin.wallet_bayar where id=new.bayar and (transfer_karyawan is not null or kompensasi is not null) and batal_pada is null) then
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
