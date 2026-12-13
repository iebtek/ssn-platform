-- Pemanggil M2 tanpa tanggal tetap Finance dan menolak transfer kedua.
-- Form P57 menyertakan tanggal dan dapat mengulang kiriman bukti yang sama.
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
  if alur_p57 and a.status='Ditransfer' and k.bukti_tf=bukti and k.petugas=auth.uid() then return; end if;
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
    tanggal_tf:=hrd.p57_tanggal_tf(data->>'tanggal');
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
      insert into hrd.p57_kompensasi_bukti values(id_bayar,bukti,tanggal_tf,biaya,auth.uid(),statement_timestamp());
    end if;
  end if;
  perform fin.bangunkan_wallet();
end $$;
