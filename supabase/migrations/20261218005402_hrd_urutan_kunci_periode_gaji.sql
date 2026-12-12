-- Urutan semua jalur gabungan: bulan (tertua dahulu), lalu subjek/baris.
-- Kiriman ulang tetap dilayani P46 meski bulan sudah ditutup.
alter function public.hrd_catat_absen(jsonb) set schema hrd;
alter function hrd.hrd_catat_absen(jsonb) rename to p54_catat_absen_p46;
revoke all on function hrd.p54_catat_absen_p46(jsonb) from public,anon,authenticated;

create function public.hrd_catat_absen(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  waktu timestamptz := statement_timestamp();
begin
  perform hrd.pelaku_absen();
  if exists (select from hrd.absen_kejadian where id=(data->>'id')::uuid) then
    return hrd.p54_catat_absen_p46(data);
  end if;
  if coalesce((data->>'offline')::boolean,false) then
    waktu:=least((data->>'waktu_hp')::timestamptz,waktu);
  end if;
  -- Jangan ambil kunci untuk waktu offline yang pasti ditolak oleh P46.
  if waktu>=statement_timestamp()-interval '72 hours' then
    perform hrd.p48_kunci_periode((waktu at time zone 'Asia/Jakarta')::date);
  end if;
  return hrd.p54_catat_absen_p46(data);
end $$;
revoke all on function public.hrd_catat_absen(jsonb) from public,anon;
grant execute on function public.hrd_catat_absen(jsonb) to authenticated;

-- M2 dapat menulis beberapa hari sekaligus dan mengunci baris karyawan serta nomor.
-- Kunci seluruh bulan di depan, sebelum masuk ke implementasi M2.
alter function public.hrd_m2_ajukan(jsonb) set schema hrd;
alter function hrd.hrd_m2_ajukan(jsonb) rename to p54_ajukan_m2;
revoke all on function hrd.p54_ajukan_m2(jsonb) from public,anon,authenticated;

create function public.hrd_m2_ajukan(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  awal date;
  akhir date;
  bulan date;
begin
  perform hrd.periksa(array['crew']::public.peran[]);
  awal:=(data->>'tanggal')::date;
  akhir:=coalesce((data->>'sampai')::date,awal);
  if awal between date '0001-01-01' and date '9999-12-31' and akhir between awal and date '9999-12-31'
    and akhir-awal<31 then
    for bulan in
      select g::date from generate_series(hrd.p54_bulan(awal)::timestamp,hrd.p54_bulan(akhir)::timestamp,interval '1 month') g
      order by g
    loop
      perform hrd.p48_kunci_periode(bulan);
    end loop;
  end if;
  return hrd.p54_ajukan_m2(data);
end $$;
revoke all on function public.hrd_m2_ajukan(jsonb) from public,anon;
grant execute on function public.hrd_m2_ajukan(jsonb) to authenticated;
