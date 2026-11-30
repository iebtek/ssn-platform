-- Pisahkan perubahan master dan tabel Acuan agar mudah ditinjau sesudah audit.

-- Ubah satuan draf bersama master agar draf lama masih bisa disunting dan difinalkan.
-- Dokumen final mempertahankan rincian satuan saat transaksi dicatat.
update ck.stok_opname_baris b
set rincian_satuan = (b.rincian_satuan - p.satuan_hasil::text) ||
  jsonb_build_object('g', b.rincian_satuan -> p.satuan_hasil::text)
from ck.stok_opname d, ck.produk p
where d.id=b.opname_id and d.status='Draf' and b.jenis_item='produk' and p.id=b.item_id
  and lower(btrim(p.satuan_hasil)) in ('gram','gr') and b.rincian_satuan ? p.satuan_hasil::text
  and not (b.rincian_satuan ? 'g');

update ck.stok_terbuang_baris b set satuan='g'
from ck.stok_terbuang d, ck.produk p
where d.id=b.terbuang_id and d.status='Draf' and b.jenis_item='produk' and p.id=b.item_id
  and lower(btrim(p.satuan_hasil)) in ('gram','gr') and b.satuan=p.satuan_hasil;

alter table ck.produk drop constraint produk_jenis_produk_check;
alter table ck.produk add column dihapus_pada timestamptz,
  add column hasil_real_awal ck.jumlah check (hasil_real_awal >= 0);
update ck.produk p set
  status = case when p.jenis_produk is null or p.jenis_produk = 'Dagang' then 'nonaktif'::ck.status_induk else p.status end,
  jenis_produk = case when p.jenis_produk = 'Kemasan_Ulang' then 'Varian'
    when p.jenis_produk = 'Produksi' and p.disimpan_sebagai_stok
      and not exists(select from ck.produk v where v.produk_induk_id=p.id) then 'Sub Produk'
    else 'Produk' end,
  satuan_hasil = case lower(btrim(p.satuan_hasil)) when 'gram' then 'g' when 'gr' then 'g' else p.satuan_hasil end;
alter table ck.produk alter column jenis_produk set not null, alter column jenis_produk set default 'Produk',
  add check (jenis_produk in ('Produk','Sub Produk','Varian'));

create sequence ck.kode_acuan_packing;
create table ck.satuan_kemasan (
  id uuid primary key default gen_random_uuid(), nama ck.teks not null check(length(nama) <= 30)
);
create unique index satuan_kemasan_nama on ck.satuan_kemasan(lower(btrim(nama)));
create table ck.acuan_packing (
  id uuid primary key default gen_random_uuid(),
  kode ck.teks unique not null default ('AK-' || to_char(nextval('ck.kode_acuan_packing'),'FM999999999000')),
  nama ck.teks not null check(length(nama) <= 40), satuan_kemasan_id uuid not null references ck.satuan_kemasan,
  status ck.status_induk not null default 'aktif', dihapus_pada timestamptz
);
create unique index acuan_packing_nama on ck.acuan_packing(lower(btrim(nama))) where dihapus_pada is null;
alter table ck.produk add column acuan_packing_id uuid references ck.acuan_packing,
  add check (acuan_packing_id is null or (jenis_produk='Varian' and produk_induk_id is not null));
create unique index produk_varian_acuan on ck.produk(produk_induk_id,acuan_packing_id) where acuan_packing_id is not null;
-- Pertahankan kolom view fase 1 dan saring produk yang dihapus secara lunak.
create or replace view public.ck_produk with (security_barrier=true) as
select id,kode,nama,kategori_id,status,jenis_produk,produk_induk_id,satuan_hasil,kemasan,
  konversi_per_kemasan,disimpan_sebagai_stok
from ck.produk where public.boleh_buka_ck() and dihapus_pada is null;

create table ck.acuan_packing_bahan (
  acuan_packing_id uuid not null references ck.acuan_packing on delete cascade,
  urutan integer not null check(urutan>0), bahan_id uuid not null references ck.bahan,
  jumlah ck.jumlah not null check(jumlah>0), primary key(acuan_packing_id,urutan),
  unique(acuan_packing_id,bahan_id)
);
create table ck.resep_versi (
  id uuid primary key default gen_random_uuid(), produk_id uuid not null references ck.produk,
  nomor integer not null check(nomor>0), status text not null check(status in ('Draf','Aktif','Diganti')),
  hasil_standar ck.jumlah check(hasil_standar>=0), biaya_tambahan_pct ck.uang,
  toleransi_waste_pct numeric not null default 5 check(toleransi_waste_pct between 0 and 100),
  hasil_sampingan_id uuid references ck.produk, catatan text not null default '',
  alasan_perubahan ck.teks, berlaku_dari date, berlaku_sampai date,
  harga_beku jsonb, modal_standar_per_satuan ck.uang,
  impor_perlu_tinjau boolean not null default false, impor_usulan jsonb,
  unique(produk_id,nomor),
  check(status = 'Draf' or (hasil_standar>0 and harga_beku is not null and modal_standar_per_satuan is not null
    and alasan_perubahan is not null and berlaku_dari is not null)),
  check((status='Diganti')=(berlaku_sampai is not null))
);
create unique index resep_satu_aktif on ck.resep_versi(produk_id) where status='Aktif';
create unique index resep_satu_draf on ck.resep_versi(produk_id) where status='Draf';
create table ck.resep_baris (
  versi_id uuid not null references ck.resep_versi on delete cascade, urutan integer not null check(urutan>0),
  jenis_item ck.jenis_item not null, item_id uuid not null, takaran ck.jumlah check(takaran>=0),
  menyusut boolean not null default false, catatan text,
  primary key(versi_id,urutan), unique(versi_id,jenis_item,item_id)
);
create index resep_baris_sumber on ck.resep_baris(jenis_item,item_id);
create table ck.resep_kemasan (
  versi_id uuid not null references ck.resep_versi on delete cascade, urutan integer not null check(urutan>0),
  acuan_packing_id uuid not null references ck.acuan_packing, isi ck.jumlah check(isi>=0),
  varian_id uuid references ck.produk, primary key(versi_id,urutan), unique(versi_id,acuan_packing_id)
);
create index resep_kemasan_packing on ck.resep_kemasan(acuan_packing_id);

create function ck.jejak_acuan() returns trigger language plpgsql set search_path='' as $$
begin
  if tg_op='INSERT' then new.dibuat_oleh:=auth.uid(); new.dibuat_pada:=now();
  else new.dibuat_oleh:=old.dibuat_oleh; new.dibuat_pada:=old.dibuat_pada; end if;
  new.diubah_oleh:=auth.uid(); new.diubah_pada:=now();
  return new;
end $$;
do $$
declare t text;
begin
  foreach t in array array['satuan_kemasan','acuan_packing','acuan_packing_bahan','resep_versi','resep_baris','resep_kemasan'] loop
    execute format('alter table ck.%I enable row level security',t);
    execute format('revoke all on ck.%I from public,anon,authenticated',t);
    execute format('alter table ck.%I add dibuat_oleh uuid references auth.users, add dibuat_pada timestamptz not null default now(),
      add diubah_oleh uuid references auth.users, add diubah_pada timestamptz not null default now()',t);
    execute format('create trigger jejak_acuan before insert or update on ck.%I for each row execute function ck.jejak_acuan()',t);
  end loop;
end $$;

-- Terima label lama pada impor fase 1. Klasifikasi Sub Produk diselesaikan oleh impor resep.
create or replace function ck.impor_produk(r jsonb) returns text language plpgsql set search_path='' as $$
declare
  p ck.produk; induk uuid; k uuid; n text:=btrim(r->>'nama');
  dasar text:=btrim(r->>'satuan_hasil'); jenis text:=r->>'jenis_produk'; pack text:=r->>'kemasan';
  aktif ck.status_induk:='aktif';
  faktor numeric:=(r->>'konversi_per_kemasan')::numeric; stok boolean:=(r->>'disimpan_sebagai_stok')::boolean;
begin
  perform pg_catalog.pg_advisory_xact_lock(20261130,9);
  if jenis is not null and jenis not in ('Produksi','Dagang','Kemasan_Ulang') then raise exception 'JENIS_PRODUK_TIDAK_VALID'; end if;
  begin
    select * into strict p from ck.produk where lower(btrim(nama))=lower(n);
  exception when too_many_rows then raise exception 'NAMA_PRODUK_KEMBAR';
    when no_data_found then null;
  end;
  k:=ck.kategori_impor(r->>'kategori','produk');
  if jenis='Kemasan_Ulang' then
    select id into strict induk from ck.produk where lower(btrim(nama))=lower(btrim(r->>'produk_induk'))
      and jenis_produk <> 'Varian' and lower(btrim(nama))<>lower(n);
  elsif r->>'produk_induk' is not null then raise exception 'INDUK_TIDAK_VALID';
  end if;
  if p.acuan_packing_id is not null or exists(select from ck.resep_versi v where v.produk_id=p.id) then
    raise exception 'PRODUK_SUDAH_PUNYA_ACUAN';
  end if;
  if p.dihapus_pada is not null then raise exception 'PRODUK_SUDAH_DIHAPUS'; end if;
  if jenis is null or jenis='Dagang' then
    aktif:='nonaktif';
  end if;
  jenis:=case when jenis='Kemasan_Ulang' then 'Varian'
    when jenis='Produksi' and stok and p.jenis_produk='Sub Produk' then 'Sub Produk'
    else 'Produk' end;
  if lower(dasar) in ('gram','gr') then dasar:='g'; end if;
  if p.id is null then
    insert into ck.produk(kode,nama,kategori_id,jenis_produk,produk_induk_id,satuan_hasil,kemasan,
      konversi_per_kemasan,disimpan_sebagai_stok,status)
    values('PRD-I-'||nextval('ck.kode_produk_impor'),n,k,jenis,induk,dasar,pack,faktor,stok,aktif) returning id into p.id;
    insert into ck.stok_saldo(jenis_item,item_id) values('produk',p.id);
    return 'dibuat';
  end if;
  if (p.nama::text,p.kategori_id,p.jenis_produk,p.produk_induk_id,p.satuan_hasil::text,p.kemasan,
    p.konversi_per_kemasan,p.disimpan_sebagai_stok,p.status) is not distinct from (n,k,jenis,induk,dasar,pack,faktor,stok,aktif)
    then return 'dilewati'; end if;
  if exists(select from ck.peristiwa where jenis_item='produk' and item_id=p.id) then
    raise exception 'PRODUK_SUDAH_BERTRANSAKSI';
  end if;
  update ck.produk set nama=n,kategori_id=k,jenis_produk=jenis,produk_induk_id=induk,satuan_hasil=dasar,
    kemasan=pack,konversi_per_kemasan=faktor,disimpan_sebagai_stok=stok,status=aktif where id=p.id;
  return 'diperbarui';
end $$;
