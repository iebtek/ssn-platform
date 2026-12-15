-- Koreksi manusia tetap akhir sampai pengguna berwenang memilih tanggal Manual.
create or replace function hrd.boleh_jadwal_ulang_ambil(ambil hrd.ambil_barang, d hrd.dokumen_ambil, sekarang timestamptz)
returns boolean language sql stable set search_path='' as $$
  select d.status='Diterima' and
    (public.peran_saya()='owner' or (public.peran_saya()='purchasing' and d.dibuat_oleh=auth.uid())) and
    case when ambil.koreksi is not null then
      d.dari_po and ambil.mode_jadwal='otomatis' and ambil.koreksi='Tidak terambil'
    else
      (ambil.status='Menunggu' and hrd.status_ambil(ambil,d.status,sekarang) in ('Perlu atur ulang','Terlewat'))
      or (d.dari_po and ambil.status='Tidak terambil' and ambil.keputusan='Tolak')
    end
$$;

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
    dilaporkan_oleh=null,dilaporkan_pada=null,keputusan=null,diputuskan_pada=null,di_luar_jadwal=false
  where id=ambil.id;
  insert into hrd.ambil_barang_riwayat(ambil_id,pelaku,waktu,aksi,tanggal_lama,tanggal_baru,laporan_lama)
    values(ambil.id,auth.uid(),kini,'Atur ulang',ambil.tanggal,tanggal_baru,laporan_lama);
end $$;

create or replace function hrd.percobaan_ambil(ambil hrd.ambil_barang, status_dokumen text) returns jsonb
language sql stable set search_path='' as $$
  with percobaan as (
    select r.id,(coalesce(waktu.lapor,waktu.koreksi) at time zone 'Asia/Jakarta')::date tanggal,
      coalesce(waktu.lapor,waktu.koreksi) waktu,coalesce(r.laporan_lama->>'hasil','Koreksi') hasil,
      'Tidak terambil' status,coalesce(r.peran_pelaku,d.peran_pelaku) peran_penolak,
      coalesce(r.keputusan='Tolak' or r.laporan_lama->>'keputusan'='Tolak',false) ditolak
    from hrd.ambil_barang_riwayat r
    cross join lateral (select (r.laporan_lama->>'dilaporkan_pada')::timestamptz lapor,
      (r.laporan_lama->>'dikoreksi_pada')::timestamptz koreksi) waktu
    left join lateral (
      select k.peran_pelaku from hrd.ambil_barang_riwayat k
      where k.ambil_id=r.ambil_id and k.aksi='Konfirmasi' and k.keputusan='Tolak'
        and k.waktu=(r.laporan_lama->>'diputuskan_pada')::timestamptz
      order by k.id desc limit 1
    ) d on r.aksi='Atur ulang'
    where r.ambil_id=ambil.id and (waktu.lapor is not null or waktu.koreksi is not null)
    union all
    select null,(ambil.dilaporkan_pada at time zone 'Asia/Jakarta')::date,ambil.dilaporkan_pada,ambil.hasil,hrd.status_ambil(ambil,status_dokumen,statement_timestamp()),
      d.peran_pelaku,coalesce(ambil.keputusan='Tolak',false)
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
