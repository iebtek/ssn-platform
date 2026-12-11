alter table fin.pembayaran add column biaya_admin numeric not null default 0
  check (biaya_admin between 0 and 9007199254740991 and biaya_admin=trunc(biaya_admin));
alter table hrd.pengajuan_kompensasi add column biaya_admin numeric not null default 0
  check (biaya_admin between 0 and 9007199254740991 and biaya_admin=trunc(biaya_admin));

create function fin.baca_biaya_admin(data jsonb) returns numeric
language plpgsql immutable set search_path='' as $$
declare biaya numeric;
begin
  if not data ? 'biaya_admin' then return 0; end if;
  if jsonb_typeof(data->'biaya_admin') is distinct from 'number' then
    raise exception 'Biaya admin tidak valid.';
  end if;
  biaya:=(data->>'biaya_admin')::numeric;
  if biaya<0 or biaya>9007199254740991 or biaya<>trunc(biaya) then
    raise exception 'Biaya admin tidak valid.';
  end if;
  return biaya;
end $$;
revoke all on function fin.baca_biaya_admin(jsonb) from public,anon,authenticated;

create or replace function fin.bayar_faktur(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  ids uuid[];
  baris ck.faktur;
  pemasok uuid;
  tanggal_bayar date;
  metode_bayar text;
  akun text;
  jalur text;
  kategori text;
  catatan_bayar text;
  total_bayar numeric:=0;
  jumlah integer:=0;
  hasil fin.pembayaran;
  biaya numeric;
begin
  if not public.fin_boleh_bayar() then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
  biaya:=fin.baca_biaya_admin(data);
  if jsonb_typeof(data->'faktur') is distinct from 'array' then raise exception 'Pilih Faktur yang ingin dibayar.'; end if;
  ids:=array(select x::uuid from jsonb_array_elements_text(data->'faktur') x);
  if cardinality(ids)=0 or cardinality(ids)<>(select count(distinct x) from unnest(ids) x) then
    raise exception 'Pilih Faktur yang berbeda dan ingin dibayar.';
  end if;
  tanggal_bayar:=(data->>'tanggal')::date;
  metode_bayar:=data->>'metode';
  akun:=data->>'akun_wallet';
  jalur:=data->>'bukti';
  if tanggal_bayar is null or tanggal_bayar>(now() at time zone 'Asia/Jakarta')::date then
    raise exception 'Tanggal bayar wajib diisi dan tidak boleh setelah hari ini.';
  end if;
  if metode_bayar is null or metode_bayar not in ('qris','transfer','tunai') then raise exception 'Metode bayar tidak valid.'; end if;
  if not exists(select from fin.akun_bayar() a where a.id=akun) then raise exception 'Pilih akun sumber yang diizinkan.'; end if;
  for baris in select * from ck.faktur where id=any(ids) order by id for update loop
    if baris.status<>'Diterima' or baris.status_bayar is distinct from 'siap_bayar' then
      raise exception 'Hanya Faktur Siap dibayar yang dapat dibayar.';
    end if;
    if pemasok is not null and pemasok is distinct from baris.supplier_id then
      raise exception 'Pilih Faktur dari satu supplier.';
    end if;
    pemasok:=baris.supplier_id;
    total_bayar:=total_bayar+baris.total;
    jumlah:=jumlah+1;
  end loop;
  if jumlah<>cardinality(ids) then raise exception 'Faktur tidak ditemukan.'; end if;
  if (data->>'total')::numeric is distinct from total_bayar then raise exception 'Total Faktur sudah berubah. Muat ulang sebelum membayar.'; end if;
  if split_part(jalur,'/',1) is distinct from auth.uid()::text
    or not exists(select from storage.objects where bucket_id='fin-bukti-bayar' and name=jalur for update) then
    raise exception 'Unggah bukti bayar terlebih dahulu.';
  end if;
  if exists(select from fin.pembayaran where bukti=jalur) then raise exception 'Bukti bayar sudah dipakai.'; end if;
  select coalesce(nullif(to_jsonb(s)->>'kategori_wallet',''),'Bahan Pasar dan Bahan') into kategori
  from ck.supplier s where id=pemasok;
  select concat_ws(' · ',
    (select string_agg(concat(b.nama,' ',ck.format_angka(l.qty_diterima),l.satuan,' @',
      case when l.harga_satuan>=1000 then ck.format_angka(l.harga_satuan/1000)||'rb'
      else ck.format_angka(l.harga_satuan) end),'; ' order by f.nomor,l.urutan)
      from ck.faktur_baris l join ck.bahan b on b.id=l.bahan_id join ck.faktur f on f.id=l.faktur_id
      where l.faktur_id=any(ids) and l.qty_diterima>0),
    (select nama from ck.supplier where id=pemasok),
    (select string_agg(nomor,', ' order by nomor) from ck.faktur where id=any(ids)))
  into catatan_bayar;
  insert into fin.pembayaran(nomor,supplier_id,tanggal,total,metode,akun_wallet,kategori_wallet,catatan,bukti,dibuat_oleh,biaya_admin)
  values(ck.nomor('BYR',tanggal_bayar),pemasok,tanggal_bayar,total_bayar,metode_bayar,akun,kategori,catatan_bayar,jalur,auth.uid(),biaya)
  returning * into hasil;
  insert into fin.pembayaran_faktur(pembayaran_id,faktur_id,nilai)
  select hasil.id,f.id,f.total from ck.faktur f where id=any(ids);
  update ck.faktur set status_bayar='lunas',diubah_oleh=auth.uid(),diubah_pada=clock_timestamp() where id=any(ids);
  return jsonb_build_object('id',hasil.id,'nomor',hasil.nomor,'jumlah',jumlah,'total',total_bayar);
end $$;
create or replace function public.hrd_m2_transfer(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  a hrd.pengajuan;
  biaya numeric;
  bukti text := data->>'bukti';
begin
  perform hrd.periksa(array['finance']::public.peran[]);
  biaya:=fin.baca_biaya_admin(data);
  select * into a from hrd.pengajuan where id=(data->>'id')::uuid for update;
  if a.id is null or a.jenis<>'kompensasi' or a.status<>'Disetujui' then
    raise exception 'Transfer hanya untuk kompensasi yang sudah disetujui.';
  end if;
  if hrd.m2_periksa_berkas(bukti,'transfer') is not true then raise exception 'Unggah bukti transfer.'; end if;
  update hrd.pengajuan_kompensasi set bukti_tf=bukti,ditransfer=statement_timestamp(),petugas=auth.uid(),biaya_admin=biaya where id=a.id;
  update hrd.pengajuan set status='Ditransfer' where id=a.id;
  insert into hrd.pengajuan_riwayat(pengajuan_id,aksi,pelaku) values(a.id,'Ditransfer',auth.uid());
  perform hrd.m2_kabar_hasil(a,'Ditransfer');
end $$;
