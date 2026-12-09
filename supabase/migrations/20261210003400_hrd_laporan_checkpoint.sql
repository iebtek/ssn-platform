alter table hrd.log_checkpoint
  add column dikoreksi_oleh uuid references auth.users,
  add column dikoreksi_pada timestamptz,
  add column disampling_oleh uuid references auth.users,
  add column disampling_pada timestamptz;

create function public.hrd_laporan_checkpoint(data jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  kini date := (statement_timestamp() at time zone 'Asia/Jakarta')::date;
  bulan_ini date := date_trunc('month',kini::timestamp)::date;
  awal date := date_trunc('month',coalesce(nullif(data->>'bulan','')::date,kini)::timestamp)::date;
  akhir date := (awal+interval '1 month')::date;
begin
  perform hrd.periksa(array['owner','manager']::public.peran[]);
  return jsonb_build_object(
    'bulan',awal,'bulan_ini',bulan_ini,'boleh_sampling',public.peran_saya()='owner',
    'bulan_tersedia',(select jsonb_agg(bulan order by bulan desc) from (
      select bulan_ini as bulan union select date_trunc('month',c.tanggal::timestamp)::date from hrd.log_checkpoint c
    ) daftar),
    'baris',(select coalesce(jsonb_agg(to_jsonb(x) order by x.waktu desc,x.id),'[]') from (
      select c.id,c.tanggal,c.jenis,c.outlet_id,o.nama as outlet,c.waktu,c.batas,c.jam_server,c.jam_hp,c.offline,c.selisih_jam_detik,
        c.foto,c.lintang,c.bujur,c.akurasi,c.jarak_meter,c.radius_meter,c.alasan_lokasi,c.penyebab_telat,c.keterangan,
        c.status_waktu,c.keputusan,c.alasan_keputusan,c.koreksi,c.alasan_koreksi,c.barang_lengkap,
        hrd.status_checkpoint(c) as status
      from hrd.log_checkpoint c join hrd.outlet o on o.id=c.outlet_id
      where (c.tanggal>=awal and c.tanggal<akhir)
        or (awal<>bulan_ini and c.tanggal>=bulan_ini and c.tanggal<bulan_ini+interval '1 month' and hrd.status_checkpoint(c)='Telat')
    ) x)
  );
end $$;

create function public.hrd_koreksi_checkpoint(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  tujuan uuid := (data->>'id')::uuid;
  nilai text := data->>'koreksi';
  alasan text := btrim(coalesce(data->>'alasan',''));
  simpan_sampling boolean := data ? 'barang_lengkap';
  lengkap boolean := (data->>'barang_lengkap')::boolean;
  sekarang timestamptz := statement_timestamp();
begin
  perform hrd.periksa(array['owner','manager']::public.peran[]);
  if simpan_sampling then perform hrd.periksa(array['owner']::public.peran[]); end if;
  if nilai is null and not simpan_sampling then raise exception 'Pilih koreksi atau isi hasil sampling.'; end if;
  if nilai is not null and (nilai not in ('Tepat','Telat','Tidak dihitung') or char_length(alasan) not between 1 and 500) then
    raise exception 'Pilih koreksi dan isi alasan.';
  end if;
  if simpan_sampling and lengkap is null then raise exception 'Hasil sampling belum diisi.'; end if;
  update hrd.log_checkpoint c set
    koreksi=coalesce(nilai,c.koreksi),alasan_koreksi=case when nilai is not null then alasan else c.alasan_koreksi end,
    dikoreksi_oleh=case when nilai is not null then auth.uid() else c.dikoreksi_oleh end,
    dikoreksi_pada=case when nilai is not null then sekarang else c.dikoreksi_pada end,
    barang_lengkap=case when simpan_sampling then lengkap else c.barang_lengkap end,
    disampling_oleh=case when simpan_sampling then auth.uid() else c.disampling_oleh end,
    disampling_pada=case when simpan_sampling then sekarang else c.disampling_pada end
  where c.id=tujuan and (not simpan_sampling or c.jenis='Tiba');
  if not found then raise exception 'CheckPoint atau baris untuk sampling tidak ditemukan.'; end if;
end $$;

revoke all on function public.hrd_laporan_checkpoint(jsonb),public.hrd_koreksi_checkpoint(jsonb) from public,anon,authenticated;
grant execute on function public.hrd_laporan_checkpoint(jsonb),public.hrd_koreksi_checkpoint(jsonb) to authenticated;
