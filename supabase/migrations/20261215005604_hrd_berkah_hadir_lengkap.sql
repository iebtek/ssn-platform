-- Absen lengkap tetap hadir untuk voucher meski perlu diperiksa. Penolakan efektif tetap berlaku.
create or replace function hrd.berkah_alpa_hari(p_outlet text,p_tanggal date)
returns table(karyawan_id text,status text)
language sql stable set search_path='' as $$
  with person as (
    select distinct a.karyawan_id
    from hrd.jadwal_outlet_anggota a
    where a.versi_id=hrd.jadwal_versi_pada(p_outlet,p_tanggal)
      and hrd.jadwal_efektif_karyawan(a.karyawan_id,p_outlet,p_tanggal)='masuk'
  ), hari as materialized (
    select k.id, hrd.riwayat_absen_hari(k.id,p_outlet,p_tanggal,statement_timestamp()) data
    from person p join hrd.karyawan k on k.id=p.karyawan_id
    where k.wajib_absen and (k.tanggal_tercatat is null or k.tanggal_tercatat<=p_tanggal)
      and (coalesce(k.tanggal_keluar,case when k.outlet_id='HO' then k.tanggal_keluar_ho end) is null
        or coalesce(k.tanggal_keluar,case when k.outlet_id='HO' then k.tanggal_keluar_ho end)>=p_tanggal)
  ), absen as (
    select h.id,coalesce((h.data->>'perlu_dicek')::boolean,false) cek
    from hari h
    where not exists(
      select from hrd.pengajuan i where i.pengaju=h.id and i.tanggal=p_tanggal
        and i.jenis='izin' and i.rincian='tidak_masuk' and i.status='Disetujui'
    ) and not exists(
      select from jsonb_array_elements(h.data->'banding') b
      where b->>'status'='Disetujui' and b->>'rincian' in ('lupa_absen','penolakan_absen')
    ) and (h.data->>'penolakan' is not null
      or (h.data->>'masuk' is null and h.data->>'pulang' is null)
      or (coalesce((h.data->>'perlu_dicek')::boolean,false)
        and (h.data->>'masuk' is null or h.data->>'pulang' is null)))
  ), cakupan as (
    select (select count(*) from absen where not cek) kosong,
      case when p_outlet='00' then 0 else
        (select count(distinct a.subjek_id) from hrd.absen_kejadian a
          where a.outlet_id=p_outlet and a.tanggal=p_tanggal and a.jenis='masuk'
            and hrd.riwayat_jadwal(a.subjek_id,p_tanggal) is distinct from 'masuk'
            and not exists (select from hrd.riwayat_periksa(a.subjek_id,p_tanggal) p
              where p.status in ('perlu_dicek','foto_ditolak','ditolak_hrd'))) +
        (select count(distinct s.freelance_id) from hrd.freelance_shift s
          where s.outlet_id=p_outlet and s.keputusan='disetujui'
            and s.masuk >= p_tanggal::timestamp at time zone 'Asia/Jakarta'
            and s.masuk < (p_tanggal+1)::timestamp at time zone 'Asia/Jakarta') end pengganti
  )
  select a.id,case when a.cek or c.pengganti>0 then 'perlu_dicek' else 'alpa' end
  from absen a cross join cakupan c
  where a.cek or c.pengganti<c.kosong
$$;
