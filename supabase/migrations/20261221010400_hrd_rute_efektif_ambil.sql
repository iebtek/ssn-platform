-- Cari calon dari tiap hari reguler dan semua jadwal tambahan. Setiap
-- pengecualian hanya dapat meniadakan satu tanggal dari hari reguler itu.
create function hrd.rute_ambil_berikutnya(mulai date) returns date
language sql stable set search_path='' as $$
  with calon as (
    select mulai + ((p.hari-extract(isodow from mulai)::int+7)%7) + minggu.n*7 as tanggal
    from hrd.rute_param p
    cross join lateral generate_series(0,(
      select count(*)::int from hrd.rute_pengecualian e
      where e.tanggal>=mulai and e.jenis in ('Tidak jalan','Diganti')
        and extract(isodow from e.tanggal)=p.hari
    )) minggu(n)
    union
    select e.tanggal from hrd.rute_pengecualian e where e.tanggal>=mulai and e.jenis='Tambah rute'
  )
  select min(c.tanggal) from calon c cross join lateral hrd.rute_logistik(c.tanggal) r
  where cardinality(r.outlet)>0
$$;

create or replace function hrd.periksa_tanggal_ambil(tanggal date) returns void
language plpgsql stable set search_path='' as $$
declare
  hari_ini date := (statement_timestamp() at time zone 'Asia/Jakarta')::date;
  rute record;
begin
  if tanggal is null then raise exception 'Pilih tanggal pengambilan.'; end if;
  if tanggal<hari_ini then raise exception 'Tanggal pengambilan sudah lewat. Pilih hari rute mulai hari ini.'; end if;
  select * into rute from hrd.rute_logistik(tanggal);
  if cardinality(rute.outlet)>0 then return; end if;
  if rute.pengecualian='Tidak jalan' then
    raise exception 'Tanggal pengambilan dibatalkan oleh Jadwal Khusus (Tidak jalan).';
  end if;
  if rute.pengecualian='Diganti' then
    raise exception 'Tanggal pengambilan diganti oleh Jadwal Khusus (Diganti).';
  end if;
  if hrd.rute_ambil_berikutnya(hari_ini) is null then
    raise exception 'Jadwal rute Logistik kosong. Atur rute terlebih dahulu.';
  end if;
  raise exception 'Tanggal ini bukan hari rute Logistik.';
end $$;

create or replace function hrd.opsi_ambil(pengambilan jsonb, boleh_atur boolean, boleh_putus boolean) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object('pengambilan',pengambilan,'boleh_atur',boleh_atur,'boleh_putus',boleh_putus,
    'hari_ini',wib.hari_ini,'tanggal_otomatis',hrd.rute_ambil_berikutnya(wib.hari_ini),
    'hari',(select coalesce(jsonb_agg(p.hari order by p.hari),'[]') from hrd.rute_param p),
    'pengecualian',(select coalesce(jsonb_object_agg(e.tanggal,e.jenis),'{}') from hrd.rute_pengecualian e
      where e.jenis<>'Tambah rute' or exists(
        select from hrd.rute_logistik(e.tanggal) r where cardinality(r.outlet)>0)),
    'tujuan',(select coalesce(jsonb_agg(jsonb_build_object('id',o.id,'nama',o.nama) order by o.id),'[]')
      from hrd.titik_logistik t join hrd.outlet o on o.id=t.outlet_id where o.aktif))
  from (select (statement_timestamp() at time zone 'Asia/Jakarta')::date hari_ini) wib
$$;

revoke all on function hrd.rute_ambil_berikutnya(date) from public,anon,authenticated;
