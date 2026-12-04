alter table ck.faktur
  add column status_bayar text check (status_bayar in ('menunggu_baca','perlu_cek','siap_bayar','lunas')),
  add column foto_nota text[] not null default '{}',
  add column nota_lama boolean not null default false,
  add column alasan_bayar text,
  add column ringkasan_cek text,
  add column selisih_cek numeric,
  add column mulai_baca_nota timestamptz;
update ck.faktur set status_bayar='siap_bayar',nota_lama=true where status='Diterima';

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('ck-nota','ck-nota',false,2097152,array['image/jpeg','image/png']);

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
  case when f.status_bayar='menunggu_baca' and f.mulai_baca_nota<now()-interval '2 minutes'
    then 'perlu_cek' else f.status_bayar end as status_bayar,
  f.foto_nota, f.nota_lama,
  case when f.status_bayar='menunggu_baca' and f.mulai_baca_nota<now()-interval '2 minutes'
    then 'Nota belum terbaca' else f.alasan_bayar end as alasan_bayar,
  case when public.peran_saya() in ('owner','manager','purchasing') then f.ringkasan_cek end as ringkasan_cek,
  case when public.peran_saya() in ('owner','manager','purchasing') then f.selisih_cek end as selisih_cek
from ck.faktur f
where public.boleh_buka_ck();

create policy ck_nota_foto_baca on storage.objects for select to authenticated
using (bucket_id='ck-nota' and public.boleh_buka_ck() and
  (split_part(name,'/',1)=auth.uid()::text or exists(select from public.ck_faktur f where name=any(f.foto_nota))));

create policy ck_nota_foto_unggah on storage.objects for insert to authenticated
with check (bucket_id='ck-nota' and public.boleh_buka_ck() and
  name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png)$' and split_part(name,'/',1)=auth.uid()::text);

create policy ck_nota_foto_hapus on storage.objects for delete to authenticated
using (bucket_id='ck-nota' and public.boleh_buka_ck() and split_part(name,'/',1)=auth.uid()::text
  and not exists(select from public.ck_faktur f where name=any(f.foto_nota)));

create table ck.faktur_baca_nota (
  id uuid primary key default gen_random_uuid(),
  faktur_id uuid references ck.faktur on delete cascade,
  diminta_oleh uuid not null references auth.users,
  foto text[] not null,
  dibuat_pada timestamptz not null default now(),
  selesai_pada timestamptz,
  model text,
  contoh boolean not null default false,
  hasil jsonb,
  kecocokan jsonb,
  alasan text
);
create index faktur_baca_nota_upaya on ck.faktur_baca_nota (faktur_id, dibuat_pada desc);
create index faktur_baca_nota_pratinjau on ck.faktur_baca_nota (diminta_oleh, dibuat_pada desc) where faktur_id is null;
alter table ck.faktur_baca_nota enable row level security;

create table ck.faktur_cek_harga (
  id uuid primary key default gen_random_uuid(),
  faktur_id uuid not null references ck.faktur,
  baca_id uuid references ck.faktur_baca_nota,
  oleh uuid not null references auth.users,
  dibuat_pada timestamptz not null default now(),
  keputusan text not null check (keputusan in ('setujui','ubah')),
  alasan text,
  perubahan jsonb not null
);
alter table ck.faktur_cek_harga enable row level security;

create function ck.periksa_foto_nota(foto text[], milik_faktur uuid) returns void
language plpgsql set search_path='' as $$
declare jalur text;
begin
  if cardinality(foto)>5 then raise exception 'Maksimal 5 foto nota supplier.'; end if;
  if cardinality(foto)<>(select count(distinct x) from unnest(foto) x) then
    raise exception 'Foto nota tidak boleh ganda.';
  end if;
  for jalur in select unnest(foto) order by 1 loop
    if not exists(select from storage.objects where bucket_id='ck-nota' and name=jalur for update) then
      raise exception 'Foto nota tidak tersedia.';
    end if;
    if split_part(jalur,'/',1) is distinct from auth.uid()::text and
      not exists(select from ck.faktur f where f.id=milik_faktur and jalur=any(f.foto_nota)) then
      raise exception 'Foto nota tidak tersedia.';
    end if;
    if exists(select from ck.faktur f where f.id is distinct from milik_faktur and jalur=any(f.foto_nota)) then
      raise exception 'Foto nota sudah terlampir. Unggah salinan untuk Faktur ini.';
    end if;
  end loop;
end $$;

create or replace function public.ck_simpan_faktur(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  hasil jsonb;
  id_faktur uuid;
  asal uuid;
  foto text[];
  awal ck.faktur;
  final boolean;
  nomor_masukan text;
begin
  perform ck.periksa_akses();
  id_faktur:=nullif(data->>'id','')::uuid;
  asal:=nullif(data->>'po_id','')::uuid;
  final:=not coalesce((data->>'draf')::boolean,false);
  nomor_masukan:=nullif(btrim(data->>'nomor_supplier'),'');
  if char_length(data->>'nomor_supplier')>50 then raise exception 'NOMOR_SUPPLIER_TERLALU_PANJANG'; end if;
  if id_faktur is not null then
    select * into awal from ck.faktur where id=id_faktur for update;
    if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
    if awal.status<>'Draf' then raise exception 'DOKUMEN_TERKUNCI'; end if;
  end if;
  foto:=coalesce(awal.foto_nota,'{}');
  if data ? 'foto_nota' then
    if jsonb_typeof(data->'foto_nota')<>'array' then raise exception 'Foto nota tidak valid.'; end if;
    foto:=array(select jsonb_array_elements_text(data->'foto_nota'));
  end if;
  if final and cardinality(foto)=0 then raise exception 'Tambahkan minimal 1 foto nota supplier sebelum Simpan Final.'; end if;
  perform ck.periksa_foto_nota(foto,id_faktur);

  if asal is not null and jsonb_typeof(data->'baris')='array' then
    perform 1 from ck.purchase_order where id=asal for update;
    data:=jsonb_set(data,'{baris}',(
      select coalesce(jsonb_agg((x.b-'nominal'-'harga_satuan')||jsonb_build_object('harga_satuan',p.harga_satuan) order by x.i),'[]')
      from jsonb_array_elements(data->'baris') with ordinality x(b,i)
      left join ck.purchase_order_baris p on p.po_id=asal and p.id=(x.b->>'po_baris_id')::uuid
    ));
  end if;
  hasil:=ck.dokumen('FP',data,false);
  update ck.faktur f set nomor_supplier=case when data ? 'nomor_supplier' then nomor_masukan else f.nomor_supplier end,
    foto_nota=foto,status_bayar=case when final then 'menunggu_baca' end,
    mulai_baca_nota=case when final then clock_timestamp() end
  where f.id=(hasil->>'id')::uuid;
  return hasil;
end $$;

-- Hanya fungsi server yang boleh merekam hasil pembacaan.
create function public.nota_selesai(data jsonb) returns boolean
language plpgsql security definer set search_path='' as $$
declare baca ck.faktur_baca_nota; f ck.faktur; k uuid:=(data->>'upaya')::uuid;
begin
  select * into baca from ck.faktur_baca_nota where id=k;
  if not found then return false; end if;
  if baca.faktur_id is not null then
    select * into f from ck.faktur where id=baca.faktur_id for update;
    if f.status is distinct from 'Diterima' or f.status_bayar is distinct from 'menunggu_baca'
      or exists(select from ck.faktur_baca_nota x where x.faktur_id=f.id and x.dibuat_pada>baca.dibuat_pada)
      then return false; end if;
  end if;
  update ck.faktur_baca_nota set selesai_pada=clock_timestamp(),model=data->>'model',
    contoh=coalesce((data->>'contoh')::boolean,false),hasil=data->'hasil',kecocokan=data->'kecocokan',alasan=data->>'alasan'
  where id=k and selesai_pada is null;
  if not found then return false; end if;
  if baca.faktur_id is not null then
    update ck.faktur set status_bayar=case when data->>'alasan' is null then 'siap_bayar' else 'perlu_cek' end,
      alasan_bayar=data->>'alasan',ringkasan_cek=data->>'ringkasan',selisih_cek=(data->>'selisih')::numeric
    where id=baca.faktur_id;
  end if;
  return true;
end $$;
revoke all on function public.nota_selesai(jsonb) from public,anon,authenticated;
grant execute on function public.nota_selesai(jsonb) to service_role;

create function public.nota_mulai(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  k uuid;
  f ck.faktur;
  f_id uuid;
  jalur_foto text[];
  sebelumnya ck.faktur_baca_nota;
  bahan jsonb:='[]';
  ulang boolean;
  kini timestamptz:=clock_timestamp();
begin
  perform set_config('request.jwt.claim.sub',data->>'pelaku',true);
  perform ck.periksa_akses();
  ulang:=coalesce((data->>'ulang')::boolean,false);
  if ulang then perform ck.periksa_purchasing(); end if;
  f_id:=nullif(data->>'id','')::uuid;
  if f_id is null then
    if ulang then raise exception 'TIDAK_DITEMUKAN'; end if;
    jalur_foto:=array(select jsonb_array_elements_text(data->'foto'));
    if cardinality(jalur_foto)=0 then raise exception 'Foto nota belum ada.'; end if;
    if data->>'draf_id' is not null then
      perform 1 from ck.faktur where id=(data->>'draf_id')::uuid and status='Draf' and po_id is null;
      if not found then raise exception 'Faktur tidak dapat dibaca.'; end if;
    end if;
    perform ck.periksa_foto_nota(jalur_foto,nullif(data->>'draf_id','')::uuid);
  else
    select * into f from ck.faktur where id=f_id for update;
    if f.status is distinct from 'Diterima' or cardinality(f.foto_nota)=0 or f.nota_lama then
      raise exception 'Faktur tidak dapat dibaca.';
    end if;
    if f.status_bayar='menunggu_baca' and f.mulai_baca_nota<kini-interval '2 minutes' then
      if not ulang then return null; end if;
    elsif ulang then
      if f.status_bayar is distinct from 'perlu_cek' or f.alasan_bayar is distinct from 'Nota belum terbaca' then return null; end if;
    elsif f.status_bayar is distinct from 'menunggu_baca' then return null;
    elsif exists(select from ck.faktur_baca_nota b where b.faktur_id=f_id and b.selesai_pada is null) then return null;
    end if;
    jalur_foto:=f.foto_nota;
    update ck.faktur set status_bayar='menunggu_baca', alasan_bayar=null,mulai_baca_nota=kini where id=f_id;
    select coalesce(jsonb_agg(jsonb_build_object('id',b.id,'nama',m.nama,'satuan',b.satuan,
      'jumlah',coalesce(b.qty_diterima,0),'harga',b.harga_satuan) order by b.urutan),'[]')
    into bahan from ck.faktur_baris b join ck.bahan m on m.id=b.bahan_id where b.faktur_id=f_id;
  end if;
  if not ulang and f.po_id is null then
    select * into sebelumnya from ck.faktur_baca_nota b
    where b.foto=jalur_foto and b.diminta_oleh=auth.uid() and b.faktur_id is null
      and b.selesai_pada>kini-interval '1 day' and jsonb_typeof(b.hasil)='object'
    order by b.dibuat_pada desc limit 1;
  end if;
  insert into ck.faktur_baca_nota(faktur_id,diminta_oleh,foto,dibuat_pada)
  values(f_id,auth.uid(),jalur_foto,kini) returning id into k;
  return jsonb_build_object('upaya',k,'foto',jalur_foto,'baris',bahan,'hasil',sebelumnya.hasil,
    'contoh',sebelumnya.contoh,'model',sebelumnya.model);
end $$;

revoke all on function public.nota_mulai(jsonb) from public,anon,authenticated;
grant execute on function public.nota_mulai(jsonb) to service_role;

create function public.ck_rincian_cek_nota(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare f ck.faktur; b ck.faktur_baca_nota; baris jsonb;
begin
  perform ck.periksa_purchasing();
  select * into f from ck.faktur where id=(data->>'id')::uuid and status='Diterima' and not nota_lama;
  if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  select * into b from ck.faktur_baca_nota a where a.faktur_id=f.id and a.selesai_pada is not null
    order by a.dibuat_pada desc limit 1;
  select coalesce(jsonb_agg(jsonb_build_object('id',l.id,'nama',m.nama,'satuan',l.satuan,'jumlah',l.qty_diterima,
    'harga',l.harga_satuan,'nota',(
      select x from jsonb_array_elements(b.kecocokan) x where x->>'id'=l.id::text
    )) order by l.urutan),'[]') into baris
  from ck.faktur_baris l join ck.bahan m on m.id=l.bahan_id where l.faktur_id=f.id and l.qty_diterima>0;
  return jsonb_build_object('id',f.id,'nomor',f.nomor,'tanggal',f.tanggal,'total',f.total,'foto',f.foto_nota,
    'supplier',(select nama from ck.supplier where id=f.supplier_id),
    'po',(select nomor from ck.purchase_order where id=f.po_id),
    'dibuat',f.dibuat_pada,'peran',f.peran_pembuat,'selesai',b.selesai_pada,'contoh',coalesce(b.contoh,false),
    'status',(select status_bayar from public.ck_faktur where id=f.id),
    'alasan',(select alasan_bayar from public.ck_faktur where id=f.id),
    'upaya',b.id,'baris',baris);
end $$;

create function ck.putar_ulang_harga_faktur(k uuid) returns void
language plpgsql set search_path='' as $$
declare hasil jsonb; h jsonb;
begin
  select ck.buku(ck.unit_barang('bahan',k),coalesce(jsonb_agg(kejadian order by urut),'[]'))
    into hasil from ck.peristiwa where jenis_item='bahan' and item_id=k;
  if jsonb_array_length(hasil->'errors')>0 then
    raise exception 'Harga modal belum dapat dihitung ulang.';
  end if;
  update ck.stok_saldo set harga_modal=(hasil->>'cost')::numeric,diperbarui_pada=now()
  where jenis_item='bahan' and item_id=k;
  update ck.riwayat_harga_bahan set void=true where bahan_id=k and not void;
  for h in select value from jsonb_array_elements(hasil->'history') loop
    insert into ck.riwayat_harga_bahan(bahan_id,tanggal,faktur_id,harga_faktur_per_dasar,harga_modal_sebelum,
      harga_modal_sesudah,selisih,persen_naik)
    select k,f.tanggal,f.id,(h->>'invoicePrice')::numeric,(h->>'before')::numeric,(h->>'after')::numeric,
      (h->>'difference')::numeric,(h->>'percent')::numeric from ck.faktur f where f.nomor=h->>'document'
    on conflict(bahan_id,faktur_id) do update set harga_faktur_per_dasar=excluded.harga_faktur_per_dasar,
      harga_modal_sebelum=excluded.harga_modal_sebelum,harga_modal_sesudah=excluded.harga_modal_sesudah,
      selisih=excluded.selisih,persen_naik=excluded.persen_naik,void=false;
  end loop;
end $$;

create function public.ck_putuskan_harga_nota(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  f ck.faktur;
  b ck.faktur_baca_nota;
  l record;
  k uuid;
  keputusan text;
  alasan text;
  harga numeric;
  harga_nota numeric;
  perubahan jsonb:='[]';
  stok jsonb:='[]';
begin
  perform ck.periksa_purchasing();
  keputusan:=data->>'keputusan';
  alasan:=nullif(btrim(data->>'alasan'),'');
  k:=(data->>'id')::uuid;
  if keputusan is null or keputusan not in ('setujui','ubah') then raise exception 'Keputusan tidak valid.'; end if;
  select * into f from ck.faktur where id=k for update;
  if f.status is distinct from 'Diterima' or not coalesce(
    f.status_bayar='perlu_cek' or (f.status_bayar='menunggu_baca' and f.mulai_baca_nota<now()-interval '2 minutes'), false
  ) then raise exception 'Faktur tidak sedang menunggu cek harga.'; end if;
  select * into b from ck.faktur_baca_nota a where a.faktur_id=k and a.selesai_pada is not null
    order by a.dibuat_pada desc limit 1;
  if b.id is distinct from nullif(data->>'upaya','')::uuid then raise exception 'Nota telah dibaca ulang. Muat ulang Faktur.'; end if;

  if keputusan='ubah' then
    for l in select * from ck.faktur_baris where faktur_id=k and qty_diterima>0 order by bahan_id loop
      harga:=(data->'harga'->>l.id::text)::numeric;
      if harga is null or harga::text in ('NaN','Infinity','-Infinity') or harga<0 then
        raise exception 'Isi harga yang benar untuk setiap barang.';
      end if;
      select (x->>'hargaNota')::numeric into harga_nota from jsonb_array_elements(b.kecocokan) x where x->>'id'=l.id::text;
      if harga is distinct from harga_nota and alasan is null then
        raise exception 'Isi alasan jika harga berbeda dari nota.';
      end if;
      perubahan:=perubahan||jsonb_build_array(jsonb_build_object('id',l.id,'bahan',l.bahan_id,
        'lama',l.harga_satuan,'baru',harga));
      if harga is distinct from l.harga_satuan then
        stok:=stok||jsonb_build_array(jsonb_build_object('jenis','bahan','id',l.bahan_id));
      end if;
    end loop;
    perform ck.kunci_stok_produksi(stok);
    for l in select * from jsonb_to_recordset(perubahan) as x(id uuid,bahan uuid,lama numeric,baru numeric)
      where lama is distinct from baru order by bahan loop
      update ck.faktur_baris set harga_satuan=l.baru,harga_per_dasar=l.baru/konversi,
        subtotal=ck.subtotal(qty_diterima,l.baru) where id=l.id;
      update ck.peristiwa set kejadian=jsonb_set(kejadian,'{price,perUnit}',to_jsonb(l.baru))
        where dokumen_id=k and jenis_item='bahan' and item_id=l.bahan and kejadian->>'kind'='invoice';
      perform ck.putar_ulang_harga_faktur(l.bahan);
    end loop;
    update ck.faktur set total=(select coalesce(sum(subtotal),0) from ck.faktur_baris where faktur_id=k) where id=k;
  else
    select coalesce(jsonb_agg(jsonb_build_object('id',x.id,'bahan',x.bahan_id,
      'lama',x.harga_satuan,'baru',x.harga_satuan) order by x.urutan),'[]') into perubahan
    from ck.faktur_baris x where x.faktur_id=k and x.qty_diterima>0;
  end if;
  insert into ck.faktur_cek_harga(faktur_id,baca_id,oleh,keputusan,alasan,perubahan)
  values(k,b.id,auth.uid(),keputusan,alasan,perubahan);
  update ck.faktur set status_bayar='siap_bayar',alasan_bayar=null,diubah_oleh=auth.uid(),diubah_pada=now() where id=k;
end $$;

revoke all on function ck.periksa_foto_nota(text[],uuid),ck.putar_ulang_harga_faktur(uuid) from public,anon,authenticated;
revoke all on function public.ck_rincian_cek_nota(jsonb),public.ck_putuskan_harga_nota(jsonb) from public,anon;
grant execute on function public.ck_rincian_cek_nota(jsonb),public.ck_putuskan_harga_nota(jsonb) to authenticated;
