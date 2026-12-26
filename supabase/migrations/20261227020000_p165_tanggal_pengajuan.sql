-- Batasi pengajuan baru tanpa mengubah data dan hak panggil yang sudah ada.
create or replace function public.hrd_m2_ajukan(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  awal date;
  akhir date;
  bulan date;
begin
  if data->>'jenis' is distinct from 'kompensasi' then
    perform hrd.periksa(array['crew','owner','manager','hrd']::public.peran[]);
  end if;
  if hrd.karyawan_komunikasi() is null then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
  awal:=(data->>'tanggal')::date;
  akhir:=coalesce((data->>'sampai')::date,awal);
  if data->>'jenis' = 'izin' and data->>'rincian' in ('masuk_sebagian','lembur') and akhir <> awal then
    raise exception 'Masuk sebagian dan Lembur hanya untuk satu tanggal.';
  end if;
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
