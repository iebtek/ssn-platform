-- Status P56 menentukan nilai efektif. Nilai manual tetap disimpan ketika status mati.
create or replace function public.hrd_p55_baca(p_bulan date) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform hrd.periksa(array['owner','hrd']::public.peran[]);
  perform hrd.p54_periksa_bulan(p_bulan);
  return jsonb_build_object(
    'ditutup',hrd.riwayat_periode_tertutup(p_bulan),
    'checkpoint',coalesce((select jsonb_object_agg(o.id,hrd.berkah_bonus_checkpoint(o.id,p_bulan))
      from hrd.outlet o),'{}'),
    'nilai',coalesce((select jsonb_object_agg(karyawan_id,hrd.p55_nilai(n)||jsonb_build_object('revisi',revisi))
      from hrd.p54_penyesuaian n where bulan=p_bulan),'{}')
  );
end $$;

create function hrd.p55_jaga_reward_checkpoint() returns trigger
language plpgsql set search_path='' as $$
declare
  sebelumnya bigint;
begin
  if new.reward_checkpoint=0 then return new; end if;
  if tg_op='INSERT' then
    -- BEFORE INSERT juga berjalan untuk baris yang diteruskan ke ON CONFLICT.
    select n.reward_checkpoint into sebelumnya from hrd.p54_penyesuaian n
      where n.bulan=new.bulan and n.karyawan_id=new.karyawan_id;
  else
    sebelumnya:=old.reward_checkpoint;
  end if;
  if new.reward_checkpoint is distinct from sebelumnya and not hrd.berkah_bonus_checkpoint((select outlet_id from hrd.karyawan where id=new.karyawan_id),new.bulan) then
    raise exception 'Bonus checkpoint tidak aktif untuk Outlet dan bulan ini.';
  end if;
  return new;
end $$;

create trigger p55_reward_checkpoint before insert or update of reward_checkpoint on hrd.p54_penyesuaian
for each row execute function hrd.p55_jaga_reward_checkpoint();
revoke execute on function hrd.p55_jaga_reward_checkpoint() from public,anon,authenticated;

create or replace function hrd.p54_masukan(p_bulan date) returns jsonb
language sql stable set search_path='' set jit=off as $$
  with batas as (
    select least((statement_timestamp() at time zone 'Asia/Jakarta')::date,
      (p_bulan+interval '1 month - 1 day')::date) akhir
  ), pasangan as (
    select a.subjek_id,a.tanggal,
      extract(epoch from (min(a.waktu) filter (where a.jenis='pulang')
        - min(a.waktu) filter (where a.jenis='masuk')))/60 as durasi
    from hrd.absen_kejadian a cross join batas where a.tanggal between p_bulan and batas.akhir
    group by a.subjek_id,a.tanggal
  ), tanggal_asal as (
    select subjek_id as id,tanggal from pasangan
    union
    select a.pengaju,a.tanggal from hrd.pengajuan a cross join batas
      where a.tanggal between p_bulan and batas.akhir and a.jenis in ('izin','banding')
  ), penerima as (
    select karyawan_id from hrd.p54_transfer_resmi where bulan=p_bulan
    union
    select karyawan_id from hrd.p54_tf1_beku where bulan=p_bulan
  ), orang as (
    select k.id,k.nama_lengkap as nama,k.outlet_id,o.nama as outlet,k.jabatan,k.tampil_di_web,k.wajib_absen,
      k.tanggal_tercatat,k.tanggal_keluar,k.jenis_resign,k.skema_manual,
      (k.tampil_di_web and k.wajib_absen and exists (
        select from hrd.absen_kejadian absen where absen.subjek_id=k.id and absen.tanggal>=p_bulan+interval '1 month'
      )) absen_lebih_baru,
      coalesce((select jsonb_agg(
        (h.isi - array['fase_banding','batas_banding','bisa_banding_telat','ditolak_pada','sebab_cepat'])
        || jsonb_build_object('durasi',d.durasi,
          'koreksi_tf2',exists (select from hrd.pengajuan a where a.pengaju=k.id and a.tanggal=g.tanggal
            and a.jenis='banding' and a.rincian='penolakan_absen' and a.banding_tf2 and a.status='Disetujui'
            and a.diperiksa>(select t.dibekukan_pada from hrd.p54_tf1_beku t where t.bulan=p_bulan and t.karyawan_id=k.id)
            and a.banding_ditolak_pada=(select q.dibuat from hrd.p48_putusan q
              where q.sumber='crew' and q.subjek=k.id and q.tanggal=g.tanggal and q.putusan='tolak'
                and q.dibuat=a.banding_ditolak_pada limit 1)
            and h.isi->>'penolakan' is null and not p.perlu_dicek),
          'perlu_dicek',coalesce(p.perlu_dicek,false),
          'atribut',coalesce(p.atribut,'{}'),
          'jam',to_jsonb(j)-array['nominal_lembur','diubah_oleh','diubah_pada'])
        order by g.tanggal)
        from tanggal_asal g
        cross join lateral hrd.p48_kalender_hari(k.id,k.outlet_id,g.tanggal,statement_timestamp()) h
        cross join lateral hrd.p48_hari(k.id,g.tanggal) p
        cross join lateral hrd.jam_kerja_efektif(
          case when (k.outlet_id='00')=(h.isi->>'outlet_id'='00')
            then h.isi->>'outlet_id' else k.outlet_id end,g.tanggal) j
        left join pasangan d on d.subjek_id=g.id and d.tanggal=g.tanggal
        where g.id=k.id and (k.tanggal_keluar is null or g.tanggal<=k.tanggal_keluar)
      ),'[]') hari,
      jsonb_build_object('rewardCheckpoint',case
        when n.reward_checkpoint>0 and hrd.berkah_bonus_checkpoint(k.outlet_id,p_bulan)
          then n.reward_checkpoint else 0 end,'bonus',coalesce(n.bonus,0),
        'selisihStok',coalesce(n.selisih_stok,0),'potonganLain',coalesce(n.potongan_lain,0)) penyesuaian
    from hrd.karyawan k join hrd.outlet o on o.id=k.outlet_id
    left join hrd.p54_penyesuaian n on n.bulan=p_bulan and n.karyawan_id=k.id
    cross join batas
    where k.id in (select karyawan_id from penerima) or (k.outlet_id<>'HO' and (k.tampil_di_web or exists (select from tanggal_asal a where a.id=k.id))
      and (k.tanggal_keluar is null or k.tanggal_keluar>=p_bulan)
      and (k.tanggal_tercatat is null or k.tanggal_tercatat<=batas.akhir or exists (select from tanggal_asal a where a.id=k.id)))
  )
  select jsonb_build_object('tarif',hrd.baca_tarif_gaji(p_bulan),
    'denda',(select aturan from hrd.denda_jadwal_efektif((p_bulan+interval '1 month - 1 day')::date)),
    'orang',coalesce((select jsonb_agg(to_jsonb(k) order by k.nama,k.id) from orang k),'[]'),
    'temuan',jsonb_build_object(
      'perluDicek',(select count(*) from hrd.p48_temuan_periode(p_bulan,batas.akhir) t where t.perlu_dicek),
      'fotoBelum',(select count(distinct (a.subjek_id,a.tanggal)) from hrd.absen_kejadian a
        cross join lateral hrd.p48_terakhir('foto','crew',a.subjek_id,a.tanggal) p
        where a.tanggal between p_bulan and batas.akhir and a.foto is not null and not coalesce(a.id=any(p.bukti),false)),
      'bandingMenunggu',(select count(*) from hrd.pengajuan a where a.tanggal between p_bulan and batas.akhir
        and a.jenis='banding' and a.status='Menunggu HRD'),
      'izinMenunggu',(select count(*) from hrd.pengajuan a where a.tanggal between p_bulan and batas.akhir
        and a.jenis='izin' and a.status='Menunggu HRD')
    )
  ) from batas
$$;
