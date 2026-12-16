-- Pisahkan aturan dari pembacaan kalender agar daftar dapat memakai ulang rute.
create function hrd.asal_tunda_ambil(ambil hrd.ambil_barang, hari_ini date, ada_rute boolean)
returns date language sql immutable as $$
  select case when ambil.mode_jadwal='otomatis' and ambil.status='Menunggu'
    and ambil.hasil is null and ambil.dilaporkan_pada is null and ambil.koreksi is null then
    coalesce(ambil.asal_tunda,case when ambil.tanggal<hari_ini or not ada_rute then ambil.tanggal end)
  end
$$;

create or replace function hrd.tertunda_dari_ambil(ambil hrd.ambil_barang, hari_ini date)
returns date language sql stable set search_path='' as $$
  select hrd.asal_tunda_ambil(ambil,hari_ini,cardinality(r.outlet)>0)
  from hrd.rute_logistik(ambil.tanggal) r
$$;

create function hrd.status_ambil_dengan_rute(ambil hrd.ambil_barang, status_faktur text, kini timestamptz,
  asal_tunda date, ada_rute boolean, jenis_rute text)
returns text language sql stable as $$
  select case
    when status_faktur='Void' then 'Dibatalkan'
    when ambil.koreksi is not null then ambil.koreksi
    when ambil.status='Dibatalkan' then ambil.status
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
    else (select hrd.status_ambil_dengan_rute(ambil,status_faktur,sekarang,
      case when hrd.laporan_po_lewat_72_jam(ambil,sekarang) then coalesce(ambil.asal_tunda,ambil.tanggal)
        else hrd.asal_tunda_ambil(ambil,(sekarang at time zone 'Asia/Jakarta')::date,cardinality(r.outlet)>0) end,
      cardinality(r.outlet)>0,r.pengecualian)
      from hrd.rute_logistik(ambil.tanggal) r)
  end
$$;

create function hrd.boleh_lapor_ambil(ambil hrd.ambil_barang, status_dokumen text,
  status_efektif text, tanggal_efektif date, lewat_72_jam boolean, sukses boolean)
returns boolean language sql immutable as $$
  select status_dokumen='Diterima' and case
    when sukses and ambil.po_id is not null then status_efektif<>'Terambil'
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

create function hrd.boleh_jadwal_ulang_ambil(ambil hrd.ambil_barang, d hrd.dokumen_ambil,
  status_efektif text, berwenang boolean)
returns boolean language sql immutable as $$
  select d.status='Diterima' and berwenang and
    case when ambil.koreksi is not null then
      d.dari_po and ambil.mode_jadwal='otomatis' and ambil.koreksi='Tidak terambil'
    else
      (ambil.status='Menunggu' and status_efektif in ('Perlu atur ulang','Terlewat'))
      or (d.dari_po and ambil.status='Tidak terambil' and ambil.keputusan='Tolak')
    end
$$;

create or replace function hrd.boleh_jadwal_ulang_ambil(ambil hrd.ambil_barang, d hrd.dokumen_ambil, sekarang timestamptz)
returns boolean language sql stable set search_path='' as $$
  select hrd.boleh_jadwal_ulang_ambil(ambil,d,hrd.status_ambil(ambil,d.status,sekarang),
    public.peran_saya()='owner' or (public.peran_saya()='purchasing' and d.dibuat_oleh=auth.uid()))
$$;

create function hrd.isian_ambil(a hrd.ambil_barang, d hrd.dokumen_ambil,
  tanggal date, tertunda_dari date, status_efektif text, status_sistem text,
  lewat_72_jam boolean, boleh_atur boolean)
returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object(
    'id',a.id,'faktur_id',a.faktur_id,'po_id',a.po_id,'nomor',d.nomor,'tanggal',tanggal,
    'mode',coalesce(a.mode_jadwal,'manual'),'tertunda_dari',tertunda_dari,
    'boleh_jadwal_ulang',coalesce(hrd.boleh_jadwal_ulang_ambil(a,d,status_efektif,boleh_atur),false),
    'tujuan',coalesce(a.outlet_id,'lain'),'antar_ke',coalesce(o.nama,a.alamat),'alamat',a.alamat,'catatan',a.catatan,
    'supplier',s.nama,'status',status_efektif,'status_sistem',status_sistem,
    'barang',case when d.dari_po then hrd.barang_ambil_po(d.id) else hrd.barang_ambil(d.id) end,
    'boleh_koreksi',d.status='Diterima' and not a.perlu_atur_ulang and status_efektif<>'Perlu atur ulang',
    'boleh_lapor',hrd.boleh_lapor_ambil(a,d.status,status_efektif,tanggal,lewat_72_jam,true),
    'boleh_lapor_gagal',hrd.boleh_lapor_ambil(a,d.status,status_efektif,tanggal,lewat_72_jam,false),
    'hasil',a.hasil,'alasan',a.alasan,'keterangan',a.keterangan,'dilaporkan_pada',a.dilaporkan_pada,
    'di_luar_jadwal',a.di_luar_jadwal,'foto',a.foto,'lintang',a.lintang,'bujur',a.bujur,
    'alasan_koreksi',a.alasan_koreksi,'alasan_lokasi',a.alasan_lokasi)
  from (values (1)) seed
  left join ck.supplier s on s.id=d.supplier_id left join hrd.outlet o on o.id=a.outlet_id
$$;

create or replace function hrd.isian_ambil(a hrd.ambil_barang, d hrd.dokumen_ambil)
returns jsonb language sql stable set search_path='' as $$
  select hrd.isian_ambil(a,d,hrd.tanggal_efektif_ambil(a,statement_timestamp()),
    hrd.tertunda_dari_ambil(a,statement_timestamp()),hrd.status_ambil(a,d.status,statement_timestamp()),
    hrd.status_ambil(jsonb_populate_record(a,'{"koreksi":null}'),d.status,statement_timestamp()),
    hrd.laporan_po_lewat_72_jam(a,statement_timestamp()),
    public.peran_saya()='owner' or (public.peran_saya()='purchasing' and d.dibuat_oleh=auth.uid()))
$$;

create or replace function public.hrd_daftar_ambil(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  kini timestamptz := statement_timestamp();
  hari_ini date := (kini at time zone 'Asia/Jakarta')::date;
  peran public.peran := public.peran_saya();
begin
  perform hrd.periksa(array['owner','manager','logistik']::public.peran[]);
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
    select jsonb_build_object('hari_ini',hari_ini,'koreksi',peran in ('owner','manager'),
      'lapor',peran in ('owner','logistik'),
      'daftar',coalesce(jsonb_agg(item order by (to_jsonb(tanggal_efektif)#>>'{}') desc nulls last,nomor),'[]'))
    from isi
  );
end $$;

revoke all on function hrd.asal_tunda_ambil(hrd.ambil_barang,date,boolean),
  hrd.status_ambil_dengan_rute(hrd.ambil_barang,text,timestamptz,date,boolean,text),
  hrd.boleh_lapor_ambil(hrd.ambil_barang,text,text,date,boolean,boolean),
  hrd.boleh_jadwal_ulang_ambil(hrd.ambil_barang,hrd.dokumen_ambil,text,boolean),
  hrd.isian_ambil(hrd.ambil_barang,hrd.dokumen_ambil,date,date,text,text,boolean,boolean)
  from public,anon,authenticated;
