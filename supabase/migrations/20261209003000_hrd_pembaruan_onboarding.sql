-- Jalur persetujuan memakai inisialisasi yang sama dengan jalur tambah baru kelak.
create function hrd.mulai_langkah_karyawan(karyawan text, waktu timestamptz)
returns void language sql volatile set search_path='' as $$
  insert into hrd.onboarding_langkah (karyawan_id,langkah,mulai)
  select karyawan,n,waktu from generate_series(1,7) n on conflict do nothing;
$$;
revoke all on function hrd.mulai_langkah_karyawan(text,timestamptz) from public,anon,authenticated;


create or replace function hrd.mulai_onboarding() returns trigger
language plpgsql set search_path = '' as $$
declare karyawan text;
begin
  if new.jenis <> 'daftar_baru' or new.status <> 'Disetujui' or old.status = 'Disetujui' then return new; end if;
  karyawan := coalesce(new.karyawan_id, (select id from hrd.karyawan where akun_id = new.pengaju_id));
  if karyawan is null then raise exception 'KARYAWAN_ONBOARDING_TIDAK_DITEMUKAN'; end if;
  perform hrd.mulai_langkah_karyawan(karyawan,coalesce(new.diperiksa_pada,statement_timestamp()));
  return new;
end $$;


create function public.hrd_mulai_pembaruan_lama() returns integer
language plpgsql security definer set search_path='' as $$
declare jumlah integer;
begin
  perform hrd.periksa(array['owner','hrd']::public.peran[]);
  -- Selaraskan pemilihan kandidat dengan persetujuan yang sedang membuat langkah.
  lock table hrd.onboarding_langkah in share row exclusive mode;
  with ditambah as (
    insert into hrd.onboarding_langkah (karyawan_id,langkah,mulai)
    select k.id,n,statement_timestamp() from hrd.karyawan k cross join generate_series(2,4) n
    where (k.tanggal_keluar is null or k.tanggal_keluar >= (now() at time zone 'Asia/Jakarta')::date)
      and not exists(select from hrd.onboarding_langkah l where l.karyawan_id=k.id)
    on conflict do nothing returning karyawan_id
  ) select count(distinct karyawan_id) into jumlah from ditambah;
  return jumlah;
end $$;
revoke all on function public.hrd_mulai_pembaruan_lama() from public,anon,authenticated;
grant execute on function public.hrd_mulai_pembaruan_lama() to authenticated;


create or replace function public.hrd_status_pengajuan() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not hrd.pendaftar(auth.uid()) then perform hrd.periksa_team_outlet(); end if;
  return (select (to_jsonb(p) - 'data' - 'pengaju_id' - 'karyawan_id' - 'pemeriksa_id')
    || case when p.jenis='daftar_baru' and p.status='Ditolak'
      then jsonb_build_object('nama_lengkap',p.data->>'nama_lengkap','jabatan',p.data->>'jabatan')
      else '{}'::jsonb end from (
    select * from hrd.pengajuan_data where pengaju_id=auth.uid() order by dibuat_pada desc,id desc limit 1
  ) p where p.jenis <> 'perubahan' or p.status in ('Menunggu','Ditolak'));
end $$;

create or replace function hrd.langkah_onboarding(karyawan text)
returns table (langkah smallint, mulai timestamptz, selesai timestamptz, tuntas boolean, dibaca integer, total integer)
language sql stable set search_path = '' as $$
  with panduan as (
    select kat.langkah, c.versi_id, c.dikonfirmasi
    from hrd.panduan_karyawan(karyawan) d join hrd.kategori_dokumen kat on kat.id=d.kategori_id
    left join hrd.dokumen_konfirmasi c on c.karyawan_id = karyawan and c.versi_id = d.versi_konfirmasi_id
    where d.ikut_onboarding and kat.langkah is not null
  ), bacaan as (
    select panduan.langkah,
      count(*)::integer as total, count(versi_id)::integer as dibaca, max(dikonfirmasi) as terakhir
      from panduan group by 1
  ), progres as (
    select l.langkah, l.mulai, case
      when l.langkah = 1 and nullif(btrim(k.nama_lengkap),'') is not null
        and k.tempat_lahir is not null and k.tanggal_lahir is not null and nullif(btrim(k.alamat),'') is not null
        and k.jenis_kelamin is not null and k.ukuran_seragam is not null
        and nullif(btrim(r.nik),'') is not null then l.mulai
      when l.langkah in (2,3) then case
        when b.total = b.dibaca then b.terakhir
        when b.total is null and not exists (
          select from hrd.onboarding_langkah awal where awal.karyawan_id=l.karyawan_id and awal.langkah=1
        ) then l.mulai
      end
      when l.langkah = 4 then s.ditandatangani
      else l.selesai end as selesai, b.dibaca, b.total
    from hrd.onboarding_langkah l join hrd.karyawan k on k.id = l.karyawan_id
    left join hrd.karyawan_rahasia r on r.karyawan_id = l.karyawan_id
    left join bacaan b on b.langkah = l.langkah
    left join hrd.spk s on s.karyawan_id = l.karyawan_id
    where l.karyawan_id = karyawan
  )
  select p.langkah,p.mulai,p.selesai,p.selesai is not null,case when p.langkah in (2,3) then coalesce(p.dibaca,0) end,
    case when p.langkah in (2,3) then coalesce(p.total,0) end from progres p order by p.langkah
$$;

create or replace function public.hrd_onboarding_saya(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare karyawan text := hrd.karyawan_komunikasi();
begin
  perform hrd.periksa_team_outlet(array['owner','manager','hrd']);
  return (
    select jsonb_build_object('id', k.id, 'nama', coalesce(nullif(k.nama_panggilan, ''), k.nama_lengkap),
      'outlet', o.nama, 'jabatan', k.jabatan,
      'judul_spk', (select min(d.judul)
        from hrd.dokumen d join hrd.kategori_dokumen kat on kat.id=d.kategori_id
        where kat.template_spk and kat.aktif and not d.tidak_ada_di_drive and d.versi_tampil_id is not null
        having count(*)=1),
      'langkah', (select jsonb_agg(to_jsonb(l) || jsonb_build_object(
        'nama_kategori',hrd.nama_kategori_onboarding(hrd.kelompok_karyawan(k.outlet_id),l.langkah),
        'bacaan_berikutnya', case when l.langkah in (2,3) then (
          select jsonb_build_object('id',d.id,'judul',d.judul)
          from hrd.panduan_karyawan(k.id) d join hrd.kategori_dokumen kat on kat.id=d.kategori_id
          where d.ikut_onboarding and kat.langkah=l.langkah and not exists(
            select from hrd.dokumen_konfirmasi c where c.karyawan_id=k.id and c.versi_id=d.versi_konfirmasi_id
          ) order by kat.urutan,d.judul,d.id limit 1
        ) end) order by l.langkah) from hrd.langkah_onboarding(k.id) l),
      'spk', (select id from hrd.spk where karyawan_id = k.id))
    from hrd.karyawan k join hrd.outlet o on o.id = k.outlet_id
    where k.id = karyawan and exists (select from hrd.onboarding_langkah l where l.karyawan_id = k.id));
end $$;

create or replace function hrd.ringkasan_onboarding(karyawan text) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'mulai',min(l.mulai),'jumlah',count(*) filter(where l.tuntas),
    'selesai',case when bool_and(l.tuntas) then max(l.selesai) end,
    'langkah',jsonb_agg(to_jsonb(l) || jsonb_build_object(
      'nama_kategori',hrd.nama_kategori_onboarding(hrd.kelompok_karyawan(k.outlet_id),l.langkah)) order by l.langkah),
    'spk',(select id from hrd.spk s where s.karyawan_id=karyawan),
    'kelompok',hrd.kelompok_karyawan(k.outlet_id))
  from hrd.karyawan k cross join lateral hrd.langkah_onboarding(k.id) l
  where k.id=karyawan group by k.outlet_id
$$;

create or replace function public.hrd_ringkasan_onboarding(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform hrd.periksa(array['owner','manager','hrd']::public.peran[]);
  return (with berjalan as materialized (
    select k.id,k.nama_lengkap as nama,k.outlet_id,o.nama as outlet,
      p->>'kelompok' as kelompok,(p->>'mulai')::timestamptz as mulai,(p->>'jumlah')::int as jumlah,
      case when jsonb_array_length(p->'langkah') > 3
        and now() > (p->>'mulai')::timestamptz + interval '5 days' then 'lewat_5_hari'
        when not exists (select from jsonb_array_elements(p->'langkah') l
                         where (l->>'langkah')::int <= 4 and not (l->>'tuntas')::boolean) then 'menunggu_hrd'
        else 'menunggu_karyawan' end as yang_ditunggu,
      exists (select from jsonb_array_elements(p->'langkah') l
              where (l->>'langkah')::int = 3 and (l->>'total')::int = 0 and not (l->>'tuntas')::boolean) as sop_kosong,
      jsonb_array_length(p->'langkah') as total,p->'langkah' as langkah
    from hrd.karyawan k join hrd.outlet o on o.id=k.outlet_id
    cross join lateral hrd.ringkasan_onboarding(k.id) progres(p)
    where (k.tanggal_keluar is null or k.tanggal_keluar >= (now() at time zone 'Asia/Jakarta')::date)
      and p->'langkah' is not null and p->>'selesai' is null)
  select jsonb_build_object(
    'berjalan',coalesce((select jsonb_agg(to_jsonb(b)-'sop_kosong'-'langkah' order by mulai,id) from berjalan b),'[]'),
    'kelompok_tanpa_sop',coalesce((select jsonb_agg(kelompok order by kelompok)
      from (select distinct kelompok from berjalan where sop_kosong) g),'[]'),
    'bacaan_kosong',coalesce((select jsonb_agg(to_jsonb(kosong) order by kelompok,langkah) from (
      select distinct b.kelompok,(l->>'langkah')::int as langkah,l->>'nama_kategori' as nama_kategori
      from berjalan b cross join lateral jsonb_array_elements(b.langkah) l
      where (l->>'langkah')::int in (2,3) and (l->>'total')::int=0 and not (l->>'tuntas')::boolean
    ) kosong),'[]')));
end $$;

create or replace function public.hrd_daftar_karyawan() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare admin boolean := public.peran_saya() in ('owner','hrd');
begin
  perform hrd.periksa(array['owner','hrd','manager']::public.peran[]);
  return jsonb_build_object(
    'karyawan', coalesce((
      select jsonb_agg(hrd.proyeksi(k,false) || jsonb_build_object(
        'onboarding_jumlah', progres.jumlah,
        'onboarding_total', progres.total,
        'onboarding_selesai', coalesce(progres.jumlah = progres.total,false)
      ) order by k.nama_lengkap,k.id)
      from hrd.karyawan k
      cross join lateral (
        select case when count(*) > 0 then count(*) filter (where l.tuntas) end as jumlah, count(*) as total
        from hrd.langkah_onboarding(k.id) l
      ) progres
    ),'[]'),
    'pengajuan', case when admin then coalesce((
      select jsonb_agg(jsonb_build_object('id',p.id,'jenis',p.jenis,
        'nama_lengkap',coalesce(k.nama_lengkap,p.data->>'nama_lengkap'),'outlet_id',p.outlet_id,'jabatan',coalesce(k.jabatan,p.data->>'jabatan'),
        'dibuat_pada',p.dibuat_pada) order by p.dibuat_pada)
      from hrd.pengajuan_data p left join hrd.karyawan k on k.id=p.karyawan_id where p.status='Menunggu'
    ),'[]') else '[]'::jsonb end,
    'pengelola', case when public.peran_saya()='owner' then coalesce((
      select jsonb_agg(to_jsonb(u) order by u.alamat)
      from public.undangan u where u.peran<>'crew' and not exists(
        select from hrd.karyawan k left join public.profil p on p.id=k.akun_id
        where p.undangan_id=u.id or k.email=u.alamat)
    ),'[]'::jsonb) else '[]'::jsonb end,
    'sudah_impor', exists(select from hrd.impor_awal));
end $$;
