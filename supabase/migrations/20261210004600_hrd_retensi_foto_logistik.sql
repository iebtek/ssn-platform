-- Storage menghapus objek fisiknya melalui API. Database hanya memilih jalur yang kedaluwarsa.
create function public.hrd_foto_logistik_kedaluwarsa() returns setof text
language sql stable security definer set search_path='' as $$
  select o.name from storage.objects o
  where o.bucket_id='hrd-logistik' and o.created_at<=statement_timestamp()-interval '60 days'
    and not exists(select from hrd.log_checkpoint c where c.foto=o.name and c.jam_server>statement_timestamp()-interval '60 days')
    and not exists(select from hrd.ambil_barang a where a.foto=o.name and a.dilaporkan_pada>statement_timestamp()-interval '60 days')
  order by o.created_at,o.name limit 500
$$;
revoke all on function public.hrd_foto_logistik_kedaluwarsa() from public,anon,authenticated;
grant execute on function public.hrd_foto_logistik_kedaluwarsa() to service_role;

create function hrd.jalankan_retensi_logistik() returns void
language plpgsql security definer set search_path='' as $$
declare
  alamat text;
  otorisasi text;
begin
  select decrypted_secret into alamat from vault.decrypted_secrets where name='logistik_project_url';
  select decrypted_secret into otorisasi from vault.decrypted_secrets where name='logistik_cron_secret';
  if nullif(alamat,'') is null or nullif(otorisasi,'') is null then return; end if;
  perform net.http_post(url:=rtrim(alamat,'/')||'/functions/v1/logistik-retensi',
    headers:=jsonb_build_object('Content-Type','application/json','x-logistik-cron',otorisasi),
    body:='{}'::jsonb,timeout_milliseconds:=55000);
end $$;
revoke all on function hrd.jalankan_retensi_logistik() from public,anon,authenticated;

do $$
begin
  if current_database()='postgres' and to_regnamespace('cron') is not null then
    perform cron.schedule('hrd-retensi-logistik','30 18 * * *','select hrd.jalankan_retensi_logistik()');
  end if;
end $$;

-- Pengiriman ulang memakai unggahan yang sama selama masih dalam umur antrean.
-- Foto yatim yang masuk jendela retensi tidak dapat ditautkan ke catatan baru.
create function hrd.periksa_umur_foto_logistik() returns trigger
language plpgsql set search_path='' as $$
begin
  if tg_op='UPDATE' and new.foto is not distinct from old.foto then return new; end if;
  if new.foto is not null and not exists (
    select from storage.objects o where o.bucket_id='hrd-logistik' and o.name=new.foto
      and o.created_at>=statement_timestamp()-interval '72 hours'
  ) then raise exception 'Unggah kembali foto bukti.'; end if;
  return new;
end $$;
revoke all on function hrd.periksa_umur_foto_logistik() from public,anon,authenticated;
create trigger periksa_umur_foto before insert or update of foto on hrd.log_checkpoint
for each row execute function hrd.periksa_umur_foto_logistik();
create trigger periksa_umur_foto before insert or update of foto on hrd.ambil_barang
for each row execute function hrd.periksa_umur_foto_logistik();
