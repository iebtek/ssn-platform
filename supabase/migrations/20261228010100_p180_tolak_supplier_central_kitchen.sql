-- P180 / BUG-87: pemasok luar tidak boleh memakai nama pemasok sistem Central Kitchen.
create function ck.cegah_nama_supplier_sistem() returns trigger
language plpgsql set search_path='' as $$
begin
  if lower(btrim(new.nama)) = 'central kitchen' then
    raise exception using message = 'SUPPLIER_KEMBAR', detail = 'Central Kitchen adalah pemasok sistem.';
  end if;
  return new;
end $$;
revoke all on function ck.cegah_nama_supplier_sistem() from public, anon, authenticated;

create trigger supplier_cegah_nama_sistem
  before insert or update of nama on ck.supplier
  for each row execute function ck.cegah_nama_supplier_sistem();
