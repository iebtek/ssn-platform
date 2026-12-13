-- P88 BUG-41 · Owner menyetujui cakupan ini pada 14 Desember 2026 (1 A).
-- Pemeriksaan per aksi dan pencatatan auth.uid() mengikuti jalur HRD yang berlaku.

create or replace function public.hrd_p48_putus_hari(p_items jsonb,p_putusan text,p_alasan text default null)
returns integer language plpgsql security definer set search_path='' as $$
declare
  item jsonb;
  data record;
  subjek text;
  tanggal date;
  alasan text := nullif(btrim(p_alasan),'');
  jumlah integer := 0;
begin
  perform hrd.periksa(array['hrd','owner']::public.peran[]);
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items)=0 then
    raise exception 'Pilih hari yang akan diperiksa.';
  end if;
  if p_putusan is null or p_putusan not in ('sah','tolak') then raise exception 'Pilih putusan hari.'; end if;
  if p_putusan='tolak' and coalesce(length(alasan),0) not between 3 and 320 then
    raise exception 'Alasan wajib, 3 sampai 320 karakter.';
  end if;
  if p_putusan='sah' then alasan:=null; end if;
  perform hrd.p48_kunci_bulan_aktif(p_items);
  for item in select i from jsonb_array_elements(p_items) i order by i->>'subjek',i->>'tanggal' loop
    subjek:=item->>'subjek';
    tanggal:=(item->>'tanggal')::date;
    perform pg_advisory_xact_lock(4602,hashtext(subjek));
    select * into data from hrd.p48_hari(subjek,tanggal);
    if not data.perlu_dicek or data.revisi::text is distinct from item->>'revisi'
      or to_jsonb(data.sebab) is distinct from item->'sebab' then
      raise exception 'Temuan sudah berubah atau diperiksa. Muat ulang daftar.';
    end if;
    insert into hrd.p48_putusan(jenis,sumber,subjek,tanggal,putusan,alasan,sebab,akun,peran_pelaku)
    values('hari','crew',subjek,tanggal,p_putusan,alasan,data.sebab,auth.uid(),public.peran_saya());
    jumlah:=jumlah+1;
  end loop;
  return jumlah;
end $$;

create or replace function public.hrd_isi_pulang_freelance(p_shift uuid,p_pulang timestamptz,p_alasan text)
returns void language plpgsql security definer set search_path='' as $$
declare
  s hrd.freelance_shift;
  alasan text := btrim(coalesce(p_alasan,''));
begin
  perform hrd.periksa(array['hrd','owner']::public.peran[]);
  if length(alasan) not between 1 and 500 then
    raise exception 'Isi alasan pulang manual (maksimal 500 karakter).';
  end if;
  -- Ambil kunci subjek sebelum shift, seperti RPC Crew.
  perform from hrd.freelance f join hrd.freelance_shift x on x.freelance_id=f.id
    where x.id=p_shift for update of f;
  select * into s from hrd.freelance_shift where id=p_shift and pulang is null and keputusan is null for update;
  if not found then raise exception 'Shift sudah ditutup atau tidak ditemukan.'; end if;
  if p_pulang is null or not isfinite(p_pulang) or p_pulang<=s.masuk or p_pulang>statement_timestamp() then
    raise exception 'Jam pulang harus setelah jam masuk dan tidak melewati jam sekarang.';
  end if;
  update hrd.freelance_shift set pulang=p_pulang,pulang_manual_oleh=auth.uid(),
    pulang_manual_pada=statement_timestamp(),alasan_pulang_manual=alasan where id=s.id;
end $$;

create or replace function public.hrd_putus_shift_freelance(p_shift uuid,p_setuju boolean,p_catatan text)
returns void language plpgsql security definer set search_path='' as $$
declare
  s hrd.freelance_shift;
  catatan text := btrim(coalesce(p_catatan,''));
  bayar integer;
begin
  perform hrd.periksa(array['hrd','owner']::public.peran[]);
  if p_setuju is null or length(catatan)>500 or (not p_setuju and catatan='') then
    raise exception 'Isi putusan dan alasan penolakan yang valid.';
  end if;
  select * into s from hrd.freelance_shift where id=p_shift for update;
  if s.id is null or s.keputusan is not null then raise exception 'Shift sudah diputuskan atau tidak ditemukan.'; end if;
  if p_setuju then
    if s.pulang is null then raise exception 'Jam pulang belum tercatat.'; end if;
    if (select count(*) from hrd.freelance_absen where shift_id=s.id and status_foto='ok'
      and diperiksa_pada is not null and diperiksa_oleh is not null)<>2 then
      raise exception 'Foto masuk dan pulang harus sudah diperiksa dan berstatus OK.';
    end if;
    if not exists(select from hrd.freelance where id=s.freelance_id and length(btrim(bank))>=2
      and nomor_rekening~'^[0-9]{5,20}$' and length(btrim(atas_nama))>=2) then
      raise exception 'Data rekening freelance belum lengkap.';
    end if;
    select nominal into bayar from hrd.hitung_shift_freelance(s.masuk,s.pulang);
  end if;
  update hrd.freelance_shift set keputusan=case when p_setuju then 'disetujui' else 'ditolak' end,
    diputus_oleh=auth.uid(),diputus_pada=statement_timestamp(),catatan_hrd=nullif(catatan,''),nominal_disetujui=bayar
  where id=s.id;
end $$;

create or replace function public.hrd_p55_simpan(p_bulan date,p_perubahan jsonb,p_pembagian jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  id text;
  isian jsonb;
  versi bigint;
  sumber jsonb;
  orang jsonb;
  berhak_reward text[];
  lama hrd.p54_penyesuaian;
  baru hrd.p54_penyesuaian;
  nominal_berubah boolean;
begin
  perform hrd.periksa(array['hrd','owner']::public.peran[]);
  perform hrd.p54_periksa_bulan(p_bulan);
  perform hrd.p54_periode_terbuka(p_bulan);
  if jsonb_typeof(p_perubahan) is distinct from 'object'
    or jsonb_typeof(p_pembagian) is distinct from 'object'
    or (p_perubahan='{}' and p_pembagian='{}') then
    raise exception 'Perubahan penyesuaian tidak valid.';
  end if;
  sumber:=hrd.p54_masukan(p_bulan);
  for id,isian in select key,value from jsonb_each(p_perubahan) order by key
  loop
    select o into orang from jsonb_array_elements(sumber->'orang') o where o->>'id'=id and o->>'outlet_id'<>'HO';
    if orang is null then raise exception 'Karyawan tidak tercatat untuk periode ini.'; end if;
    if jsonb_typeof(isian->'revisi') is distinct from 'number'
      or (isian ? 'catatan' and jsonb_typeof(isian->'catatan') is distinct from 'string') then
      raise exception 'Perubahan penyesuaian tidak valid.';
    end if;
    versi:=hrd.p55_nominal(isian->'revisi');
    if versi>=2147483647 then raise exception 'Perubahan penyesuaian tidak valid.'; end if;

    select * into lama from hrd.p54_penyesuaian where bulan=p_bulan and karyawan_id=id;
    baru.bulan:=p_bulan;
    baru.karyawan_id:=id;
    baru.reward_checkpoint:=case when isian ? 'reward_checkpoint'
      then hrd.p55_nominal(isian->'reward_checkpoint',lama.reward_checkpoint) else coalesce(lama.reward_checkpoint,0) end;
    baru.selisih_stok:=case when isian ? 'selisih_stok'
      then hrd.p55_nominal(isian->'selisih_stok',lama.selisih_stok) else coalesce(lama.selisih_stok,0) end;
    baru.bonus:=case when isian ? 'bonus'
      then hrd.p55_nominal(isian->'bonus',lama.bonus) else coalesce(lama.bonus,0) end;
    baru.potongan_lain:=case when isian ? 'potongan_lain'
      then hrd.p55_nominal(isian->'potongan_lain',lama.potongan_lain) else coalesce(lama.potongan_lain,0) end;
    baru.catatan:=case when isian ? 'catatan' then regexp_replace(isian->>'catatan','^[[:space:]]+|[[:space:]]+$','','g')
      else coalesce(lama.catatan,'') end;

    if hrd.p55_nilai(lama)=hrd.p55_nilai(baru) then continue; end if;
    if coalesce(lama.revisi,0)<>versi then
      raise exception 'Penyesuaian sudah berubah. Muat ulang sebelum menyimpan.';
    end if;
    if length(baru.catatan)>500 then raise exception 'Catatan maksimal 500 karakter.'; end if;
    if (baru.bonus<>0 or baru.potongan_lain<>0) and
      translate(baru.catatan,chr(160)||chr(65279),'  ') !~ '[^[:space:]]' then
      raise exception 'Catatan wajib bila Bonus atau Potongan lain diisi.';
    end if;
    if baru.reward_checkpoint<>coalesce(lama.reward_checkpoint,0) then
      if not hrd.berkah_bonus_checkpoint(orang->>'outlet_id',p_bulan) then
        raise exception 'Bonus checkpoint tidak aktif untuk Outlet dan bulan ini.';
      end if;
      if berhak_reward is null then
        berhak_reward:=hrd.p55_rekap_berhak_reward(sumber,p_bulan);
      end if;
      if not (id=any(berhak_reward)) then
        raise exception 'Karyawan belum berhak mendapat Reward Checkpoint pada periode ini.';
      end if;
    end if;

    baru.revisi:=coalesce(lama.revisi,0)+1;
    nominal_berubah:=row(coalesce(lama.reward_checkpoint,0),coalesce(lama.selisih_stok,0),
      coalesce(lama.bonus,0),coalesce(lama.potongan_lain,0)) is distinct from
      row(baru.reward_checkpoint,baru.selisih_stok,baru.bonus,baru.potongan_lain);
    insert into hrd.p54_penyesuaian select (baru).*
    on conflict (bulan,karyawan_id) do update set
      reward_checkpoint=excluded.reward_checkpoint,selisih_stok=excluded.selisih_stok,
      bonus=excluded.bonus,potongan_lain=excluded.potongan_lain,catatan=excluded.catatan,revisi=excluded.revisi;
    insert into hrd.p55_riwayat_penyesuaian
      (bulan,karyawan_id,revisi,sebelum,sesudah,pelaku,perlu_revisi_slip)
    values (p_bulan,id,baru.revisi,case when lama.revisi is not null then hrd.p55_nilai(lama) end,
      hrd.p55_nilai(baru),auth.uid(),nominal_berubah and exists (
        select from hrd.p54_slip_resmi where bulan=p_bulan and karyawan_id=id
      ));
  end loop;
  perform hrd.p55_simpan_pembagian(p_bulan,p_pembagian,sumber->'orang');
  return public.hrd_p55_baca(p_bulan);
end $$;
