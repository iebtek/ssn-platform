create table hrd.pemberitahuan (
  id uuid primary key default gen_random_uuid(),
  penerima uuid not null references public.profil(id) on delete cascade,
  judul text not null check (char_length(btrim(judul)) between 1 and 120),
  teks text not null check (char_length(btrim(teks)) between 1 and 320),
  alamat text not null check (alamat ~ '^(/[a-zA-Z0-9-]+)+/?([?][^[:space:][:cntrl:]]*)?$' and strpos(alamat,chr(92))=0),
  dikirim timestamptz not null default statement_timestamp(),
  dibaca timestamptz
);

create index pemberitahuan_terbaru on hrd.pemberitahuan(penerima,dikirim desc,id desc);
create index pemberitahuan_belum_dibaca on hrd.pemberitahuan(penerima) where dibaca is null;
alter table hrd.pemberitahuan enable row level security;
revoke all on hrd.pemberitahuan from public,anon,authenticated;

-- Fungsi internal, dipanggil dari RPC yang telah memeriksa hak dan alur bisnis.
create function hrd.buat_pemberitahuan(judul text, teks text, alamat text,
  akun uuid default null, peran public.peran default null) returns integer
language plpgsql set search_path='' as $$
declare jumlah integer;
begin
  if (akun is null) = (peran is null) then
    raise exception using errcode='22023',message='Pilih satu tujuan pemberitahuan';
  end if;
  insert into hrd.pemberitahuan(penerima,judul,teks,alamat)
    select p.id,$1,$2,$3
      from public.profil p join public.undangan u on u.id=p.undangan_id
      join auth.users a on a.id=p.id and lower(a.email)=u.alamat
      where u.aktif and hrd.akun_belum_keluar(p.id)
        and (u.peran<>'crew' or hrd.crew_aktif(p.id))
        and (p.id=$4 or u.peran=$5);
  get diagnostics jumlah = row_count;
  return jumlah;
end $$;

create function public.hrd_pemberitahuan() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if public.peran_saya() is null then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  return jsonb_build_object(
    'belum', (select count(*) from hrd.pemberitahuan where penerima=auth.uid() and dibaca is null),
    'pesan', coalesce((
      select jsonb_agg(to_jsonb(p) order by p.dikirim desc,p.id desc)
      from (select id,judul,teks,alamat,dikirim,dibaca from hrd.pemberitahuan
        where penerima=auth.uid() order by dikirim desc,id desc limit 5) p
    ), '[]'::jsonb)
  );
end $$;

create function public.hrd_baca_pemberitahuan(id uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  if public.peran_saya() is null then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  update hrd.pemberitahuan p set dibaca=statement_timestamp()
    where p.id=$1 and p.penerima=auth.uid() and p.dibaca is null;
end $$;

revoke all on function hrd.buat_pemberitahuan(text,text,text,uuid,public.peran) from public,anon,authenticated;
revoke all on function public.hrd_pemberitahuan(),public.hrd_baca_pemberitahuan(uuid) from public,anon,authenticated;
grant execute on function public.hrd_pemberitahuan(),public.hrd_baca_pemberitahuan(uuid) to authenticated;
