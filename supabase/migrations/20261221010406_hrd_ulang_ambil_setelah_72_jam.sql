-- Aturan tenggat laporan PO berlaku untuk Manual dan Otomatis. Tanggal baru
-- dihitung saat dibaca; laporan dan buktinya tetap utuh hingga percobaan baru.
create function hrd.laporan_po_lewat_72_jam(ambil hrd.ambil_barang, kini timestamptz) returns boolean
language sql immutable set search_path='' as $$
  select ambil.po_id is not null and ambil.status='Menunggu konfirmasi' and ambil.hasil='Tidak bisa diambil'
    and ambil.keputusan is null and ambil.koreksi is null and ambil.dilaporkan_pada<=kini-interval '72 hours'
$$;

create function hrd.tertunda_dari_ambil(ambil hrd.ambil_barang, kini timestamptz) returns date
language sql stable set search_path='' as $$
  select case when hrd.laporan_po_lewat_72_jam(ambil,kini) then coalesce(ambil.asal_tunda,ambil.tanggal)
    else hrd.tertunda_dari_ambil(ambil,(kini at time zone 'Asia/Jakarta')::date) end
$$;

create function hrd.tanggal_efektif_ambil(ambil hrd.ambil_barang, kini timestamptz) returns date
language sql stable set search_path='' as $$
  select case when hrd.laporan_po_lewat_72_jam(ambil,kini) then hrd.tanggal_otomatis_ambil(kini)
    else hrd.tanggal_efektif_ambil(ambil,(kini at time zone 'Asia/Jakarta')::date) end
$$;

create or replace function hrd.status_ambil(ambil hrd.ambil_barang, status_faktur text, sekarang timestamptz)
returns text language sql stable set search_path='' as $$
  select case
    when status_faktur='Void' then 'Dibatalkan'
    when ambil.koreksi is not null then ambil.koreksi
    when ambil.status='Dibatalkan' then ambil.status
    when hrd.tertunda_dari_ambil(ambil,sekarang) is not null then 'Tertunda'
    when ambil.po_id is not null and ambil.status='Menunggu' and ambil.tanggal<wib.hari_ini then 'Terlewat'
    when ambil.perlu_atur_ulang then 'Perlu atur ulang'
    when ambil.po_id is not null and ambil.status='Menunggu' and not exists(
      select from hrd.rute_logistik(ambil.tanggal) r where cardinality(r.outlet)>0) then 'Perlu atur ulang'
    when ambil.po_id is null and exists(
      select from hrd.rute_pengecualian e where e.tanggal=ambil.tanggal and e.jenis in ('Tidak jalan','Diganti')) then 'Dikecualikan'
    when ambil.status='Menunggu' and ambil.tanggal<wib.hari_ini then 'Tidak terambil'
    when ambil.po_id is null and ambil.status='Menunggu konfirmasi'
      and ambil.dilaporkan_pada<=sekarang-interval '72 hours' then 'Dikecualikan'
    else ambil.status end
  from (select (sekarang at time zone 'Asia/Jakarta')::date hari_ini) wib
$$;

create or replace function hrd.boleh_lapor_ambil(ambil hrd.ambil_barang, status_dokumen text, kini timestamptz, sukses boolean)
returns boolean language sql stable set search_path='' as $$
  select status_dokumen='Diterima' and case
    when sukses and ambil.po_id is not null then hrd.status_ambil(ambil,status_dokumen,kini)<>'Terambil'
    when hrd.laporan_po_lewat_72_jam(ambil,kini) then hrd.tanggal_efektif_ambil(ambil,kini) is not null
    else ambil.status='Menunggu' and ambil.koreksi is null and not ambil.perlu_atur_ulang
      and hrd.status_ambil(ambil,status_dokumen,kini) in ('Menunggu','Tidak terambil','Tertunda','Terlewat')
      and hrd.tanggal_efektif_ambil(ambil,kini) is not null
  end
$$;

create or replace function hrd.arsipkan_percobaan_ambil(ambil hrd.ambil_barang, kini timestamptz, pelaku uuid, hasil_akhir text, penutup text)
returns void language sql set search_path='' as $$
  insert into hrd.ambil_barang_riwayat(ambil_id,pelaku,waktu,aksi,tanggal_lama,laporan_lama)
  values(ambil.id,pelaku,kini,'Tutup percobaan',ambil.tanggal,hrd.salin_percobaan_ambil(ambil)||jsonb_build_object(
    'keputusan',ambil.keputusan,'diputuskan_pada',ambil.diputuskan_pada,
    'koreksi',ambil.koreksi,'alasan_koreksi',ambil.alasan_koreksi,'dikoreksi_oleh',ambil.dikoreksi_oleh,
    'dikoreksi_pada',ambil.dikoreksi_pada,'status_akhir',hasil_akhir,'penutup',case when hrd.laporan_po_lewat_72_jam(ambil,kini)
      then '72 jam tanpa konfirmasi Purchasing' else penutup end))
$$;

create or replace function hrd.isian_ambil(a hrd.ambil_barang, d hrd.dokumen_ambil) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object(
    'id',a.id,'faktur_id',a.faktur_id,'po_id',a.po_id,'nomor',d.nomor,'tanggal',j.tanggal,
    'mode',coalesce(a.mode_jadwal,'manual'),'tertunda_dari',hrd.tertunda_dari_ambil(a,statement_timestamp()),
    'boleh_jadwal_ulang',coalesce(hrd.boleh_jadwal_ulang_ambil(a,d,statement_timestamp()),false),
    'tujuan',coalesce(a.outlet_id,'lain'),'antar_ke',coalesce(o.nama,a.alamat),'alamat',a.alamat,'catatan',a.catatan,
    'supplier',s.nama,'status',hrd.status_ambil(a,d.status,statement_timestamp()),
    'status_sistem',hrd.status_ambil(jsonb_populate_record(a,'{"koreksi":null}'),d.status,statement_timestamp()),
    'barang',case when d.dari_po then hrd.barang_ambil_po(d.id) else hrd.barang_ambil(d.id) end,
    'boleh_koreksi',d.status='Diterima' and not a.perlu_atur_ulang and hrd.status_ambil(a,d.status,statement_timestamp())<>'Perlu atur ulang',
    'boleh_lapor',hrd.boleh_lapor_ambil(a,d.status,statement_timestamp(),true),
    'boleh_lapor_gagal',hrd.boleh_lapor_ambil(a,d.status,statement_timestamp(),false),
    'hasil',a.hasil,'alasan',a.alasan,'keterangan',a.keterangan,'dilaporkan_pada',a.dilaporkan_pada,
    'di_luar_jadwal',a.di_luar_jadwal,'foto',a.foto,'lintang',a.lintang,'bujur',a.bujur,
    'alasan_koreksi',a.alasan_koreksi,'alasan_lokasi',a.alasan_lokasi)
  from (select hrd.tanggal_efektif_ambil(a,statement_timestamp()) tanggal) j
  left join ck.supplier s on s.id=d.supplier_id left join hrd.outlet o on o.id=a.outlet_id
$$;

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
  foto text := auth.uid()::text||'/'||(data->>'foto_id')::uuid::text||'.jpg';
  lintang double precision := (data->>'lintang')::double precision;
  bujur double precision := (data->>'bujur')::double precision;
  status_baru text;
begin
  perform hrd.periksa(array['owner','logistik']::public.peran[]);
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
  if foto is not null and (foto=ambil.foto or exists(
    select from hrd.ambil_barang_riwayat r where r.laporan_lama->>'foto'=foto)) then
    raise exception 'Foto bukti sudah dipakai pada laporan sebelumnya.';
  end if;
  if dari_po then
    if hasil='Sudah diambil' and foto is null then raise exception 'Tambahkan foto bukti.'; end if;
    if lintang is null and alasan_lokasi is null then raise exception 'Isi alasan saat GPS tidak terbaca.'; end if;
  elsif hasil='Sudah diambil' and (foto is null or lintang is null) then
    raise exception 'Tambahkan foto dan lokasi.';
  end if;
  if hasil='Tidak bisa diambil' and coalesce(alasan,'') not in ('Supplier tutup','Barang belum siap','Lainnya') then
    raise exception 'Pilih alasan pengambilan gagal.';
  end if;
  if not dari_po and foto is null and lintang is null then raise exception 'Tambahkan foto atau lokasi.'; end if;
  if greatest(char_length(catatan),case when dari_po then char_length(alasan_lokasi) end)>500 then raise exception 'Keterangan maksimal 500 karakter.'; end if;
  status_baru:=case when hasil='Sudah diambil' then 'Terambil' else 'Menunggu konfirmasi' end;
  if dari_po and (ambil.dilaporkan_pada is not null or ambil.koreksi is not null) then
    perform hrd.arsipkan_percobaan_ambil(ambil,sekarang,auth.uid(),
      hrd.status_ambil(ambil,dokumen.status,sekarang),'Pengambilan berikutnya tercatat');
  end if;
  update hrd.ambil_barang a set tanggal=coalesce(tanggal_efektif,ambil.tanggal),status=status_baru,perlu_atur_ulang=false,
    keputusan=null,diputuskan_pada=null,koreksi=null,dikoreksi_oleh=null,dikoreksi_pada=null,alasan_koreksi=null,
    asal_tunda=coalesce(ambil.asal_tunda,hrd.tertunda_dari_ambil(ambil,sekarang)), hasil=lapor.hasil, alasan=case when lapor.hasil='Tidak bisa diambil' then lapor.alasan end,
    keterangan=lapor.catatan,dilaporkan_oleh=auth.uid(),dilaporkan_pada=sekarang,
    di_luar_jadwal=beda_hari,alasan_lokasi=case when dari_po and lapor.lintang is null then lapor.alasan_lokasi end,
    foto=lapor.foto,lintang=lapor.lintang,bujur=lapor.bujur
  where a.id=faktur;
  if status_baru='Menunggu konfirmasi' then
    perform hrd.buat_pemberitahuan('Tidak bisa diambil',
      case when dari_po then 'Konfirmasi laporan pengambilan pada Purchase Order.' else 'Konfirmasi laporan pengambilan pada Faktur.' end,
      '/central-kitchen/'||case when dari_po then 'purchase-order' else 'faktur-pembelian' end||'/?id='||faktur::text,
      akun=>dokumen.dibuat_oleh);
  end if;
  return status_baru;
end $$;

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
    where r.ambil_id=ambil.id and (waktu.lapor is not null or waktu.koreksi is not null)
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

create or replace function hrd.isian_ambil_dokumen(a hrd.ambil_barang, d hrd.dokumen_ambil) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object('perlu_dicek',a.alasan_lokasi is not null) ||
    case when hrd.boleh_baca_bukti_ambil(d.dibuat_oleh) then hrd.isian_ambil(a,d) ||
      case when d.dari_po then jsonb_build_object('percobaan',hrd.percobaan_ambil(a,d.status)) else '{}'::jsonb end ||
      jsonb_build_object('riwayat',(select coalesce(jsonb_agg(jsonb_build_object(
        'pelaku',r.pelaku,'waktu',r.waktu,'aksi',r.aksi,'keputusan',r.keputusan,
        'tanggal_lama',r.tanggal_lama,'tanggal_baru',r.tanggal_baru,'laporan_lama',r.laporan_lama) order by r.id),'[]'::jsonb)
        from hrd.ambil_barang_riwayat r where r.ambil_id=a.id))
    else jsonb_build_object('id',a.id,'po_id',a.po_id,'faktur_id',a.faktur_id,
      'tanggal',hrd.tanggal_efektif_ambil(a,statement_timestamp()),
      'mode',coalesce(a.mode_jadwal,'manual'),
      'tertunda_dari',hrd.tertunda_dari_ambil(a,statement_timestamp()),'tujuan',coalesce(a.outlet_id,'lain'),'alamat',a.alamat,'catatan',a.catatan,
      'status',hrd.status_ambil(a,d.status,statement_timestamp())) end
$$;

revoke all on function hrd.laporan_po_lewat_72_jam(hrd.ambil_barang,timestamptz),
  hrd.tertunda_dari_ambil(hrd.ambil_barang,timestamptz),
  hrd.tanggal_efektif_ambil(hrd.ambil_barang,timestamptz) from public,anon,authenticated;
