create or replace function hrd.penyedia_dompet_freelance(nama text) returns boolean
language sql immutable strict set search_path='' as $$
  select regexp_replace(lower(nama),'[[:space:]-]+','','g') in ('dana','ovo','gopay','shopeepay','linkaja')
$$;

update hrd.freelance set e_wallet=true where not e_wallet and hrd.penyedia_dompet_freelance(bank);
