create table hrd.antrean_sinkron_dokumen (
  kategori_id uuid primary key references hrd.kategori_dokumen(id),
  permintaan bigint,
  mulai timestamptz,
  drive_id text
);
alter table hrd.antrean_sinkron_dokumen enable row level security;
revoke all on hrd.antrean_sinkron_dokumen from public,anon,authenticated;

create function hrd.lanjutkan_sinkron_dokumen() returns void
language plpgsql security definer set search_path='' as $$
declare
  alamat text;
  otorisasi text;
  antre hrd.antrean_sinkron_dokumen;
  respons record;
  galat text;
begin
  perform pg_advisory_xact_lock(hashtext('hrd.antrean_sinkron_dokumen'));
  select * into antre from hrd.antrean_sinkron_dokumen where permintaan is not null;
  if found then
    select * into respons from net._http_response where id=antre.permintaan;
    if not found and antre.mulai > statement_timestamp()-interval '3 minutes' then return; end if;
    if respons.status_code is null or respons.status_code not between 200 and 299 then
      galat := case when respons.id is null or respons.timed_out then 'Sinkron otomatis melewati batas waktu.'
        else 'Sinkron otomatis belum berhasil. Coba Sinkron sekarang.' end;
      update hrd.kategori_dokumen set hasil_sinkron=jsonb_build_object('galat',galat)
        where id=antre.kategori_id and aktif and drive_id is not distinct from antre.drive_id
          and (sync_pada is null or sync_pada<antre.mulai);
    end if;
    delete from hrd.antrean_sinkron_dokumen where kategori_id=antre.kategori_id;
  end if;

  delete from hrd.antrean_sinkron_dokumen a using hrd.kategori_dokumen k
    where k.id=a.kategori_id and not k.aktif;
  select a.* into antre from hrd.antrean_sinkron_dokumen a
    join hrd.kategori_dokumen k on k.id=a.kategori_id order by k.urutan limit 1;
  if not found then return; end if;

  select decrypted_secret into alamat from vault.decrypted_secrets where name='dokumen_project_url';
  select decrypted_secret into otorisasi from vault.decrypted_secrets where name='dokumen_cron_secret';
  if nullif(alamat,'') is null or nullif(otorisasi,'') is null then return; end if;

  begin
    update hrd.antrean_sinkron_dokumen a set
      permintaan=net.http_post(url := rtrim(alamat,'/') || '/functions/v1/dokumen-sinkron',
        headers := jsonb_build_object('Content-Type','application/json','x-dokumen-cron',otorisasi),
        body := jsonb_build_object('kategori_id',a.kategori_id), timeout_milliseconds := 110000),
      mulai=statement_timestamp(),drive_id=k.drive_id
    from hrd.kategori_dokumen k where a.kategori_id=antre.kategori_id and k.id=a.kategori_id;
  exception when others then
    update hrd.kategori_dokumen set hasil_sinkron=jsonb_build_object('galat','Permintaan sinkron otomatis belum bisa dikirim.')
      where id=antre.kategori_id and aktif;
    delete from hrd.antrean_sinkron_dokumen where kategori_id=antre.kategori_id;
  end;
end $$;
revoke all on function hrd.lanjutkan_sinkron_dokumen() from public,anon,authenticated;

create or replace function hrd.jalankan_sinkron_dokumen() returns void
language plpgsql security definer set search_path='' as $$
begin
  perform pg_advisory_xact_lock(hashtext('hrd.antrean_sinkron_dokumen'));
  if (select count(*) from vault.decrypted_secrets where name in ('dokumen_project_url','dokumen_cron_secret')
    and nullif(decrypted_secret,'') is not null) <> 2 then return; end if;
  insert into hrd.antrean_sinkron_dokumen(kategori_id)
    select id from hrd.kategori_dokumen where aktif on conflict do nothing;
  perform hrd.lanjutkan_sinkron_dokumen();
end $$;

-- Jadwal mingguan lama tetap menjadi pemicu; pekerja ringan meneruskan antrean satu per satu.
do $$
begin
  if current_database()='postgres' and to_regnamespace('cron') is not null then
    perform cron.schedule('hrd-lanjutkan-sinkron-dokumen','* * * * *','select hrd.lanjutkan_sinkron_dokumen()');
  end if;
end $$;
