-- Isi dan status transfer dicatat dalam transaksi yang sama.
create function hrd.p58_terbit(p_bulan date,p_id text,p_isi jsonb,p_revisi boolean) returns void
language plpgsql set search_path='' as $$
declare
  lama hrd.p54_slip_resmi;
  isi_baru jsonb;
  tf1 date;
  tf2 date;
begin
  select * into lama from hrd.p54_slip_resmi where (bulan,karyawan_id)=(p_bulan,p_id) order by versi desc limit 1;
  if (lama.versi is not null) <> p_revisi then return; end if;
  if p_isi->>'id' is distinct from p_id
    or jsonb_typeof(p_isi->'hasil'->'komponen') is distinct from 'object' then
    raise exception 'Isi payslip belum tersedia.';
  end if;

  select max((pada at time zone 'Asia/Jakarta')::date) filter (where tahap=1),
    max((pada at time zone 'Asia/Jakarta')::date) filter (where tahap=2)
    into tf1,tf2 from hrd.p54_transfer_resmi
    where (bulan,karyawan_id)=(p_bulan,p_id) and status='dibayar';
  if not p_revisi and tf2 is null then return; end if;

  isi_baru:=(p_isi - array['nominal','ringkasanHadir','bolehRinci']) || jsonb_build_object(
    'mode',case when p_isi->>'outlet_id'='00' then 'CK' else 'Outlet' end,
    'tanggalTf1',coalesce(tf1,(lama.isi->>'tanggalTf1')::date),
    'tanggalTf2',coalesce(tf2,(lama.isi->>'tanggalTf2')::date));
  if p_revisi and
    (isi_baru->'hasil'->'komponen',isi_baru->'nominalTercatat',coalesce(isi_baru->'koreksiTf2','0'))
      is not distinct from
    (lama.isi->'hasil'->'komponen',lama.isi->'nominalTercatat',coalesce(lama.isi->'koreksiTf2','0')) then
    return;
  end if;

  insert into hrd.p54_slip_resmi(bulan,karyawan_id,versi,terbit_pada,isi)
    values(p_bulan,p_id,coalesce(lama.versi,0)+1,clock_timestamp(),isi_baru);
end $$;

create function public.hrd_p58_bayar_tf2(data jsonb,p_isi jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare hasil uuid;
begin
  if data->>'jenis' is distinct from 'tf2' then raise exception 'Tahap transfer tidak valid.'; end if;
  hasil:=public.hrd_p57_bayar_gaji(data);
  perform hrd.p48_kunci_periode((data->>'bulan')::date);
  perform hrd.p58_terbit((data->>'bulan')::date,data->>'karyawan_id',p_isi,false);
  return hasil;
end $$;

-- Baca sumber untuk pekerja berkala. Periode tertutup tetap memakai arsip P54.
create function public.hrd_p58_sumber_revisi(p_bulan date) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare sumber jsonb;
begin
  if exists(select from hrd.p54_periode_tutup where bulan=p_bulan)
    or not exists(select from hrd.p54_slip_resmi where bulan=p_bulan) then return null; end if;
  sumber:=hrd.p54_masukan(p_bulan);
  return jsonb_build_object('sumber',sumber,'tanda',hrd.p54_tanda(p_bulan,sumber),'overlay',hrd.p54_overlay(p_bulan));
end $$;

create function public.hrd_p58_revisi(p_bulan date,p_tanda text,p_isi jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare orang record;
begin
  perform hrd.p48_kunci_periode(p_bulan);
  if exists(select from hrd.p54_periode_tutup where bulan=p_bulan)
    or p_tanda is distinct from hrd.p57_tanda_gaji(p_bulan) then return null; end if;
  for orang in select key,value from jsonb_each(p_isi) loop
    perform hrd.p58_terbit(p_bulan,orang.key,orang.value,true);
  end loop;
  return hrd.p54_overlay(p_bulan)->'slip';
end $$;

create function hrd.p58_jadwalkan_revisi() returns void
language plpgsql security definer set search_path='' as $$
declare alamat text; jwt text; otorisasi text; bulan_pilih date;
begin
  if to_regnamespace('net') is null or to_regnamespace('vault') is null then return; end if;
  select decrypted_secret into alamat from vault.decrypted_secrets where name='p54_project_url';
  select decrypted_secret into jwt from vault.decrypted_secrets where name='p54_retensi_anon_jwt';
  select decrypted_secret into otorisasi from vault.decrypted_secrets where name='p54_retensi_scheduler';
  if nullif(alamat,'') is null or nullif(jwt,'') is null or nullif(otorisasi,'') is null then return; end if;
  for bulan_pilih in
    select distinct s.bulan from hrd.p54_slip_resmi s
      where not exists(select from hrd.p54_periode_tutup t where t.bulan=s.bulan)
  loop
    perform net.http_post(url:=rtrim(alamat,'/')||'/functions/v1/periode-gaji?aksi=revisi-payslip',
      headers:=jsonb_build_object('authorization','Bearer '||jwt,'content-type','application/json','x-p54-retensi',otorisasi),
      body:=jsonb_build_object('bulan',bulan_pilih),timeout_milliseconds:=30000);
  end loop;
end $$;

do $$
begin
  if current_database()='postgres' and to_regnamespace('cron') is not null then
    perform cron.schedule('hrd-p58-revisi-payslip','*/5 * * * *','select hrd.p58_jadwalkan_revisi()');
  end if;
end $$;

revoke all on function hrd.p58_terbit(date,text,jsonb,boolean),hrd.p58_jadwalkan_revisi(),
  public.hrd_p58_bayar_tf2(jsonb,jsonb),public.hrd_p58_sumber_revisi(date),public.hrd_p58_revisi(date,text,jsonb)
  from public,anon,authenticated;
grant execute on function public.hrd_p58_bayar_tf2(jsonb,jsonb),public.hrd_p58_sumber_revisi(date),
  public.hrd_p58_revisi(date,text,jsonb) to service_role;
