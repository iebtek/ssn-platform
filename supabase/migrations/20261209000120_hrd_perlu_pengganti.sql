alter table hrd.karyawan add column tanggal_keluar_tanpa_pengganti date;
create index hrd_karyawan_menggantikan on hrd.karyawan (menggantikan_id) where menggantikan_id is not null;

create function hrd.perlu_pengganti(outlet text)
returns table(id text,nama text,outlet_id text,outlet_nama text,tanggal_keluar date,status text)
language sql stable set search_path = '' as $$
  select k.id,k.nama_lengkap,k.outlet_id,o.nama,k.tanggal_keluar,
    case when k.tanggal_keluar <= (now() at time zone 'Asia/Jakarta')::date then 'Sudah keluar' else 'Segera keluar' end
  from hrd.karyawan k join hrd.outlet o on o.id=k.outlet_id
  where (outlet is null or k.outlet_id=outlet)
    and k.tanggal_keluar between date '2026-11-01' and (now() at time zone 'Asia/Jakarta')::date + 30
    and k.tanggal_keluar is distinct from k.tanggal_keluar_tanpa_pengganti
    and not exists(select from hrd.karyawan g where g.menggantikan_id=k.id and g.id<>k.id)
$$;

create function public.hrd_perlu_pengganti(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform hrd.periksa(array['owner','manager','hrd']::public.peran[]);
  return coalesce((select jsonb_agg(to_jsonb(k) order by k.tanggal_keluar,k.nama,k.id)
    from hrd.perlu_pengganti(data->>'outlet_id') k),'[]');
end $$;

create function public.hrd_tandai_tidak_perlu_pengganti(data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare k hrd.karyawan;
begin
  perform hrd.periksa(array['owner','manager','hrd']::public.peran[]);
  perform from hrd.outlet o join hrd.karyawan c on c.outlet_id=o.id
    where c.id=data->>'id' for no key update of o;
  select * into k from hrd.karyawan where id=data->>'id' for update;
  if not found or not exists(select from hrd.perlu_pengganti(k.outlet_id) p where p.id=k.id) then
    raise exception 'Karyawan tidak ada di daftar Perlu pengganti.';
  end if;
  update hrd.karyawan set tanggal_keluar_tanpa_pengganti=k.tanggal_keluar where id=k.id;
  insert into hrd.karyawan_riwayat(karyawan_id,aksi,sesudah)
    values(k.id,'Tandai tidak perlu pengganti',jsonb_build_object('tanggal_keluar',k.tanggal_keluar,
      'alasan',nullif(btrim(data->>'alasan'),'')));
end $$;

revoke all on function hrd.perlu_pengganti(text) from public,anon,authenticated;
revoke all on function public.hrd_perlu_pengganti(jsonb),public.hrd_tandai_tidak_perlu_pengganti(jsonb) from public,anon;
grant execute on function public.hrd_perlu_pengganti(jsonb),public.hrd_tandai_tidak_perlu_pengganti(jsonb) to authenticated;

create or replace function public.hrd_periksa_pengajuan(data jsonb) returns text
language plpgsql security definer set search_path='' as $$
declare
  p hrd.pengajuan_data;
  k hrd.karyawan;
  catatan_baru text := nullif(btrim(data->>'catatan'),'');
  alamat text;
  pengganti text;
  pilihan text := nullif(btrim(data->>'menggantikan_id'),'');
  sebelum jsonb;
  setuju boolean := (data->>'setuju')::boolean;
begin
  perform hrd.periksa(array['owner','hrd']::public.peran[]);
  select * into p from hrd.pengajuan_data a where a.id=(hrd_periksa_pengajuan.data->>'id')::uuid and a.status='Menunggu' for update;
  if not found or setuju is null then raise exception 'Pengajuan sudah ditangani atau tidak ditemukan.'; end if;
  if not setuju then
    if catatan_baru is null then raise exception 'Isi catatan penolakan.'; end if;
    update hrd.pengajuan_data set status='Ditolak',catatan=catatan_baru,
      pemeriksa_id=auth.uid(),diperiksa_pada=now() where id=p.id;
    return p.karyawan_id;
  end if;
  if p.jenis='perubahan' then
    select * into strict k from hrd.karyawan where id=p.karyawan_id and akun_id=p.pengaju_id for update;
    perform hrd.validasi_pengajuan(p.data,k);
    sebelum := hrd.isi_riwayat(k,p.data);
    perform hrd.simpan_isi(k.id,p.data);
  else
    if not hrd.pendaftar(p.pengaju_id) then raise exception 'Pendaftar sudah tidak aktif.'; end if;
    select alamat_pendaftar into alamat from public.profil where id=p.pengaju_id;
    if p.jenis='daftar_baru' then
      -- Serialkan persetujuan dan keputusan tidak perlu pada outlet yang sama.
      perform from hrd.outlet where id=p.outlet_id for no key update;
      if pilihan is null and exists(select from hrd.perlu_pengganti(p.outlet_id)) then
        raise exception 'Pilih yang digantikan atau Bukan pengganti.';
      end if;
      if pilihan is not null and pilihan <> 'bukan_pengganti' then
        select id into pengganti from hrd.perlu_pengganti(p.outlet_id) where id=pilihan;
        if not found then raise exception 'Pengganti tidak tersedia di outlet pengajuan.'; end if;
      end if;
      if p.data ? 'nik' then perform hrd.validasi_nik(p.data->>'nik',null); end if;
      loop
        insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,wajib_absen,tanggal_tercatat,batas_onboarding,status_onboarding,menggantikan_id)
        values((case when p.outlet_id ~ '^0[0-5]$' then right(p.outlet_id,1) else p.outlet_id end) || '-' ||
          nextval('hrd.nomor_karyawan'),p.outlet_id,btrim(p.data->>'nama_lengkap'),p.data->>'jabatan',true,true,
          coalesce((p.data->>'tanggal_tercatat')::date,(now() at time zone 'Asia/Jakarta')::date),(now() at time zone 'Asia/Jakarta')::date + 5,'Belum selesai',pengganti)
        on conflict(id) do nothing returning * into k;
        exit when found;
      end loop;
      perform hrd.simpan_isi(k.id,p.data);
    else
      select * into k from hrd.karyawan where id=p.karyawan_id and id=data->>'karyawan_id' and outlet_id=p.outlet_id
        and akun_id is null and tampil_di_web
        and (tanggal_keluar is null or tanggal_keluar >= (now() at time zone 'Asia/Jakarta')::date) for update;
      if not found then raise exception 'Pilih karyawan dari outlet pengajuan.'; end if;
      sebelum := (hrd.proyeksi(k,false)-'pilihan_pendaftar') || jsonb_build_object('email',k.email);
    end if;
    perform hrd.aktifkan_crew(k.id,p.pengaju_id,alamat,p.jenis='hubungkan_akun');
  end if;
  select * into strict k from hrd.karyawan where id=k.id;
  insert into hrd.karyawan_riwayat(karyawan_id,aksi,sebelum,sesudah)
    values(k.id,p.jenis,sebelum,case
      when p.jenis='perubahan' then hrd.isi_riwayat(k,p.data)
      when p.jenis='hubungkan_akun' then (hrd.proyeksi(k,false)-'pilihan_pendaftar') || jsonb_build_object('email',k.email)
      else hrd.proyeksi(k,false)-'pilihan_pendaftar' end);
  update hrd.pengajuan_data set status='Disetujui', karyawan_id=k.id, catatan=catatan_baru,
    pemeriksa_id=auth.uid(),diperiksa_pada=now() where id=p.id;
  return k.id;
end $$;
