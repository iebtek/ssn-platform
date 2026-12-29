-- Definisi baseline e6853424 dari migrasi 04800 dan 08802. Tes memulihkannya dengan rollback.
create or replace function hrd.p48_hari(p_karyawan text,p_tanggal date)
returns table(sebab text[],perlu_dicek boolean,status text,ditolak_pada timestamptz,atribut text[],revisi uuid)
language sql stable set search_path='' as $$
  with data as (
    select hrd.p48_sebab(p_karyawan,p_tanggal) sebab, h.id revisi,
      h.putusan putusan_hari, h.dibuat waktu_hari, f.atribut,
      f.putusan putusan_foto, f.dibuat waktu_foto
    from hrd.p48_terakhir('hari','crew',p_karyawan,p_tanggal) h
    cross join hrd.p48_terakhir('foto','crew',p_karyawan,p_tanggal) f
  )
  select d.sebab,cardinality(d.sebab)>0 and d.revisi is null,
    coalesce(p.status, case when d.revisi is not null then 'sah'
      when cardinality(d.sebab)>0 then 'perlu_dicek' end),
    p.waktu,coalesce(d.atribut,'{}'),d.revisi
  from data d left join lateral (
    select calon.status,calon.waktu from (values
      ('foto_ditolak',d.putusan_foto,d.waktu_foto),
      ('ditolak_hrd',d.putusan_hari,d.waktu_hari)
    ) calon(status,putusan,waktu)
    where calon.putusan='tolak' and not exists (
      select from hrd.pengajuan a
      where a.pengaju=p_karyawan and a.tanggal=p_tanggal and a.jenis='banding'
        and a.rincian='penolakan_absen' and a.status='Disetujui' and a.banding_ditolak_pada=calon.waktu
    )
    order by calon.waktu desc limit 1
  ) p on true
$$;
-- P58-B: badan hitung main ada di _hitung; bungkus p54_masukan (catatan slip) harus tetap ada.
create or replace function hrd.p54_masukan_hitung(p_bulan date) returns jsonb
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
          'atribut','[]'::jsonb,'atribut_lama',coalesce(p.atribut,'{}'),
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
