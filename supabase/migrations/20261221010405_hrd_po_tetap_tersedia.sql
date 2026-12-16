create function hrd.tanggal_otomatis_ambil(kini timestamptz) returns date
language sql stable set search_path='' as $$
  select hrd.rute_ambil_berikutnya(wib.hari +
    case when wib.jam>(select max(jam) from unnest(r.tiba) jam) then 1 else 0 end)
  from (select (kini at time zone 'Asia/Jakarta')::date hari,
    (kini at time zone 'Asia/Jakarta')::time jam) wib
  cross join lateral hrd.rute_logistik(wib.hari) r
$$;

create function hrd.boleh_lapor_ambil(ambil hrd.ambil_barang, status_dokumen text, kini timestamptz, sukses boolean)
returns boolean language sql stable set search_path='' as $$
  select status_dokumen='Diterima' and case
    when sukses and ambil.po_id is not null then hrd.status_ambil(ambil,status_dokumen,kini)<>'Terambil'
    else ambil.status='Menunggu' and ambil.koreksi is null and not ambil.perlu_atur_ulang
      and hrd.status_ambil(ambil,status_dokumen,kini) in ('Menunggu','Tidak terambil','Tertunda','Terlewat')
      and hrd.tanggal_efektif_ambil(ambil,(kini at time zone 'Asia/Jakarta')::date) is not null
  end
$$;

alter table hrd.ambil_barang_riwayat drop constraint ambil_barang_riwayat_check,
  add constraint ambil_barang_riwayat_check check (
    (aksi='Konfirmasi' and keputusan is not null and tanggal_lama is null and tanggal_baru is null)
    or (aksi='Atur ulang' and keputusan is null and tanggal_lama is not null and tanggal_baru is not null)
    or (aksi='Tutup percobaan' and keputusan is null and tanggal_lama is not null and tanggal_baru is null and laporan_lama is not null)
  );

create function hrd.arsipkan_percobaan_ambil(ambil hrd.ambil_barang, kini timestamptz, pelaku uuid, hasil_akhir text, penutup text)
returns void language sql set search_path='' as $$
  insert into hrd.ambil_barang_riwayat(ambil_id,pelaku,waktu,aksi,tanggal_lama,laporan_lama)
  values(ambil.id,pelaku,kini,'Tutup percobaan',ambil.tanggal,hrd.salin_percobaan_ambil(ambil)||jsonb_build_object(
    'keputusan',ambil.keputusan,'diputuskan_pada',ambil.diputuskan_pada,
    'koreksi',ambil.koreksi,'alasan_koreksi',ambil.alasan_koreksi,'dikoreksi_oleh',ambil.dikoreksi_oleh,
    'dikoreksi_pada',ambil.dikoreksi_pada,'status_akhir',hasil_akhir,'penutup',penutup))
$$;

create or replace function hrd.opsi_ambil(pengambilan jsonb, boleh_atur boolean, boleh_putus boolean) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object('pengambilan',pengambilan,'boleh_atur',boleh_atur,'boleh_putus',boleh_putus,
    'hari_ini',wib.hari_ini,'tanggal_otomatis',hrd.tanggal_otomatis_ambil(statement_timestamp()),
    'hari',(select coalesce(jsonb_agg(p.hari order by p.hari),'[]') from hrd.rute_param p),
    'pengecualian',(select coalesce(jsonb_object_agg(e.tanggal,e.jenis),'{}') from hrd.rute_pengecualian e
      where e.jenis<>'Tambah rute' or exists(
        select from hrd.rute_logistik(e.tanggal) r where cardinality(r.outlet)>0)),
    'tujuan',(select coalesce(jsonb_agg(jsonb_build_object('id',o.id,'nama',o.nama) order by o.id),'[]')
      from hrd.titik_logistik t join hrd.outlet o on o.id=t.outlet_id where o.aktif))
  from (select (statement_timestamp() at time zone 'Asia/Jakarta')::date hari_ini) wib
$$;

create or replace function hrd.tanggal_rencana_ambil(mode_jadwal text, tanggal date) returns date
language plpgsql stable set search_path='' as $$
begin
  if mode_jadwal='otomatis' then
    tanggal:=hrd.tanggal_otomatis_ambil(statement_timestamp());
    if tanggal is null then raise exception 'Jadwal rute Logistik kosong. Atur rute terlebih dahulu.'; end if;
  elsif mode_jadwal<>'manual' then
    raise exception 'Pilih cara menjadwalkan pengambilan.';
  else
    perform hrd.periksa_tanggal_ambil(tanggal);
  end if;
  return tanggal;
end $$;

create or replace function hrd.isian_ambil(a hrd.ambil_barang, d hrd.dokumen_ambil) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object(
    'id',a.id,'faktur_id',a.faktur_id,'po_id',a.po_id,'nomor',d.nomor,'tanggal',j.tanggal,
    'mode',coalesce(a.mode_jadwal,'manual'),'tertunda_dari',hrd.tertunda_dari_ambil(a,wib.hari_ini),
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
  from (select (statement_timestamp() at time zone 'Asia/Jakarta')::date hari_ini) wib
  cross join lateral (select hrd.tanggal_efektif_ambil(a,wib.hari_ini) tanggal) j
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
  tanggal_efektif:=hrd.tanggal_efektif_ambil(ambil,(sekarang at time zone 'Asia/Jakarta')::date);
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
    asal_tunda=coalesce(ambil.asal_tunda,hrd.tertunda_dari_ambil(ambil,(sekarang at time zone 'Asia/Jakarta')::date)), hasil=lapor.hasil, alasan=case when lapor.hasil='Tidak bisa diambil' then lapor.alasan end,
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
      d.peran_pelaku,null::text,coalesce(ambil.keputusan='Tolak',false)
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

revoke all on function hrd.tanggal_otomatis_ambil(timestamptz),
  hrd.boleh_lapor_ambil(hrd.ambil_barang,text,timestamptz,boolean),
  hrd.arsipkan_percobaan_ambil(hrd.ambil_barang,timestamptz,uuid,text,text) from public,anon,authenticated;
