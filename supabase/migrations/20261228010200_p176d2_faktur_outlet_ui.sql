-- P176-D2: kartu daftar, SKU detail, dan Cek Harga Faktur/PO tanpa alasan.

create or replace function public.outlet_aksi_faktur(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  aksi text:=data->>'aksi';
  cakupan text:=outlet.periksa_faktur(null,aksi);
  dok outlet.faktur;
  r outlet.faktur_baris;
  alasan text:=nullif(btrim(data->>'alasan'),'');
  daftar jsonb:=data->'harga';
  perubahan jsonb:='[]';
  harga numeric;
  harga_nota numeric;
  dasar numeric;
  pakai_dasar boolean:=coalesce(data->>'pakai'='dasar',false);
  hasil jsonb;
begin
  if aksi is null or aksi not in ('hapus','void','cek') then raise exception 'Aksi tidak valid.'; end if;
  hasil:=outlet.ulangi_faktur(data,aksi);
  if hasil is not null then return hasil; end if;
  select * into dok from outlet.faktur where id=(data->>'id')::uuid
    and (cakupan is null or outlet_id=cakupan) for update;
  if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  if dok.revisi is distinct from (data->>'revisi')::integer then raise exception 'Faktur sudah berubah. Muat ulang detail.'; end if;
  if aksi='hapus' then
    if dok.status<>'Draf' then raise exception 'DOKUMEN_TERKUNCI'; end if;
    if dok.po_id is not null then perform from outlet.purchase_order where id=dok.po_id for update; end if;
    delete from outlet.faktur where id=dok.id;
  else
    if dok.status<>'Diterima' then raise exception 'DOKUMEN_TERKUNCI'; end if;
    if aksi='void' and alasan is null then raise exception 'Alasan Void wajib diisi.'; end if;
    if aksi='cek' and dok.cek is distinct from 'Perlu cek harga'
      and not (dok.cek='Menunggu baca' and coalesce(dok.mulai_baca,dok.dibuat_pada)<clock_timestamp()-interval '2 minutes') then
      raise exception 'Faktur belum tersedia untuk Cek Harga.';
    end if;
    if aksi='cek' and not pakai_dasar and (jsonb_typeof(daftar) is distinct from 'object' or
      (select count(*) from jsonb_object_keys(daftar))<>(select count(*) from outlet.faktur_baris where faktur_id=dok.id)) then
      raise exception 'Isi harga setiap barang.';
    end if;
    perform from hrd.outlet where id=dok.outlet_id for share;
    if dok.po_id is not null then perform from outlet.purchase_order where id=dok.po_id for update; end if;
    perform from outlet.bahan b where b.id in (select bahan_id from outlet.faktur_baris where faktur_id=dok.id)
      order by b.id for share;
    if aksi='void' then
      update outlet.faktur set status='Void',revisi=revisi+1 where id=dok.id returning * into dok;
    end if;
    for r in select * from outlet.faktur_baris where faktur_id=dok.id order by bahan_id loop
      if aksi='void' then
        perform outlet.terapkan_gerakan_stok(dok.outlet_id,r.bahan_id,dok.tanggal,'Faktur',
          dok.nomor,dok.id,-r.qty_dasar,'Faktur',dok.id,true,alasan);
      else
        -- Harga PO/Faktur dihitung server, sehingga jalur tanpa alasan tidak bisa membawa harga lain.
        select coalesce(round(p.harga_satuan/p.konversi*r.konversi,3),r.harga_satuan) into dasar
        from (select 1) x left join outlet.purchase_order_baris p on p.id=r.po_baris_id;
        harga:=case when pakai_dasar then dasar else (daftar->>r.id::text)::numeric end;
        if harga is null or harga<0 or harga>=1e15 or harga<>round(harga,3) then
          raise exception 'Periksa harga %.',r.nama;
        end if;
        select coalesce(k->>'hargaSatuanFaktur',k->>'hargaNota')::numeric into harga_nota
        from jsonb_array_elements(coalesce(dok.kecocokan,'[]')) k where k->>'id'=r.id::text;
        if not pakai_dasar and alasan is null and (harga is distinct from coalesce(harga_nota,dasar) or exists (
          select from jsonb_array_elements(coalesce(dok.kecocokan,'[]')) k where k->>'id'=r.id::text
            and (k->>'jumlahBeda'='true' or k->>'satuanBeda'='true')
        )) then raise exception 'Isi alasan penyesuaian harga.'; end if;
        if harga is distinct from r.harga_satuan then
          perubahan:=perubahan||jsonb_build_object('id',r.id,'sebelum',r.harga_satuan,'sesudah',harga);
        end if;
        perform from outlet.stok_saldo where outlet_id=dok.outlet_id and bahan_id=r.bahan_id for update;
        update outlet.faktur_baris set harga_satuan=harga,subtotal=ck.subtotal(qty,harga) where id=r.id;
        perform outlet.tandai_penerimaan_modal(r.bahan_id,dok.outlet_id,'Faktur',dok.id);
      end if;
      perform outlet.hitung_modal_faktur(dok.outlet_id,r.bahan_id);
    end loop;
    if aksi='void' and dok.po_id is not null then perform outlet.sinkron_po_faktur(dok.po_id); end if;
    if aksi='cek' then
      update outlet.faktur set cek='Harga sudah dicek',alasan_cek=null,revisi=revisi+1,
        total=(select sum(subtotal) from outlet.faktur_baris where faktur_id=dok.id)
      where id=dok.id returning * into dok;
    end if;
    insert into outlet.faktur_riwayat(faktur_id,aksi,alasan,perubahan)
    values(dok.id,case when aksi='void' then 'Void' else 'Cek Harga' end,alasan,perubahan);
  end if;
  hasil:=jsonb_build_object('id',dok.id,'status',dok.status,'revisi',dok.revisi,'cek',dok.cek);
  insert into outlet.aksi_faktur values(auth.uid(),(data->>'permintaan')::uuid,aksi,dok.outlet_id,dok.id,hasil);
  return hasil;
end $$;

create or replace function public.outlet_daftar_faktur(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  cakupan text:=outlet.periksa_faktur(data->>'outlet_id');
  cari text:=lower(btrim(coalesce(data->>'cari','')));
  ukuran integer:=least(greatest(coalesce((data->>'ukuran')::integer,100),1),100);
  halaman integer:=greatest(coalesce((data->>'halaman')::integer,1),1);
  hasil jsonb;
begin
  with cocok as materialized (
    select f.id,f.outlet_id,o.nama outlet_nama,f.nomor,f.tanggal,f.supplier_id,f.supplier_nama,
      f.nomor_nota,f.alasan_tanpa_nota,f.status,f.cek,f.total,p.nomor nomor_po,
      f.status='Diterima' and (f.cek='Perlu cek harga' or (f.cek='Menunggu baca'
        and coalesce(f.mulai_baca,f.dibuat_pada)<statement_timestamp()-interval '2 minutes')) boleh_cek,
      coalesce((select jsonb_agg(b.nama order by b.urutan) from outlet.faktur_baris b where b.faktur_id=f.id),'[]') barang
    from outlet.faktur f join hrd.outlet o on o.id=f.outlet_id
    left join outlet.purchase_order p on p.id=f.po_id
    where (cakupan is null or f.outlet_id=cakupan)
      and (data->>'awal' is null or f.tanggal>=(data->>'awal')::date)
      and (data->>'akhir' is null or f.tanggal<=(data->>'akhir')::date)
      and (not coalesce((data->>'tanpa_nota')::boolean,false) or f.alasan_tanpa_nota is not null)
      and (coalesce(jsonb_array_length(data->'supplier'),0)=0 or (data->'supplier') ? coalesce(f.supplier_id::text,'CK'))
      and (coalesce(jsonb_array_length(data->'cek'),0)=0 or (data->'cek') ? f.cek)
      and (cari='' or strpos(lower(concat_ws(' ',f.nomor,f.supplier_nama,f.nomor_nota,p.nomor)),cari)>0 or exists(
        select from outlet.faktur_baris b where b.faktur_id=f.id and strpos(lower(b.nama),cari)>0))
  ), disaring as materialized (
    select * from cocok where coalesce(jsonb_array_length(data->'status'),0)=0 or (data->'status') ? status
  ), page as (
    select * from disaring order by tanggal desc,nomor desc limit ukuran offset ((halaman-1)::bigint*ukuran)
  )
  select jsonb_build_object(
    'daftar',coalesce((select jsonb_agg(to_jsonb(p) order by tanggal desc,nomor desc) from page p),'[]'),
    'total',(select count(*) from disaring),
    'status',(select coalesce(jsonb_object_agg(status,n),'{}') from (select status,count(*) n from cocok group by status) a),
    'perlu_cek',coalesce((select jsonb_agg(to_jsonb(c) order by tanggal,nomor) from (
      select f.id,f.nomor,f.tanggal,f.supplier_nama,f.outlet_id,
        (statement_timestamp() at time zone 'Asia/Jakarta')::date-f.tanggal umur_hari,
        case when f.alasan_tanpa_nota is not null then 'Tanpa nota'
          when f.cek='Menunggu baca' or f.alasan_cek='Nota belum terbaca' then 'Nota belum terbaca'
          when f.alasan_cek='AI kurang yakin, cek manual' then 'AI kurang yakin'
          when exists(select from outlet.faktur_baris b where b.faktur_id=f.id and b.harga_satuan is null) then 'Belum ditautkan'
          when coalesce(jsonb_array_length(f.kecocokan),0)=0 then 'Cek manual'
          else 'Harga' end beda,
        case when f.alasan_tanpa_nota is null then (
          select sum(round((coalesce(k->>'hargaSatuanFaktur',k->>'hargaNota')::numeric
            -coalesce(round(pb.harga_satuan/pb.konversi*b.konversi,3),b.harga_satuan))*b.qty))
          from outlet.faktur_baris b
          join jsonb_array_elements(coalesce(f.kecocokan,'[]')) k on k->>'id'=b.id::text
          left join outlet.purchase_order_baris pb on pb.id=b.po_baris_id
          -- Harga nota bersatuan lain tidak bisa diselisihkan.
          where b.faktur_id=f.id and k->>'satuanBeda' is distinct from 'true'
        ) end selisih
      from outlet.faktur f where (cakupan is null or f.outlet_id=cakupan) and f.status='Diterima'
        and (f.cek='Perlu cek harga' or (f.cek='Menunggu baca' and
          coalesce(f.mulai_baca,f.dibuat_pada)<statement_timestamp()-interval '2 minutes'))
      order by tanggal,nomor limit 100
    ) c),'[]')
  ) into hasil;
  return hasil;
end $$;

create or replace function public.outlet_detail_faktur(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  cakupan text:=outlet.periksa_faktur(null);
  hasil jsonb;
begin
  select to_jsonb(f)-'dibuat_oleh'-'baca_id'-'hasil_nota'||jsonb_build_object(
    'outlet_nama',o.nama,'nomor_po',p.nomor,'pencatat',hrd.nama_akun(f.dibuat_oleh),
    'baris',coalesce((select jsonb_agg(to_jsonb(b)||jsonb_build_object('sku',m.sku,
        'harga_po',round(pb.harga_satuan/pb.konversi*b.konversi,3),
        'satuan_dasar',(select s.satuan from outlet.bahan_satuan s where s.bahan_id=b.bahan_id
          and s.konversi_ke_dasar=1 order by s.urutan limit 1)) order by b.urutan)
      from outlet.faktur_baris b join outlet.bahan m on m.id=b.bahan_id
      left join outlet.purchase_order_baris pb on pb.id=b.po_baris_id where b.faktur_id=f.id),'[]'),
    'riwayat',coalesce((select jsonb_agg(jsonb_build_object('aksi',r.aksi,'alasan',r.alasan,
      'waktu',r.waktu,'pelaku',hrd.nama_akun(r.pelaku),'perubahan',r.perubahan) order by r.id)
      from outlet.faktur_riwayat r where r.faktur_id=f.id),'[]'),
    'pengambilan',(
      select jsonb_build_object('tanggal',hrd.tanggal_efektif_ambil(a,statement_timestamp()),
        'status',hrd.status_ambil(a,d.status,statement_timestamp()),'tujuan',tujuan.nama)
      from hrd.ambil_barang a join hrd.dokumen_ambil d on d.id=a.id
      left join hrd.outlet tujuan on tujuan.id=a.outlet_id where a.po_outlet_id=f.po_id
    ),
    'boleh_cek', f.status='Diterima' and (f.cek='Perlu cek harga' or (f.cek='Menunggu baca'
      and coalesce(f.mulai_baca,f.dibuat_pada)<statement_timestamp()-interval '2 minutes'))
  ) into hasil
  from outlet.faktur f join hrd.outlet o on o.id=f.outlet_id
  left join outlet.purchase_order p on p.id=f.po_id
  where f.id=(data->>'id')::uuid and (cakupan is null or f.outlet_id=cakupan)
    and (not coalesce((data->>'cetak')::boolean,false) or f.status='Diterima');
  if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  return hasil;
end $$;

create or replace function public.outlet_po_belum_difaktur(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare cakupan text:=outlet.periksa_faktur(data->>'outlet_id');
begin
  return jsonb_build_object('baris',coalesce((select jsonb_agg(jsonb_build_object(
    'id',p.id,'nomor',p.nomor,'tanggal',p.tanggal,'supplier_nama',p.supplier_nama,
    'status',p.status,'umur_hari',p.umur_hari,'barang_diterima',p.barang_diterima,
    'barang_total',p.jumlah_barang,'faktur_draf_id',p.faktur_draf_id
    ,'barang_tersisa',(select count(*) from outlet.purchase_order_sisa s where s.po_id=p.id and s.sisa_dasar>0)
  ) order by p.tanggal,p.nomor) from outlet.purchase_order_terbuka p
  where cakupan is null or p.outlet_id=cakupan),'[]'::jsonb));
end $$;

-- Unggahan yang gagal separuh jalan dibersihkan pengunggahnya; foto yang menempel di Faktur tidak (seperti ck_nota_foto_hapus).
create function public.outlet_izin_hapus_foto_faktur(p_nama text) returns boolean
language sql stable security definer set search_path='' as $$
  select public.outlet_izin_foto_faktur(p_nama,true)
    and not exists(select from outlet.faktur f where p_nama=any(f.foto))
$$;
revoke all on function public.outlet_izin_hapus_foto_faktur(text) from public,anon,authenticated;
grant execute on function public.outlet_izin_hapus_foto_faktur(text) to authenticated;
create policy outlet_nota_hapus on storage.objects for delete to authenticated
using(bucket_id='outlet-nota' and public.outlet_izin_hapus_foto_faktur(name));
