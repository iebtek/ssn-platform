create function public.hrd_tim_hari_ini() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  pelaku hrd.karyawan := hrd.p97_pelaku_absen();
  hari date := (statement_timestamp() at time zone 'Asia/Jakarta')::date;
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'nama',n.nama,
      'status',case
        when absen.waktu is not null then case
          when round(extract(epoch from ((absen.waktu at time zone 'Asia/Jakarta')::time -
            coalesce(izin.masuk,j.jam_masuk)))/60)>j.toleransi_telat_menit then 'telat'
          else 'masuk' end
        when hrd.jadwal_efektif_karyawan(k.id,pelaku.outlet_id,hari)='libur' then 'libur'
        else 'belum' end,
      'jam',to_char(coalesce((absen.waktu at time zone 'Asia/Jakarta')::time,izin.masuk,j.jam_masuk),'HH24:MI')
    ) order by n.nama,k.id)
    from hrd.karyawan k
    cross join lateral (
      select coalesce(nullif(btrim(k.nama_panggilan),''),split_part(btrim(k.nama_lengkap),' ',1)) nama
    ) n
    left join hrd.absen_kejadian absen on absen.subjek_id=k.id and absen.tanggal=hari
      and absen.outlet_id=pelaku.outlet_id and absen.jenis='masuk'
    left join lateral hrd.jam_kerja_efektif(pelaku.outlet_id,hari) j on true
    left join lateral (
      select a.masuk from hrd.pengajuan a
      where a.pengaju=k.id and a.outlet_id=pelaku.outlet_id and a.tanggal=hari
        and a.jenis='izin' and a.rincian='masuk_sebagian' and a.status='Disetujui'
      order by a.diperiksa desc nulls last,a.dibuat desc,a.id limit 1
    ) izin on true
    where k.outlet_id=pelaku.outlet_id and hrd.jadwal_karyawan_aktif(k,hari)
  ),'[]'::jsonb);
end $$;
revoke all on function public.hrd_tim_hari_ini() from public,anon,authenticated;
grant execute on function public.hrd_tim_hari_ini() to authenticated;
