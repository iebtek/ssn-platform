-- Keputusan lama memakai HRD. Keputusan baru menyimpan peran akun saat tindakan dibuat.
alter table hrd.berkah_keputusan_alpa add column peran_pelaku public.peran not null default 'hrd';

create or replace function public.hrd_berkah_putus_alpa(p_bulan date,p_karyawan text,p_tanggal date,
  p_tindakan text,p_alasan text) returns void
language plpgsql security definer set search_path='' as $$
declare
  status_awal text;
begin
  perform hrd.periksa(array['hrd','owner']::public.peran[]);
  if p_bulan is distinct from hrd.berkah_bulan_aktif() then raise exception 'Riwayat hanya bisa dibaca.'; end if;
  if p_tindakan is null or p_tindakan not in ('batalkan','konfirmasi')
    or p_alasan is null or length(btrim(p_alasan)) not between 1 and 500 then
    raise exception 'Isi alasan paling banyak 500 karakter.';
  end if;
  perform hrd.berkah_kunci();
  perform 1 from hrd.berkah_hasil h
    where h.bulan=p_bulan and h.karyawan_id=p_karyawan order by h.id for update;
  select e->>'status' into status_awal
  from (
    select h.kejadian from hrd.berkah_hasil h
    where h.bulan=p_bulan and h.karyawan_id=p_karyawan and h.dibayar_pada is null
    union all
    select n.kejadian from hrd.berkah_jendela(p_bulan) j
    cross join lateral hrd.berkah_nilai(p_bulan,j.voucher) n
    where j.tanggal>hrd.berkah_hari() and n.karyawan_id=p_karyawan
  ) h cross join jsonb_array_elements(h.kejadian) e
  where e->>'tanggal'=p_tanggal::text and e->>'status' in ('alpa','perlu_dicek')
  order by (e->>'status'='perlu_dicek') desc limit 1;
  if status_awal is null or (p_tindakan='konfirmasi' and status_awal<>'perlu_dicek')
    or exists (select from hrd.berkah_keputusan_alpa d
      where d.karyawan_id=p_karyawan and d.tanggal=p_tanggal
        and (d.tindakan=p_tindakan or d.tindakan='batalkan')) then
    raise exception 'Kejadian alpa ini sudah berubah atau tidak dapat dikoreksi.';
  end if;
  insert into hrd.berkah_keputusan_alpa(karyawan_id,tanggal,bulan,tindakan,alasan,peran_pelaku)
  values(p_karyawan,p_tanggal,p_bulan,p_tindakan,btrim(p_alasan),public.peran_saya());

  with baru as (
    select h.id,jsonb_agg(case when e->>'tanggal'=p_tanggal::text then
      e || jsonb_build_object('status',case p_tindakan when 'batalkan' then 'dibatalkan' else 'alpa' end)
      else e end order by e->>'tanggal') kejadian
    from hrd.berkah_hasil h cross join jsonb_array_elements(h.kejadian) e
    where h.bulan=p_bulan and h.karyawan_id=p_karyawan and h.dibayar_pada is null
    group by h.id
  )
  update hrd.berkah_hasil h set kejadian=b.kejadian,status=hrd.berkah_status(h.dasar,b.kejadian)
  from baru b where h.id=b.id and h.kejadian<>b.kejadian and h.dibayar_pada is null;
end $$;

create or replace function public.hrd_berkah_baca(p_bulan date default null) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  bulan_pilihan date := coalesce(p_bulan,hrd.berkah_bulan_aktif());
  aktif date := hrd.berkah_bulan_aktif();
begin
  perform hrd.periksa(array['owner','manager','hrd','finance']::public.peran[]);
  if extract(day from bulan_pilihan)<>1 or bulan_pilihan>aktif+interval '1 month' then
    raise exception 'Pilih bulan berjalan, bulan depan, atau bulan riwayat.';
  end if;

  return jsonb_build_object('aktif',aktif,'hari',hrd.berkah_hari(),
    'outlet_diatur',hrd.berkah_outlet_diatur(bulan_pilihan),
    'bulan_tersedia',(select coalesce(jsonb_agg(b.bulan order by b.bulan desc),'[]') from hrd.berkah_bulan b),
    'pengaturan',(select to_jsonb(b) from hrd.berkah_bulan b where b.bulan=bulan_pilihan),
    'outlet',(select coalesce(jsonb_agg(jsonb_build_object('id',o.id,'nama',o.nama,
      'dapat',coalesce(b.dapat,false),'bonus',coalesce(b.bonus,false),'aplikasi',b.aplikasi) order by o.id),'[]')
      from hrd.outlet o left join hrd.berkah_outlet b on b.outlet_id=o.id and b.bulan=bulan_pilihan
      where o.aktif or b.outlet_id is not null),
    'voucher',(select coalesce(jsonb_agg(to_jsonb(j) order by j.voucher),'[]')
      from hrd.berkah_jendela(bulan_pilihan) j where bulan_pilihan>=aktif
        or exists (select from hrd.berkah_voucher v where v.bulan=bulan_pilihan and v.voucher=j.voucher)),
    'hasil',(
      with hasil as (
        select h.voucher,h.id,h.karyawan_id,h.outlet_id,h.nama,h.dompet,h.status,h.kejadian,
          h.dibayar_pada,t.tujuan is not null as tujuan_lengkap,
          (select r.status from hrd.berkah_review r where r.hasil_id=h.id order by r.id desc limit 1) review
        from hrd.berkah_hasil h left join hrd.berkah_tujuan_bayar t on t.id=h.id
        where h.bulan=bulan_pilihan
        union all
        select j.voucher,null,h.karyawan_id,h.outlet_id,h.nama,h.dompet,h.status,h.kejadian,null,null,null
        from hrd.berkah_jendela(bulan_pilihan) j
        cross join lateral hrd.berkah_nilai(bulan_pilihan,j.voucher) h
        where bulan_pilihan=aktif and hrd.berkah_outlet_diatur(bulan_pilihan) and j.tanggal>hrd.berkah_hari()
      )
      select coalesce(jsonb_agg(to_jsonb(h) order by h.nama,h.karyawan_id,h.voucher),'[]') from hasil h
    ),
    'audit',(select coalesce(jsonb_agg(jsonb_build_object('karyawan_id',d.karyawan_id,'tanggal',d.tanggal,
      'tindakan',d.tindakan,'alasan',d.alasan,'waktu',d.waktu,'peran',case d.peran_pelaku when 'owner' then 'Owner' else 'HRD' end) order by d.waktu,d.tanggal),'[]')
      from hrd.berkah_keputusan_alpa d where d.bulan=bulan_pilihan)
  );
end $$;
