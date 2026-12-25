-- P139: Pengantaran barang (dua bukti) dan Checkpoint ringkas.
-- Keputusan Owner 24 Des 2026:
--   1A: Di Pengantaran barang, semua Purchasing boleh lihat daftar/foto, catat, dan konfirmasi lintas pembuat;
--       rincian PO/Faktur dan jadwal ulang tetap terbatas pada dibuat_oleh sendiri.
--   2B: Hanya akun pelapor sendiri yang dilarang mengonfirmasi laporan "Tidak bisa diambil".
--       Purchasing lain, Manager, dan Owner boleh mengonfirmasi.
--   3A: Koreksi ke "Diserahkan" tanpa bukti serah menandai tanpa_bukti_serah = true.
--   4A: Semua tugas, termasuk Faktur lama, boleh mengirim alasan_lokasi saat GPS tidak terbaca (Perlu dicek).
-- Mutasi antar outlet belum termasuk; data lama Terambil tetap selesai tanpa ditulis ulang.

alter table hrd.ambil_barang
  add column versi_alur smallint not null default 1 check (versi_alur in (1, 2)),
  add column peran_lapor public.peran,
  add column checkpoint_id uuid references hrd.log_checkpoint(id),
  add column foto_serah text,
  add column lintang_serah double precision,
  add column bujur_serah double precision,
  add column alasan_lokasi_serah text,
  add column keterangan_serah text,
  add column diserahkan_oleh uuid references auth.users,
  add column peran_serah public.peran,
  add column diserahkan_pada timestamptz,
  add column alasan_belum_serah text,
  add column tanpa_bukti_serah boolean not null default false;

alter table hrd.ambil_barang alter column versi_alur set default 2;

alter table hrd.ambil_barang
  drop constraint if exists ambil_barang_status_check,
  add constraint ambil_barang_status_check check (
    status in (
      'Menunggu',
      'Menunggu konfirmasi',
      'Dalam perjalanan',
      'Diserahkan',
      'Terambil',
      'Tidak terambil',
      'Dikecualikan',
      'Dibatalkan'
    )
  );

alter table hrd.ambil_barang
  drop constraint if exists ambil_barang_koreksi_check,
  add constraint ambil_barang_koreksi_check check (
    koreksi in (
      'Dalam perjalanan',
      'Diserahkan',
      'Terambil',
      'Tidak terambil',
      'Dikecualikan',
      'Dibatalkan'
    )
  );

alter table hrd.ambil_barang
  add constraint ambil_barang_alasan_serah_panjang check (
    alasan_lokasi_serah is null or char_length(alasan_lokasi_serah) <= 500
  ),
  add constraint ambil_barang_keterangan_serah_panjang check (
    keterangan_serah is null or char_length(keterangan_serah) <= 500
  ),
  add constraint ambil_barang_alasan_belum_serah_panjang check (
    alasan_belum_serah is null or char_length(alasan_belum_serah) <= 500
  );

create index if not exists ambil_barang_checkpoint_idx on hrd.ambil_barang(checkpoint_id) where checkpoint_id is not null;
create index if not exists ambil_barang_foto_serah_idx on hrd.ambil_barang(foto_serah) where foto_serah is not null;

alter table hrd.ambil_barang_riwayat drop constraint ambil_barang_riwayat_check,
  add constraint ambil_barang_riwayat_check check (
    (aksi='Konfirmasi' and keputusan is not null and tanggal_lama is null and tanggal_baru is null)
    or (aksi='Atur ulang' and keputusan is null and tanggal_lama is not null and tanggal_baru is not null)
    or (aksi='Tutup percobaan' and keputusan is null and tanggal_lama is not null and tanggal_baru is null and laporan_lama is not null)
    or (aksi='Koreksi' and keputusan is null and tanggal_lama is null and tanggal_baru is null and laporan_lama is not null)
  );

-- Pembantu nama dan peran akun (hanya dipakai dalam fungsi security definer).
create or replace function hrd.nama_akun(uid uuid) returns text
language sql stable security definer set search_path='' as $$
  select coalesce(nullif(u.raw_user_meta_data->>'full_name',''),'Pengguna')
  from auth.users u where u.id = uid
$$;

create or replace function hrd.peran_akun(uid uuid) returns public.peran
language sql stable security definer set search_path='' as $$
  select u.peran from public.profil p join public.undangan u on u.id = p.undangan_id
  where p.id = uid
$$;

-- Retensi foto 60 hari mencakup foto_serah pada ambil_barang.
create or replace function public.hrd_foto_logistik_kedaluwarsa() returns setof text
language sql stable security definer set search_path='' as $$
  select o.name from storage.objects o
  where o.bucket_id='hrd-logistik' and o.created_at<=statement_timestamp()-interval '60 days'
    and not exists(select from hrd.log_checkpoint c where c.foto=o.name and c.jam_server>statement_timestamp()-interval '60 days')
    and not exists(select from hrd.ambil_barang a where a.foto=o.name and a.dilaporkan_pada>statement_timestamp()-interval '60 days')
    and not exists(select from hrd.ambil_barang a where a.foto_serah=o.name and a.diserahkan_pada>statement_timestamp()-interval '60 days')
  order by o.created_at,o.name limit 500
$$;

-- Periksa umur foto 72 jam untuk foto ambil dan foto serah manual.
-- Foto serah yang ditautkan ke catatan Checkpoint tiba telah lolos cek saat Checkpoint disimpan.
create or replace function hrd.periksa_umur_foto_logistik() returns trigger
language plpgsql set search_path='' as $$
begin
  if tg_table_name='log_checkpoint' then
    if tg_op='UPDATE' and new.foto is not distinct from old.foto then return new; end if;
    if new.foto is not null and not exists (
      select from storage.objects o where o.bucket_id='hrd-logistik' and o.name=new.foto
        and o.created_at>=statement_timestamp()-interval '72 hours'
    ) then raise exception 'Unggah kembali foto bukti.'; end if;
    return new;
  end if;

  if (tg_op='INSERT' or new.foto is distinct from old.foto) and new.foto is not null and not exists (
    select from storage.objects o where o.bucket_id='hrd-logistik' and o.name=new.foto
      and o.created_at>=statement_timestamp()-interval '72 hours'
  ) then raise exception 'Unggah kembali foto bukti.'; end if;

  if (tg_op='INSERT' or new.foto_serah is distinct from old.foto_serah) and new.foto_serah is not null then
    if new.checkpoint_id is not null and exists (
      select from hrd.log_checkpoint c where c.id=new.checkpoint_id and c.foto=new.foto_serah
    ) then
      return new;
    end if;
    if not exists (
      select from storage.objects o where o.bucket_id='hrd-logistik' and o.name=new.foto_serah
        and o.created_at>=statement_timestamp()-interval '72 hours'
    ) then raise exception 'Unggah kembali foto bukti serah.'; end if;
  end if;
  return new;
end $$;

drop trigger if exists periksa_umur_foto on hrd.ambil_barang;
create trigger periksa_umur_foto before insert or update of foto, foto_serah on hrd.ambil_barang
for each row execute function hrd.periksa_umur_foto_logistik();

-- Policy unggah bucket hrd-logistik diperluas untuk 4 peran operasional Pengantaran barang (1A).
alter policy ck_nota_foto_logistik_unggah on storage.objects with check (
  bucket_id='hrd-logistik' and (select public.peran_saya()) in ('owner','manager','purchasing','logistik')
    and (storage.foldername(name))[1]=(select auth.uid())::text
    and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.jpg$'
);

-- Pembacaan foto bukti Pengantaran barang terbuka bagi owner, manager, purchasing, dan logistik (1A).
-- Foto Checkpoint tetap mengikuti hak Checkpoint kecuali tertaut sebagai foto_serah pada ambil_barang.
-- hrd.boleh_baca_bukti_ambil tetap dibatasi ke pembuat dokumen untuk PO/Faktur (1A).
create or replace function public.hrd_boleh_baca_foto_logistik(data text) returns boolean
language sql stable security definer set search_path='' as $$
  select (
    public.peran_saya() in ('owner','manager','logistik') and exists (
      select from hrd.log_checkpoint c where c.foto=data and
        (public.peran_saya() in ('owner','manager') or c.pelaku=auth.uid()))
  ) or (
    public.peran_saya() in ('owner','manager','purchasing','logistik') and exists (
      select from hrd.ambil_barang a join hrd.dokumen_ambil d on d.id=a.id and d.dari_po=(a.po_id is not null)
      where a.foto=data or a.foto_serah=data or exists(
        select from hrd.ambil_barang_riwayat r where r.ambil_id=a.id
          and (r.laporan_lama->>'foto'=data or r.laporan_lama->>'foto_serah'=data)))
  )
$$;

create or replace function hrd.salin_percobaan_ambil(ambil hrd.ambil_barang) returns jsonb
language sql immutable set search_path='' as $$
  select jsonb_build_object(
    'tanggal',ambil.tanggal,'hasil',ambil.hasil,'alasan',ambil.alasan,'keterangan',ambil.keterangan,
    'foto',ambil.foto,'lintang',ambil.lintang,'bujur',ambil.bujur,'alasan_lokasi',ambil.alasan_lokasi,
    'dilaporkan_oleh',ambil.dilaporkan_oleh,'peran_lapor',ambil.peran_lapor,'dilaporkan_pada',ambil.dilaporkan_pada,
    'di_luar_jadwal',ambil.di_luar_jadwal,'checkpoint_id',ambil.checkpoint_id,
    'foto_serah',ambil.foto_serah,'lintang_serah',ambil.lintang_serah,'bujur_serah',ambil.bujur_serah,
    'alasan_lokasi_serah',ambil.alasan_lokasi_serah,'keterangan_serah',ambil.keterangan_serah,
    'diserahkan_oleh',ambil.diserahkan_oleh,'peran_serah',ambil.peran_serah,
    'diserahkan_pada',ambil.diserahkan_pada,'alasan_belum_serah',ambil.alasan_belum_serah,
    'tanpa_bukti_serah',ambil.tanpa_bukti_serah,'versi_alur',ambil.versi_alur)
$$;

-- Barang yang sudah dibawa tidak boleh berubah menjadi Dikecualikan atau Perlu atur ulang.
create or replace function hrd.status_ambil_dengan_rute(ambil hrd.ambil_barang, status_faktur text, kini timestamptz,
  asal_tunda date, ada_rute boolean, jenis_rute text)
returns text language sql stable as $$
  select case
    when status_faktur='Void' then 'Dibatalkan'
    when ambil.koreksi is not null then ambil.koreksi
    when ambil.status='Dibatalkan' then ambil.status
    when ambil.status in ('Dalam perjalanan','Diserahkan') then ambil.status
    when asal_tunda is not null then 'Tertunda'
    when ambil.po_id is not null and ambil.status='Menunggu' and ambil.tanggal<wib.hari_ini then 'Terlewat'
    when ambil.perlu_atur_ulang then 'Perlu atur ulang'
    when ambil.po_id is not null and ambil.status='Menunggu' and not ada_rute then 'Perlu atur ulang'
    when ambil.po_id is null and jenis_rute in ('Tidak jalan','Diganti') then 'Dikecualikan'
    when ambil.status='Menunggu' and ambil.tanggal<wib.hari_ini then 'Tidak terambil'
    when ambil.po_id is null and ambil.status='Menunggu konfirmasi'
      and ambil.dilaporkan_pada<=kini-interval '72 hours' then 'Dikecualikan'
    else ambil.status end
  from (select (kini at time zone 'Asia/Jakarta')::date hari_ini) wib
$$;

create or replace function hrd.status_ambil(ambil hrd.ambil_barang, status_faktur text, sekarang timestamptz)
returns text language sql stable set search_path='' as $$
  select case
    when status_faktur='Void' then 'Dibatalkan'
    when ambil.koreksi is not null then ambil.koreksi
    when ambil.status='Dibatalkan' then ambil.status
    when ambil.status in ('Dalam perjalanan','Diserahkan') then ambil.status
    else (select hrd.status_ambil_dengan_rute(ambil,status_faktur,sekarang,
      case when hrd.laporan_po_lewat_72_jam(ambil,sekarang) then coalesce(ambil.asal_tunda,ambil.tanggal)
        else hrd.asal_tunda_ambil(ambil,(sekarang at time zone 'Asia/Jakarta')::date,cardinality(r.outlet)>0) end,
      cardinality(r.outlet)>0,r.pengecualian)
      from hrd.rute_logistik(ambil.tanggal) r)
  end
$$;

create or replace function public.ck_simpan_faktur(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare hasil jsonb; id_faktur uuid;
begin
  if data ? 'pengambilan' then raise exception 'Atur pengambilan di Purchase Order.'; end if;
  hasil:=ck.simpan_faktur_pembelian(data);
  id_faktur:=(hasil->>'id')::uuid;
  if exists(select from hrd.ambil_barang a join ck.faktur f on f.id=a.faktur_id
    where a.faktur_id=id_faktur and f.status='Diterima') then
    perform pg_advisory_xact_lock(hashtext('hrd.rute_logistik'));
    update hrd.ambil_barang a set perlu_atur_ulang=true
    where a.faktur_id=id_faktur
      and coalesce(a.koreksi,a.status) not in ('Dalam perjalanan','Diserahkan')
      and (a.tanggal<(statement_timestamp() at time zone 'Asia/Jakarta')::date or
        not exists(select from hrd.rute_logistik(a.tanggal) r where cardinality(r.outlet)>0));
  end if;
  return hasil;
end $$;

create or replace function hrd.boleh_lapor_ambil(ambil hrd.ambil_barang, status_dokumen text,
  status_efektif text, tanggal_efektif date, lewat_72_jam boolean, sukses boolean)
returns boolean language sql immutable as $$
  select status_dokumen='Diterima' and case
    when sukses and ambil.po_id is not null then status_efektif not in ('Terambil','Dalam perjalanan','Diserahkan')
    when lewat_72_jam then tanggal_efektif is not null
    else ambil.status='Menunggu' and ambil.koreksi is null and not ambil.perlu_atur_ulang
      and status_efektif in ('Menunggu','Tidak terambil','Tertunda','Terlewat') and tanggal_efektif is not null
  end
$$;

create or replace function hrd.boleh_lapor_ambil(ambil hrd.ambil_barang, status_dokumen text, kini timestamptz, sukses boolean)
returns boolean language sql stable set search_path='' as $$
  select hrd.boleh_lapor_ambil(ambil,status_dokumen,hrd.status_ambil(ambil,status_dokumen,kini),
    hrd.tanggal_efektif_ambil(ambil,kini),hrd.laporan_po_lewat_72_jam(ambil,kini),sukses)
$$;

create or replace function hrd.riwayat_ambil_json(ambil_id uuid) returns jsonb
language sql stable security definer set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'pelaku',r.pelaku,'nama_pelaku',hrd.nama_akun(r.pelaku),'peran_pelaku',r.peran_pelaku,
    'waktu',r.waktu,'aksi',r.aksi,'keputusan',r.keputusan,
    'tanggal_lama',r.tanggal_lama,'tanggal_baru',r.tanggal_baru,'laporan_lama',r.laporan_lama) order by r.id),'[]'::jsonb)
  from hrd.ambil_barang_riwayat r where r.ambil_id=riwayat_ambil_json.ambil_id
$$;

create or replace function hrd.isian_ambil(a hrd.ambil_barang, d hrd.dokumen_ambil,
  tanggal date, tertunda_dari date, status_efektif text, status_sistem text,
  lewat_72_jam boolean, boleh_atur boolean)
returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object(
    'id',a.id,'faktur_id',a.faktur_id,'po_id',a.po_id,'nomor',d.nomor,'jenis','Supplier','tanggal',tanggal,
    'mode',coalesce(a.mode_jadwal,'manual'),'tertunda_dari',tertunda_dari,
    'versi_alur',case when a.versi_alur=2 or (a.status='Menunggu' and a.hasil is null and a.koreksi is null) then 2 else 1 end,
    'boleh_jadwal_ulang',coalesce(hrd.boleh_jadwal_ulang_ambil(a,d,status_efektif,boleh_atur),false),
    'tujuan',coalesce(a.outlet_id,'lain'),'antar_ke',coalesce(o.nama,a.alamat),'alamat',a.alamat,'catatan',a.catatan,
    'supplier',s.nama,'status',status_efektif,'status_sistem',status_sistem,
    'barang',case when d.dari_po then hrd.barang_ambil_po(d.id) else hrd.barang_ambil(d.id) end,
    'boleh_koreksi',d.status='Diterima' and not a.perlu_atur_ulang and status_efektif<>'Perlu atur ulang',
    'boleh_lapor',hrd.boleh_lapor_ambil(a,d.status,status_efektif,tanggal,lewat_72_jam,true),
    'boleh_lapor_gagal',hrd.boleh_lapor_ambil(a,d.status,status_efektif,tanggal,lewat_72_jam,false),
    'boleh_serah',d.status='Diterima' and status_efektif='Dalam perjalanan',
    'boleh_konfirmasi',d.status='Diterima' and status_efektif='Menunggu konfirmasi' and a.dilaporkan_oleh is distinct from auth.uid(),
    'hasil',a.hasil,'alasan',a.alasan,'keterangan',a.keterangan,
    'dilaporkan_oleh',a.dilaporkan_oleh,'nama_lapor',case when a.dilaporkan_oleh is not null then hrd.nama_akun(a.dilaporkan_oleh) end,
    'peran_lapor',a.peran_lapor,'dilaporkan_pada',a.dilaporkan_pada,
    'di_luar_jadwal',a.di_luar_jadwal,'foto',a.foto,'lintang',a.lintang,'bujur',a.bujur,
    'alasan_koreksi',a.alasan_koreksi,'alasan_lokasi',a.alasan_lokasi,
    'checkpoint_id',a.checkpoint_id,'foto_serah',a.foto_serah,
    'lintang_serah',a.lintang_serah,'bujur_serah',a.bujur_serah,
    'alasan_lokasi_serah',a.alasan_lokasi_serah,'keterangan_serah',a.keterangan_serah,
    'diserahkan_oleh',a.diserahkan_oleh,'nama_serah',case when a.diserahkan_oleh is not null then hrd.nama_akun(a.diserahkan_oleh) end,
    'peran_serah',a.peran_serah,'diserahkan_pada',a.diserahkan_pada,
    'alasan_belum_serah',a.alasan_belum_serah,'tanpa_bukti_serah',a.tanpa_bukti_serah,
    'perlu_dicek',a.alasan_lokasi is not null or a.alasan_lokasi_serah is not null,
    'riwayat',hrd.riwayat_ambil_json(a.id) || case when lewat_72_jam and a.dilaporkan_pada is not null then
      jsonb_build_array(jsonb_build_object(
        'pelaku',null,'nama_pelaku','Sistem','peran_pelaku',null,
        'waktu',a.dilaporkan_pada + interval '72 hours','aksi','Tutup percobaan','keputusan',null,
        'tanggal_lama',a.tanggal,'tanggal_baru',tanggal,
        'laporan_lama',jsonb_build_object('penutup','72 jam tanpa konfirmasi Purchasing',
          'hasil',a.hasil,'dilaporkan_pada',a.dilaporkan_pada)))
      else '[]'::jsonb end)
  from (values (1)) seed
  left join ck.supplier s on s.id=d.supplier_id left join hrd.outlet o on o.id=a.outlet_id
$$;

create or replace function hrd.isian_ambil_dokumen(a hrd.ambil_barang, d hrd.dokumen_ambil) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object('perlu_dicek',a.alasan_lokasi is not null or a.alasan_lokasi_serah is not null) ||
    case when hrd.boleh_baca_bukti_ambil(d.dibuat_oleh) then hrd.isian_ambil(a,d) ||
      case when d.dari_po then jsonb_build_object('percobaan',hrd.percobaan_ambil(a,d.status)) else '{}'::jsonb end
    else jsonb_build_object('id',a.id,'po_id',a.po_id,'faktur_id',a.faktur_id,
      'tanggal',hrd.tanggal_efektif_ambil(a,statement_timestamp()),
      'mode',coalesce(a.mode_jadwal,'manual'),
      'tertunda_dari',hrd.tertunda_dari_ambil(a,statement_timestamp()),
      'tujuan',coalesce(a.outlet_id,'lain'),'alamat',a.alamat,'catatan',a.catatan,
      'status',hrd.status_ambil(a,d.status,statement_timestamp())) end
$$;

-- Lapor bukti pertama: "Sudah diambil" -> "Dalam perjalanan" (versi_alur 2).
-- Terbuka untuk owner, manager, purchasing, logistik (1A).
-- GPS tidak terbaca boleh memakai alasan_lokasi untuk semua tugas termasuk Faktur lama (4A).
create or replace function public.hrd_lapor_ambil(data jsonb) returns text
language plpgsql security definer set search_path='' as $$
<<lapor>>
declare
  faktur uuid := (data->>'id')::uuid;
  dokumen hrd.dokumen_ambil;
  dari_po boolean := coalesce((data->>'dari_po')::boolean,false);
  ambil hrd.ambil_barang;
  sekarang timestamptz := statement_timestamp();
  tanggal_efektif date;
  beda_hari boolean;
  hasil text := data->>'hasil';
  alasan text := data->>'alasan';
  alasan_lokasi text := nullif(btrim(data->>'alasan_lokasi'),'');
  catatan text := btrim(coalesce(data->>'keterangan',''));
  foto text := case when nullif(data->>'foto_id','') is not null then auth.uid()::text||'/'||(data->>'foto_id')::uuid::text||'.jpg' end;
  lintang double precision := (data->>'lintang')::double precision;
  bujur double precision := (data->>'bujur')::double precision;
  peran public.peran := public.peran_saya();
  status_baru text;
begin
  perform hrd.periksa(array['owner','manager','purchasing','logistik']::public.peran[]);
  dokumen:=hrd.kunci_dokumen_ambil(faktur,dari_po);
  if dokumen.id is null or dokumen.status<>'Diterima' then raise exception 'Pengambilan belum tersedia.'; end if;
  perform pg_advisory_xact_lock(hashtext('hrd.rute_logistik'));
  select * into ambil from hrd.ambil_barang a where a.id=faktur for update;
  if not found or not hrd.boleh_lapor_ambil(ambil,dokumen.status,sekarang,hasil='Sudah diambil') then
    raise exception 'Pengambilan sudah berubah. Muat ulang daftar.';
  end if;
  tanggal_efektif:=hrd.tanggal_efektif_ambil(ambil,sekarang);
  beda_hari:=tanggal_efektif is distinct from (sekarang at time zone 'Asia/Jakarta')::date;
  if beda_hari and not coalesce((data->>'konfirmasi_tanggal')::boolean,false) then
    raise exception 'Konfirmasi pengambilan di luar tanggal yang dijadwalkan.';
  end if;
  if coalesce(hasil,'') not in ('Sudah diambil','Tidak bisa diambil') then raise exception 'Pilih hasil pengambilan.'; end if;
  if (lintang is null)<>(bujur is null) or lintang not between -90 and 90 or bujur not between -180 and 180 then
    raise exception 'Koordinat GPS belum valid.';
  end if;
  if foto is not null and not exists(select from storage.objects o where o.bucket_id='hrd-logistik' and o.name=foto) then
    raise exception 'Foto bukti belum diunggah.';
  end if;
  if foto is not null and (foto=ambil.foto or foto=ambil.foto_serah or exists(
    select from hrd.ambil_barang_riwayat r where r.laporan_lama->>'foto'=foto or r.laporan_lama->>'foto_serah'=foto)) then
    raise exception 'Foto bukti sudah dipakai pada laporan sebelumnya.';
  end if;
  if hasil='Sudah diambil' and foto is null then
    raise exception 'Tambahkan foto bukti.';
  end if;
  if lintang is null and alasan_lokasi is null then
    raise exception 'Isi alasan saat GPS tidak terbaca.';
  end if;
  if hasil='Tidak bisa diambil' and coalesce(alasan,'') not in ('Supplier tutup','Barang belum siap','Lainnya') then
    raise exception 'Pilih alasan pengambilan gagal.';
  end if;
  if greatest(char_length(catatan),coalesce(char_length(alasan_lokasi),0))>500 then
    raise exception 'Keterangan maksimal 500 karakter.';
  end if;
  status_baru:=case when hasil='Sudah diambil' then 'Dalam perjalanan' else 'Menunggu konfirmasi' end;
  if dari_po and (ambil.dilaporkan_pada is not null or ambil.koreksi is not null) then
    perform hrd.arsipkan_percobaan_ambil(ambil,sekarang,auth.uid(),
      hrd.status_ambil(ambil,dokumen.status,sekarang),'Pengambilan berikutnya tercatat');
  end if;
  update hrd.ambil_barang a set tanggal=coalesce(tanggal_efektif,ambil.tanggal),
    status=status_baru,versi_alur=2,perlu_atur_ulang=false,
    keputusan=null,diputuskan_pada=null,koreksi=null,dikoreksi_oleh=null,dikoreksi_pada=null,alasan_koreksi=null,
    asal_tunda=coalesce(ambil.asal_tunda,hrd.tertunda_dari_ambil(ambil,sekarang)),
    hasil=lapor.hasil,alasan=case when lapor.hasil='Tidak bisa diambil' then lapor.alasan end,
    keterangan=lapor.catatan,dilaporkan_oleh=auth.uid(),peran_lapor=lapor.peran,dilaporkan_pada=sekarang,
    di_luar_jadwal=beda_hari,alasan_lokasi=case when lapor.lintang is null then lapor.alasan_lokasi end,
    foto=lapor.foto,lintang=lapor.lintang,bujur=lapor.bujur,
    checkpoint_id=null,foto_serah=null,lintang_serah=null,bujur_serah=null,alasan_lokasi_serah=null,
    keterangan_serah=null,diserahkan_oleh=null,peran_serah=null,diserahkan_pada=null,
    alasan_belum_serah=null,tanpa_bukti_serah=false
  where a.id=faktur;
  if status_baru='Menunggu konfirmasi' then
    perform hrd.buat_pemberitahuan('Tidak bisa diambil',
      case when dari_po then 'Konfirmasi laporan pengambilan pada Purchase Order.' else 'Konfirmasi laporan pengambilan pada Faktur.' end,
      '/central-kitchen/'||case when dari_po then 'purchase-order' else 'faktur-pembelian' end||'/?id='||faktur::text,
      akun=>dokumen.dibuat_oleh);
  end if;
  return status_baru;
end $$;

-- Bukti kedua manual (untuk tujuan CK, alamat lain, atau barang yang belum ikut diserahkan saat Checkpoint tiba).
create or replace function public.hrd_serah_ambil(data jsonb) returns text
language plpgsql security definer set search_path='' as $$
<<serah>>
declare
  faktur uuid := (data->>'id')::uuid;
  dokumen hrd.dokumen_ambil;
  dari_po boolean := coalesce((data->>'dari_po')::boolean,false);
  ambil hrd.ambil_barang;
  sekarang timestamptz := statement_timestamp();
  alasan_lokasi text := nullif(btrim(data->>'alasan_lokasi'),'');
  catatan text := btrim(coalesce(data->>'keterangan',''));
  foto text := case when nullif(data->>'foto_id','') is not null then auth.uid()::text||'/'||(data->>'foto_id')::uuid::text||'.jpg' end;
  lintang double precision := (data->>'lintang')::double precision;
  bujur double precision := (data->>'bujur')::double precision;
  peran public.peran := public.peran_saya();
begin
  perform hrd.periksa(array['owner','manager','purchasing','logistik']::public.peran[]);
  dokumen:=hrd.kunci_dokumen_ambil(faktur,dari_po);
  if dokumen.id is null or dokumen.status<>'Diterima' then raise exception 'Pengambilan belum tersedia.'; end if;
  select * into ambil from hrd.ambil_barang a where a.id=faktur for update;
  if not found or hrd.status_ambil(ambil,dokumen.status,sekarang)<>'Dalam perjalanan' then
    raise exception 'Pengambilan sudah berubah. Muat ulang daftar.';
  end if;
  if serah.foto is null then raise exception 'Tambahkan foto bukti serah.'; end if;
  if (serah.lintang is null)<>(serah.bujur is null) or serah.lintang not between -90 and 90 or serah.bujur not between -180 and 180 then
    raise exception 'Koordinat GPS belum valid.';
  end if;
  if serah.lintang is null and serah.alasan_lokasi is null then
    raise exception 'Isi alasan saat GPS tidak terbaca.';
  end if;
  if not exists(select from storage.objects o where o.bucket_id='hrd-logistik' and o.name=serah.foto) then
    raise exception 'Foto bukti serah belum diunggah.';
  end if;
  if serah.foto=ambil.foto or serah.foto=ambil.foto_serah or exists(
    select from hrd.ambil_barang_riwayat r where r.laporan_lama->>'foto'=serah.foto or r.laporan_lama->>'foto_serah'=serah.foto) then
    raise exception 'Foto bukti sudah dipakai pada laporan sebelumnya.';
  end if;
  if greatest(char_length(serah.catatan),coalesce(char_length(serah.alasan_lokasi),0))>500 then
    raise exception 'Keterangan maksimal 500 karakter.';
  end if;
  update hrd.ambil_barang a set
    status='Diserahkan',
    koreksi=null,dikoreksi_oleh=null,dikoreksi_pada=null,alasan_koreksi=null,
    checkpoint_id=null,
    foto_serah=serah.foto,lintang_serah=serah.lintang,bujur_serah=serah.bujur,
    alasan_lokasi_serah=case when serah.lintang is null then serah.alasan_lokasi end,
    keterangan_serah=serah.catatan,
    diserahkan_oleh=auth.uid(),peran_serah=serah.peran,diserahkan_pada=sekarang,
    alasan_belum_serah=null,tanpa_bukti_serah=false
  where a.id=faktur;
  return 'Diserahkan';
end $$;

-- Konfirmasi "Tidak bisa diambil": lintas pembuat untuk Purchasing, Manager, dan Owner (1A).
-- Hanya akun pelapor sendiri yang dilarang mengonfirmasi laporannya (2B).
create or replace function public.hrd_konfirmasi_ambil(data jsonb) returns text
language plpgsql security definer set search_path='' as $$
declare
  faktur uuid := (data->>'id')::uuid;
  pilihan text := data->>'keputusan';
  dokumen hrd.dokumen_ambil;
  dari_po boolean := coalesce((data->>'dari_po')::boolean,false);
  ambil hrd.ambil_barang;
  status_baru text;
  laporan_lama jsonb;
  dijadwalkan_ulang boolean := false;
  peran public.peran := public.peran_saya();
  kini timestamptz := statement_timestamp();
begin
  perform hrd.periksa(array['owner','manager','purchasing']::public.peran[]);
  dokumen:=hrd.kunci_dokumen_ambil(faktur,dari_po);
  if dokumen.id is null then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
  if coalesce(pilihan,'') not in ('Terima','Tolak') then raise exception 'Pilih Terima atau Tolak.'; end if;
  perform pg_advisory_xact_lock(hashtext('hrd.rute_logistik'));
  select * into ambil from hrd.ambil_barang a where a.id=faktur for update;
  if not found or dokumen.status<>'Diterima'
    or hrd.status_ambil(ambil,dokumen.status,kini)<>'Menunggu konfirmasi' then
    raise exception 'Laporan sudah tidak menunggu konfirmasi.';
  end if;
  if ambil.dilaporkan_oleh = auth.uid() then
    raise exception 'Akun pelapor tidak dapat mengonfirmasi laporannya sendiri.';
  end if;
  if (ambil.mode_jadwal='otomatis' or data ? 'dilaporkan_pada') and
    nullif(data->>'dilaporkan_pada','')::timestamptz is distinct from ambil.dilaporkan_pada then
    raise exception 'Laporan pengambilan sudah berubah. Muat ulang rincian.';
  end if;
  if pilihan='Tolak' then dijadwalkan_ulang:=hrd.geser_setelah_laporan_ditolak(ambil,kini); end if;
  if dijadwalkan_ulang then
    status_baru:='Tertunda';
    laporan_lama:=hrd.salin_percobaan_ambil(ambil);
  else
    status_baru:=case when pilihan='Terima' then 'Dikecualikan' else 'Tidak terambil' end;
    update hrd.ambil_barang set keputusan=pilihan,diputuskan_pada=kini,status=status_baru where id=ambil.id;
  end if;
  insert into hrd.ambil_barang_riwayat(ambil_id,pelaku,waktu,aksi,keputusan,laporan_lama,peran_pelaku)
    values(ambil.id,auth.uid(),kini,'Konfirmasi',pilihan,laporan_lama,peran);
  return status_baru;
end $$;

-- Koreksi status (Owner & Manager) dengan kunci baris for update, riwayat Koreksi, dan tanda tanpa_bukti_serah (3A).
create or replace function public.hrd_koreksi_ambil(data jsonb) returns text
language plpgsql security definer set search_path='' as $$
declare
  faktur uuid := (data->>'id')::uuid;
  dokumen hrd.dokumen_ambil;
  dari_po boolean := coalesce((data->>'dari_po')::boolean,false);
  ambil hrd.ambil_barang;
  status_baru text := data->>'koreksi';
  sebab text := btrim(coalesce(data->>'alasan',''));
  status_sebelum text;
  peran public.peran := public.peran_saya();
  sekarang timestamptz := statement_timestamp();
  versi_efektif smallint;
  kurang_bukti boolean := false;
begin
  perform hrd.periksa(array['owner','manager']::public.peran[]);
  if coalesce(status_baru,'') not in ('Dalam perjalanan','Diserahkan','Terambil','Tidak terambil','Dikecualikan','Dibatalkan')
    or char_length(sebab) not between 1 and 500 then raise exception 'Pilih status akhir dan isi alasan koreksi.'; end if;
  dokumen:=hrd.kunci_dokumen_ambil(faktur,dari_po);
  if dokumen.id is null or dokumen.status<>'Diterima' then raise exception 'Pengambilan belum tersedia.'; end if;
  select * into ambil from hrd.ambil_barang a where a.id=faktur for update;
  if not found or ambil.perlu_atur_ulang then raise exception 'Pengambilan belum tersedia.'; end if;
  status_sebelum:=hrd.status_ambil(ambil,dokumen.status,sekarang);
  if status_sebelum='Perlu atur ulang' then raise exception 'Pengambilan belum tersedia.'; end if;
  if data ? 'status_sebelum' and nullif(data->>'status_sebelum','') is distinct from status_sebelum then
    raise exception 'Pengambilan sudah berubah. Muat ulang daftar.';
  end if;
  versi_efektif:=case when ambil.versi_alur=2 or (ambil.status='Menunggu' and ambil.hasil is null and ambil.koreksi is null) then 2 else 1 end;
  if versi_efektif=2 and status_baru='Terambil' then
    raise exception 'Gunakan status Dalam perjalanan atau Diserahkan.';
  end if;
  kurang_bukti:=status_baru='Diserahkan' and ambil.foto_serah is null;
  update hrd.ambil_barang a set
    koreksi=status_baru,
    alasan_koreksi=sebab,
    dikoreksi_pada=sekarang,
    dikoreksi_oleh=auth.uid(),
    tanpa_bukti_serah=kurang_bukti,
    versi_alur=versi_efektif
  where a.id=faktur;
  insert into hrd.ambil_barang_riwayat(ambil_id,pelaku,waktu,aksi,laporan_lama,peran_pelaku)
  values(ambil.id,auth.uid(),sekarang,'Koreksi',
    hrd.salin_percobaan_ambil(ambil)||jsonb_build_object(
      'status_sebelum',status_sebelum,'status_akhir',status_baru,
      'koreksi',status_baru,'alasan_koreksi',sebab,
      'dikoreksi_oleh',auth.uid(),'dikoreksi_pada',sekarang,
      'tanpa_bukti_serah',kurang_bukti),
    peran);
  return status_baru;
end $$;

-- Reset kolom serah saat jadwal ulang. Akses tetap owner atau purchasing pembuat (1A).
create or replace function public.hrd_jadwalkan_ulang_ambil(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
<<ulang>>
declare
  faktur uuid := (data->>'id')::uuid;
  dokumen hrd.dokumen_ambil;
  dari_po boolean := coalesce((data->>'dari_po')::boolean,false);
  tanggal_baru date;
  mode_jadwal text := coalesce(data->>'mode','manual');
  laporan_lama jsonb;
  ambil hrd.ambil_barang;
  kini timestamptz := statement_timestamp();
begin
  perform hrd.periksa(array['owner','purchasing']::public.peran[]);
  dokumen:=hrd.kunci_dokumen_ambil(faktur,dari_po);
  if dokumen.id is null or dokumen.status<>'Diterima'
    or (public.peran_saya()<>'owner' and dokumen.dibuat_oleh<>auth.uid()) then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  perform pg_advisory_xact_lock(hashtext('hrd.rute_logistik'));
  select * into ambil from hrd.ambil_barang a where a.id=faktur for update;
  if not found or not coalesce(hrd.boleh_jadwal_ulang_ambil(ambil,dokumen,kini),false) then
    raise exception 'Pengambilan sudah tidak perlu diatur ulang.';
  end if;
  if mode_jadwal='otomatis' and (not dari_po or ambil.status='Tidak terambil' or ambil.koreksi is not null) then
    raise exception 'Pilih tanggal baru untuk pengambilan ini.';
  end if;
  tanggal_baru:=hrd.tanggal_rencana_ambil(mode_jadwal,case when mode_jadwal<>'otomatis' then nullif(data->>'tanggal','')::date end);
  if ambil.status='Tidak terambil' or ambil.koreksi is not null then
    laporan_lama:=hrd.salin_percobaan_ambil(ambil)||jsonb_build_object(
      'keputusan',ambil.keputusan,'diputuskan_pada',ambil.diputuskan_pada,
      'koreksi',ambil.koreksi,'alasan_koreksi',ambil.alasan_koreksi,
      'dikoreksi_pada',ambil.dikoreksi_pada,'dikoreksi_oleh',ambil.dikoreksi_oleh);
  end if;
  update hrd.ambil_barang set tanggal=tanggal_baru,perlu_atur_ulang=false,asal_tunda=null,
    koreksi=null,alasan_koreksi=null,dikoreksi_pada=null,dikoreksi_oleh=null,
    mode_jadwal=case when dari_po then ulang.mode_jadwal end,
    status='Menunggu',hasil=null,alasan=null,keterangan=null,foto=null,lintang=null,bujur=null,alasan_lokasi=null,
    dilaporkan_oleh=null,peran_lapor=null,dilaporkan_pada=null,keputusan=null,diputuskan_pada=null,di_luar_jadwal=false,
    checkpoint_id=null,foto_serah=null,lintang_serah=null,bujur_serah=null,alasan_lokasi_serah=null,
    keterangan_serah=null,diserahkan_oleh=null,peran_serah=null,diserahkan_pada=null,
    alasan_belum_serah=null,tanpa_bukti_serah=false
  where id=ambil.id;
  insert into hrd.ambil_barang_riwayat(ambil_id,pelaku,waktu,aksi,tanggal_lama,tanggal_baru,laporan_lama)
    values(ambil.id,auth.uid(),kini,'Atur ulang',ambil.tanggal,tanggal_baru,laporan_lama);
end $$;

-- Daftar Pengantaran barang terbuka untuk owner, manager, purchasing, logistik (1A).
-- CTE materialized dipertahankan agar rute dihitung sekali per tanggal.
create or replace function public.hrd_daftar_ambil(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  kini timestamptz := statement_timestamp();
  hari_ini date := (kini at time zone 'Asia/Jakarta')::date;
  peran public.peran := public.peran_saya();
begin
  perform hrd.periksa(array['owner','manager','purchasing','logistik']::public.peran[]);
  return (
    with tugas as materialized (
      select a,d,a.tanggal
      from hrd.ambil_barang a join hrd.dokumen_ambil d on d.id=a.id and d.dari_po=(a.po_id is not null)
      where d.status<>'Draf'
    ), kalender as materialized (
      select t.tanggal,cardinality(r.outlet)>0 ada_rute,r.pengecualian
      from (select distinct tanggal from tugas) t
      cross join lateral hrd.rute_logistik(t.tanggal) r
    ), asal as materialized (
      select t.*,k.ada_rute,k.pengecualian,
        hrd.asal_tunda_ambil(t.a,hari_ini,k.ada_rute) asal_tanpa_laporan,
        hrd.laporan_po_lewat_72_jam(t.a,kini) lewat_72_jam,
        jsonb_populate_record(t.a,'{"koreksi":null}') tanpa_koreksi
      from tugas t join kalender k using(tanggal)
    ), rute_lanjutan as materialized (
      select t.mulai,hrd.rute_ambil_berikutnya(t.mulai) tanggal
      from (select distinct greatest(tanggal,hari_ini) mulai from asal where asal_tanpa_laporan is not null) t
    ), tanggal_72_jam as materialized (
      select hrd.tanggal_otomatis_ambil(kini) tanggal
    ), jadwal as materialized (
      select t.*,case when t.lewat_72_jam then coalesce((t.a).asal_tunda,t.tanggal) else t.asal_tanpa_laporan end tertunda,
        case when t.lewat_72_jam then (select tanggal from tanggal_72_jam)
          when t.asal_tanpa_laporan is not null then r.tanggal else t.tanggal end tanggal_efektif,
        case when hrd.laporan_po_lewat_72_jam(t.tanpa_koreksi,kini) then coalesce((t.a).asal_tunda,t.tanggal)
          else hrd.asal_tunda_ambil(t.tanpa_koreksi,hari_ini,t.ada_rute) end tertunda_sistem
      from asal t left join rute_lanjutan r on r.mulai=greatest(t.tanggal,hari_ini)
    ), isi as (
      select j.tanggal_efektif,(j.d).nomor,
        hrd.isian_ambil(j.a,j.d,j.tanggal_efektif,j.tertunda,
          hrd.status_ambil_dengan_rute(j.a,(j.d).status,kini,j.tertunda,j.ada_rute,j.pengecualian),
          hrd.status_ambil_dengan_rute(j.tanpa_koreksi,(j.d).status,kini,j.tertunda_sistem,j.ada_rute,j.pengecualian),
          j.lewat_72_jam,peran='owner') item
      from jadwal j
    )
    select jsonb_build_object('hari_ini',hari_ini,
      'peran',peran,'akun_id',auth.uid(),
      'koreksi',peran in ('owner','manager'),
      'lapor',peran in ('owner','manager','purchasing','logistik'),
      'konfirmasi',peran in ('owner','manager','purchasing'),
      'daftar',coalesce(jsonb_agg(item order by (to_jsonb(tanggal_efektif)#>>'{}') desc nulls last,nomor),'[]'))
    from isi
  );
end $$;

-- Kecualikan riwayat aksi Koreksi agar tidak terbaca sebagai percobaan pengambilan palsu.
create or replace function hrd.percobaan_ambil(ambil hrd.ambil_barang, status_dokumen text) returns jsonb
language sql stable set search_path='' as $$
  with percobaan as (
    select r.id,(coalesce(waktu.lapor,waktu.koreksi) at time zone 'Asia/Jakarta')::date tanggal,
      coalesce(waktu.lapor,waktu.koreksi) waktu,coalesce(r.laporan_lama->>'hasil','Koreksi') hasil,
      coalesce(r.laporan_lama->>'status_akhir','Tidak terambil') status,
      coalesce(r.peran_pelaku,d.peran_pelaku) peran_penolak,r.laporan_lama->>'penutup' penutup,
      coalesce(r.keputusan='Tolak' or r.laporan_lama->>'keputusan'='Tolak',false) ditolak
    from hrd.ambil_barang_riwayat r
    cross join lateral (select (r.laporan_lama->>'dilaporkan_pada')::timestamptz lapor,
      (r.laporan_lama->>'dikoreksi_pada')::timestamptz koreksi) waktu
    left join lateral (
      select k.peran_pelaku from hrd.ambil_barang_riwayat k
      where k.ambil_id=r.ambil_id and k.aksi='Konfirmasi' and k.keputusan='Tolak'
        and k.waktu=(r.laporan_lama->>'diputuskan_pada')::timestamptz
      order by k.id desc limit 1
    ) d on r.aksi in ('Atur ulang','Tutup percobaan')
    where r.ambil_id=ambil.id and r.aksi<>'Koreksi' and (waktu.lapor is not null or waktu.koreksi is not null)
    union all
    select null,(ambil.dilaporkan_pada at time zone 'Asia/Jakarta')::date,ambil.dilaporkan_pada,ambil.hasil,hrd.status_ambil(ambil,status_dokumen,statement_timestamp()),
      d.peran_pelaku,case when hrd.laporan_po_lewat_72_jam(ambil,statement_timestamp())
        then '72 jam tanpa konfirmasi Purchasing' end,coalesce(ambil.keputusan='Tolak',false)
    from (select 1) q
    left join lateral (
      select r.peran_pelaku from hrd.ambil_barang_riwayat r
      where r.ambil_id=ambil.id and r.aksi='Konfirmasi' and r.keputusan='Tolak' and r.waktu=ambil.diputuskan_pada
      order by r.id desc limit 1
    ) d on true
    where ambil.hasil is not null and ambil.dilaporkan_pada is not null
  )
  select coalesce(jsonb_agg(to_jsonb(p) order by p.id desc nulls first),'[]') from percobaan p
$$;

create or replace function public.hrd_percobaan_ambil(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform hrd.periksa(array['owner','manager','purchasing','logistik']::public.peran[]);
  return coalesce((
    select hrd.percobaan_ambil(a,d.status)
    from hrd.ambil_barang a join hrd.dokumen_ambil d on d.id=a.po_id and d.dari_po
    where a.po_id=(data->>'id')::uuid and d.status<>'Draf'
      and (public.peran_saya()<>'purchasing' or d.dibuat_oleh=auth.uid())
  ),'[]');
end $$;

-- Checkpoint hari ini menyertakan daftar dokumen Dalam perjalanan per outlet tujuan (tanpa harga).
create or replace function public.hrd_checkpoint_hari(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  kini timestamptz := statement_timestamp();
  wib date := (kini at time zone 'Asia/Jakarta')::date;
begin
  perform hrd.periksa(array['owner','manager','logistik']::public.peran[]);
  return jsonb_build_object('sekarang',kini,'tanggal',wib,'boleh_catat',public.peran_saya() in ('owner','logistik'),
    'jadwal_berikutnya',(
      select jsonb_build_object('tanggal',j.tanggal,'jumlah',cardinality(r.outlet)) from (
        select wib+d.hari as tanggal from generate_series(1,7*(1+(
          select count(*)::int from hrd.rute_pengecualian e where e.tanggal>wib and e.jenis in ('Tidak jalan','Diganti')
        ))) d(hari) union select e.tanggal from hrd.rute_pengecualian e where e.tanggal>wib and e.jenis='Tambah rute'
      ) j cross join lateral hrd.rute_logistik(j.tanggal) r
      where cardinality(r.outlet)>0 order by j.tanggal limit 1
    ),
    'alasan_jadwal',(select nullif(e.keterangan,'') from hrd.rute_pengecualian e where e.tanggal=wib),
    'rute',(select to_jsonb(r)-'berangkat' from hrd.rute_logistik(wib) r),
    'lokasi',(select coalesce(jsonb_agg(jsonb_build_object('id',o.id,'nama',o.nama,'lintang',t.lintang,
      'bujur',t.bujur,'radius_meter',t.radius_meter) order by o.id),'[]')
      from hrd.titik_logistik t join hrd.outlet o on o.id=t.outlet_id where o.aktif and o.id<>'00'),
    'catatan',(select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'jenis',c.jenis,'outlet_id',c.outlet_id,
      'waktu',c.waktu,'urutan',c.urutan,'batas',c.batas,'status',hrd.status_checkpoint(c),
      'status_waktu',c.status_waktu) order by c.waktu,c.id),'[]')
      from hrd.log_checkpoint c where c.tanggal=wib and c.jenis='Tiba'),
    'dokumen_jalan',(select coalesce(jsonb_agg(jsonb_build_object(
      'id',a.id,'po_id',a.po_id,'faktur_id',a.faktur_id,'nomor',d.nomor,
      'outlet_id',a.outlet_id,'supplier',s.nama,'tanggal',a.tanggal,
      'status',hrd.status_ambil(a,d.status,kini),
      'alasan_belum_serah',a.alasan_belum_serah,
      'barang',case when d.dari_po then hrd.barang_ambil_po(d.id) else hrd.barang_ambil(d.id) end) order by d.nomor),'[]')
      from hrd.ambil_barang a
      join hrd.dokumen_ambil d on d.id=a.id and d.dari_po=(a.po_id is not null)
      left join ck.supplier s on s.id=d.supplier_id
      where a.outlet_id is not null and d.status='Diterima'
        and coalesce(a.koreksi,a.status)='Dalam perjalanan'
        and hrd.status_ambil(a,d.status,kini)='Dalam perjalanan'));
end $$;

-- Catat Checkpoint tiba dengan opsi menyerahkan dokumen Dalam perjalanan ke outlet tersebut.
-- Bila satu dokumen batal atau sudah berubah, dokumen itu ditolak sebagian dan catatan tiba tetap tersimpan.
create or replace function public.hrd_catat_checkpoint(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
<<catat>>
declare
  id_baru uuid := (data->>'id')::uuid;
  jenis_baru text := data->>'jenis';
  outlet_baru text := data->>'outlet_id';
  sekarang timestamptz := statement_timestamp();
  jam_hp timestamptz := (data->>'jam_hp')::timestamptz;
  jam_hp_awal timestamptz := jam_hp;
  offline boolean := coalesce((data->>'offline')::boolean,jam_hp is not null);
  rekam_penolakan boolean := not offline and coalesce(data->>'rekam_penolakan','')='true';
  ulang_online boolean := rekam_penolakan and nullif(data->>'jam_hp_kirim_ulang','') is not null;
  perlu_perkiraan boolean;
  bukti jsonb;
  pertama hrd.checkpoint_penolakan;
  jam_server timestamptz := sekarang;
  waktu timestamptz;
  tanggal date;
  pukul time;
  lintang double precision := (data->>'lintang')::double precision;
  bujur double precision := (data->>'bujur')::double precision;
  akurasi double precision := (data->>'akurasi')::double precision;
  jarak double precision;
  alasan text := btrim(coalesce(data->>'alasan_lokasi',''));
  sebab text := btrim(coalesce(data->>'penyebab_telat',''));
  catatan text := btrim(coalesce(data->>'keterangan',''));
  arah record;
  titik hrd.titik_logistik;
  simpan hrd.log_checkpoint;
  foto_baru text := auth.uid()::text||'/'||id_baru::text||'.jpg';
  urut int;
  batas time;
  dinilai text := 'Di luar jadwal';
  peran public.peran := public.peran_saya();
  item jsonb;
  id_dok uuid;
  adalah_po boolean;
  diserahkan boolean;
  alasan_belum text;
  ambil_dok hrd.ambil_barang;
  dokumen_item hrd.dokumen_ambil;
  dokumen_ditolak jsonb := '[]'::jsonb;
begin
  perform hrd.periksa(array['owner','logistik']::public.peran[]);
  perform pg_advisory_xact_lock(hashtextextended(id_baru::text, 42));
  select * into simpan from hrd.log_checkpoint c where c.id=id_baru;
  if found then
    if simpan.pelaku<>auth.uid() then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
    if simpan.jenis='Tiba' and jsonb_typeof(data->'dokumen')='array' then
      select coalesce(jsonb_agg(jsonb_build_object(
        'id',u.id_dok,
        'nomor',d.nomor,
        'alasan',case when a.id is null then 'Dokumen tidak ditemukan.'
          else 'Dokumen sudah berubah atau dibatalkan.' end
      ) order by u.id_dok),'[]'::jsonb)
      into dokumen_ditolak
      from (
        select distinct on ((e->>'id')::uuid) (e->>'id')::uuid as id_dok,
          coalesce((e->>'diserahkan')::boolean,false) as diserahkan
        from jsonb_array_elements(data->'dokumen') e
        where nullif(e->>'id','') is not null
        order by (e->>'id')::uuid
      ) u
      left join hrd.ambil_barang a on a.id=u.id_dok
      left join hrd.dokumen_ambil d on d.id=a.id and d.dari_po=(a.po_id is not null)
      where u.diserahkan and (a.id is null or a.checkpoint_id is distinct from simpan.id);
    end if;
    return to_jsonb(simpan)||jsonb_build_object('status',hrd.status_checkpoint(simpan),'dokumen_ditolak',dokumen_ditolak);
  end if;
  if id_baru is null or jenis_baru is null or jenis_baru not in ('Berangkat','Tiba')
    or (jenis_baru='Berangkat' and outlet_baru is distinct from '00') or (jenis_baru='Tiba' and outlet_baru='00') then
    raise exception 'Jenis dan tujuan CheckPoint belum valid.';
  end if;
  bukti:=jsonb_build_array(jenis_baru,outlet_baru,lintang,bujur,akurasi);
  if rekam_penolakan then
    select * into pertama from hrd.checkpoint_penolakan p where p.id=id_baru
      and p.pelaku=auth.uid() and p.bukti=catat.bukti;
    if found then
      jam_hp_awal:=pertama.jam_hp_awal;
      if sekarang between pertama.jam and pertama.jam+interval '5 minutes' then
        jam_server:=pertama.jam;
        jam_hp:=pertama.jam_hp;
      end if;
    end if;
  end if;
  if ulang_online and jam_server=sekarang then
    jam_hp:=(data->>'jam_hp_kirim_ulang')::timestamptz;
  end if;
  if jenis_baru='Berangkat' and not (offline and coalesce(jam_hp < (
    select p.mulai from hrd.checkpoint_hanya_tiba p where p.tunggal),false)) then
    raise exception 'Checkpoint sekarang hanya menerima catatan tiba.';
  end if;
  if (offline and jam_hp is null) or exists (
    select from unnest(array[jam_hp_awal,jam_hp]) hp(jam)
    where not isfinite(jam) or jam not between sekarang-interval '72 hours' and sekarang+interval '72 hours'
  ) then
    raise exception 'Catatan offline melewati batas 3 hari atau jam HP tidak sesuai.';
  end if;
  perlu_perkiraan:=offline or abs(extract(epoch from sekarang-jam_hp))>300;
  waktu:=case when pertama.id is not null or ulang_online then jam_server
    when perlu_perkiraan then least(jam_hp,sekarang) else sekarang end;
  tanggal:=(waktu at time zone 'Asia/Jakarta')::date;
  pukul:=date_trunc('minute',waktu at time zone 'Asia/Jakarta')::time;
  select t.* into titik from hrd.titik_logistik t join hrd.outlet o on o.id=t.outlet_id where t.outlet_id=outlet_baru and o.aktif;
  if not found then raise exception 'Lokasi CheckPoint belum valid.'; end if;
  if (lintang is null)<>(bujur is null) or lintang not between -90 and 90 or bujur not between -180 and 180
    or (akurasi is not null and not (akurasi>=0 and akurasi<'Infinity'::double precision)) then
    raise exception 'Koordinat GPS belum valid.';
  end if;
  if lintang is not null then
    jarak:=12742000*asin(sqrt(least(1,power(sin(radians(lintang-titik.lintang)/2),2) +
      cos(radians(lintang))*cos(radians(titik.lintang))*power(sin(radians(bujur-titik.bujur)/2),2))));
  end if;
  if greatest(char_length(alasan),char_length(sebab),char_length(catatan))>500 then
    raise exception 'Keterangan maksimal 500 karakter.';
  end if;
  if not exists(select from storage.objects o where o.bucket_id='hrd-logistik' and o.name=foto_baru) then
    raise exception 'Foto CheckPoint belum diunggah.';
  end if;
  perform pg_advisory_xact_lock(hashtext('hrd.checkpoint:'||tanggal::text));
  select * into simpan from hrd.log_checkpoint c where c.tanggal=catat.tanggal
    and c.jenis=jenis_baru and c.outlet_id=outlet_baru;
  if found then
    if simpan.id=id_baru and simpan.pelaku=auth.uid() then
      if simpan.jenis='Tiba' and jsonb_typeof(data->'dokumen')='array' then
        select coalesce(jsonb_agg(jsonb_build_object(
          'id',u.id_dok,
          'nomor',d.nomor,
          'alasan',case when a.id is null then 'Dokumen tidak ditemukan.'
            else 'Dokumen sudah berubah atau dibatalkan.' end
        ) order by u.id_dok),'[]'::jsonb)
        into dokumen_ditolak
        from (
          select distinct on ((e->>'id')::uuid) (e->>'id')::uuid as id_dok,
            coalesce((e->>'diserahkan')::boolean,false) as diserahkan
          from jsonb_array_elements(data->'dokumen') e
          where nullif(e->>'id','') is not null
          order by (e->>'id')::uuid
        ) u
        left join hrd.ambil_barang a on a.id=u.id_dok
        left join hrd.dokumen_ambil d on d.id=a.id and d.dari_po=(a.po_id is not null)
        where u.diserahkan and (a.id is null or a.checkpoint_id is distinct from simpan.id);
      end if;
      return to_jsonb(simpan)||jsonb_build_object('status',hrd.status_checkpoint(simpan),'dokumen_ditolak',dokumen_ditolak);
    end if;
    raise exception 'CheckPoint untuk lokasi ini sudah tercatat hari itu.';
  end if;
  if (jarak is null or jarak>titik.radius_meter) and alasan='' then
    return hrd.tolak_checkpoint(id_baru,rekam_penolakan,foto_baru,bukti,sekarang,jam_hp,jam_hp_awal,
      'Isi alasan lokasi saat GPS bermasalah atau di luar radius.');
  end if;
  select * into arah from hrd.rute_logistik(tanggal);
  if jenis_baru='Berangkat' then batas:=arah.berangkat;
  elsif outlet_baru=any(arah.outlet) then
    select count(*)+1 into urut from hrd.log_checkpoint c where c.tanggal=catat.tanggal
      and c.jenis='Tiba' and c.urutan is not null;
    batas:=arah.tiba[array_position(arah.outlet,outlet_baru)];
  end if;
  if batas is not null then dinilai:=case when pukul<=batas then 'Tepat' else 'Telat' end; end if;
  if dinilai='Telat' and sebab='' then
    return hrd.tolak_checkpoint(id_baru,rekam_penolakan,foto_baru,bukti,sekarang,jam_hp,jam_hp_awal,
      'Pilih penyebab keterlambatan.');
  end if;
  insert into hrd.log_checkpoint(id,pelaku,tanggal,jenis,outlet_id,jam_server,jam_hp,offline,waktu,urutan,batas,batas_urutan,
    status_waktu,jadwal_dikecualikan,foto,lintang,bujur,akurasi,jarak_meter,radius_meter,alasan_lokasi,penyebab_telat,keterangan,batas_per_outlet)
  values(id_baru,auth.uid(),tanggal,jenis_baru,outlet_baru,jam_server,jam_hp,offline,waktu,urut,batas,arah.tiba,
    dinilai,coalesce(jenis_baru='Berangkat' and arah.pengecualian in ('Tidak jalan','Diganti'),false),foto_baru,lintang,bujur,akurasi,jarak,
    titik.radius_meter,alasan,sebab,catatan,jenis_baru='Tiba');
  delete from hrd.checkpoint_penolakan where id=id_baru and pelaku=auth.uid();

  if jenis_baru='Tiba' and jsonb_typeof(data->'dokumen')='array' then
    for item in
      select distinct on ((e->>'id')::uuid) e
      from jsonb_array_elements(data->'dokumen') e
      where nullif(e->>'id','') is not null
      order by (e->>'id')::uuid
    loop
      id_dok:=(item->>'id')::uuid;
      diserahkan:=coalesce((item->>'diserahkan')::boolean,false);
      alasan_belum:=nullif(btrim(coalesce(item->>'alasan','')),'');

      select (a.po_id is not null) into adalah_po from hrd.ambil_barang a where a.id=id_dok;
      if not found then
        dokumen_ditolak:=dokumen_ditolak||jsonb_build_array(jsonb_build_object(
          'id',id_dok,'nomor',null,'alasan','Dokumen tidak ditemukan.'));
        continue;
      end if;

      dokumen_item:=hrd.kunci_dokumen_ambil(id_dok,adalah_po);
      select a.* into ambil_dok from hrd.ambil_barang a where a.id=id_dok for update;
      if not found or dokumen_item.id is null or dokumen_item.status<>'Diterima'
        or ambil_dok.outlet_id is distinct from outlet_baru
        or hrd.status_ambil(ambil_dok,dokumen_item.status,sekarang)<>'Dalam perjalanan' then
        dokumen_ditolak:=dokumen_ditolak||jsonb_build_array(jsonb_build_object(
          'id',id_dok,'nomor',dokumen_item.nomor,'alasan','Dokumen sudah berubah atau dibatalkan.'));
        continue;
      end if;

      if diserahkan then
        update hrd.ambil_barang a set
          status='Diserahkan',
          koreksi=null,dikoreksi_oleh=null,dikoreksi_pada=null,alasan_koreksi=null,
          checkpoint_id=id_baru,
          foto_serah=foto_baru,
          lintang_serah=catat.lintang,
          bujur_serah=catat.bujur,
          alasan_lokasi_serah=nullif(catat.alasan,''),
          keterangan_serah=null,
          diserahkan_oleh=auth.uid(),
          peran_serah=peran,
          diserahkan_pada=catat.waktu,
          alasan_belum_serah=null,
          tanpa_bukti_serah=false
        where a.id=id_dok;
      else
        if alasan_belum is null then
          dokumen_ditolak:=dokumen_ditolak||jsonb_build_array(jsonb_build_object(
            'id',id_dok,'nomor',dokumen_item.nomor,'alasan','Isi alasan dokumen belum diserahkan.'));
          continue;
        end if;
        if char_length(alasan_belum)>500 then
          dokumen_ditolak:=dokumen_ditolak||jsonb_build_array(jsonb_build_object(
            'id',id_dok,'nomor',dokumen_item.nomor,'alasan','Alasan maksimal 500 karakter.'));
          continue;
        end if;
        update hrd.ambil_barang a set alasan_belum_serah=alasan_belum where a.id=id_dok;
      end if;
    end loop;
  end if;

  select * into strict simpan from hrd.log_checkpoint c where c.id=id_baru;
  return to_jsonb(simpan)||jsonb_build_object('status',hrd.status_checkpoint(simpan),'dokumen_ditolak',dokumen_ditolak);
end $$;

-- Rincian Checkpoint menyertakan pencatat, peran, lokasi (sesuai hak), dan dokumen yang diserahkan.
create or replace function public.hrd_detail_checkpoint(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare c hrd.log_checkpoint;
begin
  perform hrd.periksa(array['owner','manager','logistik']::public.peran[]);
  select * into c from hrd.log_checkpoint l where l.id=(data->>'id')::uuid and l.jenis='Tiba';
  if not found then raise exception 'Catatan tiba tidak ditemukan.'; end if;
  return jsonb_build_object(
    'waktu',c.waktu,'batas',c.batas,'status',hrd.status_checkpoint(c),'offline',c.offline,
    'pencatat',hrd.nama_akun(c.pelaku),'peran',hrd.peran_akun(c.pelaku),
    'dokumen',(select coalesce(jsonb_agg(jsonb_build_object(
      'id',a.id,'nomor',d.nomor,'po_id',a.po_id,'faktur_id',a.faktur_id,
      'supplier',s.nama,'status',hrd.status_ambil(a,d.status,statement_timestamp()),
      'diserahkan_pada',a.diserahkan_pada,'tanpa_bukti_serah',a.tanpa_bukti_serah) order by d.nomor),'[]'::jsonb)
      from hrd.ambil_barang a
      join hrd.dokumen_ambil d on d.id=a.id and d.dari_po=(a.po_id is not null)
      left join ck.supplier s on s.id=d.supplier_id
      where a.checkpoint_id=c.id))
    || case when public.peran_saya() in ('owner','manager') or c.pelaku=auth.uid() then
      jsonb_build_object('foto',c.foto,'alasan_lokasi',c.alasan_lokasi,'penyebab_telat',c.penyebab_telat,
        'keterangan',c.keterangan,'lintang',c.lintang,'bujur',c.bujur,
        'akurasi',c.akurasi,'jarak_meter',c.jarak_meter,'radius_meter',c.radius_meter)
      else '{}'::jsonb end;
end $$;

revoke all on function
  hrd.nama_akun(uuid),
  hrd.peran_akun(uuid),
  hrd.riwayat_ambil_json(uuid),
  public.hrd_serah_ambil(jsonb)
  from public,anon,authenticated;
grant execute on function public.hrd_serah_ambil(jsonb) to authenticated;
