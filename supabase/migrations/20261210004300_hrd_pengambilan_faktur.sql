create table hrd.ambil_barang (
  faktur_id uuid primary key references ck.faktur on delete cascade,
  tanggal date not null,
  outlet_id text references hrd.titik_logistik,
  alamat text,
  catatan text not null default '' check (char_length(catatan)<=500),
  perlu_atur_ulang boolean not null default false,
  status text not null default 'Menunggu'
    check (status in ('Menunggu','Menunggu konfirmasi','Terambil','Tidak terambil','Dikecualikan','Dibatalkan')),
  hasil text check (hasil in ('Sudah diambil','Tidak bisa diambil')),
  alasan text check (alasan in ('Supplier tutup','Barang belum siap','Lainnya')),
  keterangan text,
  dilaporkan_oleh uuid references auth.users,
  dilaporkan_pada timestamptz,
  di_luar_jadwal boolean not null default false,
  foto text unique,
  lintang double precision,
  bujur double precision,
  keputusan text check (keputusan in ('Terima','Tolak')),
  diputuskan_pada timestamptz,
  koreksi text check (koreksi in ('Terambil','Tidak terambil','Dikecualikan','Dibatalkan')),
  alasan_koreksi text,
  dikoreksi_oleh uuid references auth.users,
  dikoreksi_pada timestamptz,
  check ((outlet_id is null) = (alamat is not null)),
  check (alamat is null or char_length(btrim(alamat)) between 1 and 500)
);
alter table hrd.ambil_barang enable row level security;
create index ambil_barang_tanggal on hrd.ambil_barang(tanggal desc,faktur_id);

create function hrd.status_ambil(ambil hrd.ambil_barang, status_faktur text, sekarang timestamptz)
returns text language sql stable set search_path='' as $$
  select case
    when status_faktur='Void' then 'Dibatalkan'
    when ambil.koreksi is not null then ambil.koreksi
    when ambil.status='Dibatalkan' then ambil.status
    when ambil.perlu_atur_ulang then 'Perlu atur ulang'
    when exists(select from hrd.rute_pengecualian e where e.tanggal=ambil.tanggal and e.jenis in ('Tidak jalan','Diganti'))
      then 'Dikecualikan'
    when ambil.status='Menunggu' and ambil.tanggal<(sekarang at time zone 'Asia/Jakarta')::date
      then 'Tidak terambil'
    when ambil.status='Menunggu konfirmasi' and ambil.dilaporkan_pada<=sekarang-interval '72 hours'
      then 'Dikecualikan'
    else ambil.status end
$$;

create function hrd.periksa_tanggal_ambil(tanggal date) returns void
language plpgsql stable set search_path='' as $$
begin
  if tanggal<(statement_timestamp() at time zone 'Asia/Jakarta')::date then
    raise exception 'Tanggal pengambilan sudah lewat. Pilih hari rute mulai hari ini.';
  end if;
  if tanggal is null or not exists(select from hrd.rute_logistik(tanggal) r where r.berangkat is not null) then
    raise exception 'Pilih tanggal hari rute Logistik.';
  end if;
end $$;

-- Pakai simpan Faktur yang sudah ada dalam transaksi RPC yang sama. Tidak menyalin aturan stok, nota, dan bayar.
alter function public.ck_simpan_faktur(jsonb) set schema ck;
alter function ck.ck_simpan_faktur(jsonb) rename to simpan_faktur_pembelian;
revoke all on function ck.simpan_faktur_pembelian(jsonb) from public,anon,authenticated;

create function public.ck_simpan_faktur(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  hasil jsonb;
  pengambilan jsonb := data->'pengambilan';
  id_faktur uuid;
  faktur ck.faktur;
  tanggal date;
  tujuan text;
  alamat text;
  catatan text;
begin
  hasil:=ck.simpan_faktur_pembelian(data-'pengambilan');
  id_faktur:=(hasil->>'id')::uuid;
  if not (data ? 'pengambilan') and not exists(select from hrd.ambil_barang a where a.faktur_id=id_faktur)
    then return hasil; end if;
  select * into strict faktur from ck.faktur f where f.id=id_faktur;
  if data ? 'pengambilan' then
    if public.peran_saya() is distinct from 'purchasing'::public.peran or faktur.dibuat_oleh is distinct from auth.uid() then
      raise exception using errcode='42501',message='AKSES_DITOLAK';
    end if;
    if pengambilan='null'::jsonb then
      delete from hrd.ambil_barang a where a.faktur_id=id_faktur;
      return hasil;
    end if;
    if jsonb_typeof(pengambilan) is distinct from 'object' then raise exception 'Pengambilan belum valid.'; end if;
    tanggal:=nullif(pengambilan->>'tanggal','')::date;
    tujuan:=pengambilan->>'tujuan';
    alamat:=nullif(btrim(pengambilan->>'alamat'),'');
    catatan:=coalesce(btrim(pengambilan->>'catatan'),'');
    perform pg_advisory_xact_lock(hashtext('hrd.rute_logistik'));
    perform hrd.periksa_tanggal_ambil(tanggal);
    if tujuan='lain' then
      if alamat is null then raise exception 'Isi alamat tujuan pengambilan.'; end if;
      tujuan:=null;
    else
      if not exists(select from hrd.titik_logistik t join hrd.outlet o on o.id=t.outlet_id where o.id=tujuan and o.aktif) then
        raise exception 'Pilih tujuan pengantaran.';
      end if;
      alamat:=null;
    end if;
    if greatest(char_length(alamat),char_length(catatan))>500 then raise exception 'Alamat dan catatan maksimal 500 karakter.'; end if;
    insert into hrd.ambil_barang(faktur_id,tanggal,outlet_id,alamat,catatan)
    values(id_faktur,tanggal,tujuan,alamat,catatan)
    on conflict (faktur_id) do update set tanggal=excluded.tanggal,outlet_id=excluded.outlet_id,
      alamat=excluded.alamat,catatan=excluded.catatan;
  elsif faktur.status='Diterima' then
    perform pg_advisory_xact_lock(hashtext('hrd.rute_logistik'));
    update hrd.ambil_barang a set perlu_atur_ulang=true
    where a.faktur_id=id_faktur and (a.tanggal<(statement_timestamp() at time zone 'Asia/Jakarta')::date or
      not exists(select from hrd.rute_logistik(a.tanggal) r where r.berangkat is not null));
  end if;
  return hasil;
end $$;

create function public.hrd_jadwalkan_ulang_ambil(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  faktur uuid := (data->>'id')::uuid;
  tanggal_baru date := nullif(data->>'tanggal','')::date;
begin
  perform hrd.periksa(array['purchasing']::public.peran[]);
  perform 1 from ck.faktur f where f.id=faktur and f.dibuat_oleh=auth.uid() and f.status='Diterima' for share;
  if not found then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
  perform pg_advisory_xact_lock(hashtext('hrd.rute_logistik'));
  perform hrd.periksa_tanggal_ambil(tanggal_baru);
  update hrd.ambil_barang a set tanggal=tanggal_baru,perlu_atur_ulang=false
  where a.faktur_id=faktur and a.perlu_atur_ulang and a.status='Menunggu' and a.koreksi is null;
  if not found then raise exception 'Pengambilan sudah tidak perlu diatur ulang.'; end if;
end $$;

create function hrd.barang_ambil(id uuid) returns jsonb
language sql stable set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object('nama',b.nama,'jumlah',l.qty_diterima,'satuan',l.satuan)
    order by l.urutan),'[]') from ck.faktur_baris l join ck.bahan b on b.id=l.bahan_id
    where l.faktur_id=barang_ambil.id and coalesce(l.qty_diterima,0)>0
$$;

create function public.hrd_pengambilan_faktur(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  faktur uuid := nullif(data->>'id','')::uuid;
  pengambilan jsonb;
begin
  perform hrd.periksa(array['purchasing']::public.peran[]);
  if faktur is not null then
    select to_jsonb(a)||jsonb_build_object('tujuan',coalesce(a.outlet_id,'lain'),
      'status',hrd.status_ambil(a,f.status,statement_timestamp()),
      'nomor',f.nomor,'supplier',s.nama,'barang',hrd.barang_ambil(f.id))
    into pengambilan from hrd.ambil_barang a join ck.faktur f on f.id=a.faktur_id
    left join ck.supplier s on s.id=f.supplier_id
    where a.faktur_id=faktur and f.dibuat_oleh=auth.uid();
  end if;
  return jsonb_build_object('pengambilan',pengambilan,'hari_ini',(statement_timestamp() at time zone 'Asia/Jakarta')::date,
    'boleh_atur',faktur is null or exists(select from ck.faktur f where f.id=faktur and f.dibuat_oleh=auth.uid() and f.status='Draf'),
    'hari',(select coalesce(jsonb_agg(p.hari order by p.hari),'[]') from hrd.rute_param p),
    'pengecualian',(select coalesce(jsonb_object_agg(e.tanggal,e.jenis),'{}') from hrd.rute_pengecualian e),
    'tujuan',(select coalesce(jsonb_agg(jsonb_build_object('id',o.id,'nama',o.nama) order by o.id),'[]')
      from hrd.titik_logistik t join hrd.outlet o on o.id=t.outlet_id where o.aktif));
end $$;

create function public.hrd_konfirmasi_ambil(data jsonb) returns text
language plpgsql security definer set search_path='' as $$
declare
  faktur uuid := (data->>'id')::uuid;
  pilihan text := data->>'keputusan';
  dokumen ck.faktur;
  ambil hrd.ambil_barang;
  status_baru text;
begin
  perform hrd.periksa(array['purchasing']::public.peran[]);
  select * into dokumen from ck.faktur f where f.id=faktur and f.dibuat_oleh=auth.uid() for share;
  if not found then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
  if coalesce(pilihan,'') not in ('Terima','Tolak') then raise exception 'Pilih Terima atau Tolak.'; end if;
  select * into ambil from hrd.ambil_barang a where a.faktur_id=faktur for update;
  if not found or dokumen.status<>'Diterima'
    or hrd.status_ambil(ambil,dokumen.status,statement_timestamp())<>'Menunggu konfirmasi' then
    raise exception 'Laporan sudah tidak menunggu konfirmasi.';
  end if;
  status_baru:=case when pilihan='Terima' then 'Dikecualikan' else 'Tidak terambil' end;
  update hrd.ambil_barang a set keputusan=pilihan,diputuskan_pada=statement_timestamp(),status=status_baru
    where a.faktur_id=faktur;
  return status_baru;
end $$;

revoke all on function hrd.status_ambil(hrd.ambil_barang,text,timestamptz), hrd.periksa_tanggal_ambil(date),
  hrd.barang_ambil(uuid), public.ck_simpan_faktur(jsonb), public.hrd_pengambilan_faktur(jsonb),
  public.hrd_konfirmasi_ambil(jsonb), public.hrd_jadwalkan_ulang_ambil(jsonb) from public,anon,authenticated;
grant execute on function public.ck_simpan_faktur(jsonb), public.hrd_pengambilan_faktur(jsonb),
  public.hrd_konfirmasi_ambil(jsonb), public.hrd_jadwalkan_ulang_ambil(jsonb) to authenticated;
