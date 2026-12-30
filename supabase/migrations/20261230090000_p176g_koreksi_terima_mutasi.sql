-- P176-G: hak, sisa, pengantaran, dan buku modal selaras dengan Kirim Final.
alter table hrd.ambil_barang add column sebelum_terima_mutasi jsonb;
alter table outlet.aksi_terima_mutasi add column tujuan_id text;
update outlet.aksi_terima_mutasi a set tujuan_id=coalesce(
  (select t.tujuan_id from outlet.terima_mutasi t where t.id=a.terima_id),
  a.muatan#>>'{data,tujuan_id}'
);

create or replace function outlet.periksa_terima_mutasi(p_outlet text,p_tulis boolean,p_void boolean default false)
returns text language plpgsql stable set search_path='' as $$
begin
  if auth.uid() is null or ((p_tulis or p_void) and public.peran_saya()='finance') then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  return outlet.periksa_outlet_stok(p_outlet,false);
end $$;

create or replace function outlet.ulangi_terima_mutasi(data jsonb,p_aksi text)
returns outlet.aksi_terima_mutasi language plpgsql set search_path='' as $$
declare lama outlet.aksi_terima_mutasi; token uuid:=(data->>'permintaan')::uuid;
begin
  if token is null then raise exception 'Permintaan tidak valid.'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text||':terima-mutasi:'||token::text,176));
  select * into lama from outlet.aksi_terima_mutasi a where a.pelaku=auth.uid() and a.permintaan=token;
  if found then
    if lama.tujuan_id is null and public.peran_saya()='crew' then
      raise exception using errcode='42501',message='AKSES_DITOLAK';
    end if;
    perform outlet.periksa_terima_mutasi(lama.tujuan_id,true);
    if lama.muatan is distinct from jsonb_build_object('aksi',p_aksi,'data',data) then
      raise exception 'Permintaan sudah dipakai untuk aksi lain.';
    end if;
  end if;
  return lama;
end $$;

create table outlet.harga_mutasi_ditetapkan (
  kirim_baris_id uuid primary key references outlet.kirim_mutasi_baris(id),
  harga_dasar numeric not null check (harga_dasar>=0 and harga_dasar<'Infinity'),
  tanggal date not null,
  waktu timestamptz not null default clock_timestamp(),
  pelaku uuid references auth.users(id) on delete set null default auth.uid()
);
alter table outlet.harga_mutasi_ditetapkan enable row level security;
revoke all on outlet.harga_mutasi_ditetapkan from public,anon,authenticated;

create function outlet.sisa_mutasi(p_kirim uuid)
returns table(kirim_baris_id uuid,qty_diterima numeric,qty_sisa numeric,qty_ditutup numeric)
language sql stable set search_path='' as $$
  select b.id,coalesce(t.qty,0),b.qty-coalesce(t.qty,0)-coalesce(s.qty,0),coalesce(s.qty,0)
  from outlet.kirim_mutasi_baris b
  left join lateral (
    select sum(l.qty) qty from outlet.terima_mutasi_baris l
    join outlet.terima_mutasi d on d.id=l.terima_id and d.status='Final'
    where l.kirim_baris_id=b.id
  ) t on true
  left join outlet.kirim_mutasi_sisa_baris s on s.kirim_baris_id=b.id
  where b.kirim_id=p_kirim
$$;

create function outlet.ringkas_sisa_mutasi(p_kirim uuid) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object(
    'sisa',(select jsonb_build_object('cara',s.cara,'alasan',s.alasan,'tanggal',s.tanggal)
      from outlet.kirim_mutasi_sisa s where s.kirim_id=p_kirim),
    'ada_sisa',exists(select from outlet.sisa_mutasi(p_kirim) where qty_sisa>0),
    'ada_draf_terima',exists(select from outlet.terima_mutasi where kirim_id=p_kirim and status='Draf'),
    'ada_terima_final',exists(select from outlet.terima_mutasi where kirim_id=p_kirim and status='Final')
  )
$$;

create function outlet.baris_mutasi_json(p_kirim uuid,p_terima uuid default null) returns jsonb
language sql stable set search_path='' as $$
  select coalesce(jsonb_agg(to_jsonb(b)||jsonb_build_object(
    'kirim_baris_id',b.id,'qty_kirim',b.qty,'qty_diterima',s.qty_diterima,
    'qty_sisa',s.qty_sisa,'qty_ditutup',s.qty_ditutup,
    'harga_ditetapkan',h.harga_dasar,'tanggal_penetapan',h.tanggal
  ) || case when p_terima is null then '{}'::jsonb
    else jsonb_build_object('qty',t.qty,'qty_dasar',t.qty_dasar) end order by b.urutan),'[]')
  from outlet.kirim_mutasi_baris b
  join outlet.sisa_mutasi(p_kirim) s on s.kirim_baris_id=b.id
  left join outlet.terima_mutasi_baris t on t.terima_id=p_terima and t.kirim_baris_id=b.id
  left join outlet.harga_mutasi_ditetapkan h on h.kirim_baris_id=b.id
  where b.kirim_id=p_kirim
$$;

-- P176-D sudah memutar buku berdasarkan posisi; masukkan nilai Mutasi ke replay yang sama.
create or replace function outlet.hitung_modal_faktur(p_outlet text,p_bahan uuid) returns void
language plpgsql set search_path='' as $$
declare
  modal numeric; saldo numeric:=0; berbobot numeric:=0; sebelum numeric; bagian numeric; r record;
  belum_bernilai jsonb:='{}';
begin
  select harga_modal_awal into modal from outlet.bahan_outlet where outlet_id=p_outlet and bahan_id=p_bahan;
  for r in
    with fisik as (
      select s.id,s.tanggal,s.nomor,s.kolom,s.perubahan,
        l.id faktur_baris,l.harga_satuan/nullif(l.konversi,0) harga_faktur,
        coalesce(tb.kirim_baris_id,sb.kirim_baris_id) kirim_baris,
        coalesce(tb.harga_modal,kb.harga_modal) harga_kirim
      from outlet.posisi_stok s
      left join outlet.faktur f on f.id=s.id and f.status='Diterima' and f.outlet_id=s.outlet_id
      left join outlet.faktur_baris l on l.faktur_id=f.id and l.bahan_id=s.bahan_id
      left join outlet.terima_mutasi_baris tb on tb.terima_id=s.id and tb.bahan_id=s.bahan_id
      left join outlet.kirim_mutasi_sisa_baris sb on sb.sisa_id=s.id and sb.bahan_id=s.bahan_id
      left join outlet.kirim_mutasi_baris kb on kb.id=sb.kirim_baris_id
      where s.outlet_id=p_outlet and s.bahan_id=p_bahan
    ), peristiwa as (
      select x.*,false penetapan,null::numeric harga_baru from fisik x
      union all
      select x.id,greatest(x.tanggal,h.tanggal),x.nomor,x.kolom,0,null,null,x.kirim_baris,null,true,h.harga_dasar
      from fisik x join outlet.harga_mutasi_ditetapkan h on h.kirim_baris_id=x.kirim_baris
      where x.perubahan>0 and x.harga_kirim is null
    )
    select * from peristiwa order by tanggal,outlet.urutan_posisi_stok(kolom),nomor collate "C",id,penetapan
  loop
    if r.penetapan then
      bagian:=coalesce((belum_bernilai->>r.id::text)::numeric,0);
      if bagian>0 then
        modal:=ck.modal(berbobot,modal,bagian,r.harga_baru);
        berbobot:=berbobot+bagian;
      end if;
      belum_bernilai:=belum_bernilai-r.id::text;
    elsif r.perubahan>0 then
      if r.faktur_baris is not null and r.harga_faktur is not null then
        sebelum:=modal;
        modal:=ck.modal(berbobot,modal,r.perubahan,r.harga_faktur);
        berbobot:=berbobot+r.perubahan;
        insert into outlet.harga_faktur_riwayat values(r.faktur_baris,r.harga_faktur,sebelum,modal)
        on conflict(baris_id) do update set harga_dasar=excluded.harga_dasar,
          modal_sebelum=excluded.modal_sebelum,modal_sesudah=excluded.modal_sesudah;
      elsif r.kirim_baris is not null then
        if r.harga_kirim is null then
          belum_bernilai:=belum_bernilai||jsonb_build_object(r.id::text,r.perubahan);
        else
          modal:=ck.modal(berbobot,modal,r.perubahan,r.harga_kirim);
          berbobot:=berbobot+r.perubahan;
        end if;
      elsif r.faktur_baris is null and modal is not null then
        berbobot:=berbobot+r.perubahan;
      end if;
    elsif r.perubahan<0 and saldo>0 then
      bagian:=greatest(0,saldo+r.perubahan)/saldo;
      berbobot:=berbobot*bagian;
      select coalesce(jsonb_object_agg(e.key,e.value::numeric*bagian),'{}') into belum_bernilai
        from jsonb_each_text(belum_bernilai) e;
    end if;
    saldo:=saldo+r.perubahan;
  end loop;
  update outlet.stok_saldo set harga_modal=modal where outlet_id=p_outlet and bahan_id=p_bahan;
end $$;

create function outlet.kunci_bahan_mutasi(p_kirim uuid,p_outlet text) returns void
language plpgsql set search_path='' as $$
begin
  perform from outlet.bahan b join outlet.kirim_mutasi_baris l on l.bahan_id=b.id
    where l.kirim_id=p_kirim order by b.id for share of b;
  perform from outlet.stok_saldo s join outlet.kirim_mutasi_baris l on l.bahan_id=s.bahan_id
    where l.kirim_id=p_kirim and s.outlet_id=p_outlet order by s.bahan_id for update of s;
end $$;

create function outlet.bukti_serah_mutasi(a hrd.ambil_barang) returns boolean
language sql stable set search_path='' as $$
  select a.foto_serah is not null or a.checkpoint_id is not null or a.diserahkan_pada is not null
    or exists(select from hrd.ambil_barang_riwayat r where r.ambil_id=a.id
      and (r.laporan_lama->>'foto_serah' is not null or r.laporan_lama->>'diserahkan_pada' is not null))
$$;

create or replace function public.outlet_simpan_terima_mutasi(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  tujuan text:=outlet.periksa_terima_mutasi(data->>'tujuan_id',true);
  kirim outlet.kirim_mutasi; dok outlet.terima_mutasi; lama outlet.aksi_terima_mutasi;
  id_dok uuid:=nullif(data->>'id','')::uuid; token uuid:=(data->>'permintaan')::uuid;
  final boolean:=coalesce((data->>'final')::boolean,false); tgl date:=(data->>'tanggal')::date;
  sumber record; isian jsonb; qty numeric; dasar numeric; galat jsonb:='[]'; hasil jsonb; jumlah_isi integer;
begin
  lama:=outlet.ulangi_terima_mutasi(data,'simpan');
  if lama.terima_id is not null then return lama.hasil; end if;

  -- Kiriman dahulu agar simpan, hapus, Void, Pengantaran, dan Tutup sisa searah.
  select * into kirim from outlet.kirim_mutasi k
    where k.id=(data->>'kirim_id')::uuid and k.tujuan_id=tujuan and k.status='Final' for update;
  if not found then raise exception 'Kirim Mutasi Final tidak ditemukan atau outlet tujuan tidak sesuai.'; end if;
  if exists(select from outlet.kirim_mutasi_sisa s where s.kirim_id=kirim.id) then
    raise exception 'Sisa kiriman sudah ditutup.';
  end if;
  if not exists(select from outlet.sisa_mutasi(kirim.id) s where s.qty_sisa>0) then
    raise exception 'Kiriman sudah diterima seluruhnya.';
  end if;
  if tgl is null or not isfinite(tgl) or tgl<kirim.tanggal
    or tgl>(statement_timestamp() at time zone 'Asia/Jakarta')::date then raise exception 'Tanggal terima tidak valid.'; end if;
  if jsonb_typeof(data->'baris') is distinct from 'array' then raise exception 'Daftar barang tidak valid.'; end if;
  if exists(
    select from jsonb_array_elements(data->'baris') x
    where not exists(select from outlet.kirim_mutasi_baris b where b.kirim_id=kirim.id
       and b.id::text=x->>'kirim_baris_id' and b.bahan_id::text=x->>'bahan_id')
  ) then raise exception 'Daftar barang memuat baris yang tidak sesuai kiriman.'; end if;

  if id_dok is not null then
    select * into dok from outlet.terima_mutasi t where t.id=id_dok and t.kirim_id=kirim.id and t.tujuan_id=tujuan for update;
    if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
    if dok.status<>'Draf' then raise exception 'DOKUMEN_TERKUNCI'; end if;
    if dok.revisi is distinct from (data->>'revisi')::integer then raise exception 'Terima Mutasi sudah berubah. Muat ulang detail.'; end if;
  else
    if exists(select from outlet.terima_mutasi t where t.kirim_id=kirim.id and t.status='Draf') then
      raise exception 'Lanjutkan atau hapus Draf Terima Mutasi yang sudah ada.';
    end if;
    insert into outlet.terima_mutasi(nomor,kirim_id,tujuan_id,tanggal,status)
      values(outlet.nomor_terima(tujuan,tgl),kirim.id,tujuan,tgl,'Draf') returning * into dok;
  end if;
  if final then
    perform from hrd.ambil_barang a where a.kirim_mutasi_id=kirim.id for update;
  end if;
  perform outlet.kunci_bahan_mutasi(kirim.id,tujuan);
  update outlet.terima_mutasi set tanggal=tgl,catatan=btrim(coalesce(data->>'catatan','')),
    diubah_oleh=auth.uid(),diubah_pada=clock_timestamp(),revisi=revisi+(id_dok is not null)::int
    where id=dok.id returning * into dok;
  delete from outlet.terima_mutasi_baris t where t.terima_id=dok.id;

  for sumber in
    select b.*,s.qty_sisa from outlet.kirim_mutasi_baris b
    join outlet.sisa_mutasi(kirim.id) s on s.kirim_baris_id=b.id where b.kirim_id=kirim.id order by b.urutan
  loop
    begin
      select count(*)::int,(jsonb_agg(x)->0) into jumlah_isi,isian from jsonb_array_elements(data->'baris') x
        where x->>'kirim_baris_id'=sumber.id::text;
      if jumlah_isi>1 then raise exception 'Barang yang sama hanya boleh satu baris.'; end if;
      qty:=nullif(btrim(isian->>'qty'),'')::numeric;
      dasar:=qty*sumber.konversi;
      if qty<0 or qty>=1e15 or qty<>round(qty,3) or dasar>=1e15 or dasar<>round(dasar,3) then
        raise exception 'Jumlah tidak sah. Gunakan maksimal tiga desimal.';
      end if;
      if qty>sumber.qty_sisa then raise exception 'Jumlah melebihi sisa kiriman.'; end if;
      if qty>0 and not exists(
        select from outlet.bahan b join outlet.bahan_outlet bo on bo.bahan_id=b.id
        where b.id=sumber.bahan_id and b.dihapus_pada is null and bo.outlet_id=tujuan and bo.berlaku
      ) then raise exception 'Barang sudah tidak berlaku untuk outlet tujuan.'; end if;
      insert into outlet.terima_mutasi_baris(terima_id,kirim_baris_id,urutan,bahan_id,nama,sku,satuan_id,satuan,konversi,qty,qty_dasar,harga_modal)
        values(dok.id,sumber.id,sumber.urutan,sumber.bahan_id,sumber.nama,sumber.sku,sumber.satuan_id,
          sumber.satuan,sumber.konversi,qty,dasar,sumber.harga_modal);
    exception when raise_exception or invalid_text_representation or numeric_value_out_of_range then
      galat:=galat||jsonb_build_object('bahan_id',sumber.bahan_id,'pesan',
        case when sqlstate='P0001' then sqlerrm else 'Jumlah tidak sah.' end);
    end;
  end loop;
  if galat<>'[]' then raise exception using message='Periksa barang yang ditandai.',detail=galat::text; end if;

  if final then
    if not exists(select from outlet.terima_mutasi_baris b where b.terima_id=dok.id and b.qty_dasar>0) then
      raise exception 'Isi jumlah diterima minimal satu barang lebih dari 0.';
    end if;
    update outlet.terima_mutasi set status='Final',final_oleh=auth.uid(),final_pada=clock_timestamp()
      where id=dok.id returning * into dok;
    for sumber in select * from outlet.terima_mutasi_baris b where b.terima_id=dok.id and b.qty_dasar>0 order by b.bahan_id loop
      begin
        perform outlet.terapkan_gerakan_stok(tujuan,sumber.bahan_id,tgl,'Terima Mutasi',dok.nomor,dok.id,
          sumber.qty_dasar,'Terima Mutasi',dok.id,false,null);
        if sumber.harga_modal is not null or exists(
          select from outlet.harga_mutasi_ditetapkan h where h.kirim_baris_id=sumber.kirim_baris_id
        ) then
          perform outlet.tandai_penerimaan_modal(sumber.bahan_id,tujuan,'Terima Mutasi',dok.id);
        end if;
        perform outlet.hitung_modal_faktur(tujuan,sumber.bahan_id);
      exception when raise_exception or check_violation or numeric_value_out_of_range then
        galat:=galat||jsonb_build_object('bahan_id',sumber.bahan_id,'pesan',
          case when sqlstate='P0001' then sqlerrm else 'Jumlah barang di luar batas pencatatan stok.' end);
      end;
    end loop;
    if galat<>'[]' then raise exception using message='Periksa barang yang ditandai.',detail=galat::text; end if;

    update hrd.ambil_barang a set
      sebelum_terima_mutasi=jsonb_build_object('status',a.status,'koreksi',a.koreksi,
        'perlu_atur_ulang',a.perlu_atur_ulang,'tanpa_bukti_serah',a.tanpa_bukti_serah,'keterangan_serah',a.keterangan_serah),
      status='Diserahkan',koreksi=null,perlu_atur_ulang=false,tanpa_bukti_serah=coalesce(a.status='Dalam perjalanan' or a.foto is not null,false),
      keterangan_serah=case when a.status='Dalam perjalanan' or a.foto is not null then 'Tanpa bukti serah' else 'Tanpa Logistik' end
    where a.kirim_mutasi_id=kirim.id and a.sebelum_terima_mutasi is null
      and not outlet.bukti_serah_mutasi(a) and coalesce(a.koreksi,a.status) not in ('Diserahkan','Terambil')
      and not exists(select from outlet.terima_mutasi t where t.kirim_id=kirim.id and t.status='Final' and t.id<>dok.id);
  end if;

  insert into outlet.terima_mutasi_riwayat(terima_id,aksi) values(dok.id,dok.status);
  hasil:=jsonb_build_object('id',dok.id,'nomor',dok.nomor,'status',dok.status,'revisi',dok.revisi);
  insert into outlet.aksi_terima_mutasi(pelaku,permintaan,aksi,terima_id,muatan,hasil,tujuan_id)
    values(auth.uid(),token,'simpan',dok.id,jsonb_build_object('aksi','simpan','data',data),hasil,tujuan);
  return hasil;
end $$;

create or replace function public.outlet_aksi_terima_mutasi(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  cakupan text:=outlet.periksa_terima_mutasi(null,true); aksi text:=data->>'aksi';
  id_dok uuid:=(data->>'id')::uuid; token uuid:=(data->>'permintaan')::uuid;
  alasan text:=nullif(btrim(data->>'alasan'),''); dok outlet.terima_mutasi; kirim outlet.kirim_mutasi;
  baris outlet.terima_mutasi_baris; hasil jsonb; lama outlet.aksi_terima_mutasi;
begin
  if coalesce(aksi,'') not in ('hapus','void') then raise exception 'Aksi tidak valid.'; end if;
  lama:=outlet.ulangi_terima_mutasi(data,aksi);
  if lama.terima_id is not null then return lama.hasil; end if;
  select k.* into kirim from outlet.kirim_mutasi k join outlet.terima_mutasi t on t.kirim_id=k.id
    where t.id=id_dok and (cakupan is null or t.tujuan_id=cakupan) for update of k;
  if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  select * into dok from outlet.terima_mutasi t where t.id=id_dok for update;
  if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  if dok.revisi is distinct from (data->>'revisi')::integer then raise exception 'Terima Mutasi sudah berubah. Muat ulang detail.'; end if;

  if aksi='hapus' then
    if dok.status<>'Draf' then raise exception 'DOKUMEN_TERKUNCI'; end if;
    delete from outlet.terima_mutasi t where t.id=dok.id;
  else
    if dok.status<>'Final' then raise exception 'DOKUMEN_TERKUNCI'; end if;
    if alasan is null or char_length(alasan)>500 then raise exception 'Isi alasan Void maksimal 500 karakter.'; end if;
    if exists(select from outlet.kirim_mutasi_sisa s where s.kirim_id=kirim.id) then
      raise exception 'Void ditolak karena sisa kiriman sudah ditutup. Koreksi lewat Opname.';
    end if;
    perform from hrd.ambil_barang a where a.kirim_mutasi_id=kirim.id for update;
    perform outlet.kunci_bahan_mutasi(kirim.id,dok.tujuan_id);
    update outlet.terima_mutasi set status='Void',revisi=revisi+1,void_oleh=auth.uid(),
      void_pada=clock_timestamp(),alasan_void=alasan where id=dok.id returning * into dok;
    for baris in select * from outlet.terima_mutasi_baris b where b.terima_id=dok.id and b.qty_dasar>0 order by b.bahan_id loop
      perform outlet.terapkan_gerakan_stok(dok.tujuan_id,baris.bahan_id,dok.tanggal,'Terima Mutasi',dok.nomor,dok.id,
        -baris.qty_dasar,'Terima Mutasi',dok.id,true,alasan);
      perform outlet.hitung_modal_faktur(dok.tujuan_id,baris.bahan_id);
    end loop;
    update hrd.ambil_barang a set status=a.sebelum_terima_mutasi->>'status',koreksi=a.sebelum_terima_mutasi->>'koreksi',
      perlu_atur_ulang=(a.sebelum_terima_mutasi->>'perlu_atur_ulang')::boolean,
      tanpa_bukti_serah=(a.sebelum_terima_mutasi->>'tanpa_bukti_serah')::boolean,
      keterangan_serah=a.sebelum_terima_mutasi->>'keterangan_serah',sebelum_terima_mutasi=null
    where a.kirim_mutasi_id=kirim.id and a.sebelum_terima_mutasi is not null and a.koreksi is null
      and not outlet.bukti_serah_mutasi(a)
      and not exists(select from outlet.terima_mutasi t where t.kirim_id=kirim.id and t.status='Final');
    insert into outlet.terima_mutasi_riwayat(terima_id,aksi,alasan) values(dok.id,'Void',alasan);
  end if;
  hasil:=jsonb_build_object('id',dok.id,'status',dok.status,'revisi',dok.revisi);
  insert into outlet.aksi_terima_mutasi(pelaku,permintaan,aksi,terima_id,muatan,hasil,tujuan_id)
    values(auth.uid(),token,aksi,dok.id,jsonb_build_object('aksi',aksi,'data',data),hasil,dok.tujuan_id);
  return hasil;
end $$;

create or replace function public.outlet_tutup_sisa_mutasi(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  token uuid:=(data->>'permintaan')::uuid; kirim outlet.kirim_mutasi; sisa outlet.kirim_mutasi_sisa;
  lama outlet.aksi_kirim_mutasi_sisa; sumber record; tugas hrd.ambil_barang; hasil jsonb;
  cara_sisa text:=coalesce(data->>'cara',''); alasan_sisa text:=btrim(coalesce(data->>'alasan',''));
  tanggal_sisa date:=(statement_timestamp() at time zone 'Asia/Jakarta')::date;
begin
  perform outlet.periksa_terima_mutasi(null,true);
  if public.peran_saya() not in ('owner','manager','purchasing') then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  if token is null then raise exception 'Permintaan tidak valid.'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text||':tutup-sisa:'||token::text,176));
  select * into lama from outlet.aksi_kirim_mutasi_sisa a where a.pelaku=auth.uid() and a.permintaan=token;
  if found then
    if lama.muatan is distinct from jsonb_build_object('data',data) then
      raise exception 'Permintaan sudah dipakai untuk aksi lain.';
    end if;
    return lama.hasil;
  end if;
  if cara_sisa not in ('Kembali','Hilang','Rusak') or char_length(alasan_sisa) not between 1 and 500 then
    raise exception 'Pilih cara dan isi alasan penutupan sisa maksimal 500 karakter.';
  end if;
  select * into kirim from outlet.kirim_mutasi k where k.id=(data->>'kirim_id')::uuid and k.status='Final' for update;
  if not found then raise exception 'Kirim Mutasi Final tidak ditemukan.'; end if;
  if exists(select from outlet.kirim_mutasi_sisa s where s.kirim_id=kirim.id) then raise exception 'Sisa kiriman sudah ditutup.'; end if;
  if exists(select from outlet.terima_mutasi t where t.kirim_id=kirim.id and t.status='Draf') then
    raise exception 'Selesaikan atau hapus Draf Terima Mutasi sebelum menutup sisa.';
  end if;
  if not exists(select from outlet.sisa_mutasi(kirim.id) s where s.qty_sisa>0) then
    raise exception 'Tidak ada sisa kiriman yang dapat ditutup.';
  end if;
  select * into tugas from hrd.ambil_barang a where a.kirim_mutasi_id=kirim.id for update;
  if coalesce(tugas.koreksi,tugas.status)='Dalam perjalanan' then
    raise exception 'Minta koreksi Pengantaran oleh Owner atau Manager sebelum menutup sisa.';
  end if;
  if cara_sisa='Kembali' then perform outlet.kunci_bahan_mutasi(kirim.id,kirim.asal_id); end if;
  insert into outlet.kirim_mutasi_sisa(kirim_id,cara,alasan,tanggal)
    values(kirim.id,cara_sisa,alasan_sisa,tanggal_sisa) returning * into sisa;
  for sumber in
    select b.id,b.bahan_id,s.qty_sisa,b.konversi from outlet.kirim_mutasi_baris b
    join outlet.sisa_mutasi(kirim.id) s on s.kirim_baris_id=b.id where s.qty_sisa>0 order by b.bahan_id
  loop
    insert into outlet.kirim_mutasi_sisa_baris(sisa_id,kirim_baris_id,bahan_id,qty,qty_dasar)
      values(sisa.id,sumber.id,sumber.bahan_id,sumber.qty_sisa,sumber.qty_sisa*sumber.konversi);
    if cara_sisa='Kembali' then
      if not exists(select from outlet.bahan b join outlet.bahan_outlet bo on bo.bahan_id=b.id
        where b.id=sumber.bahan_id and b.dihapus_pada is null and bo.outlet_id=kirim.asal_id and bo.berlaku) then
        raise exception 'Aktifkan kembali bahan di outlet asal sebelum mengembalikan stok.';
      end if;
      perform outlet.terapkan_gerakan_stok(kirim.asal_id,sumber.bahan_id,tanggal_sisa,'Kirim Mutasi',kirim.nomor,sisa.id,
        sumber.qty_sisa*sumber.konversi,'Tutup Sisa',sisa.id,false,alasan_sisa);
      perform outlet.hitung_modal_faktur(kirim.asal_id,sumber.bahan_id);
    end if;
  end loop;
  update hrd.ambil_barang a set status='Dibatalkan',perlu_atur_ulang=false
    where a.id=tugas.id and a.koreksi is null and a.status in ('Menunggu','Menunggu konfirmasi','Tidak terambil')
      and not outlet.bukti_serah_mutasi(a);
  hasil:=jsonb_build_object('id',sisa.id,'kirim_id',kirim.id,'cara',cara_sisa);
  insert into outlet.aksi_kirim_mutasi_sisa values(auth.uid(),token,kirim.id,jsonb_build_object('data',data),hasil);
  return hasil;
end $$;

create or replace function outlet.nomor_terima(p_tujuan text,p_tanggal date) returns text
language sql set search_path='' as $$
  insert into outlet.nomor_terima_mutasi as n(tujuan_id,bulan,urut)
  values(p_tujuan,date_trunc('month',p_tanggal::timestamp)::date,1)
  on conflict on constraint nomor_terima_mutasi_pkey do update set urut=n.urut+1
  returning 'TM-'||p_tujuan||'-'||to_char(n.bulan,'YYMM')||'-'||lpad(n.urut::text,greatest(3,length(n.urut::text)),'0')
$$;

create or replace function public.outlet_opsi_terima_mutasi(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  cakupan text:=outlet.periksa_terima_mutasi(data->>'tujuan_id',false);
  milik text:=outlet.periksa_terima_mutasi(null,false);
begin
  return jsonb_build_object(
    'tujuan_terkunci',milik,
    'tujuan',(select coalesce(jsonb_agg(jsonb_build_object('id',o.id,'nama',o.nama,'status',hrd.outlet_snapshot(o)->>'status') order by o.id),'[]')
      from hrd.outlet o where o.id not in ('00','HO') and (milik is null or o.id=milik)
        and (not o.ditutup or exists(select from outlet.kirim_mutasi k where k.tujuan_id=o.id and k.status='Final'
          and exists(select from outlet.sisa_mutasi(k.id) s where s.qty_sisa>0)))),
    'kiriman',(select coalesce(jsonb_agg(jsonb_build_object('id',k.id,'nomor',k.nomor,'asal_id',k.asal_id,'asal_nama',oa.nama,
      'tujuan_id',k.tujuan_id,'tujuan_nama',ot.nama,'tanggal',k.tanggal,'baris',outlet.baris_mutasi_json(k.id))
      ||outlet.ringkas_sisa_mutasi(k.id) order by k.tanggal,k.nomor),'[]')
      from outlet.kirim_mutasi k join hrd.outlet oa on oa.id=k.asal_id join hrd.outlet ot on ot.id=k.tujuan_id
      where k.status='Final' and k.tujuan_id=cakupan
        and not exists(select from outlet.kirim_mutasi_sisa s where s.kirim_id=k.id)
        and not exists(select from outlet.terima_mutasi t where t.kirim_id=k.id and t.status='Draf')
        and exists(select from outlet.sisa_mutasi(k.id) s where s.qty_sisa>0))
  );
end $$;

-- Penetapan satu harga dasar per baris Kirim kosong dicatat terpisah untuk semua penerimaan dan pengembalian sah.
create function public.outlet_tetapkan_harga_mutasi(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  kirim outlet.kirim_mutasi; baris outlet.kirim_mutasi_baris; lama outlet.harga_mutasi_ditetapkan;
  harga numeric:=(data->>'harga')::numeric; r record; tgl date:=(statement_timestamp() at time zone 'Asia/Jakarta')::date;
begin
  perform outlet.periksa_kirim_mutasi(null,true);
  select * into kirim from outlet.kirim_mutasi k where k.id=(data->>'kirim_id')::uuid and k.status='Final' for update;
  if not found then raise exception 'Kirim Mutasi Final tidak ditemukan.'; end if;
  select * into baris from outlet.kirim_mutasi_baris b where b.kirim_id=kirim.id and b.id=(data->>'kirim_baris_id')::uuid;
  if not found or baris.harga_modal is not null then raise exception 'Baris tidak menunggu penetapan harga.'; end if;
  if harga is null or harga<0 or harga>=1e15 then raise exception 'Isi harga modal per satuan dasar yang sah.'; end if;
  select * into lama from outlet.harga_mutasi_ditetapkan h where h.kirim_baris_id=baris.id;
  if found then
    if lama.harga_dasar is distinct from harga then raise exception 'Harga baris ini sudah ditetapkan.'; end if;
    return jsonb_build_object('harga',lama.harga_dasar,'tanggal',lama.tanggal);
  end if;
  perform from outlet.bahan b where b.id=baris.bahan_id for share;
  perform from outlet.stok_saldo s where s.bahan_id=baris.bahan_id and s.outlet_id in (kirim.asal_id,kirim.tujuan_id)
    order by s.outlet_id for update;
  insert into outlet.harga_mutasi_ditetapkan(kirim_baris_id,harga_dasar,tanggal) values(baris.id,harga,tgl);
  for r in
    select t.id,t.tujuan_id from outlet.terima_mutasi t join outlet.terima_mutasi_baris b on b.terima_id=t.id
    where t.kirim_id=kirim.id and t.status='Final' and b.kirim_baris_id=baris.id and b.qty_dasar>0
    order by t.tanggal,t.nomor
  loop
    perform outlet.tandai_penerimaan_modal(baris.bahan_id,r.tujuan_id,'Terima Mutasi',r.id);
  end loop;
  perform outlet.hitung_modal_faktur(kirim.tujuan_id,baris.bahan_id);
  if exists(select from outlet.kirim_mutasi_sisa s join outlet.kirim_mutasi_sisa_baris b on b.sisa_id=s.id
    where s.kirim_id=kirim.id and s.cara='Kembali' and b.kirim_baris_id=baris.id) then
    perform outlet.hitung_modal_faktur(kirim.asal_id,baris.bahan_id);
  end if;
  return jsonb_build_object('harga',harga,'tanggal',tgl);
end $$;
revoke all on function public.outlet_tetapkan_harga_mutasi(jsonb) from public,anon,authenticated;
grant execute on function public.outlet_tetapkan_harga_mutasi(jsonb) to authenticated;

create or replace function public.outlet_daftar_terima_mutasi(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare cakupan text:=outlet.periksa_terima_mutasi(data->>'outlet_id',false); cari text:=lower(btrim(coalesce(data->>'cari','')));
  awal date:=nullif(data->>'awal','')::date; akhir date:=nullif(data->>'akhir','')::date;
  halaman integer:=greatest(1,coalesce((data->>'halaman')::int,1)); ukuran integer:=least(greatest(coalesce((data->>'ukuran')::int,25),1),100); hasil jsonb;
begin
  with cocok as materialized (
    select t.*,k.nomor kirim_nomor,k.asal_id,oa.nama asal_nama,ot.nama tujuan_nama,
      coalesce((select jsonb_agg(x.nama order by x.urutan) from outlet.terima_mutasi_baris x where x.terima_id=t.id),'[]') barang,
      (select count(*)::int from outlet.terima_mutasi_baris x where x.terima_id=t.id and coalesce(x.qty,0)>0) total_barang
    from outlet.terima_mutasi t join outlet.kirim_mutasi k on k.id=t.kirim_id join hrd.outlet oa on oa.id=k.asal_id join hrd.outlet ot on ot.id=t.tujuan_id
    where (cakupan is null or t.tujuan_id=cakupan) and (awal is null or t.tanggal>=awal) and (akhir is null or t.tanggal<=akhir)
      and (coalesce(jsonb_array_length(data->'status'),0)=0 or (data->'status') ? t.status)
      and (cari='' or strpos(lower(t.nomor||' '||k.nomor||' '||oa.nama||' '||ot.nama),cari)>0
        or exists(select from outlet.terima_mutasi_baris x where x.terima_id=t.id and strpos(lower(x.nama||' '||x.sku),cari)>0))
  ), jumlah as (select count(*)::int total from cocok), halaman_data as (select * from cocok order by tanggal desc,nomor desc limit ukuran offset ((halaman-1)*ukuran))
  select jsonb_build_object('total',(select total from jumlah),'daftar',coalesce((select jsonb_agg(to_jsonb(h)||outlet.ringkas_sisa_mutasi(h.kirim_id)
    ||jsonb_build_object('baris',outlet.baris_mutasi_json(h.kirim_id,h.id)) order by h.tanggal desc,h.nomor desc) from halaman_data h),'[]')) into hasil;
  return hasil;
end $$;

create or replace function public.outlet_detail_terima_mutasi(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare cakupan text:=outlet.periksa_terima_mutasi(null,false); t outlet.terima_mutasi; hasil jsonb;
begin
  select * into t from outlet.terima_mutasi where id=(data->>'id')::uuid and (cakupan is null or tujuan_id=cakupan);
  if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  if coalesce((data->>'cetak')::boolean,false) and t.status<>'Final' then raise exception 'CETAK_TIDAK_TERSEDIA'; end if;
  select jsonb_build_object('id',t.id,'nomor',t.nomor,'kirim_id',t.kirim_id,'kirim_nomor',k.nomor,'asal_id',k.asal_id,'tujuan_id',t.tujuan_id,
    'tanggal',t.tanggal,'tanggal_kirim',k.tanggal,'status',t.status,'catatan',t.catatan,'revisi',t.revisi,'asal_nama',oa.nama,'tujuan_nama',ot.nama,
    'tugas',case when a.id is null then null else jsonb_build_object('id',a.id,'status',hrd.status_ambil(a,case when k.status='Final' then 'Diterima' else k.status end,statement_timestamp())) end,
    'sisa',case when s.id is null then null else jsonb_build_object('id',s.id,'cara',s.cara,'alasan',s.alasan,'tanggal',s.tanggal) end,
    'baris',outlet.baris_mutasi_json(t.kirim_id,t.id),'alasan_void',t.alasan_void,
    'dibuat_peran',hrd.peran_akun(t.dibuat_oleh),
    'riwayat',(select coalesce(jsonb_agg(jsonb_build_object('aksi',r.aksi,'alasan',r.alasan,'waktu',r.waktu,'pelaku',hrd.nama_akun(r.pelaku)) order by r.id),'[]') from outlet.terima_mutasi_riwayat r where r.terima_id=t.id))
  into hasil from outlet.kirim_mutasi k join hrd.outlet oa on oa.id=k.asal_id join hrd.outlet ot on ot.id=t.tujuan_id
    left join hrd.ambil_barang a on a.kirim_mutasi_id=k.id left join outlet.kirim_mutasi_sisa s on s.kirim_id=k.id where k.id=t.kirim_id;
  return hasil;
end $$;

create or replace function public.outlet_detail_kirim_mutasi(data jsonb) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare cakupan text:=outlet.periksa_kirim_mutasi(null,false); k outlet.kirim_mutasi; tugas hrd.ambil_barang; hasil jsonb;
begin
  select * into k from outlet.kirim_mutasi where id=(data->>'id')::uuid and (cakupan is null or asal_id=cakupan or tujuan_id=cakupan); if not found then raise exception 'TIDAK_DITEMUKAN'; end if;
  if coalesce((data->>'cetak')::boolean,false) and k.status<>'Final' then raise exception 'CETAK_TIDAK_TERSEDIA'; end if;
  select * into tugas from hrd.ambil_barang where kirim_mutasi_id=k.id;
  select jsonb_build_object('id',k.id,'nomor',k.nomor,'asal_id',k.asal_id,'tujuan_id',k.tujuan_id,'tanggal',k.tanggal,'status',k.status,'catatan',k.catatan,'revisi',k.revisi,'asal_nama',oa.nama,'tujuan_nama',ot.nama,'tugas',case when tugas.id is null then null else jsonb_build_object('id',tugas.id,'status',hrd.status_ambil(tugas,case when k.status='Final' then 'Diterima' else k.status end,statement_timestamp())) end,'baris',outlet.baris_mutasi_json(k.id),'riwayat',(select coalesce(jsonb_agg(jsonb_build_object('aksi',r.aksi,'alasan',r.alasan,'waktu',r.waktu,'pelaku',hrd.nama_akun(r.pelaku)) order by r.id),'[]') from outlet.kirim_mutasi_riwayat r where r.kirim_id=k.id)) ||outlet.ringkas_sisa_mutasi(k.id) into hasil from hrd.outlet oa join hrd.outlet ot on ot.id=k.tujuan_id where oa.id=k.asal_id;
  return hasil;
end $$;

create or replace function public.outlet_daftar_kirim_mutasi(data jsonb default '{}') returns jsonb language plpgsql stable security definer set search_path='' as $$
declare cakupan text:=outlet.periksa_kirim_mutasi(data->>'outlet_id',false); cari text:=lower(btrim(coalesce(data->>'cari',''))); awal date:=nullif(data->>'awal','')::date; akhir date:=nullif(data->>'akhir','')::date; halaman integer:=greatest(1,coalesce((data->>'halaman')::int,1)); ukuran integer:=least(greatest(coalesce((data->>'ukuran')::int,25),1),100); hasil jsonb;
begin
  with cocok as materialized (select k.*,a.status as status_tugas,o1.nama asal_nama,o2.nama tujuan_nama,coalesce((select jsonb_agg(b.nama order by b.urutan) from outlet.kirim_mutasi_baris b where b.kirim_id=k.id),'[]') barang,(select count(*)::int from outlet.kirim_mutasi_baris b where b.kirim_id=k.id) total_barang from outlet.kirim_mutasi k join hrd.outlet o1 on o1.id=k.asal_id join hrd.outlet o2 on o2.id=k.tujuan_id left join hrd.ambil_barang a on a.kirim_mutasi_id=k.id where (cakupan is null or k.asal_id=cakupan or k.tujuan_id=cakupan) and (awal is null or k.tanggal>=awal) and (akhir is null or k.tanggal<=akhir) and (coalesce(jsonb_array_length(data->'status'),0)=0 or (data->'status') ? k.status) and (cari='' or strpos(lower(k.nomor||' '||o1.nama||' '||o2.nama),cari)>0 or exists(select from outlet.kirim_mutasi_baris b where b.kirim_id=k.id and strpos(lower(b.nama||' '||b.sku),cari)>0))), jumlah as (select count(*)::int total from cocok), halaman_data as (select * from cocok order by tanggal desc,nomor desc limit ukuran offset ((halaman-1)*ukuran)) select jsonb_build_object('total',(select total from jumlah),'daftar',coalesce((select jsonb_agg(to_jsonb(h)||outlet.ringkas_sisa_mutasi(h.id) order by h.tanggal desc,h.nomor desc) from halaman_data h),'[]')) into hasil;
  return hasil;
end $$;
