alter table ck.supplier
  add column termin_hari smallint not null default 1 check (termin_hari between 0 and 3),
  add column kategori_wallet text not null default 'Bahan Pasar dan Bahan' check (btrim(kategori_wallet) <> '');

alter table ck.faktur add column jatuh_tempo date;
update ck.faktur set jatuh_tempo=tanggal+1 where status in ('Diterima','Void');

create function ck.isi_jatuh_tempo_faktur() returns trigger
language plpgsql set search_path='' as $$
begin
  if new.status='Diterima' and (tg_op='INSERT' or old.status is distinct from new.status) then
    new.jatuh_tempo:=new.tanggal+coalesce((
      select s.termin_hari from ck.supplier s where s.id=coalesce(new.supplier_id,(
        select p.supplier_id from ck.purchase_order p where p.id=new.po_id
      ))
    ),1);
  end if;
  return new;
end $$;
revoke all on function ck.isi_jatuh_tempo_faktur() from public,anon,authenticated;
create trigger faktur_jatuh_tempo before insert or update of status on ck.faktur
for each row execute function ck.isi_jatuh_tempo_faktur();

create table ck.supplier_metode_bayar (
  id uuid primary key default gen_random_uuid(),
  supplier uuid not null references ck.supplier(id),
  jenis text not null check (jenis in ('qris','transfer','tunai')),
  prioritas integer generated always as (case jenis when 'qris' then 1 when 'transfer' then 2 else 3 end) stored,
  penyedia text,
  nomor text,
  atas_nama text,
  nama_merchant text,
  foto_qris text,
  diubah_oleh uuid not null references auth.users(id),
  diubah_pada timestamptz not null default now(),
  check (case jenis
    when 'transfer' then penyedia is not null and nomor is not null and atas_nama is not null
      and nama_merchant is null and foto_qris is null
    when 'qris' then foto_qris is not null and penyedia is null and nomor is null and atas_nama is null
    else penyedia is null and nomor is null and atas_nama is null and nama_merchant is null and foto_qris is null
  end)
);
create index supplier_metode_bayar_supplier on ck.supplier_metode_bayar(supplier,prioritas,id);
create table ck.supplier_metode_bayar_riwayat (
  id bigint generated always as identity primary key,
  supplier uuid not null references ck.supplier(id),
  pelaku uuid not null references auth.users(id),
  peran public.peran not null,
  waktu timestamptz not null default now(),
  sebelum jsonb not null,
  sesudah jsonb not null
);
create index supplier_metode_bayar_riwayat_supplier on ck.supplier_metode_bayar_riwayat(supplier,id desc);
alter table ck.supplier_metode_bayar enable row level security;
alter table ck.supplier_metode_bayar_riwayat enable row level security;
revoke all on ck.supplier_metode_bayar,ck.supplier_metode_bayar_riwayat from public,anon,authenticated;

create function ck.boleh_atur_tujuan_bayar() returns boolean
language sql stable security definer set search_path='' as $$
  select coalesce(public.peran_saya() in ('owner','manager','purchasing'),false)
$$;
revoke all on function ck.boleh_atur_tujuan_bayar() from public,anon,authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('ck-supplier-qris','ck-supplier-qris',false,2097152,array['image/jpeg','image/png']);

create function privat.ck_akses_foto_supplier_qris(jalur text, unggah boolean default false) returns boolean
language sql stable security definer set search_path='' as $$
  select case when unggah then ck.boleh_atur_tujuan_bayar() and
    jalur ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png)$' and split_part(jalur,'/',1)=auth.uid()::text
  else coalesce(public.peran_saya()::text in ('owner','manager','purchasing','finance'),false) and
    (split_part(jalur,'/',1)=auth.uid()::text or exists(
      select from ck.supplier_metode_bayar m where m.foto_qris=jalur
    )) end
$$;
revoke all on function privat.ck_akses_foto_supplier_qris(text,boolean) from public,anon;
grant execute on function privat.ck_akses_foto_supplier_qris(text,boolean) to authenticated;
create policy ck_nota_foto_supplier_qris_baca on storage.objects for select to authenticated
using (bucket_id='ck-supplier-qris' and privat.ck_akses_foto_supplier_qris(name));
create policy ck_nota_foto_supplier_qris_unggah on storage.objects for insert to authenticated
with check (bucket_id='ck-supplier-qris' and privat.ck_akses_foto_supplier_qris(name,true));

create function ck.snapshot_metode_supplier(k uuid) returns jsonb
language sql stable set search_path='' as $$
  select coalesce(jsonb_agg(to_jsonb(m)-array['supplier','prioritas','diubah_oleh','diubah_pada']
    order by m.prioritas,m.id),'[]')
  from ck.supplier_metode_bayar m where m.supplier=k
$$;
revoke all on function ck.snapshot_metode_supplier(uuid) from public,anon,authenticated;

create function ck.simpan_metode_supplier(k uuid, metode jsonb) returns void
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
  lama:=ck.snapshot_metode_supplier(k);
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
revoke all on function ck.simpan_metode_supplier(uuid,jsonb) from public,anon,authenticated;

create or replace function public.ck_simpan_supplier(data jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare k uuid;
begin
  perform ck.periksa_akses();
  if data ?| array['termin_hari','kategori_wallet','metode_bayar'] and not ck.boleh_atur_tujuan_bayar() then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  if coalesce(data->>'telepon','') !~ '[^[:space:]]' then raise exception 'TELEPON_WAJIB'; end if;
  k:=ck.ck_simpan_supplier(data);
  if data ?| array['termin_hari','kategori_wallet'] then
    update ck.supplier set
      termin_hari=case when data ? 'termin_hari' then (data->>'termin_hari')::smallint else termin_hari end,
      kategori_wallet=case when data ? 'kategori_wallet' then btrim(data->>'kategori_wallet') else kategori_wallet end
    where id=k;
  end if;
  if data ? 'metode_bayar' then perform ck.simpan_metode_supplier(k,data->'metode_bayar'); end if;
  return k;
end $$;

create function public.ck_rincian_metode_supplier(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare k uuid:=(data->>'supplier')::uuid;
begin
  if not coalesce(public.peran_saya()::text in ('owner','manager','purchasing','finance'),false) then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  return jsonb_build_object(
    'metode',coalesce((select jsonb_agg(to_jsonb(m) order by m.prioritas,m.id)
      from ck.supplier_metode_bayar m where m.supplier=k),'[]'),
    'riwayat',coalesce((select jsonb_agg(to_jsonb(h) order by h.id desc) from (
      select id,pelaku,peran,waktu,sebelum,sesudah from ck.supplier_metode_bayar_riwayat
      where supplier=k order by id desc limit 25
    ) h),'[]'));
end $$;
revoke all on function public.ck_rincian_metode_supplier(jsonb) from public,anon;
grant execute on function public.ck_rincian_metode_supplier(jsonb) to authenticated;

create or replace view public.ck_supplier with (security_barrier=true) as
select id,nama,telepon,alamat,kota,keterangan,status,dihapus_pada,termin_hari,kategori_wallet,
  exists(select from ck.supplier_metode_bayar m where m.supplier=s.id) as ada_metode_bayar
from ck.supplier s where public.boleh_buka_ck() and dihapus_pada is null;
create or replace view public.ck_faktur with (security_barrier=true) as
select id, nomor, tanggal, status, supplier_id, po_id, sumber,
  case when public.boleh_lihat_harga() then total end as total,
  catatan, dibuat_oleh, dibuat_pada, diubah_oleh, diubah_pada, void_oleh, void_pada, alasan_void,
  nomor_supplier,
  array(
    select b.nama::text
    from ck.faktur_baris l
    join ck.bahan b on b.id = l.bahan_id
    where l.faktur_id = f.id
    order by l.urutan
  ) as barang, f.peran_pembuat,
  f.status_bayar,
  f.foto_nota, f.nota_lama,
  f.alasan_bayar,
  case when public.peran_saya() in ('owner','manager','purchasing') then f.ringkasan_cek end as ringkasan_cek,
  case when public.peran_saya() in ('owner','manager','purchasing') then f.selisih_cek end as selisih_cek,
  f.alasan_tanpa_nota,
  (f.status='Diterima' and f.status_bayar='menunggu_baca' and exists (
    select from ck.faktur_baca_nota b
    where b.faktur_id=f.id and b.dibuat_pada=f.mulai_baca_nota and b.selesai_pada is null
  )) is true as sedang_baca_nota, f.jatuh_tempo
from ck.faktur f
where public.boleh_buka_ck();
