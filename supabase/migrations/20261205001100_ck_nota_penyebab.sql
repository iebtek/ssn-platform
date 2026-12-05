alter table ck.faktur_baca_nota add column penyebab text check (penyebab in (
  'kunci_kosong','foto_gagal','ai_ditolak','ai_terpotong','json_rusak','kosong','yakin_rendah','berhasil'
));

create or replace function public.nota_selesai(data jsonb) returns boolean
language plpgsql security definer set search_path='' as $$
declare
  baca ck.faktur_baca_nota;
  f ck.faktur;
  k uuid:=(data->>'upaya')::uuid;
  penyebab_baca text:=data->>'penyebab';
  alasan_baca text:=data->>'alasan';
begin
  select * into baca from ck.faktur_baca_nota where id=k;
  if not found then return false; end if;
  if baca.faktur_id is not null then
    select * into f from ck.faktur where id=baca.faktur_id for update;
    if f.status is distinct from 'Diterima' or f.status_bayar is distinct from 'menunggu_baca'
      or exists(select from ck.faktur_baca_nota x where x.faktur_id=f.id and x.dibuat_pada>baca.dibuat_pada)
      then return false; end if;
  end if;
  if penyebab_baca='yakin_rendah' then
    alasan_baca:='AI kurang yakin, cek manual';
  elsif penyebab_baca not in ('berhasil','yakin_rendah') then
    alasan_baca:='Nota belum terbaca';
  end if;
  update ck.faktur_baca_nota set selesai_pada=clock_timestamp(),model=data->>'model',
    contoh=coalesce((data->>'contoh')::boolean,false),hasil=data->'hasil',kecocokan=data->'kecocokan',alasan=alasan_baca,penyebab=penyebab_baca
  where id=k and selesai_pada is null;
  if not found then return false; end if;
  if baca.faktur_id is not null then
    update ck.faktur set status_bayar=case when alasan_baca is null then 'siap_bayar' else 'perlu_cek' end,
      alasan_bayar=alasan_baca,ringkasan_cek=data->>'ringkasan',selisih_cek=(data->>'selisih')::numeric
    where id=baca.faktur_id;
  end if;
  return true;
end $$;

create or replace function public.nota_mulai(data jsonb) returns jsonb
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
      if f.status_bayar is distinct from 'perlu_cek' or coalesce(f.alasan_bayar,'') not in ('Nota belum terbaca','AI kurang yakin, cek manual') then return null; end if;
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

create or replace function public.ck_rincian_cek_nota(data jsonb) returns jsonb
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
    'upaya',b.id,'penyebab',b.penyebab,'baris',baris);
end $$;
