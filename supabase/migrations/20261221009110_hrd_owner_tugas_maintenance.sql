-- Owner dapat memakai alur pelaksana dengan akun sendiri. Aturan hasil dan Final tetap sama.
create or replace function public.hrd_ubah_maintenance(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
<<isian>>
declare
  p public.peran := public.peran_saya();
  aksi text := data->>'aksi';
  r hrd.kerusakan;
  validasi text := data->>'validasi';
  tingkat text := data->>'tingkat';
  pelaksana text := data->>'pelaksana';
  jatuh timestamptz;
  bulan_sla date;
  nominal integer;
  catatan text := nullif(btrim(data->>'catatan'),'');
  kini timestamptz := statement_timestamp();
begin
  if not coalesce((p in ('owner','manager') and aksi in ('validasi','koreksi')) or
    (p in ('owner','logistik') and aksi in ('draf','selesai')),false) then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  if aksi='validasi' and validasi='Valid' then
    -- Klien lama masih dapat mengirim timestamp. Tanggalnya tetap ditafsirkan di WIB.
    jatuh := ((coalesce((data->>'tanggal_jatuh_tempo')::date,
      ((data->>'jatuh_tempo')::timestamptz at time zone 'Asia/Jakarta')::date) + 1)::timestamp
      at time zone 'Asia/Jakarta') - interval '1 microsecond';
    if jatuh is not null and isfinite(jatuh) then
      bulan_sla := date_trunc('month',jatuh at time zone 'Asia/Jakarta')::date;
      -- Validasi menambah anggota bulan. Ambil kunci bulan sebelum kunci baris, sama seperti Final.
      perform pg_advisory_xact_lock(36200,bulan_sla-date '2000-01-01');
    end if;
  end if;
  select * into r from hrd.kerusakan k where k.id=(data->>'id')::uuid for update;
  if r.id is null or r.revisi is distinct from (data->>'revisi')::integer then
    raise exception 'Laporan sudah berubah. Muat ulang.';
  end if;
  if length(catatan)>1000 then raise exception 'Catatan maksimal 1.000 karakter.'; end if;
  if aksi='koreksi' then
    -- Final juga mengunci baris ini sebelum menyimpan snapshot.
    bulan_sla := date_trunc('month',r.jatuh_tempo at time zone 'Asia/Jakarta')::date;
  end if;
  if exists(select from hrd.maintenance_bulan b where b.bulan=bulan_sla) then
    raise exception 'Bulan % sudah dikunci.', to_char(bulan_sla,'YYYY-MM');
  end if;
  if aksi='validasi' then
    if hrd.status_maintenance(r)<>'Perlu validasi' or
      not coalesce(validasi in ('Valid','Tidak valid','Dobel'),false) then raise exception 'Validasi tidak tersedia.'; end if;
    if validasi='Valid' then
      if not coalesce(tingkat in ('Ringan','Sedang','Berat','Di luar kategori'),false)
        or not coalesce(pelaksana in ('Sendiri','Vendor'),false) or jatuh is null or not isfinite(jatuh) then
        raise exception 'Isi tingkat, pelaksana, dan jatuh tempo.';
      end if;
      if data->>'nominal_manual' is not null then
        begin
          nominal := (data->>'nominal_manual')::integer;
        exception when invalid_text_representation or numeric_value_out_of_range then
          raise exception 'Nominal tidak valid.';
        end;
        if nominal<0 then raise exception 'Nominal tidak valid.'; end if;
        if catatan is null then raise exception 'Nominal manual memerlukan catatan validasi.'; end if;
      else
        select (a.tarif #>> array[tingkat,pelaksana])::integer into nominal from hrd.param_maintenance a;
        if nominal is null then raise exception 'Isi nominal manual dan catatan validasi.'; end if;
      end if;
    else
      tingkat := null;
      pelaksana := null;
    end if;
    update hrd.kerusakan set validasi=isian.validasi,tingkat=isian.tingkat,
      pelaksana=isian.pelaksana,jatuh_tempo=jatuh,nominal=isian.nominal,
      nominal_manual=isian.validasi='Valid' and data->>'nominal_manual' is not null,catatan_validasi=catatan,
      divalidasi=kini,revisi=revisi+1 where id=r.id;
  elsif aksi='koreksi' then
    if r.validasi is null or catatan is null or
      not coalesce(data->>'koreksi' in ('Selesai','Belum selesai','Dikecualikan'),false) then
      raise exception 'Isi status akhir dan alasan koreksi.';
    end if;
    update hrd.kerusakan set koreksi=data->>'koreksi',alasan_koreksi=catatan,
      verifikasi=case when data->>'koreksi' <> 'Belum selesai' then verifikasi end,
      diverifikasi=case when data->>'koreksi' <> 'Belum selesai' then diverifikasi end,
      alasan_verifikasi=case when data->>'koreksi' <> 'Belum selesai' then alasan_verifikasi end,
      revisi=revisi+1 where id=r.id;
  else
    if r.validasi is distinct from 'Valid' or hrd.status_maintenance(r) not in
      ('Belum dikerjakan','Ditangani','Belum sesuai','Belum selesai') then raise exception 'Pengerjaan tidak tersedia.'; end if;
    if aksi='selesai' and catatan is null then raise exception 'Isi catatan pengerjaan.'; end if;
    perform hrd.tambah_foto_maintenance(r.id,'pengerjaan',coalesce(data->'foto','[]'),false);
    if (select count(*) from hrd.kerusakan_foto where laporan=r.id and jenis='pengerjaan')>3 then
      raise exception 'Maksimal 3 foto pengerjaan.';
    end if;
    if aksi='selesai' and not exists(select from hrd.kerusakan_foto f join storage.objects o
      on o.bucket_id='hrd-maintenance' and o.name=f.jalur where f.laporan=r.id and f.jenis='pengerjaan') then
      raise exception 'Unggah minimal satu foto pengerjaan.';
    end if;
    update hrd.kerusakan set mulai=coalesce(mulai,kini),selesai=case when aksi='selesai' then kini end,
      verifikasi=case when aksi='draf' and verifikasi='Belum sesuai' then verifikasi end,
      koreksi=null,alasan_koreksi=null,catatan_pengerjaan=catatan,revisi=revisi+1 where id=r.id;
  end if;
  insert into hrd.kerusakan_riwayat(laporan,pelaku,aksi,catatan)
    values(r.id,auth.uid(),case aksi when 'validasi' then validasi when 'draf' then 'Simpan draf'
      when 'selesai' then 'Selesai' else 'Koreksi' end,catatan);
end $$;
