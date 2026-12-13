create or replace function hrd.p58_terbit(p_bulan date,p_id text,p_isi jsonb,p_revisi boolean) returns void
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
  if p_revisi and (tf2 is null or tf2 is not distinct from (lama.isi->>'tanggalTf2')::date)
    and (isi_baru->'hasil'->'komponen',isi_baru->'nominalTercatat',coalesce(isi_baru->'koreksiTf2','0'))
      is not distinct from
    (lama.isi->'hasil'->'komponen',lama.isi->'nominalTercatat',coalesce(lama.isi->'koreksiTf2','0')) then
    return;
  end if;

  insert into hrd.p54_slip_resmi(bulan,karyawan_id,versi,terbit_pada,isi)
    values(p_bulan,p_id,coalesce(lama.versi,0)+1,clock_timestamp(),isi_baru);
end $$;

-- Pembayaran P57 sudah memegang kunci periode. Salin isi lama saat hanya
-- tanggal resmi yang perlu diperbarui, termasuk setelah periode ditutup.
create function hrd.p58_revisi_tanggal_tf2() returns trigger
language plpgsql set search_path='' as $$
declare
  lama hrd.p54_slip_resmi;
  tanggal_tf2 date:=(new.pada at time zone 'Asia/Jakarta')::date;
begin
  select * into lama from hrd.p54_slip_resmi
    where (bulan,karyawan_id)=(new.bulan,new.karyawan_id) order by versi desc limit 1;
  if not found or tanggal_tf2 is not distinct from (lama.isi->>'tanggalTf2')::date then return new; end if;
  insert into hrd.p54_slip_resmi(bulan,karyawan_id,versi,terbit_pada,isi)
    values(new.bulan,new.karyawan_id,lama.versi+1,clock_timestamp(),
      jsonb_set(lama.isi,'{tanggalTf2}',to_jsonb(tanggal_tf2)));
  return new;
end $$;

create trigger p58_revisi_tanggal_tf2
after insert or update of status,pada on hrd.p54_transfer_resmi for each row
when (new.tahap=2 and new.status='dibayar')
execute function hrd.p58_revisi_tanggal_tf2();

revoke all on function hrd.p58_revisi_tanggal_tf2() from public,anon,authenticated;
