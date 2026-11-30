-- PIC boleh kosong selama Rencana belum diaktifkan. Domain ck.teks tetap menolak teks kosong.
alter table ck.rencana_baris alter column pic drop not null;

create or replace function public.ck_simpan_rencana(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare h ck.rencana_produksi; bar ck.rencana_baris; resep ck.resep_versi; prod ck.produk;
  target uuid:=(data->>'id')::uuid; tgl date:=(data->>'tanggal')::date;
  status_baru text:=case when coalesce((data->>'draf')::boolean,false) then 'Draf' else 'Aktif' end;
  r jsonb; p jsonb; varian uuid; isi numeric; jumlah numeric; dipakai numeric; batch_baru numeric;
  baris_id uuid; pic_baru text; dilihat uuid[]:='{}';
begin
  perform ck.periksa_akses(); perform ck.kunci_acuan();
  if tgl is null or tgl < (now() at time zone 'Asia/Jakarta')::date
  then raise exception 'Tanggal produksi sebelum hari ini tidak boleh disimpan.'; end if;
  if jsonb_typeof(data->'baris') is distinct from 'array' or jsonb_array_length(data->'baris')=0
  then raise exception 'Pilih minimal satu produk.'; end if;
  if target is not null then
    select * into h from ck.rencana_produksi where id=target;
    if not found then raise exception 'Rencana tidak ditemukan.'; end if;
    if h.tanggal<>tgl then raise exception 'Tanggal Rencana tidak dapat diubah.'; end if;
  else
    select * into h from ck.rencana_produksi where tanggal=tgl;
    if found then raise exception 'Rencana pada tanggal ini sudah ada.'; end if;
  end if;
  if h.status in ('Void','Selesai') or (h.status='Aktif' and status_baru='Draf')
  then raise exception 'Rencana terkunci.'; end if;
  if h.id is null then
    insert into ck.rencana_produksi(nomor,tanggal,status,catatan)
    values(ck.nomor('RP',tgl),tgl,status_baru,data->>'catatan') returning id into target;
    perform ck.status_acuan('RP',target,status_baru);
  else
    update ck.rencana_produksi set status=status_baru,catatan=data->>'catatan' where id=target;
    if h.status<>status_baru then perform ck.status_acuan('RP',target,status_baru); end if;
  end if;

  for r in select value from jsonb_array_elements(data->'baris') loop
    select * into prod from ck.produk where id=(r->>'produk_id')::uuid;
    if not found then raise exception 'Produk Rencana tidak ditemukan.'; end if;
    if prod.id=any(dilihat) then raise exception 'Produk Rencana kembar.'; end if;
    dilihat:=array_append(dilihat,prod.id);
    select * into bar from ck.rencana_baris where rencana_id=target and produk_id=prod.id;
    if bar.alasan_void is not null then raise exception 'Baris Rencana sudah Void.'; end if;
    if exists(select from ck.log_produksi l where l.rencana_baris_id=bar.id and l.status<>'Void') then
      if (r-'produk_id')='{}'::jsonb then continue; end if;
      raise exception 'Rencana terkunci oleh Log tersimpan.';
    end if;
    select * into resep from ck.resep_versi where produk_id=prod.id and status='Aktif';
    if resep.id is null or prod.status<>'aktif' or prod.dihapus_pada is not null or prod.jenis_produk not in ('Produk','Sub Produk')
    then raise exception '% belum bisa dipilih. Gunakan Produk atau Sub Produk dengan versi Aktif.',prod.nama; end if;
    batch_baru:=(r->>'batch')::numeric; pic_baru:=btrim(r->>'pic');
    if batch_baru is null or batch_baru<1 or batch_baru<>trunc(batch_baru) or batch_baru>2147483647
    then raise exception 'Batch minimal 1 dan harus bilangan bulat untuk %.',prod.nama; end if;
    if status_baru='Aktif' and coalesce(pic_baru,'')='' then raise exception 'Isi PIC untuk setiap produk yang akan dimasak.'; end if;
    if length(pic_baru)>40 then raise exception 'PIC maksimal 40 karakter.'; end if;
    insert into ck.rencana_baris(rencana_id,produk_id,versi_id,batch,pic,prioritas)
    values(target,prod.id,resep.id,batch_baru,nullif(pic_baru,''),r->>'prioritas')
    on conflict(rencana_id,produk_id) do update set versi_id=excluded.versi_id,batch=excluded.batch,pic=excluded.pic,
      prioritas=excluded.prioritas returning id into baris_id;
    delete from ck.rencana_packing where rencana_baris_id=baris_id;
    dipakai:=0;
    for p in select value from jsonb_array_elements(coalesce(r->'packing','[]')) loop
      if prod.jenis_produk='Sub Produk' then raise exception 'Sub Produk tidak punya kemasan jual.'; end if;
      varian:=(p->>'varian_id')::uuid; jumlah:=coalesce((p->>'jumlah')::numeric,0);
      select k.isi into isi from ck.resep_kemasan k join ck.produk v on v.id=k.varian_id
        where k.versi_id=resep.id and k.varian_id=varian and v.status='aktif' and v.dihapus_pada is null;
      if not found or jumlah<0 or jumlah<>trunc(jumlah) or jumlah>2147483647
      then raise exception 'Jumlah kemasan harus berupa bilangan bulat yang valid.'; end if;
      dipakai:=dipakai+isi*jumlah;
      insert into ck.rencana_packing values(baris_id,varian,jumlah);
    end loop;
    if ck.sisa_produksi(resep.hasil_standar,batch_baru,dipakai)<0
    then raise exception 'Total isi kemasan % melebihi hasil standar.',prod.nama; end if;
  end loop;
  if exists(select from ck.rencana_baris b join ck.log_produksi l on l.rencana_baris_id=b.id
    where b.rencana_id=target and not(b.produk_id=any(dilihat)) and l.status<>'Void')
  then raise exception 'Rencana terkunci oleh Log tersimpan.'; end if;
  delete from ck.rencana_baris b where b.rencana_id=target and not(b.produk_id=any(dilihat))
    and b.alasan_void is null and not exists(select from ck.log_produksi where rencana_baris_id=b.id);
  if exists(select from ck.rencana_baris b where b.rencana_id=target and not(b.produk_id=any(dilihat)) and b.alasan_void is null)
  then raise exception 'Baris Rencana memiliki riwayat Log. Gunakan Void.'; end if;
  return jsonb_build_object('id',target,'status',status_baru);
end $$;
