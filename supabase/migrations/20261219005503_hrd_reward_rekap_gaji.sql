-- Validasi Reward memakai sumber dan cakupan Rekap P53. Bagian ini hanya
-- memeriksa ada atau tidaknya hari sah, tanpa menghitung ulang nominal gaji.
create function hrd.p55_ada_hari_sah(p_hari jsonb) returns boolean
language sql immutable set search_path='' as $$
  select exists(
    select from jsonb_array_elements(p_hari) h
    where jsonb_typeof(h->'jam')='object' and not coalesce((h->>'perlu_dicek')::boolean,false)
      and (exists (
        select from jsonb_array_elements(h->'banding') b
        where b->>'status'='Disetujui' and b->>'rincian'='lupa_absen'
      ) or (
        nullif(h->>'penolakan','') is null
        and h->>'masuk' is not null and h->>'pulang' is not null
        and ((h->>'pulang')::time>(h->>'masuk')::time
          or (h#>>'{jam,mode_lembur}'='per_hari' and (h->>'durasi')::numeric>0 and (h->>'durasi')::numeric<=960))
      ))
  )
$$;

-- Sama dengan siapkanRekapGaji dan kelayakanGaji. Adanya pembayaran hanya
-- menambah baris riwayat bila syarat masuk rekap normal tidak terpenuhi.
create function hrd.p55_rekap_berhak_reward(p_sumber jsonb,p_bulan date) returns text[]
language sql immutable set search_path='' as $$
  with periode as (select (p_bulan+interval '1 month - 1 day')::date akhir),
  hadir as materialized (
    select o,hrd.p55_ada_hari_sah(o->'hari') sah from jsonb_array_elements(p_sumber->'orang') o
  )
  select coalesce(array_agg(o->>'id'),'{}')
  from hadir cross join periode
  where o->>'outlet_id'<>'HO'
    and (sah or ((o->>'tampil_di_web')::boolean
      and coalesce((o->>'tanggal_tercatat')::date<=akhir,true)
      and coalesce((o->>'tanggal_keluar')::date>=p_bulan,true)
      and (not (o->>'wajib_absen')::boolean or not exists(select from hadir where sah))))
    and hrd.p55_skema_berhak_reward(o,akhir)
    and jsonb_typeof(p_sumber#>'{tarif,umum}')='object'
    and jsonb_typeof(p_sumber->'denda')='object'
    and not exists(select from jsonb_array_elements(o->'hari') h
      where jsonb_typeof(h->'jam') is distinct from 'object')
$$;

revoke execute on function hrd.p55_ada_hari_sah(jsonb),hrd.p55_rekap_berhak_reward(jsonb,date)
  from public,anon,authenticated;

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
  perform hrd.periksa(array['hrd']::public.peran[]);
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
