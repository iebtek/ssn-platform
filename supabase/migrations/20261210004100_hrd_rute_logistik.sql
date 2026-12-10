create table hrd.rute_param (
  hari smallint primary key check (hari between 1 and 7),
  outlet text[] not null check (cardinality(outlet) between 1 and 5),
  berangkat time(0) not null,
  tiba time(0)[] not null check (cardinality(tiba) between 1 and 5)
);
create table hrd.rute_pengecualian (
  tanggal date primary key,
  jenis text not null check (jenis in ('Tidak jalan','Diganti','Tambah rute')),
  keterangan text not null default '' check (char_length(keterangan) <= 500),
  outlet text[] not null default '{}',
  berangkat time(0),
  tiba time(0)[] not null default '{}'
);
create table hrd.titik_logistik (
  outlet_id text primary key references hrd.outlet,
  lintang double precision not null check (lintang between -90 and 90),
  bujur double precision not null check (bujur between -180 and 180),
  radius_meter integer not null check (radius_meter > 0)
);

alter table hrd.rute_param enable row level security;
alter table hrd.rute_pengecualian enable row level security;
alter table hrd.titik_logistik enable row level security;

insert into hrd.rute_param values
  (2,array['01','02','03','04'],'09:00',array['09:30','12:30','15:30','17:30']::time[]),
  (5,array['01','05'],'14:00',array['14:30','16:30']::time[]);

-- Titik simulasi. PM memasang lokasi operasional secara terpisah sebelum dipakai.
insert into hrd.titik_logistik
select id, 0::double precision, (id::integer * 0.01)::double precision, 150
from hrd.outlet where id in ('00','01','02','03','04','05');

create function hrd.rute_logistik(tanggal date)
returns table(outlet text[], berangkat time, tiba time[], pengecualian text)
language sql stable set search_path='' as $$
  select case when e.jenis in ('Tidak jalan','Diganti') then '{}'::text[]
    when p.hari is not null and e.jenis='Tambah rute' then
      array(select a.kode from unnest(p.outlet||e.outlet) with ordinality a(kode,urut) group by a.kode order by min(a.urut))
    else coalesce(p.outlet,e.outlet,'{}') end,
    case when e.jenis in ('Tidak jalan','Diganti') then null else coalesce(p.berangkat,e.berangkat) end,
    case when e.jenis in ('Tidak jalan','Diganti') then '{}'::time[] else coalesce(p.tiba,e.tiba,'{}') end,
    e.jenis
  from (select extract(isodow from tanggal) as hari) d
  left join hrd.rute_param p on p.hari=d.hari
  left join hrd.rute_pengecualian e on e.tanggal=rute_logistik.tanggal
$$;

create function public.hrd_atur_rute(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform hrd.periksa(array['owner','manager']::public.peran[]);
  return jsonb_build_object('rutin',(select coalesce(jsonb_agg(to_jsonb(r) order by r.hari),'[]') from hrd.rute_param r),
    'pengecualian',(select coalesce(jsonb_agg(to_jsonb(e) order by e.tanggal desc),'[]') from hrd.rute_pengecualian e),
    'lokasi',(select coalesce(jsonb_agg(jsonb_build_object('id',o.id,'nama',o.nama) order by o.id),'[]')
      from hrd.outlet o join hrd.titik_logistik t on t.outlet_id=o.id where o.id<>'00' and o.aktif));
end $$;

create function public.hrd_simpan_rute(data jsonb) returns void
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
  perlu_jam := mode='rutin' or (pilihan='Tambah rute' and not exists(
    select from hrd.rute_param p where p.hari=extract(isodow from tanggal)));
  if mode='rutin' or pilihan='Tambah rute' then
    if cardinality(lokasi)<1 or cardinality(lokasi)<>(select count(distinct x) from unnest(lokasi) x)
      or exists(select from unnest(lokasi) x where x='00' or not exists(
        select from hrd.titik_logistik t join hrd.outlet o on o.id=t.outlet_id where t.outlet_id=x and o.aktif)) then
      raise exception 'Pilih outlet yang valid.';
    end if;
    if perlu_jam and (jam is null or cardinality(batas) not between 1 and 5
      or jam='24:00'::time or exists(select from unnest(batas) b where b is null or b<jam or b='24:00'::time)
      or batas is distinct from (select array_agg(b order by b) from unnest(batas) b)) then
      raise exception 'Isi batas berangkat dan urutkan batas tiba.';
    end if;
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

revoke all on function hrd.rute_logistik(date), public.hrd_atur_rute(jsonb), public.hrd_simpan_rute(jsonb) from public, anon, authenticated;
grant execute on function public.hrd_atur_rute(jsonb), public.hrd_simpan_rute(jsonb) to authenticated;
