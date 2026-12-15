-- P91.3: jadwal lama memakai batas terakhir bila jumlah jam lama kurang dari tujuan.
-- Pasangan tambahan yang baru selalu menyimpan satu jam per outlet tanpa mengubah jadwal reguler.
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
    select array_agg(kode order by posisi) as outlet, array_agg(jam order by posisi) as tiba from (
      select distinct on (kode) kode,jam,posisi from (
        select a.kode,p.jam_rutin[least(a.i::int,cardinality(p.jam_rutin))] as jam,a.i as posisi
          from unnest(p.rutin) with ordinality a(kode,i)
        union all
        select a.kode,coalesce(p.jam_khusus[least(a.i::int,cardinality(p.jam_khusus))],
            p.jam_rutin[cardinality(p.jam_rutin)]),coalesce(cardinality(p.rutin),0)+a.i
          from unnest(p.khusus) with ordinality a(kode,i)
      ) tujuan
      where p.jenis is null or p.jenis='Tambah rute'
      order by kode,posisi
    ) unik
  ) t
$$;

create or replace function public.hrd_simpan_rute(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
<<atur>>
declare
  mode text := data->>'mode';
  hari smallint := (data->>'hari')::smallint;
  tanggal date := (data->>'tanggal')::date;
  pilihan text := data->>'jenis';
  lokasi text[];
  jam time;
  batas time[];
  aksi text := coalesce(data->>'aksi','simpan');
  keterangan text := btrim(coalesce(data->>'keterangan',''));
  perlu_jam boolean;
  reguler hrd.rute_param;
begin
  perform hrd.periksa(array['owner','manager']::public.peran[]);
  perform pg_advisory_xact_lock(hashtext('hrd.rute_logistik'));
  if mode is distinct from 'rutin' and mode is distinct from 'pengecualian' then raise exception 'Rute tidak valid.'; end if;
  if (mode='rutin' and (hari is null or hari not between 1 and 7)) or (mode='pengecualian' and tanggal is null) then
    raise exception 'Pilih hari atau tanggal rute.';
  end if;
  if aksi='hapus' then
    if mode='rutin' then
      delete from hrd.rute_param p where p.hari=atur.hari;
      -- Pengecualian tambahan tanpa jam bergantung pada rute rutin.
      if exists(select from hrd.rute_pengecualian e where e.jenis='Tambah rute' and e.berangkat is null
        and extract(isodow from e.tanggal)=atur.hari) then
        raise exception 'Lengkapi jam pengecualian Tambah rute sebelum menghapus hari rutin.';
      end if;
    else
      delete from hrd.rute_pengecualian e where e.tanggal=atur.tanggal;
    end if;
    return;
  end if;
  if aksi<>'simpan' or (mode='pengecualian' and coalesce(pilihan,'') not in ('Tidak jalan','Diganti','Tambah rute')) then
    raise exception 'Pilihan rute tidak valid.';
  end if;
  lokasi := array(select jsonb_array_elements_text(coalesce(data->'outlet','[]')));
  jam := nullif(data->>'berangkat','')::time;
  batas := array(select j::time from jsonb_array_elements_text(coalesce(data->'tiba','[]')) j);
  if pilihan='Tambah rute' then
    select * into reguler from hrd.rute_param p where p.hari=extract(isodow from tanggal);
  end if;
  perlu_jam := mode='rutin' or (pilihan='Tambah rute' and reguler.hari is null);
  if mode='rutin' or pilihan='Tambah rute' then
    if cardinality(lokasi)<1 or cardinality(lokasi)<>(select count(distinct x) from unnest(lokasi) x)
      or exists(select from unnest(lokasi) x where x='00' or not exists(
        select from hrd.titik_logistik t join hrd.outlet o on o.id=t.outlet_id where t.outlet_id=x and o.aktif)) then
      raise exception 'Pilih outlet yang valid.';
    end if;
    if coalesce(lokasi && reguler.outlet,false) then raise exception 'Outlet sudah ada dalam jadwal reguler.'; end if;
    if perlu_jam and (jam is null or jam='24:00'::time) then raise exception 'Isi batas berangkat yang valid.'; end if;
    if cardinality(batas)<>cardinality(lokasi) or exists(
      select from unnest(batas) with ordinality t(nilai,i)
      where nilai is null or nilai='24:00'::time or nilai<coalesce(jam,reguler.berangkat) or
        (i>1 and nilai<=batas[i::int-1])) then
      raise exception 'Isi jam tiba untuk setiap outlet dalam urutan naik ketat.';
    end if;
    if coalesce(batas && reguler.tiba,false) then raise exception 'Jam sudah dipakai oleh jadwal reguler.'; end if;
  else
    lokasi:='{}';
  end if;
  if mode='rutin' then
    insert into hrd.rute_param values(hari,lokasi,jam,batas)
    on conflict on constraint rute_param_pkey do update set outlet=excluded.outlet,berangkat=excluded.berangkat,tiba=excluded.tiba;
  else
    insert into hrd.rute_pengecualian values(tanggal,pilihan,keterangan,lokasi,
      case when pilihan='Tambah rute' then jam end,case when pilihan='Tambah rute' then batas else '{}' end)
    on conflict on constraint rute_pengecualian_pkey do update set jenis=excluded.jenis,keterangan=excluded.keterangan,
      outlet=excluded.outlet,berangkat=excluded.berangkat,tiba=excluded.tiba;
  end if;
end $$;

create or replace function hrd.periksa_tanggal_ambil(tanggal date) returns void
language plpgsql stable set search_path='' as $$
begin
  if tanggal<(statement_timestamp() at time zone 'Asia/Jakarta')::date then
    raise exception 'Tanggal pengambilan sudah lewat. Pilih hari rute mulai hari ini.';
  end if;
  if tanggal is null or not exists(select from hrd.rute_logistik(tanggal) r where cardinality(r.outlet)>0) then
    raise exception 'Pilih tanggal hari rute Logistik.';
  end if;
end $$;
