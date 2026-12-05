create function ck.rata_baca_per_foto() returns numeric
language sql stable set search_path='' as $$
  select coalesce(avg(detik),10) from (
    select extract(epoch from selesai_pada-dibuat_pada)/cardinality(foto) detik
    from ck.faktur_baca_nota
    where penyebab='berhasil' and selesai_pada>dibuat_pada and cardinality(foto)>0
    order by selesai_pada desc,id desc limit 20
  ) baru
$$;
revoke all on function ck.rata_baca_per_foto() from public,anon,authenticated;

create function public.ck_progres_baca_nota(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare hasil jsonb;
begin
  perform ck.periksa_akses();
  select jsonb_build_object('mulai',f.mulai_baca_nota,'rataPerFoto',ck.rata_baca_per_foto(),
    'jumlahFoto',cardinality(f.foto_nota),'po',p.nomor)
  into hasil from ck.faktur f left join ck.purchase_order p on p.id=f.po_id
  where f.id=(data->>'id')::uuid and f.status='Diterima' and f.status_bayar='menunggu_baca';
  return hasil;
end $$;
revoke all on function public.ck_progres_baca_nota(jsonb) from public,anon;
grant execute on function public.ck_progres_baca_nota(jsonb) to authenticated;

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
  f.alasan_tanpa_nota
from ck.faktur f
where public.boleh_buka_ck();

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
  f_id:=nullif(data->>'id','')::uuid;
  if f_id is null then
    if ulang then
      perform ck.periksa_purchasing();
      raise exception 'TIDAK_DITEMUKAN';
    end if;
    jalur_foto:=array(select jsonb_array_elements_text(data->'foto'));
    if cardinality(jalur_foto)=0 then raise exception 'Foto nota belum ada.'; end if;
    if data->>'draf_id' is not null then
      perform 1 from ck.faktur where id=(data->>'draf_id')::uuid and status='Draf' and po_id is null and alasan_tanpa_nota is null;
      if not found then raise exception 'Faktur tidak dapat dibaca.'; end if;
    end if;
    perform ck.periksa_foto_nota(jalur_foto,nullif(data->>'draf_id','')::uuid);
  else
    select * into f from ck.faktur where id=f_id for update;
    if f.status is distinct from 'Diterima' or cardinality(f.foto_nota)=0 or f.nota_lama or f.alasan_tanpa_nota is not null then
      raise exception 'Faktur tidak dapat dibaca.';
    end if;
    if ulang and f.status_bayar='menunggu_baca' and
      extract(epoch from (kini-f.mulai_baca_nota)) > 2*cardinality(f.foto_nota)*ck.rata_baca_per_foto() then
      -- Inventory dapat mengulang pembacaan yang sedang macet.
      null;
    elsif ulang then
      perform ck.periksa_purchasing();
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
