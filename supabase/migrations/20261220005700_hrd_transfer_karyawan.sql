-- Tagihan tetap berasal dari Rekap gaji dan hasil voucher. Baris di sini
-- menyimpan tiap percobaan pembayaran beserta bukti dan auditnya.
create table hrd.p57_transfer (
  id uuid primary key,
  bulan date not null,
  karyawan_id text not null references hrd.karyawan(id),
  jenis text not null check (jenis in ('tf1','tf2','seblak_berkah')),
  voucher_id bigint references hrd.berkah_hasil(id),
  outlet_id text not null references hrd.outlet(id),
  nominal bigint not null check (nominal between 1 and 9007199254740991),
  tanggal date not null,
  biaya_admin bigint not null check (biaya_admin between 0 and 9007199254740991),
  dibuat_pada timestamptz not null default statement_timestamp(),
  dibuat_oleh uuid not null,
  batal_pada timestamptz,
  check ((jenis='seblak_berkah')=(voucher_id is not null))
);
create unique index p57_gaji_aktif on hrd.p57_transfer(bulan,karyawan_id,jenis)
  where voucher_id is null and batal_pada is null;
create unique index p57_voucher_aktif on hrd.p57_transfer(voucher_id)
  where voucher_id is not null and batal_pada is null;
create index p57_transfer_bulan on hrd.p57_transfer(bulan,karyawan_id);

create table hrd.p57_bukti (
  urut bigint generated always as identity primary key,
  transfer_id uuid not null references hrd.p57_transfer(id),
  berkas text not null unique,
  tanggal date not null,
  biaya_admin bigint not null,
  pelaku uuid not null,
  saat timestamptz not null default statement_timestamp()
);
create index p57_bukti_terbaru on hrd.p57_bukti(transfer_id,urut desc);
create table hrd.p57_salin_rekening (
  urut bigint generated always as identity primary key,
  karyawan_id text not null references hrd.karyawan(id),
  voucher_id bigint references hrd.berkah_hasil(id),
  pelaku uuid not null,
  saat timestamptz not null default statement_timestamp()
);
alter table hrd.p57_transfer enable row level security;
alter table hrd.p57_bukti enable row level security;
alter table hrd.p57_salin_rekening enable row level security;
revoke all on hrd.p57_transfer,hrd.p57_bukti,hrd.p57_salin_rekening from public,anon,authenticated;

alter table fin.wallet_bayar add column transfer_karyawan uuid unique references hrd.p57_transfer(id);
alter table fin.wallet_bayar drop constraint wallet_bayar_check;
alter table fin.wallet_bayar add check (num_nonnulls(pembayaran,kompensasi,transfer_karyawan)=1);

-- Bukti P57 dipisah dari bukti Kompensasi dan supplier.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('hrd-bukti-transfer','hrd-bukti-transfer',false,4194304,
  array['image/jpeg','image/png','image/webp','application/pdf']);

create function public.hrd_p57_boleh_bukti(p_berkas text) returns boolean
language sql stable security definer set search_path='' as $$
  select coalesce(public.peran_saya() in ('finance','owner'),false)
    and (split_part(p_berkas,'/',1)=auth.uid()::text
      or exists(select from hrd.p57_bukti b where b.berkas=p_berkas))
$$;
revoke all on function public.hrd_p57_boleh_bukti(text) from public,anon;
grant execute on function public.hrd_p57_boleh_bukti(text) to authenticated;
create policy p57_unggah_bukti on storage.objects for insert to authenticated with check (
  bucket_id='hrd-bukti-transfer' and public.peran_saya() in ('finance','owner')
  and split_part(name,'/',1)=auth.uid()::text
);
create policy p57_baca_bukti on storage.objects for select to authenticated using (
  bucket_id='hrd-bukti-transfer' and public.hrd_p57_boleh_bukti(name)
);

create function hrd.p57_rekening(p_karyawan text,p_voucher bigint)
returns table(bank text,tujuan text)
language sql stable set search_path='' as $$
  select k.bank,nullif(btrim(r.nomor_rekening),'')
  from hrd.karyawan k left join hrd.karyawan_rahasia r on r.karyawan_id=k.id
  where k.id=p_karyawan and p_voucher is null
  union all
  select h.dompet,t.tujuan from hrd.berkah_hasil h join hrd.berkah_tujuan_bayar t on t.id=h.id
  where h.id=p_voucher and h.karyawan_id=p_karyawan
$$;

create function public.hrd_p57_salin_rekening(data jsonb) returns text
language plpgsql security definer set search_path='' as $$
declare
  orang text:=data->>'karyawan_id';
  voucher bigint:=(data->>'voucher_id')::bigint;
  rekening text;
begin
  perform hrd.periksa(array['owner','finance']::public.peran[]);
  if voucher is not null and not exists(select from hrd.berkah_hasil h
    where h.id=voucher and h.karyawan_id=orang and h.status='layak') then
    raise exception 'Tujuan transfer tidak tersedia.';
  end if;
  select r.tujuan into rekening from hrd.p57_rekening(orang,voucher) r;
  if rekening is null then raise exception 'Tujuan transfer tidak tersedia.'; end if;
  insert into hrd.p57_salin_rekening(karyawan_id,voucher_id,pelaku) values(orang,voucher,auth.uid());
  return rekening;
end $$;

create function public.hrd_p57_baca(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  bulan_pilih date:=(data->>'bulan')::date;
  boleh_rekening boolean:=public.peran_saya() in ('owner','finance');
begin
  perform hrd.periksa(array['owner','finance','manager']::public.peran[]);
  perform hrd.p54_periksa_bulan(bulan_pilih);
  return jsonb_build_object(
    'rekening',coalesce((select jsonb_agg(jsonb_build_object('id',k.id,
      'bank',case when boleh_rekening then r.bank end,
      'akhir',case when boleh_rekening then right(r.tujuan,4) end,
      'lengkap',r.tujuan is not null,'akun',a.nama))
      from hrd.karyawan k
      cross join lateral hrd.p57_rekening(k.id,null) r
      left join hrd.wallet_outlet o on o.outlet_id=k.outlet_id
      left join fin.wallet_akun_diizinkan a on a.id_akun=o.akun),'[]'),
    'voucher',coalesce((select jsonb_agg(jsonb_build_object('id',h.id,'karyawan_id',h.karyawan_id,
      'voucher',h.voucher,'nama',h.nama,'jabatan',k.jabatan,'outlet_id',h.outlet_id,'outlet',o.nama,
      'nominal',v.nominal,'bank',case when boleh_rekening then r.bank end,
      'akhir',case when boleh_rekening then right(r.tujuan,4) end,
      'lengkap',r.tujuan is not null,'akun',a.nama,'dibayar_pada',h.dibayar_pada)
      order by h.voucher,h.nama,h.id)
      from hrd.berkah_hasil h join hrd.berkah_voucher v using(bulan,voucher)
      join hrd.karyawan k on k.id=h.karyawan_id join hrd.outlet o on o.id=h.outlet_id
      cross join lateral hrd.p57_rekening(h.karyawan_id,h.id) r
      left join hrd.wallet_outlet wo on wo.outlet_id=h.outlet_id
      left join fin.wallet_akun_diizinkan a on a.id_akun=wo.akun
      where h.bulan=bulan_pilih and h.status='layak'),'[]'),
    'transfer',coalesce((select jsonb_agg(jsonb_build_object('id',t.id,'karyawan_id',t.karyawan_id,
      'jenis',t.jenis,'voucher_id',t.voucher_id,'nominal',t.nominal,'batal',t.batal_pada is not null,
      'tanggal',t.tanggal,'biaya_admin',t.biaya_admin,'nomor',w.nomor,'wallet_bayar',w.id,
      'akun',a.nama,'akun_id',w.akun,'kategori_id',w.kategori_id,
      'status_wallet',fin.wallet_status_bayar(w),'pesan_wallet',fin.wallet_galat_bayar(w.id),
      'bukti',case when boleh_rekening then b.berkas end) order by t.dibuat_pada desc,t.id)
      from hrd.p57_transfer t join fin.wallet_bayar w on w.transfer_karyawan=t.id
      left join fin.wallet_akun_diizinkan a on a.id_akun=w.akun
      join lateral (select p.berkas from hrd.p57_bukti p where p.transfer_id=t.id order by p.urut desc limit 1) b on true
      where t.bulan=bulan_pilih and (t.batal_pada is null or fin.wallet_status_bayar(w)<>'dibatalkan')),'[]'));
end $$;
revoke all on function hrd.p57_rekening(text,bigint) from public,anon,authenticated;
revoke all on function public.hrd_p57_baca(jsonb),public.hrd_p57_salin_rekening(jsonb) from public,anon;
grant execute on function public.hrd_p57_baca(jsonb),public.hrd_p57_salin_rekening(jsonb) to authenticated;
