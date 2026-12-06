alter type public.peran add value 'finance';
create schema if not exists fin;

create table fin.pembayaran (
  id uuid primary key default gen_random_uuid(),
  nomor text not null unique,
  supplier_id uuid not null references ck.supplier,
  tanggal date not null,
  total numeric not null check (total >= 0 and total < 'Infinity'),
  metode text not null check (metode in ('qris','transfer','tunai')),
  akun_wallet text not null,
  kategori_wallet text not null,
  catatan text not null,
  bukti text not null unique,
  dibuat_oleh uuid not null references auth.users,
  dibuat_pada timestamptz not null default now(),
  status_wallet text not null default 'belum_tercatat' check (status_wallet in ('belum_tercatat','tercatat','gagal')),
  transaksi_wallet_id text unique
);

create table fin.pembayaran_faktur (
  pembayaran_id uuid not null references fin.pembayaran,
  faktur_id uuid primary key references ck.faktur,
  nilai numeric not null check (nilai >= 0 and nilai < 'Infinity')
);
create index pembayaran_supplier_tanggal on fin.pembayaran(supplier_id,tanggal desc);
create index pembayaran_faktur_pembayaran on fin.pembayaran_faktur(pembayaran_id);

alter table fin.pembayaran enable row level security;
alter table fin.pembayaran_faktur enable row level security;
revoke all on fin.pembayaran,fin.pembayaran_faktur from public,anon,authenticated;

create function public.fin_boleh_bayar() returns boolean
language sql stable security definer set search_path='' as $$
  select coalesce(public.peran_saya()::text in ('owner','manager','finance'),false)
$$;
revoke all on function public.fin_boleh_bayar() from public,anon;
grant execute on function public.fin_boleh_bayar() to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('fin-bukti-bayar','fin-bukti-bayar',false,5242880,array['image/jpeg','image/png','image/webp','application/pdf']);

create function public.fin_boleh_baca_bukti(jalur text) returns boolean
language sql stable security definer set search_path='' as $$
  select public.fin_boleh_bayar() and (split_part(jalur,'/',1)=auth.uid()::text
    or exists(select from fin.pembayaran where bukti=jalur))
$$;
create function public.fin_boleh_hapus_bukti(jalur text) returns boolean
language sql stable security definer set search_path='' as $$
  select public.fin_boleh_bayar() and split_part(jalur,'/',1)=auth.uid()::text
    and not exists(select from fin.pembayaran where bukti=jalur)
$$;
revoke all on function public.fin_boleh_baca_bukti(text),public.fin_boleh_hapus_bukti(text) from public,anon;
grant execute on function public.fin_boleh_baca_bukti(text),public.fin_boleh_hapus_bukti(text) to authenticated;

create policy fin_bukti_baca on storage.objects for select to authenticated
using (bucket_id='fin-bukti-bayar' and public.fin_boleh_baca_bukti(name));
create policy fin_bukti_unggah on storage.objects for insert to authenticated
with check (bucket_id='fin-bukti-bayar' and public.fin_boleh_bayar() and split_part(name,'/',1)=auth.uid()::text
  and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp|pdf)$');
create policy fin_bukti_hapus on storage.objects for delete to authenticated
using (bucket_id='fin-bukti-bayar' and public.fin_boleh_hapus_bukti(name));

create function fin.akun_bayar() returns table(id text,nama text)
language plpgsql stable set search_path='' as $$
begin
  if to_regclass('fin.wallet_akun_diizinkan') is not null then
    return query execute 'select coalesce(j->>''id_akun'',j->>''akun_id'',j->>''id''),
      j->>''nama'' from (select to_jsonb(a) j from fin.wallet_akun_diizinkan a where a.diizinkan) x
      order by j->>''nama''';
    return;
  end if;
  return query values ('contoh-kasir','Kasir'),('contoh-b','Akun B'),('contoh-c','Akun C');
end $$;
revoke all on function fin.akun_bayar() from public,anon,authenticated;

create function fin.bayar_faktur(data jsonb) returns jsonb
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
begin
  if not public.fin_boleh_bayar() then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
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
  insert into fin.pembayaran(nomor,supplier_id,tanggal,total,metode,akun_wallet,kategori_wallet,catatan,bukti,dibuat_oleh)
  values(ck.nomor('BYR',tanggal_bayar),pemasok,tanggal_bayar,total_bayar,metode_bayar,akun,kategori,catatan_bayar,jalur,auth.uid())
  returning * into hasil;
  insert into fin.pembayaran_faktur(pembayaran_id,faktur_id,nilai)
  select hasil.id,f.id,f.total from ck.faktur f where id=any(ids);
  update ck.faktur set status_bayar='lunas',diubah_oleh=auth.uid(),diubah_pada=clock_timestamp() where id=any(ids);
  return jsonb_build_object('id',hasil.id,'nomor',hasil.nomor,'jumlah',jumlah,'total',total_bayar);
end $$;
revoke all on function fin.bayar_faktur(jsonb) from public,anon,authenticated;

create function public.fin_bayar_faktur(data jsonb) returns jsonb
language sql security definer set search_path='' as $$
  select fin.bayar_faktur(data)
$$;
revoke all on function public.fin_bayar_faktur(jsonb) from public,anon;
grant execute on function public.fin_bayar_faktur(jsonb) to authenticated;

-- Perlindungan berlaku juga untuk jalur mutasi lain atau permintaan yang berlomba.
create function fin.jaga_faktur_lunas() returns trigger
language plpgsql set search_path='' as $$
begin
  if old.status_bayar='lunas' and new is distinct from old then
    raise exception 'Faktur Lunas tidak dapat diubah atau di-Void.';
  end if;
  return new;
end $$;
revoke all on function fin.jaga_faktur_lunas() from public,anon,authenticated;
create trigger jaga_faktur_lunas before update on ck.faktur
for each row execute function fin.jaga_faktur_lunas();
