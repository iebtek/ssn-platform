create extension if not exists pg_cron;
create extension if not exists pg_net;

create function hrd.jalankan_sinkron_dokumen() returns void
language plpgsql security definer set search_path = '' as $$
declare
  alamat text;
  otorisasi text;
begin
  select decrypted_secret into alamat from vault.decrypted_secrets where name = 'dokumen_project_url';
  select decrypted_secret into otorisasi from vault.decrypted_secrets where name = 'dokumen_cron_secret';
  if alamat is null or nullif(otorisasi, '') is null then return; end if;

  perform net.http_post(
    url := rtrim(alamat, '/') || '/functions/v1/dokumen-sinkron',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-dokumen-cron', otorisasi),
    body := '{}'::jsonb
  );
end $$;

revoke all on function hrd.jalankan_sinkron_dokumen() from public, anon, authenticated;

-- pg_cron memakai UTC. Minggu 23.00 UTC adalah Senin 06.00 WIB.
select cron.schedule('hrd-sinkron-dokumen', '0 23 * * 0', 'select hrd.jalankan_sinkron_dokumen()');
