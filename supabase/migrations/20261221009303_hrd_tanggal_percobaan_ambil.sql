-- Tanggal laporan server WIB adalah tanggal percobaan. Jadwal tetap tersimpan terpisah.
create or replace function hrd.salin_percobaan_ambil(ambil hrd.ambil_barang) returns jsonb
language sql immutable set search_path='' as $$
  select jsonb_build_object(
    'tanggal',(ambil.dilaporkan_pada at time zone 'Asia/Jakarta')::date,
    'tanggal_jadwal',ambil.tanggal,'hasil',ambil.hasil,'alasan',ambil.alasan,'keterangan',ambil.keterangan,
    'foto',ambil.foto,'lintang',ambil.lintang,'bujur',ambil.bujur,'alasan_lokasi',ambil.alasan_lokasi,
    'dilaporkan_oleh',ambil.dilaporkan_oleh,'dilaporkan_pada',ambil.dilaporkan_pada,
    'di_luar_jadwal',ambil.di_luar_jadwal)
$$;

create or replace function hrd.geser_setelah_laporan_ditolak(ambil hrd.ambil_barang, kini timestamptz) returns boolean
language plpgsql set search_path='' as $$
declare
  hari_ini date := (kini at time zone 'Asia/Jakarta')::date;
  mulai date;
begin
  if ambil.mode_jadwal is distinct from 'otomatis' or ambil.hasil is distinct from 'Tidak bisa diambil'
    or ambil.koreksi is not null then return false; end if;
  mulai:=greatest(hari_ini,(ambil.dilaporkan_pada at time zone 'Asia/Jakarta')::date+1);
  update hrd.ambil_barang set asal_tunda=coalesce(ambil.asal_tunda,ambil.tanggal),
    tanggal=coalesce(hrd.rute_ambil_berikutnya(mulai),mulai),perlu_atur_ulang=false,
    status='Menunggu',hasil=null,alasan=null,keterangan=null,foto=null,lintang=null,bujur=null,alasan_lokasi=null,
    dilaporkan_oleh=null,dilaporkan_pada=null,keputusan=null,diputuskan_pada=null,di_luar_jadwal=false
    where id=ambil.id;
  return true;
end $$;

create or replace function hrd.percobaan_ambil(ambil hrd.ambil_barang, status_dokumen text) returns jsonb
language sql stable set search_path='' as $$
  with percobaan as (
    select r.id,(waktu.lapor at time zone 'Asia/Jakarta')::date tanggal,
      waktu.lapor waktu,r.laporan_lama->>'hasil' hasil,
      'Tidak terambil' status,coalesce(r.peran_pelaku,d.peran_pelaku) peran_penolak,true ditolak
    from hrd.ambil_barang_riwayat r
    cross join lateral (select (r.laporan_lama->>'dilaporkan_pada')::timestamptz lapor) waktu
    left join lateral (
      select k.peran_pelaku from hrd.ambil_barang_riwayat k
      where k.ambil_id=r.ambil_id and k.aksi='Konfirmasi' and k.keputusan='Tolak'
        and k.waktu=(r.laporan_lama->>'diputuskan_pada')::timestamptz
      order by k.id desc limit 1
    ) d on r.aksi='Atur ulang'
    where r.ambil_id=ambil.id and r.laporan_lama->>'dilaporkan_pada' is not null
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
