-- Status memakai pengecualian terkini. Jadwal dan jam saat pencatatan tetap tersimpan.
create or replace function hrd.status_checkpoint(c hrd.log_checkpoint) returns text
language sql stable set search_path='' as $$
  select case when c.koreksi is not null then c.koreksi
    when c.keputusan='Tolak' or exists(select from hrd.rute_pengecualian e
      where e.tanggal=c.tanggal and e.jenis in ('Tidak jalan','Diganti')) then 'Tidak dihitung'
    when c.keputusan='Setujui' and c.status_waktu='Di luar jadwal' then 'Tepat'
    when c.keputusan is null and (c.offline or c.selisih_jam_detik>300 or
      c.status_waktu='Di luar jadwal' or c.jarak_meter is null or c.jarak_meter>c.radius_meter)
      then 'Perlu dicek'
    else c.status_waktu end
$$;
