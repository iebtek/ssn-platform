-- P58-B (Owner 28 Des 1 A): catatan HRD ikut sumber gaji supaya dibekukan pada slip. Hitungan tidak berubah.
-- Bila p54_masukan didefinisikan ulang, ubah p54_masukan_hitung; bungkus ini harus tetap ada.
alter function hrd.p54_masukan(date) rename to p54_masukan_hitung;

create function hrd.p54_masukan(p_bulan date) returns jsonb
language sql stable set search_path='' as $$
  with data as materialized (select hrd.p54_masukan_hitung(p_bulan) isi)
  select jsonb_set(d.isi,'{orang}',coalesce((
    select jsonb_agg(jsonb_set(o.isi,'{penyesuaian}',(o.isi->'penyesuaian')
      || jsonb_strip_nulls(jsonb_build_object(
        'catatan',case when n.bonus<>0 or n.potongan_lain<>0 then nullif(n.catatan,'') end,
        'selisihDibagi',case when n.selisih_stok<>0 then (
          select true from hrd.p55_pembagian b where b.bulan=p_bulan and b.jenis='selisih_stok'
            and b.outlet_id=o.isi->>'outlet_id' and b.total is not null
            and not (b.manual ? (o.isi->>'id'))) end)))
      order by o.urut)
    from jsonb_array_elements(d.isi->'orang') with ordinality o(isi,urut)
    left join hrd.p54_penyesuaian n on n.bulan=p_bulan and n.karyawan_id=o.isi->>'id'
  ),'[]')) from data d
$$;
-- ACL lama ikut pindah saat rename; ditegaskan ulang untuk kedua nama.
revoke execute on function hrd.p54_masukan(date),hrd.p54_masukan_hitung(date) from public,anon,authenticated,service_role;
