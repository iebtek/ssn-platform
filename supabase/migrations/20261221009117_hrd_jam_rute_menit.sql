-- Atur rute: editor dan daftar memakai menit, jadi RPC menolak detik dan membandingkan jam per menit.
-- Data lama boleh menyimpan detik; perbandingan benturan memakai HH:MM supaya tidak lolos lewat detik.
create or replace function hrd.menit_rute(jam time[]) returns text[]
language sql immutable set search_path='' as $$
  select coalesce(array(select to_char(j,'HH24:MI') from unnest(jam) j),'{}')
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
  batas time[];
  aksi text := coalesce(data->>'aksi','simpan');
  keterangan text := btrim(coalesce(data->>'keterangan',''));
  reguler hrd.rute_param;
  hari_ini date := (statement_timestamp() at time zone 'Asia/Jakarta')::date;
  bentrok date;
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
      -- Jadwal khusus lama tanpa jam tiba memakai batas terakhir dari jadwal reguler.
      if exists(select from hrd.rute_pengecualian e where e.jenis='Tambah rute' and cardinality(e.tiba)=0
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
  batas := array(select j::time from jsonb_array_elements_text(coalesce(data->'tiba','[]')) j);
  -- Editor dan daftar memakai menit; detik tidak boleh masuk lewat RPC.
  if exists(select from unnest(batas) t(nilai) where extract(second from nilai)<>0) then
    raise exception 'Isi jam tiba dalam menit penuh tanpa detik.';
  end if;
  if pilihan='Tambah rute' then
    select * into reguler from hrd.rute_param p where p.hari=extract(isodow from tanggal);
  end if;
  if mode='rutin' or pilihan='Tambah rute' then
    if cardinality(lokasi)<1 or cardinality(lokasi)<>(select count(distinct x) from unnest(lokasi) x)
      or exists(select from unnest(lokasi) x where x='00' or not exists(
        select from hrd.titik_logistik t join hrd.outlet o on o.id=t.outlet_id where t.outlet_id=x and o.aktif)) then
      raise exception 'Pilih outlet yang valid.';
    end if;
    if coalesce(lokasi && reguler.outlet,false) then raise exception 'Outlet sudah ada dalam jadwal reguler.'; end if;
    if cardinality(batas)<>cardinality(lokasi) or exists(
      select from unnest(batas) with ordinality t(nilai,i)
      where nilai is null or nilai='24:00'::time or
        (i>1 and nilai<=batas[i::int-1])) then
      raise exception 'Isi jam tiba untuk setiap outlet dalam urutan naik ketat.';
    end if;
    if coalesce(hrd.menit_rute(batas) && hrd.menit_rute(reguler.tiba),false) then raise exception 'Jam sudah dipakai oleh jadwal reguler.'; end if;
  else
    lokasi:='{}';
  end if;
  if mode='rutin' then
    select min(e.tanggal) into bentrok from hrd.rute_pengecualian e
      where e.jenis='Tambah rute' and e.tanggal>=hari_ini and extract(isodow from e.tanggal)=atur.hari and e.outlet && lokasi;
    if bentrok is not null then
      raise exception 'Outlet sudah ada dalam jadwal khusus tanggal %.',to_char(bentrok,'DD/MM/YYYY');
    end if;
    select min(e.tanggal) into bentrok from hrd.rute_pengecualian e
      where e.jenis='Tambah rute' and e.tanggal>=hari_ini and extract(isodow from e.tanggal)=atur.hari and hrd.menit_rute(e.tiba) && hrd.menit_rute(batas);
    if bentrok is not null then
      raise exception 'Jam sudah dipakai oleh jadwal khusus tanggal %.',to_char(bentrok,'DD/MM/YYYY');
    end if;
    insert into hrd.rute_param(hari,outlet,tiba) values(hari,lokasi,batas)
    on conflict on constraint rute_param_pkey do update set outlet=excluded.outlet,tiba=excluded.tiba;
  else
    insert into hrd.rute_pengecualian(tanggal,jenis,keterangan,outlet,tiba)
    values(tanggal,pilihan,keterangan,lokasi,case when pilihan='Tambah rute' then batas else '{}' end)
    on conflict on constraint rute_pengecualian_pkey do update set jenis=excluded.jenis,keterangan=excluded.keterangan,
      outlet=excluded.outlet,tiba=excluded.tiba;
  end if;
end $$;
