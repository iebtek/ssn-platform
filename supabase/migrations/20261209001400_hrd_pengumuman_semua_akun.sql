-- Akun aktif yang tidak terhubung membaca terbitan tanpa status penerima.
create function hrd.boleh_baca_terbitan_broadcast() returns boolean
language sql stable set search_path = '' as $$
  select public.peran_saya() is not null and not exists (
    select from hrd.karyawan k where k.akun_id = auth.uid()
  )
$$;
revoke all on function hrd.boleh_baca_terbitan_broadcast() from public, anon, authenticated;

create or replace function public.hrd_pengumuman(data jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  karyawan text := hrd.karyawan_komunikasi();
  baca_saja boolean := hrd.boleh_baca_terbitan_broadcast();
begin
  if public.peran_saya() is null then
    raise exception using errcode = '42501', message = 'AKSES_DITOLAK';
  end if;

  return coalesce((select jsonb_agg(
    jsonb_build_object('id',b.id,'judul',b.judul,'isi',b.isi,
      'lampiran',b.lampiran,'lampiran_nama',b.lampiran_nama,'lampiran_mime',b.lampiran_mime,
      'wajib',case when baca_saja then false else b.wajib end,
      'batas',case when baca_saja then null else b.batas end,'pengirim_peran',b.pengirim_peran,
      'dikirim',b.dikirim,'dibaca',p.dibaca,'dikonfirmasi',p.dikonfirmasi,'diingatkan',p.diingatkan)
    order by b.dikirim desc, b.id)
    from hrd.broadcast b left join hrd.broadcast_penerima p
      on p.broadcast_id = b.id and p.karyawan_id = karyawan
    where (baca_saja or p.karyawan_id is not null)
      and b.dikirim <= statement_timestamp()
      and (data->>'id' is null or b.id = (data->>'id')::uuid)), '[]');
end $$;

create or replace function public.hrd_baca_lampiran_broadcast(berkas text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select from hrd.broadcast b
    where b.lampiran = berkas and b.dikirim <= statement_timestamp() and (
      hrd.boleh_baca_terbitan_broadcast() or exists (
        select from hrd.broadcast_penerima p where p.broadcast_id=b.id
          and p.karyawan_id=hrd.karyawan_komunikasi()
      )
    )
  )
$$;
