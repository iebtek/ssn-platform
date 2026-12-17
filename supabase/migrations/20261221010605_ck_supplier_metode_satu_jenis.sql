-- Kelompok ganda lama tetap bisa dipertahankan atau dikurangi oleh penyunting.
-- Nomor riwayat mengikat daftar lengkap pada versi yang dibaca formulir.
create function ck.simpan_metode_supplier(k uuid, metode jsonb, revisi bigint) returns void
language plpgsql set search_path='' as $$
declare
  r jsonb;
  lama jsonb;
  baru jsonb;
  m ck.supplier_metode_bayar;
  ids uuid[]:='{}';
begin
  if jsonb_typeof(metode) is distinct from 'array' or jsonb_array_length(metode)>20 then
    raise exception 'Daftar metode pembayaran tidak valid.';
  end if;
  perform 1 from ck.supplier where id=k for update;
  if revisi is distinct from coalesce(
    (select max(h.id) from ck.supplier_metode_bayar_riwayat h where h.supplier=k),0
  ) then
    raise exception 'Metode pembayaran sudah berubah. Muat ulang sebelum menyimpan.';
  end if;

  lama:=ck.snapshot_metode_supplier(k);
  if exists (
    select 1
    from jsonb_array_elements(metode) as m(isi)
    group by isi->>'jenis'
    having count(*) > 1 and bool_or(not exists (
      select from jsonb_array_elements(lama) as l(baris)
      where baris->>'id'=isi->>'id' and baris->>'jenis'=isi->>'jenis'
    ))
  ) then
    raise exception 'Pilih jenis metode pembayaran yang belum ada.';
  end if;
  for r in select value from jsonb_array_elements(metode) loop
    m.id:=coalesce((r->>'id')::uuid,gen_random_uuid());
    if m.id=any(ids) or (r ? 'id' and r->>'id' is not null and not exists(
      select from ck.supplier_metode_bayar x where x.id=m.id and x.supplier=k
    )) then raise exception 'Metode pembayaran tidak valid.'; end if;
    ids:=array_append(ids,m.id);
    m.jenis:=r->>'jenis';
    m.penyedia:=nullif(btrim(r->>'penyedia'),'');
    m.nomor:=nullif(btrim(r->>'nomor'),'');
    m.atas_nama:=nullif(btrim(r->>'atas_nama'),'');
    m.nama_merchant:=nullif(btrim(r->>'nama_merchant'),'');
    m.foto_qris:=nullif(btrim(r->>'foto_qris'),'');
    if m.jenis is null or m.jenis not in ('qris','transfer','tunai') then
      raise exception 'Pilih jenis metode pembayaran.';
    elsif m.jenis='transfer' and (m.penyedia is null or m.nomor is null or m.atas_nama is null) then
      raise exception 'Isi penyedia, nomor, dan atas nama untuk Transfer.';
    elsif m.jenis='qris' and not exists(
      select from storage.objects o where o.bucket_id='ck-supplier-qris' and o.name=m.foto_qris
        and (privat.ck_akses_foto_supplier_qris(o.name,true) or exists(
          select from ck.supplier_metode_bayar x where x.id=m.id and x.supplier=k and x.foto_qris=o.name
        ))
    ) then raise exception 'Unggah foto QRIS terlebih dahulu.'; end if;

    insert into ck.supplier_metode_bayar as tersimpan(id,supplier,jenis,penyedia,nomor,atas_nama,nama_merchant,foto_qris,diubah_oleh)
    values(m.id,k,m.jenis,m.penyedia,m.nomor,m.atas_nama,m.nama_merchant,m.foto_qris,auth.uid())
    on conflict(id) do update set jenis=excluded.jenis,penyedia=excluded.penyedia,nomor=excluded.nomor,
      atas_nama=excluded.atas_nama,nama_merchant=excluded.nama_merchant,foto_qris=excluded.foto_qris,
      diubah_oleh=excluded.diubah_oleh,diubah_pada=now()
    where (tersimpan.jenis,tersimpan.penyedia,tersimpan.nomor,tersimpan.atas_nama,tersimpan.nama_merchant,tersimpan.foto_qris)
      is distinct from (excluded.jenis,excluded.penyedia,excluded.nomor,excluded.atas_nama,excluded.nama_merchant,excluded.foto_qris);
  end loop;
  delete from ck.supplier_metode_bayar where supplier=k and not(id=any(ids));
  baru:=ck.snapshot_metode_supplier(k);
  if lama is distinct from baru then
    insert into ck.supplier_metode_bayar_riwayat(supplier,pelaku,peran,sebelum,sesudah)
    values(k,auth.uid(),public.peran_saya(),lama,baru);
  end if;
end $$;
revoke all on function ck.simpan_metode_supplier(uuid,jsonb,bigint) from public,anon,authenticated;

create or replace function public.ck_simpan_supplier(data jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare
  k uuid;
  kategori fin.wallet_kategori;
begin
  perform ck.periksa_akses();
  if data ?| array['termin_hari','kategori_wallet','kategori_wallet_id','metode_bayar'] and not ck.boleh_atur_tujuan_bayar() then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  if coalesce(data->>'telepon','') !~ '[^[:space:]]' then raise exception 'TELEPON_WAJIB'; end if;
  if nullif(data->>'kategori_wallet_id','') is not null then
    select * into kategori from fin.wallet_kategori where id=data->>'kategori_wallet_id';
    if not found then raise exception 'Pilih kategori yang masih tersedia di Wallet.'; end if;
  end if;
  k:=ck.ck_simpan_supplier(data);
  if data ?| array['termin_hari','kategori_wallet','kategori_wallet_id'] then
    update ck.supplier set
      termin_hari=case when data ? 'termin_hari' then (data->>'termin_hari')::smallint else termin_hari end,
      kategori_wallet=coalesce(kategori.nama,nullif(btrim(data->>'kategori_wallet'),''),kategori_wallet),
      kategori_wallet_id=case when kategori.id is not null then kategori.id
        when data ? 'kategori_wallet' and btrim(data->>'kategori_wallet') is distinct from kategori_wallet
          then fin.id_kategori_wallet(btrim(data->>'kategori_wallet'))
        else coalesce(kategori_wallet_id,fin.id_kategori_wallet(kategori_wallet)) end
    where id=k;
  end if;
  if data ? 'metode_bayar' then
    perform ck.simpan_metode_supplier(k,data->'metode_bayar',
      case when data->>'id' is null then 0 else (data->>'revisi_metode_bayar')::bigint end);
  end if;
  return k;
end $$;

drop function ck.simpan_metode_supplier(uuid,jsonb);

create or replace function public.ck_rincian_metode_supplier(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare k uuid:=(data->>'supplier')::uuid;
begin
  if not coalesce(public.peran_saya()::text in ('owner','manager','purchasing','finance'),false) then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  return jsonb_build_object(
    'revisi',coalesce((select max(h.id) from ck.supplier_metode_bayar_riwayat h where h.supplier=k),0),
    'metode',coalesce((select jsonb_agg(to_jsonb(m) order by m.prioritas,m.id)
      from ck.supplier_metode_bayar m where m.supplier=k),'[]'),
    'riwayat',coalesce((select jsonb_agg(to_jsonb(h) order by h.id desc) from (
      select id,pelaku,peran,waktu,sebelum,sesudah from ck.supplier_metode_bayar_riwayat
      where supplier=k order by id desc limit 25
    ) h),'[]'));
end $$;
