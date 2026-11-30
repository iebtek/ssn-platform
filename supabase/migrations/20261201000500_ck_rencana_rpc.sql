-- Semua perubahan produksi diserialkan bersama perubahan Acuan agar versi dan komposisi konsisten.
create function ck.sisa_produksi(standar numeric,batch numeric,terpakai numeric) returns numeric
language sql immutable strict set search_path='' as $$ select standar*batch-terpakai $$;

create function ck.status_rencana_produksi(target uuid) returns void
language plpgsql set search_path='' as $$
declare lama text; baru text;
begin
  if target is null then return; end if;
  select status into lama from ck.rencana_produksi where id=target;
  if lama in ('Void','Draf') then return; end if;
  select case when count(*)=0 then 'Void'
    when count(*) filter(where l.status='Selesai')=count(*) then 'Selesai' else 'Aktif' end
  into baru from ck.rencana_baris b left join ck.log_produksi l on l.rencana_baris_id=b.id and l.status<>'Void'
  where b.rencana_id=target and b.alasan_void is null;
  if baru is distinct from lama then
    update ck.rencana_produksi set status=baru where id=target;
    perform ck.status_acuan('RP',target,baru);
  end if;
end $$;

create function public.ck_simpan_rencana(data jsonb) returns jsonb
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
    if coalesce(pic_baru,'')='' then raise exception 'Isi PIC untuk setiap produk yang akan dimasak.'; end if;
    if length(pic_baru)>40 then raise exception 'PIC maksimal 40 karakter.'; end if;
    insert into ck.rencana_baris(rencana_id,produk_id,versi_id,batch,pic,prioritas)
    values(target,prod.id,resep.id,batch_baru,pic_baru,r->>'prioritas')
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

create function public.ck_void_rencana(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare target uuid:=(data->>'id')::uuid; alasan text:=btrim(data->>'alasan_void'); id_baris uuid; jumlah integer:=0;
begin
  perform ck.periksa_akses(); perform ck.kunci_acuan();
  if coalesce(alasan,'')='' then raise exception 'ALASAN_VOID_WAJIB'; end if;
  if not exists(select from ck.rencana_produksi where id=target and status in ('Aktif','Draf')) then raise exception 'Rencana terkunci.'; end if;
  if data ? 'baris' and exists(select from jsonb_array_elements_text(data->'baris') x(value)
    where not exists(select from ck.rencana_baris b where b.id=x.value::uuid and b.rencana_id=target and b.alasan_void is null))
  then raise exception 'Baris Rencana tidak ditemukan.'; end if;
  for id_baris in select b.id from ck.rencana_baris b where b.rencana_id=target and b.alasan_void is null
    and (not (data ? 'baris') or data->'baris' ? b.id::text)
  loop
    if exists(select from ck.log_produksi where rencana_baris_id=id_baris and status<>'Void') then
      if data ? 'baris' then raise exception 'Rencana terkunci oleh Log tersimpan.'; end if;
      continue;
    end if;
    update ck.rencana_baris set alasan_void=alasan,void_oleh=auth.uid(),void_pada=now() where id=id_baris;
    perform ck.status_acuan('RP_BARIS',id_baris,'Void',alasan);
    jumlah:=jumlah+1;
  end loop;
  if jumlah=0 then raise exception 'Tidak ada baris Rencana yang bisa di-Void.'; end if;
  if not exists(select from ck.rencana_baris where rencana_id=target and alasan_void is null) then
    update ck.rencana_produksi set status='Void' where id=target;
    perform ck.status_acuan('RP',target,'Void',alasan);
  else perform ck.status_rencana_produksi(target); end if;
  return jsonb_build_object('id',target,'jumlah_void',jumlah);
end $$;

create function ck.kebutuhan_rencana(target uuid) returns jsonb language sql stable set search_path='' as $$
  with butuh as (
    select 'masak' kelompok,r.jenis_item,r.item_id,sum(r.takaran*b.batch) jumlah
    from ck.rencana_baris b join ck.resep_baris r on r.versi_id=b.versi_id
    where b.rencana_id=target and b.alasan_void is null group by r.jenis_item,r.item_id
    union all
    select 'packing','bahan'::ck.jenis_item,h.bahan_id,sum(h.jumlah*k.jumlah)
    from ck.rencana_baris b join ck.rencana_packing k on k.rencana_baris_id=b.id
    join ck.resep_kemasan v on v.versi_id=b.versi_id and v.varian_id=k.varian_id
    join ck.acuan_packing_bahan h on h.acuan_packing_id=v.acuan_packing_id
    where b.rencana_id=target and b.alasan_void is null and k.jumlah>0 group by h.bahan_id
  )
  select coalesce(jsonb_agg(to_jsonb(b)||jsonb_build_object('stok',coalesce(s.saldo,0),'kurang',greatest(b.jumlah-coalesce(s.saldo,0),0))
    order by b.kelompok,b.jenis_item,b.item_id),'[]')
  from butuh b left join ck.stok_saldo s on s.jenis_item=b.jenis_item and s.item_id=b.item_id
$$;
create function public.ck_rencana(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare target uuid:=(data->>'id')::uuid;
begin
  perform ck.periksa_akses();
  return coalesce((select jsonb_agg(to_jsonb(h)||jsonb_build_object('baris',coalesce((
    select jsonb_agg(to_jsonb(b)||jsonb_build_object('packing',(
      select coalesce(jsonb_agg(to_jsonb(k) order by k.varian_id),'[]') from ck.rencana_packing k where k.rencana_baris_id=b.id
    ),'sisa_belum_dikemas',ck.sisa_produksi(v.hasil_standar,b.batch,coalesce((
      select sum(k.jumlah*x.isi) from ck.rencana_packing k join ck.resep_kemasan x on x.versi_id=b.versi_id and x.varian_id=k.varian_id
      where k.rencana_baris_id=b.id),0))) order by b.dibuat_pada,b.id)
    from ck.rencana_baris b join ck.resep_versi v on v.id=b.versi_id where b.rencana_id=h.id
  ),'[]'),'kebutuhan',case when target is not null then ck.kebutuhan_rencana(h.id) end) order by h.tanggal desc)
  from ck.rencana_produksi h where (target is null or h.id=target)
    and (data->>'tanggal' is null or h.tanggal=(data->>'tanggal')::date)),'[]');
end $$;
revoke all on function public.ck_simpan_rencana(jsonb),public.ck_void_rencana(jsonb),public.ck_rencana(jsonb) from public,anon,authenticated;
grant execute on function public.ck_simpan_rencana(jsonb),public.ck_void_rencana(jsonb),public.ck_rencana(jsonb) to authenticated;
