begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(23);

-- Definisi sebelum P133 disalin dari migrasi 20261221008800 untuk pembanding.
create function pg_temp.rekap_lama(p_bulan date,p_outlet text default null,p_karyawan text default null)
returns jsonb language plpgsql stable security definer set search_path='' set jit=off as $$
declare
  sekarang timestamptz := statement_timestamp();
  hari date := (sekarang at time zone 'Asia/Jakarta')::date;
  akhir date;
begin
  perform hrd.periksa(array['owner','manager','hrd']::public.peran[]);
  if p_bulan is null or p_bulan<>date_trunc('month',p_bulan::timestamp)::date or p_bulan>hari then
    raise exception 'Pilih bulan kalender sampai bulan ini.';
  end if;
  akhir:=least(hari,(p_bulan+interval '1 month - 1 day')::date);
  return jsonb_build_object('sampai',akhir,
    'tertutup',hrd.riwayat_periode_tertutup(p_bulan) is true,
    'outlet',coalesce((select jsonb_agg(jsonb_build_object('id',o.id,'nama',o.nama) order by o.id)
      from hrd.outlet o where o.id<>'HO'),'[]'),
    'orang',coalesce((select jsonb_agg(jsonb_build_object('id',k.id,'nama',k.nama_lengkap,
      'outlet_id',k.outlet_id,'outlet',o.nama,'hari',data.hari) order by k.nama_lengkap,k.id)
      from hrd.karyawan k join hrd.outlet o on o.id=k.outlet_id
      cross join lateral (
        select jsonb_agg(b.isi || jsonb_build_object('sebab',coalesce(h.sebab,'{}'),'perlu_dicek',coalesce(h.perlu_dicek,false),
          'revisi',h.revisi,'outlet',coalesce(ol.nama,o.nama),'belum_absen',b.belum_absen,
          'jejak',case when p_karyawan is not null then coalesce((
            select jsonb_agg(jsonb_build_object('jenis',a.jenis,'putusan',a.putusan,'alasan',a.alasan,
              'dibuat',a.dibuat,'atribut',a.atribut,'sebab',a.sebab,
              'peran_pelaku',coalesce(a.peran_pelaku,'hrd')) order by a.dibuat desc)
            from hrd.p48_putusan a where a.sumber='crew' and a.subjek=k.id and a.tanggal=d.tanggal
          ),'[]') else '[]'::jsonb end) order by d.tanggal desc) hari
        from (select g::date tanggal from generate_series(greatest(p_bulan,k.tanggal_tercatat)::timestamp,
          least(akhir,k.tanggal_keluar)::timestamp,interval '1 day') g) d
        cross join lateral hrd.p48_kalender_hari(k.id,k.outlet_id,d.tanggal,sekarang) b
        left join lateral (
          select hasil.* from hrd.p48_hari(k.id,d.tanggal) hasil
          where b.isi->>'masuk' is not null and b.isi->>'pulang' is not null
          offset 0
        ) h on true
        left join hrd.outlet ol on ol.id=b.isi->>'outlet_id'
        where p_outlet is null or b.isi->>'outlet_id'=p_outlet
      ) data
      where (p_karyawan is null or k.id=p_karyawan) and k.outlet_id<>'HO' and data.hari is not null
        -- Crew dari Outlet lain tetap perlu dipertimbangkan jika absen di Outlet yang dipilih.
        and (p_outlet is null or k.outlet_id=p_outlet or exists (
          select from hrd.absen_kejadian a
          where a.subjek_id=k.id and a.outlet_id=p_outlet and a.tanggal between p_bulan and akhir
        ))
        and (k.tampil_di_web or k.wajib_absen or exists (select from hrd.absen_kejadian a
          where a.subjek_id=k.id and a.tanggal between p_bulan and akhir))
    ),'[]'));
end $$;

with akun_uji as (
  insert into public.undangan(alamat,peran)
  select 'qa-p133-'||peran||chr(64)||'example.test',peran::public.peran
  from (values ('manager'),('finance')) a(peran)
  returning alamat
)
insert into auth.users(id,email,raw_app_meta_data)
select md5(alamat)::uuid,alamat,'{"provider":"google"}' from akun_uji;
insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,wajib_absen,tanggal_tercatat)
select 'P133-'||i,lpad((i%6)::text,2,'0'),'Crew Uji '||i,'Staff',true,true,date '2023-12-01'
from generate_series(1,82) i;

with versi as (
  insert into hrd.jadwal_outlet_versi(outlet_id,berlaku_mulai,alasan,peran_penyimpan)
  select lpad(i::text,2,'0'),tanggal,'Jadwal uji P133','hrd'
  from generate_series(0,5) i
  cross join (values (date '2023-12-01'),(date '2024-01-16')) hari(tanggal)
  returning id,outlet_id,berlaku_mulai
)
insert into hrd.jadwal_outlet_anggota(versi_id,posisi,karyawan_id,nama,jabatan,outlet_asal,tampil,pola)
select v.id,row_number() over (partition by v.id order by k.id),k.id,k.nama_lengkap,k.jabatan,k.outlet_id,true,
  case when v.berlaku_mulai=date '2024-01-16' then '1010101' else '1111100' end
from versi v join hrd.karyawan k on k.outlet_id=v.outlet_id and k.id like 'P133-%';

insert into hrd.absen_kejadian(id,jenis,pelaku_id,subjek_id,outlet_id,tanggal,waktu,diterima_pada,offline,lokasi,foto,perlu_dicek)
select gen_random_uuid(),e.jenis,k.id,k.id,case when i=1 then '02' else k.outlet_id end,
  date '2024-01-08',(date '2024-01-08'+e.pukul) at time zone 'Asia/Jakarta',
  statement_timestamp(),false,'dalam_radius','p133/'||i||'/'||e.jenis,false
from generate_series(1,9) i join hrd.karyawan k on k.id='P133-'||i
cross join (values ('masuk',time '08:00'),('pulang',time '16:00')) e(jenis,pukul)
where i<9 or e.jenis='masuk';

update hrd.karyawan set tanggal_tercatat=date '2024-01-15' where id='P133-10';
update hrd.karyawan set tanggal_keluar=date '2024-01-16' where id='P133-11';

-- Outlet nonaktif, posisi duplikat, dan versi baru yang efektif pada hari yang sama.
insert into hrd.outlet(id,nama,aktif) values ('P133-X','Outlet Jadwal Uji P133',false);
with versi as (
  insert into hrd.jadwal_outlet_versi(outlet_id,berlaku_mulai,alasan,peran_penyimpan)
  values ('P133-X',date '2024-01-16','Versi lama uji P133','hrd') returning id
)
insert into hrd.jadwal_outlet_anggota(versi_id,posisi,karyawan_id,nama,jabatan,outlet_asal,tampil,pola)
select id,1,'P133-12','Crew Uji 12','Staff','00',true,'1111111' from versi;
with versi as (
  insert into hrd.jadwal_outlet_versi(outlet_id,berlaku_mulai,alasan,peran_penyimpan)
  values ('P133-X',date '2024-01-16','Versi terbaru uji P133','hrd') returning id
)
insert into hrd.jadwal_outlet_anggota(versi_id,posisi,karyawan_id,nama,jabatan,outlet_asal,tampil,pola)
select id,posisi,karyawan_id,'Crew Uji P133','Staff','00',false,pola from versi
cross join (values (1,'P133-12','0000000'),(2,'P133-12','1111111'),(3,'P133-18','1111111')) a(posisi,karyawan_id,pola);

insert into hrd.p48_putusan(jenis,sumber,subjek,tanggal,putusan,alasan,bukti,akun,dibuat,peran_pelaku)
select 'foto','crew',a.subjek_id,a.tanggal,'tolak','Foto uji P133',array_agg(a.id),
  md5('qa-p133-manager'||chr(64)||'example.test')::uuid,'2024-01-08 12:00:00+00','owner'
from hrd.absen_kejadian a where a.subjek_id in ('P133-1','P133-7') group by a.subjek_id,a.tanggal;
update hrd.absen_kejadian set lokasi='gps_gagal',perlu_dicek=true
where subjek_id='P133-1' and jenis='masuk';

insert into hrd.pengajuan(nomor,jenis,rincian,pengaju,outlet_id,tanggal,kelompok,sebab,alasan,status,banding_ditolak_pada)
values ('P133-IZIN','izin','tidak_masuk','P133-1','01',date '2024-01-09',gen_random_uuid(),
    'sakit','Izin uji P133','Disetujui',null),
  ('P133-BANDING','banding','penolakan_absen','P133-1','01',date '2024-01-08',gen_random_uuid(),
    null,'Banding uji P133','Menunggu HRD','2024-01-08 12:00:00+00'),
  ('P133-IZIN-KINI','izin','tidak_masuk','P133-1','01',(statement_timestamp() at time zone 'Asia/Jakarta')::date,
    gen_random_uuid(),'pribadi','Izin bulan ini uji P133','Disetujui',null);

set local role authenticated;
select set_config('request.jwt.claim.sub',md5('qa-p133-manager'||chr(64)||'example.test')::uuid::text,true);

with bulan as (
  select * from (values ('Desember',date '2023-12-01'),('Januari',date '2024-01-01'),
    ('bulan berjalan',date_trunc('month',statement_timestamp() at time zone 'Asia/Jakarta')::date)) b(label,tanggal)
), filter as (
  select * from (values ('semua outlet',null::text,null::text),('outlet 01','01',null),
    ('satu karyawan',null,'P133-1'),('karyawan di outlet kejadian','02','P133-1')) f(label,outlet,karyawan)
)
select ok(public.hrd_p48_rekap(b.tanggal,f.outlet,f.karyawan)=pg_temp.rekap_lama(b.tanggal,f.outlet,f.karyawan),
  'JSON identik untuk '||b.label||' / '||f.label)
from bulan b cross join filter f;

with detail as (
  select h from jsonb_array_elements(public.hrd_p48_rekap(date '2024-01-01',null,'P133-1')->'orang'->0->'hari') h
)
select is((select jsonb_build_array(h->>'outlet_id',h->>'penolakan',h->'perlu_dicek',
    h->'banding'->0->>'status',h->'jejak'->0->>'peran_pelaku')
  from detail where h->>'tanggal'='2024-01-08'),
  '["02","foto_ditolak",true,"Menunggu HRD","owner"]'::jsonb,
  'Kejadian lintas Outlet membawa penolakan foto, tanda periksa, Banding dan jejak')
union all
select is((select h->>'izin_hari' from detail where h->>'tanggal'='2024-01-09'),
  'sakit','Skenario izin tanpa kejadian muncul pada rincian');

select is((public.hrd_p48_rekap(date '2024-01-01',null,'P133-10')->'orang'->0->'hari'->-1->>'tanggal'),
  '2024-01-15','Hari pertama mengikuti tanggal tercatat');
select is((public.hrd_p48_rekap(date '2024-01-01',null,'P133-11')->'orang'->0->'hari'->0->>'tanggal'),
  '2024-01-16','Hari terakhir mengikuti tanggal keluar');

with detail as (
  select h from jsonb_array_elements(public.hrd_p48_rekap(date '2024-01-01',null,'P133-12')->'orang'->0->'hari') h
)
select is((select array_agg(h->>'jadwal' order by h->>'tanggal') from detail
    where h->>'tanggal' in ('2024-01-15','2024-01-16')),
  array['masuk','libur'],'Tanggal efektif versi terbaru berlaku dan anggota duplikat memakai posisi pertama');
select is((select h->>'jadwal'
  from jsonb_array_elements(public.hrd_p48_rekap(date '2024-01-01',null,'P133-18')->'orang'->0->'hari') h
  where h->>'tanggal'='2024-01-16'),
  'masuk','Masuk di Outlet lain mengungguli Libur di Outlet induk');

select set_config('request.jwt.claim.sub',md5('qa-p133-finance'||chr(64)||'example.test')::uuid::text,true);
select throws_ok($$select pg_temp.rekap_lama(date '2024-01-01',null,null)$$,
  '42501','AKSES_DITOLAK','Fungsi lama menolak Finance');
select throws_ok($$select public.hrd_p48_rekap(date '2024-01-01')$$,
  '42501','AKSES_DITOLAK','Fungsi baru menolak Finance');
reset role;

select ok(has_function_privilege('authenticated','public.hrd_p48_rekap(date,text,text)','EXECUTE'),
  'Authenticated tetap punya hak memanggil RPC');
select ok(not has_function_privilege('anon','public.hrd_p48_rekap(date,text,text)','EXECUTE'),
  'Anon tetap tidak punya hak memanggil RPC');
select ok((select prosecdef and proconfig @> array['search_path=""','jit=off']
  from pg_proc where oid='public.hrd_p48_rekap(date,text,text)'::regprocedure),
  'Security definer, search_path kosong dan JIT off tetap berlaku');

select * from finish();
rollback;
