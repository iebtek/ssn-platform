create function public.hrd_foto_maintenance_kedaluwarsa() returns text[]
language sql stable security definer set search_path='' as $$
  select coalesce(array_agg(f.nama),'{}') from (
    select o.name as nama from storage.objects o
    left join hrd.kerusakan_foto f on f.jalur=o.name
    left join hrd.kerusakan r on r.id=f.laporan
    where o.bucket_id='hrd-maintenance' and (
      r.dibuat<=statement_timestamp()-interval '60 days'
      or (f.jalur is null and o.created_at<=statement_timestamp()-interval '1 day')
    )
    order by coalesce(r.dibuat,o.created_at),o.name limit 100
  ) f
$$;
revoke all on function public.hrd_foto_maintenance_kedaluwarsa() from public,anon,authenticated;
grant execute on function public.hrd_foto_maintenance_kedaluwarsa() to service_role;

create function hrd.jalankan_retensi_foto_maintenance() returns void
language plpgsql security definer set search_path='' as $$
declare alamat text; otorisasi text;
begin
  if to_regnamespace('net') is null or to_regnamespace('vault') is null then return; end if;
  select decrypted_secret into alamat from vault.decrypted_secrets where name='maintenance_project_url';
  select decrypted_secret into otorisasi from vault.decrypted_secrets where name='maintenance_cron_secret';
  if nullif(alamat,'') is null or nullif(otorisasi,'') is null then return; end if;
  if cardinality(public.hrd_foto_maintenance_kedaluwarsa())=0 then return; end if;
  perform net.http_post(
    url := rtrim(alamat,'/')||'/functions/v1/maintenance-retensi',
    headers := jsonb_build_object('Content-Type','application/json','x-maintenance-cron',otorisasi),
    body := '{}'::jsonb, timeout_milliseconds := 55000
  );
end $$;
revoke all on function hrd.jalankan_retensi_foto_maintenance() from public,anon,authenticated;

do $$
begin
  if current_database()='postgres' and to_regnamespace('cron') is not null then
    perform cron.schedule('hrd-retensi-foto-maintenance','15 * * * *','select hrd.jalankan_retensi_foto_maintenance()');
  end if;
end $$;
