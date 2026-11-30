create table ck.rencana_produksi (
  id uuid primary key default gen_random_uuid(), nomor ck.teks not null unique, tanggal date not null unique,
  status text not null check(status in ('Draf','Aktif','Selesai','Void')), catatan text
);
create table ck.rencana_baris (
  id uuid primary key default gen_random_uuid(), rencana_id uuid not null references ck.rencana_produksi,
  produk_id uuid not null references ck.produk, versi_id uuid not null references ck.resep_versi,
  batch integer not null check(batch>0), pic ck.teks not null check(length(pic)<=40), prioritas text,
  alasan_void ck.teks, void_oleh uuid references auth.users, void_pada timestamptz,
  unique(rencana_id,produk_id)
);
create table ck.rencana_packing (
  rencana_baris_id uuid not null references ck.rencana_baris on delete cascade,
  varian_id uuid not null references ck.produk, jumlah integer not null check(jumlah>=0),
  primary key(rencana_baris_id,varian_id)
);
create table ck.log_produksi (
  id uuid primary key default gen_random_uuid(), nomor ck.teks not null unique, tanggal date not null,
  rencana_baris_id uuid references ck.rencana_baris, produk_id uuid not null references ck.produk,
  versi_id uuid not null references ck.resep_versi, batch integer not null check(batch>0), pic_masak text check(length(pic_masak)<=40),
  hasil_real ck.jumlah not null check(hasil_real>=0), hasil_sampingan_id uuid references ck.produk,
  hasil_sampingan_qty ck.jumlah not null default 0 check(hasil_sampingan_qty>=0),
  status text not null check(status in ('Dimasak','Dipacking','Selesai','Void')), modal_aktual_per_satuan ck.uang,
  waste ck.jumlah not null default 0, waste_pct numeric, status_qc text,
  catatan text, catatan_selesai text, alasan_void ck.teks
);
create unique index log_rencana_satu on ck.log_produksi(rencana_baris_id) where status<>'Void';
create index log_produk on ck.log_produksi(produk_id);
create table ck.log_bahan (
  log_id uuid not null references ck.log_produksi, urutan integer not null check(urutan>0),
  jenis_item ck.jenis_item not null, item_id uuid not null, takaran_resep ck.jumlah not null,
  berat_sebelum ck.jumlah not null check(berat_sebelum>=0), berat_sesudah ck.jumlah,
  harga_modal_saat_simpan ck.uang not null, primary key(log_id,urutan),
  check(berat_sesudah between 0 and berat_sebelum)
);
create table ck.log_packing_kejadian (
  id uuid primary key default gen_random_uuid(), log_id uuid not null references ck.log_produksi,
  tanggal date not null, pic text check(length(pic)<=40), jumlah_terbuang ck.jumlah not null check(jumlah_terbuang>=0),
  catatan_qc text, modal_belum_dikemas ck.uang not null
);
create index log_packing_kejadian_log on ck.log_packing_kejadian(log_id);
create table ck.log_packing (
  kejadian_id uuid not null references ck.log_packing_kejadian, varian_id uuid not null references ck.produk,
  acuan_packing_id uuid not null references ck.acuan_packing, isi ck.jumlah not null,
  jumlah integer not null check(jumlah>0), tidak_lolos integer not null check(tidak_lolos between 0 and jumlah),
  komposisi_snapshot jsonb not null, modal_per_kemasan ck.uang not null, primary key(kejadian_id,varian_id)
);
create table ck.log_foto_qc (
  kejadian_id uuid not null references ck.log_packing_kejadian, urutan integer not null check(urutan between 1 and 3),
  jalur_storage text not null unique, primary key(kejadian_id,urutan)
);
create table ck.aturan_stok_produksi (
  tunggal boolean primary key default true check(tunggal), mulai date
);
insert into ck.aturan_stok_produksi default values;
alter table ck.stok_terbuang add foreign key(log_rujukan_id) references ck.log_produksi,
  add column packing_kejadian_id uuid unique references ck.log_packing_kejadian;
-- Kolom fase 1 dan P10a tetap di posisi asal; nomor Log ditambahkan di akhir.
create or replace view public.ck_stok_terbuang with (security_barrier = true) as
select d.id, d.nomor, d.tanggal, d.status, d.otomatis_qc, d.log_rujukan_id, d.catatan, d.dibuat_oleh,
       d.dibuat_pada, d.diubah_oleh, d.diubah_pada, d.void_oleh, d.void_pada, d.alasan_void, d.otomatis_sistem,
       array(
         select coalesce(b.nama, p.nama)::text
         from ck.stok_terbuang_baris r
         left join ck.bahan b on r.jenis_item = 'bahan' and b.id = r.item_id
         left join ck.produk p on r.jenis_item = 'produk' and p.id = r.item_id
         where r.terbuang_id = d.id
         order by r.urutan
       ) as barang,
       l.nomor::text as log_rujukan_nomor
from ck.stok_terbuang d
left join ck.log_produksi l on d.otomatis_qc and l.id = d.log_rujukan_id
where public.boleh_buka_ck();

alter table ck.kartu_stok drop constraint kartu_stok_kolom_daftar_check,
  add check(kolom_daftar in ('Awal','Faktur','Terbuang','Selisih Hitung','Telat Input','Hasil Produksi','Pakai Produksi'));

do $$
declare t text;
begin
  foreach t in array array['rencana_produksi','rencana_baris','rencana_packing','log_produksi','log_bahan',
    'log_packing_kejadian','log_packing','log_foto_qc','aturan_stok_produksi'] loop
    execute format('alter table ck.%I enable row level security',t);
    execute format('revoke all on ck.%I from public,anon,authenticated',t);
    if t<>'aturan_stok_produksi' then
      execute format('alter table ck.%I add dibuat_oleh uuid references auth.users, add dibuat_pada timestamptz not null default now(),
        add diubah_oleh uuid references auth.users, add diubah_pada timestamptz not null default now()',t);
      execute format('create trigger jejak_produksi before insert or update on ck.%I for each row execute function ck.jejak_acuan()',t);
    end if;
  end loop;
end $$;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('foto-qc','foto-qc',false,2097152,array['image/jpeg']);

-- Unggahan sementara milik pengguna. Saat disimpan, RPC memeriksa objek dan mengunci referensinya.
create function public.foto_qc_terpakai(jalur text) returns boolean
language sql stable security definer set search_path='' as $$
  select public.boleh_buka_ck() and exists(select from ck.log_foto_qc where jalur_storage=jalur)
$$;
revoke all on function public.foto_qc_terpakai(text) from public,anon,authenticated;
grant execute on function public.foto_qc_terpakai(text) to authenticated;
create policy log_qc_foto_baca on storage.objects for select to authenticated
using (bucket_id='foto-qc' and public.boleh_buka_ck());
create policy log_qc_foto_unggah on storage.objects for insert to authenticated
with check (bucket_id='foto-qc' and public.boleh_buka_ck() and
  name ~ ('^'||auth.uid()::text||'/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$'));
create policy log_qc_foto_hapus on storage.objects for delete to authenticated
using (bucket_id='foto-qc' and public.boleh_buka_ck() and split_part(name,'/',1)=auth.uid()::text
  and not public.foto_qc_terpakai(name));

-- Referensi peristiwa pokok bagi koreksi dan Void. Penulis kuantitas tetap ck.catat_pergerakan.
create table ck.log_mutasi (
  log_id uuid not null references ck.log_produksi, tahap_id uuid not null,
  jenis_item ck.jenis_item not null, item_id uuid not null,
  jenis text not null check(jenis in ('production-in','production-out','production-qc')),
  dokumen_id uuid not null, tanggal date not null, kode text not null unique,
  perubahan ck.jumlah not null, harga ck.uang,
  primary key(log_id,tahap_id,jenis_item,item_id,jenis)
);
alter table ck.log_mutasi enable row level security;
revoke all on ck.log_mutasi from public,anon,authenticated;
