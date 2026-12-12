create function hrd.periksa_irisan_shift_freelance() returns trigger
language plpgsql set search_path='' as $$
begin
  -- Semua pencatat memakai kunci subjek yang sama, termasuk saat pulang diisi HRD.
  perform from hrd.freelance where id=new.freelance_id for update;
  if exists (
    select from hrd.freelance_shift s
    where s.freelance_id=new.freelance_id and s.id<>new.id and s.pulang is not null
      and s.pulang>new.masuk
      and case when new.pulang is null then s.masuk<=new.masuk else s.masuk<new.pulang end
  ) then
    raise exception 'Jam shift freelance beririsan dengan shift lain untuk orang ini. Periksa kembali jam absen.';
  end if;
  return new;
end $$;

create trigger freelance_shift_tanpa_irisan
before insert or update of masuk,pulang on hrd.freelance_shift
for each row execute function hrd.periksa_irisan_shift_freelance();
