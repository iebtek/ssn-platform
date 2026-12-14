-- Batas eksplisit Tambah rute berlaku untuk outlet pada tanggal itu sekalipun Reguler kemudian berubah.
create or replace function hrd.rute_logistik(tanggal date)
returns table(outlet text[], berangkat time, tiba time[], pengecualian text)
language sql stable set search_path='' as $$
  with pilihan as (
    select p.outlet as rutin, p.tiba as jam_rutin, e.outlet as khusus, e.tiba as jam_khusus,
      coalesce(p.berangkat,e.berangkat) as awal, e.jenis
    from (select extract(isodow from tanggal) as hari) d
    left join hrd.rute_param p on p.hari=d.hari
    left join hrd.rute_pengecualian e on e.tanggal=rute_logistik.tanggal
  )
  select coalesce(t.outlet,'{}'), case when p.jenis in ('Tidak jalan','Diganti') then null else p.awal end,
    coalesce(t.tiba,'{}'), p.jenis
  from pilihan p
  cross join lateral (
    select array_agg(kode order by posisi_awal) as outlet, array_agg(jam order by posisi_awal) as tiba from (
      select distinct on (kode) kode,jam,min(posisi) over (partition by kode) as posisi_awal from (
        select a.kode,p.jam_rutin[least(a.i::int,cardinality(p.jam_rutin))] as jam,a.i as posisi,
          false as khusus_eksplisit
          from unnest(p.rutin) with ordinality a(kode,i)
        union all
        select a.kode,coalesce(p.jam_khusus[least(a.i::int,cardinality(p.jam_khusus))],
            p.jam_rutin[cardinality(p.jam_rutin)]),coalesce(cardinality(p.rutin),0)+a.i,
          p.jam_khusus[a.i::int] is not null
          from unnest(p.khusus) with ordinality a(kode,i)
      ) tujuan
      where p.jenis is null or p.jenis='Tambah rute'
      order by kode,khusus_eksplisit desc,posisi
    ) unik
  ) t
$$;
