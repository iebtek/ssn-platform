-- Catat satu peristiwa untuk setiap perubahan konfigurasi akses yang berhasil.
create table public.hrd_riwayat_akses (
  id bigint generated always as identity primary key,
  undangan_id uuid not null,
  waktu timestamptz not null default clock_timestamp(),
  pelaku_id uuid,
  peran_pelaku public.peran,
  alamat_samar text not null,
  aksi text not null check (aksi in ('diundang','ganti_peran','dicabut','diaktifkan','resign','aktif_kembali')),
  peran_lama public.peran,
  peran_baru public.peran,
  aktif_lama boolean,
  aktif_baru boolean,
  transaksi xid8 not null default pg_current_xact_id()
);
create index hrd_riwayat_akses_undangan on public.hrd_riwayat_akses (undangan_id, id desc);
alter table public.hrd_riwayat_akses enable row level security;
revoke all on public.hrd_riwayat_akses from public, anon, authenticated, service_role;
grant select on public.hrd_riwayat_akses to authenticated, service_role;

create function hrd.samarkan_alamat(alamat text) returns text
language sql immutable strict set search_path='' as $$
  select left(split_part(alamat,'@',1), greatest(0, least(3, length(split_part(alamat,'@',1)) - 1)))
    || '•••@' || split_part(alamat,'@',2)
$$;

create function hrd.riwayat_akses_crew(id_undangan uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select not exists (select from public.undangan u where u.id=id_undangan and u.peran<>'crew')
$$;

revoke all on function hrd.samarkan_alamat(text), hrd.riwayat_akses_crew(uuid) from public, anon, authenticated, service_role;
grant execute on function hrd.riwayat_akses_crew(uuid) to authenticated;

create policy baca_riwayat_akses on public.hrd_riwayat_akses for select to authenticated using (
  (select public.peran_saya())='owner'
  or ((select public.peran_saya())='hrd'
    and coalesce(peran_lama,'crew')='crew' and coalesce(peran_baru,'crew')='crew'
    and hrd.riwayat_akses_crew(undangan_id))
);

create function privat.catat_riwayat_undangan() returns trigger
language plpgsql security definer set search_path='' as $$
declare
  tindakan text;
  lama public.undangan;
  baru public.undangan;
begin
  if tg_op='INSERT' then
    baru := new;
    tindakan := case when new.aktif then 'diundang' else 'dicabut' end;
  elsif tg_op='DELETE' then
    lama := old;
    tindakan := 'dicabut';
  else
    lama := old;
    baru := new;
    tindakan := case
      when old.peran is distinct from new.peran then 'ganti_peran'
      when old.aktif is distinct from new.aktif then
        case when new.aktif then 'diaktifkan' else 'dicabut' end
      when old.alamat is distinct from new.alamat then 'diundang'
    end;
  end if;

  if tindakan is not null then
    insert into public.hrd_riwayat_akses
      (undangan_id,pelaku_id,peran_pelaku,alamat_samar,aksi,peran_lama,peran_baru,aktif_lama,aktif_baru)
    values
      (coalesce(baru.id,lama.id),auth.uid(),public.peran_saya(),
       hrd.samarkan_alamat(coalesce(baru.alamat,lama.alamat)),tindakan,lama.peran,baru.peran,lama.aktif,baru.aktif);
  end if;

  if tg_op='DELETE' then return old; end if;
  return new;
end $$;
revoke all on function privat.catat_riwayat_undangan() from public, anon, authenticated, service_role;

-- INSERT yang diabaikan ON CONFLICT tidak menulis audit. UPDATE/DELETE mencatat
-- peran pelaku sebelum perubahan, termasuk saat Owner mengubah akunnya sendiri.
create trigger riwayat_undangan_baru after insert on public.undangan
  for each row execute function privat.catat_riwayat_undangan();
create trigger riwayat_undangan_ubah before update or delete on public.undangan
  for each row execute function privat.catat_riwayat_undangan();

create function privat.catat_riwayat_akses_karyawan() returns trigger
language plpgsql security definer set search_path='' as $$
declare
  u public.undangan;
  tindakan text := case when new.aksi='resign' then 'resign' else 'aktif_kembali' end;
begin
  select und.* into u from hrd.karyawan k
    left join public.profil p on p.id=k.akun_id
    join public.undangan und on und.id=p.undangan_id
      or (p.undangan_id is null and und.alamat=k.email and
        (und.peran='crew' or exists(select from hrd.karyawan_untuk_undangan(und) cocok where cocok.id=k.id)))
    where k.id=new.karyawan_id;
  if not found then return new; end if;

  -- Pemulihan cabut lama juga mengaktifkan undangan. Gabungkan kedua catatan
  -- yang dibuat oleh satu aksi ini dalam transaksi yang sama.
  if new.sesudah @> '{"pulihkan_cabut_lama":true}' then
    update public.hrd_riwayat_akses set aksi=tindakan
    where id=(select r.id from public.hrd_riwayat_akses r
      where r.undangan_id=u.id and r.transaksi=pg_current_xact_id() and r.aksi='diaktifkan'
      order by r.id desc limit 1);
    if found then return new; end if;
  end if;
  insert into public.hrd_riwayat_akses
    (undangan_id,pelaku_id,peran_pelaku,alamat_samar,aksi,peran_lama,peran_baru)
  values
    (u.id,auth.uid(),coalesce((new.sesudah->>'peran_pelaku')::public.peran,public.peran_saya()),
     hrd.samarkan_alamat(u.alamat),tindakan,u.peran,u.peran);
  return new;
end $$;
revoke all on function privat.catat_riwayat_akses_karyawan() from public, anon, authenticated, service_role;

create trigger riwayat_akses_karyawan after insert on hrd.karyawan_riwayat
  for each row when (new.aksi in ('resign','Aktifkan kembali'))
  execute function privat.catat_riwayat_akses_karyawan();

-- Menautkan pendaftar ke undangan Crew yang sudah ada juga mengaktifkan akses.
create function privat.catat_tautan_akses() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  insert into public.hrd_riwayat_akses
    (undangan_id,pelaku_id,peran_pelaku,alamat_samar,aksi,peran_baru,aktif_baru)
  select u.id,auth.uid(),public.peran_saya(),hrd.samarkan_alamat(u.alamat),'diaktifkan',u.peran,u.aktif
  from public.undangan u where u.id=new.undangan_id and not exists(
    select from public.hrd_riwayat_akses r where r.undangan_id=u.id
      and r.transaksi=pg_current_xact_id() and r.aksi='diundang'
      and r.pelaku_id is not distinct from auth.uid()
  );
  return new;
end $$;
revoke all on function privat.catat_tautan_akses() from public, anon, authenticated, service_role;
create trigger riwayat_tautan_akses after update of undangan_id on public.profil
  for each row when (old.undangan_id is null and new.undangan_id is not null)
  execute function privat.catat_tautan_akses();
