create or replace function hrd.periksa_irisan_shift_freelance() returns trigger
language plpgsql set search_path='' as $$
begin
  -- Semua pencatat memakai kunci subjek yang sama, termasuk saat pulang diisi HRD.
  perform from hrd.freelance where id=new.freelance_id for update;
  if exists (
    select from hrd.freelance_shift s
    where s.freelance_id=new.freelance_id and s.id<>new.id and s.pulang is not null
      and s.keputusan is distinct from 'ditolak'
      and s.pulang>new.masuk
      and case when new.pulang is null then s.masuk<=new.masuk else s.masuk<new.pulang end
  ) then
    if tg_op='UPDATE' and new.pulang is not null and new.pulang_manual_pada is null then
      raise exception 'Jam pulang beririsan dengan shift lain untuk orang ini. Hubungi HRD untuk menyelesaikan shift.';
    end if;
    raise exception 'Jam shift freelance beririsan dengan shift lain untuk orang ini. Periksa kembali jam absen.';
  end if;
  return new;
end $$;
