-- Catat keputusan baru bersama perubahan tugas. Keputusan lama tidak diisi ulang.
create table hrd.ambil_barang_riwayat (
  id bigint generated always as identity primary key,
  ambil_id uuid not null references hrd.ambil_barang(id) on delete cascade,
  pelaku uuid references auth.users(id) on delete set null,
  waktu timestamptz not null,
  aksi text not null,
  keputusan text check (keputusan in ('Terima','Tolak')),
  tanggal_lama date,
  tanggal_baru date,
  check ((aksi='Konfirmasi' and keputusan is not null and tanggal_lama is null and tanggal_baru is null)
    or (aksi='Atur ulang' and keputusan is null and tanggal_lama is not null and tanggal_baru is not null))
);
create index ambil_barang_riwayat_ambil on hrd.ambil_barang_riwayat(ambil_id,id);
alter table hrd.ambil_barang_riwayat enable row level security;
revoke all on hrd.ambil_barang_riwayat from public,anon,authenticated;

create or replace function public.hrd_jadwalkan_ulang_ambil(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  faktur uuid := (data->>'id')::uuid;
  dokumen hrd.dokumen_ambil;
  dari_po boolean := coalesce((data->>'dari_po')::boolean,false);
  tanggal_baru date := nullif(data->>'tanggal','')::date;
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
  perform hrd.periksa_tanggal_ambil(tanggal_baru);
  select * into ambil from hrd.ambil_barang a where a.id=faktur for update;
  if not found or hrd.status_ambil(ambil,dokumen.status,kini)<>'Perlu atur ulang'
    or ambil.status<>'Menunggu' or ambil.koreksi is not null then
    raise exception 'Pengambilan sudah tidak perlu diatur ulang.';
  end if;
  update hrd.ambil_barang set tanggal=tanggal_baru,perlu_atur_ulang=false where id=ambil.id;
  insert into hrd.ambil_barang_riwayat(ambil_id,pelaku,waktu,aksi,tanggal_lama,tanggal_baru)
    values(ambil.id,auth.uid(),kini,'Atur ulang',ambil.tanggal,tanggal_baru);
end $$;

create or replace function public.hrd_konfirmasi_ambil(data jsonb) returns text
language plpgsql security definer set search_path='' as $$
declare
  faktur uuid := (data->>'id')::uuid;
  pilihan text := data->>'keputusan';
  dokumen hrd.dokumen_ambil;
  dari_po boolean := coalesce((data->>'dari_po')::boolean,false);
  ambil hrd.ambil_barang;
  status_baru text;
  kini timestamptz := statement_timestamp();
begin
  perform hrd.periksa(array['owner','purchasing']::public.peran[]);
  dokumen:=hrd.kunci_dokumen_ambil(faktur,dari_po);
  if dokumen.id is null or (public.peran_saya()<>'owner' and dokumen.dibuat_oleh<>auth.uid()) then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  if coalesce(pilihan,'') not in ('Terima','Tolak') then raise exception 'Pilih Terima atau Tolak.'; end if;
  select * into ambil from hrd.ambil_barang a where a.id=faktur for update;
  if not found or dokumen.status<>'Diterima'
    or hrd.status_ambil(ambil,dokumen.status,kini)<>'Menunggu konfirmasi' then
    raise exception 'Laporan sudah tidak menunggu konfirmasi.';
  end if;
  status_baru:=case when pilihan='Terima' then 'Dikecualikan' else 'Tidak terambil' end;
  update hrd.ambil_barang a set keputusan=pilihan,diputuskan_pada=kini,status=status_baru
    where a.id=faktur;
  insert into hrd.ambil_barang_riwayat(ambil_id,pelaku,waktu,aksi,keputusan)
    values(ambil.id,auth.uid(),kini,'Konfirmasi',pilihan);
  return status_baru;
end $$;

create or replace function hrd.isian_ambil_dokumen(a hrd.ambil_barang, d hrd.dokumen_ambil) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object('perlu_dicek',a.alasan_lokasi is not null) ||
    case when hrd.boleh_baca_bukti_ambil(d.dibuat_oleh) then hrd.isian_ambil(a,d) ||
      jsonb_build_object('riwayat',(select coalesce(jsonb_agg(jsonb_build_object(
        'pelaku',r.pelaku,'waktu',r.waktu,'aksi',r.aksi,'keputusan',r.keputusan,
        'tanggal_lama',r.tanggal_lama,'tanggal_baru',r.tanggal_baru) order by r.id),'[]'::jsonb)
        from hrd.ambil_barang_riwayat r where r.ambil_id=a.id))
    else jsonb_build_object('id',a.id,'po_id',a.po_id,'faktur_id',a.faktur_id,
      'tanggal',a.tanggal,'tujuan',coalesce(a.outlet_id,'lain'),'alamat',a.alamat,'catatan',a.catatan,
      'status',hrd.status_ambil(a,d.status,statement_timestamp())) end
$$;
