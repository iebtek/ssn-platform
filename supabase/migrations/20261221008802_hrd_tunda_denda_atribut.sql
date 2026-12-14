-- BUG-39. Atribut lama tetap tersimpan untuk jejak dan snapshot tertutup.
-- Periode terbuka tidak memakai atribut untuk hitungan atau revisi slip.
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

create function hrd.p58_slip_beratribut(p_isi jsonb) returns boolean
language sql immutable set search_path='' as $$
  select coalesce((p_isi#>>'{hasil,komponen,kejadianAtribut}')::integer,0)>0
    or coalesce((p_isi#>>'{hasil,komponen,dendaAtribut}')::numeric,0)<>0
$$;
revoke all on function hrd.p58_slip_beratribut(jsonb) from public,anon,authenticated;

create or replace function hrd.p58_terbit(p_bulan date,p_id text,p_isi jsonb,p_revisi boolean) returns void
language plpgsql set search_path='' as $$
declare
  lama hrd.p54_slip_resmi;
  isi_baru jsonb;
  pembanding jsonb:=p_isi->'pembandingAtributLama';
  slip_beratribut boolean;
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

  slip_beratribut := p_revisi and hrd.p58_slip_beratribut(lama.isi);
  -- Edge lama tetap bisa membaca rekap. Biarkan slip ini diperiksa ulang
  -- ketika Edge yang dapat membandingkan aturan atribut lama sudah aktif.
  if slip_beratribut and (pembanding->>'id' is distinct from p_id
    or jsonb_typeof(pembanding#>'{hasil,komponen}') is distinct from 'object') then return; end if;

  isi_baru:=(p_isi - array['nominal','ringkasanHadir','bolehRinci','pembandingAtributLama','tutupPeriode']) || jsonb_build_object(
    'mode',case when p_isi->>'outlet_id'='00' then 'CK' else 'Outlet' end,
    'tanggalTf1',coalesce(tf1,(lama.isi->>'tanggalTf1')::date),
    'tanggalTf2',coalesce(tf2,(lama.isi->>'tanggalTf2')::date));
  if p_revisi and (tf2 is null or tf2 is not distinct from (lama.isi->>'tanggalTf2')::date)
    and (
      (isi_baru->'hasil'->'komponen',isi_baru->'nominalTercatat',coalesce(isi_baru->'koreksiTf2','0'))
        is not distinct from
      (lama.isi->'hasil'->'komponen',lama.isi->'nominalTercatat',coalesce(lama.isi->'koreksiTf2','0'))
      or (slip_beratribut
        and (pembanding->'hasil'->'komponen',pembanding->'nominalTercatat',coalesce(pembanding->'koreksiTf2','0'))
          is not distinct from
        (lama.isi->'hasil'->'komponen',lama.isi->'nominalTercatat',coalesce(lama.isi->'koreksiTf2','0')))
    ) then
    return;
  end if;

  -- Tahan hanya kasus yang menanti keputusan nominal TF 2 terbayar.
  -- Pembayaran dan slip terakhir tetap tercatat; penutupan tidak boleh
  -- menghilangkan kesempatan memproses revisi setelah keputusan tersedia.
  if slip_beratribut and tf2 is not null
    and coalesce((lama.isi#>>'{hasil,komponen,dendaAtribut}')::numeric,0)<>0
    and lama.isi#>>'{hasil,skema}' in (
      'probation','dikeluarkan','resign_mendadak_sampai_sebulan','resign_mendadak_lebih_sebulan'
    ) then
    if p_isi->'tutupPeriode'='true'::jsonb then
      raise exception 'Revisi slip TF 2 terbayar masih menunggu keputusan Owner.';
    end if;
    return;
  end if;

  insert into hrd.p54_slip_resmi(bulan,karyawan_id,versi,terbit_pada,isi)
    values(p_bulan,p_id,coalesce(lama.versi,0)+1,clock_timestamp(),isi_baru);
end $$;

-- Menutup periode sekaligus menyimpan revisi P58. Gunakan sumber yang
-- divalidasi P54 juga untuk arsip, tanpa memanggil RPC revisi terpisah.
create or replace function public.hrd_p54_tutup(p_bulan date,p_aktor uuid,p_tanda text,p_snapshot jsonb) returns timestamptz
language plpgsql security definer set search_path='' as $$
declare
  sekarang timestamptz;
  sumber jsonb;
  subjek text;
  orang record;
  isi_revisi jsonb:=p_snapshot->'revisiSlip';
begin
  perform hrd.p54_periksa_aktor(p_aktor,array['owner','manager','hrd']::public.peran[]);
  perform hrd.p54_periksa_bulan(p_bulan);
  perform hrd.p48_kunci_periode(p_bulan);
  select ditutup_pada into sekarang from hrd.p54_periode_tutup where bulan=p_bulan;
  if found then return sekarang; end if;
  -- Payload Edge lama tidak membawa hasil pemeriksaan revisi P88.
  if jsonb_typeof(isi_revisi) is distinct from 'object' then
    if exists (select from jsonb_each(hrd.p54_overlay(p_bulan)->'slip') v
      where hrd.p58_slip_beratribut(v.value->'isi')) then
      raise exception 'Penutupan menunggu pembaruan layanan gaji. Coba lagi.';
    end if;
    isi_revisi:=null;
  else
    p_snapshot:=p_snapshot-'revisiSlip';
  end if;
  perform hrd.p54_jaga_tenggat_tutup(p_bulan,statement_timestamp());

  -- Absen bulan berikutnya juga memakai kunci Crew. Tinjau ulang data setelah
  -- transaksi yang sedang mencatat absen orang tersebut selesai.
  for subjek in select distinct id from jsonb_array_elements_text(p_snapshot->'tidakTampil') ids(id) order by id
  loop
    perform pg_advisory_xact_lock(4602,hashtext(subjek));
  end loop;
  sumber:=hrd.p54_masukan(p_bulan);
  if hrd.p54_tanda(p_bulan,sumber) is distinct from p_tanda then
    raise exception 'Sumber periode berubah. Buka ulang peringatan sebelum menutup.';
  end if;
  -- Kunci dan tanda sumber sudah diperiksa untuk seluruh periode. Revisi
  -- P58 dan arsip tetap satu transaksi dengan satu pembacaan sumber.
  for orang in select key,value from jsonb_each(isi_revisi) loop
    perform hrd.p58_terbit(p_bulan,orang.key,orang.value||'{"tutupPeriode":true}'::jsonb,true);
  end loop;

  if jsonb_typeof(p_snapshot->'orang') is distinct from 'array'
    or jsonb_typeof(p_snapshot->'tidakTampil') is distinct from 'array'
    or jsonb_typeof(p_snapshot->'temuan') is distinct from 'object'
    or p_snapshot->>'bulan' is distinct from p_bulan::text then
    raise exception 'Hitungan gaji belum lengkap.';
  end if;
  if exists (select from jsonb_array_elements(p_snapshot->'orang') o
    where jsonb_typeof(o->'hasil') is distinct from 'object'
      and not (o->>'riwayatTransfer'='true' and (
        exists (select from hrd.p54_tf1_beku t where t.bulan=p_bulan and t.karyawan_id=o->>'id')
        or exists (select from hrd.p54_transfer_resmi t where t.bulan=p_bulan and t.karyawan_id=o->>'id')
      )) is true) then
    raise exception 'Hitungan gaji belum lengkap.';
  end if;

  -- Daftar pada snapshot dan perubahan Data Karyawan memakai cakupan yang sama.
  p_snapshot:=jsonb_set(p_snapshot,'{tidakTampil}',coalesce((
    select jsonb_agg(id order by id) from jsonb_array_elements_text(p_snapshot->'tidakTampil') calon(id)
    where not exists (select from hrd.absen_kejadian a where a.subjek_id=calon.id and a.tanggal>=p_bulan+interval '1 month')
  ),'[]'));
  insert into hrd.p54_periode_tutup(bulan,ditutup_oleh,tanda_sumber,snapshot,sumber)
    values(p_bulan,p_aktor,p_tanda,p_snapshot,sumber) returning ditutup_pada into sekarang;

  with calon as (
    select k.id,k.tampil_di_web
    from hrd.karyawan k
    where k.id in (select jsonb_array_elements_text(p_snapshot->'tidakTampil'))
      and k.outlet_id<>'HO' and k.wajib_absen and k.tampil_di_web
    for no key update
  ), perubahan as (
    update hrd.karyawan k set tampil_di_web=false from calon where k.id=calon.id returning k.id
  )
  insert into hrd.karyawan_riwayat(karyawan_id,pelaku,aksi,sebelum,sesudah)
  select id,p_aktor,'Tutup periode gaji','{"tampil_di_web":true}',
    jsonb_build_object('tampil_di_web',false,'periode',p_bulan) from perubahan;
  return sekarang;
end $$;

create or replace function public.hrd_p48_putus_foto(p_items jsonb,p_putusan text,p_alasan text default null)
returns integer language plpgsql security definer set search_path='' as $$
declare
  item jsonb;
  data record;
  sumber text;
  subjek text;
  tanggal date;
  alasan text := nullif(btrim(p_alasan),'');
  atribut text[];
  bukti uuid[];
  jumlah_bukti integer := 0;
  jumlah integer := 0;
  waktu_putusan timestamptz;
begin
  perform hrd.periksa(array['hrd','owner']::public.peran[]);
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 60 then
    raise exception 'Pilih maksimal 60 foto sekali simpan.';
  end if;
  if p_putusan is null or p_putusan not in ('ok','tolak') then raise exception 'Pilih putusan foto.'; end if;
  if p_putusan='tolak' and coalesce(length(alasan),0) not between 3 and 320 then
    raise exception 'Alasan wajib, 3 sampai 320 karakter.';
  end if;
  if p_putusan='ok' then alasan:=null; end if;
  perform hrd.p48_kunci_bulan_aktif(p_items);
  for item in select i from jsonb_array_elements(p_items) i order by i->>'sumber',i->>'subjek',i->>'tanggal' loop
    sumber:=item->>'sumber';
    subjek:=item->>'subjek';
    tanggal:=(item->>'tanggal')::date;
    if sumber='crew' then
      -- Kunci yang juga dipakai P46 untuk kejadian masuk/pulang baru.
      perform pg_advisory_xact_lock(4602,hashtext(subjek));
    elsif sumber='freelance' then
      -- Urutan kunci mengikuti putusan Freelance P51.
      perform from hrd.freelance_shift s where s.id=subjek::uuid for update;
    else
      raise exception 'Sumber foto tidak valid.';
    end if;
    select * into data from hrd.p48_foto_data(tanggal,tanggal,sumber,subjek);
    if not found or data.terkunci or data.revisi::text is distinct from item->>'revisi' or data.subjek is distinct from subjek then
      raise exception 'Bukti sudah berubah atau terkunci. Muat ulang daftar.';
    end if;
    select array_agg((b->>'id')::uuid order by b->>'jenis') into bukti from jsonb_array_elements(data.bukti) b;
    if to_jsonb(bukti) is distinct from item->'bukti' then raise exception 'Bukti sudah berubah. Muat ulang daftar.'; end if;
    jumlah_bukti:=jumlah_bukti+cardinality(bukti);
    if jumlah_bukti>60 then raise exception 'Pilih maksimal 60 foto sekali simpan.'; end if;
    atribut:=coalesce(data.atribut,'{}');
    if data.status=(case when p_putusan='ok' then 'ok' else 'ditolak' end)
      and data.atribut=atribut and data.alasan is not distinct from alasan
      and not exists (select from jsonb_array_elements(data.bukti) b where b->>'status'='belum') then
      raise exception 'Putusan foto sudah tersimpan. Muat ulang daftar.';
    end if;
    waktu_putusan:=clock_timestamp();
    insert into hrd.p48_putusan(jenis,sumber,subjek,tanggal,putusan,alasan,atribut,bukti,akun,dibuat,peran_pelaku)
    values('foto',sumber,subjek,tanggal,p_putusan,alasan,atribut,bukti,auth.uid(),waktu_putusan,public.peran_saya());
    if sumber='freelance' then
      update hrd.freelance_absen a set status_foto=case when p_putusan='ok' then 'ok' else 'ditolak' end,
        diperiksa_oleh=auth.uid(),diperiksa_pada=waktu_putusan,catatan_foto=alasan
      where a.id=any(bukti);
    end if;
    jumlah:=jumlah+1;
  end loop;
  return jumlah;
end $$;

create or replace function public.hrd_simpan_tarif_gaji(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  bulan date := hrd.bulan_mulai_tarif();
  tab text := data->>'tab';
  outlet jsonb := data->'outlet';
  ck jsonb := data->'ck';
  umum hrd.gaji_tarif_umum;
  awal hrd.gaji_tarif_karyawan;
  k hrd.karyawan;
  baris record;
  isian jsonb;
  kolom text;
  tunjangan numeric;
  label text;
  loyalitas numeric;
  setor numeric;
  tarif numeric;
  versi text;
  kunci_outlet constant text[] := array['tarif_jam','transport_harian','uang_makan_harian','lembur_harian',
    'tunjangan_spv','tunjangan_wakil_spv'];
  kunci_atribut constant text := 'denda_atribut';
  kunci_ck constant text[] := array['tarif_jam','transport_harian','lembur_jam'];
  kunci_nominal constant text[] := array['tunjangan_khusus','loyalitas','setor_tunai_tetap','tarif_jam_khusus'];
begin
  perform hrd.periksa(array['owner','hrd']::public.peran[]);
  if data->>'periode' is distinct from bulan::text then
    raise exception 'Bulan gaji sudah berganti. Muat ulang sebelum menyimpan.';
  end if;

  if tab='umum' then
    if jsonb_typeof(outlet) is distinct from 'object' or not (outlet ?& kunci_outlet)
      or outlet-(kunci_outlet||array[kunci_atribut])<>'{}'::jsonb
      or jsonb_typeof(ck) is distinct from 'object' or not (ck ?& kunci_ck) or ck-kunci_ck<>'{}'::jsonb then
      raise exception 'Lengkapi semua tarif umum sebelum menyimpan.';
    end if;
    foreach kolom in array kunci_outlet loop perform hrd.gaji_periksa_nominal(outlet->kolom,true); end loop;
    foreach kolom in array kunci_ck loop perform hrd.gaji_periksa_nominal(ck->kolom,true); end loop;

    -- Melindungi juga penyimpanan pertama, ketika belum ada baris yang dapat dikunci.
    perform pg_advisory_xact_lock(hashtextextended('hrd.gaji_tarif_umum',0));
    select * into umum from hrd.gaji_tarif_umum
    where berlaku_mulai<=bulan order by berlaku_mulai desc,revisi desc limit 1;
    if (data->>'revisi') is distinct from umum.revisi::text then
      raise exception 'Tarif umum sudah diubah. Muat ulang sebelum menyimpan.';
    end if;
    outlet:=outlet || jsonb_build_object(kunci_atribut,coalesce(umum.outlet->kunci_atribut,'0'::jsonb));
    if (outlet,ck) is distinct from (umum.outlet,umum.ck) then
      insert into hrd.gaji_tarif_umum(berlaku_mulai,outlet,ck) values (bulan,outlet,ck);
    end if;
    return;
  end if;

  if tab is distinct from 'karyawan' or jsonb_typeof(data->'perubahan') is distinct from 'object'
    or data->'perubahan'='{}'::jsonb then
    raise exception 'Isi perubahan tarif per karyawan.';
  end if;

  -- Kunci satu baris karyawan per perubahan dalam urutan tetap. Satu galat membatalkan seluruh tab.
  for baris in select key,value from jsonb_each(data->'perubahan') order by key loop
    isian := baris.value;
    if jsonb_typeof(isian) is distinct from 'object'
      or not (isian ?& (kunci_nominal||array['label_tunjangan','revisi']))
      or isian-(kunci_nominal||array['label_tunjangan','revisi'])<>'{}'::jsonb then
      raise exception 'Isian tarif per karyawan belum lengkap.';
    end if;
    foreach kolom in array kunci_nominal loop perform hrd.gaji_periksa_nominal(isian->kolom,false); end loop;
    label := nullif(btrim(isian->>'label_tunjangan'),'');
    if jsonb_typeof(isian->'label_tunjangan') not in ('string','null') or length(label)>120 then
      raise exception 'Isi label tunjangan dengan maksimal 120 karakter.';
    end if;
    tunjangan := (isian->>'tunjangan_khusus')::numeric;
    loyalitas := (isian->>'loyalitas')::numeric;
    setor := (isian->>'setor_tunai_tetap')::numeric;
    tarif := (isian->>'tarif_jam_khusus')::numeric;
    versi := isian->>'revisi';

    select * into k from hrd.karyawan
    where id=baris.key and outlet_id<>'HO' and (tanggal_keluar is null or tanggal_keluar>=bulan)
    for update;
    if not found then raise exception 'Karyawan sudah di luar cakupan gaji. Muat ulang daftar.'; end if;
    select * into awal from hrd.gaji_tarif_karyawan
    where karyawan_id=k.id and berlaku_mulai<=bulan order by berlaku_mulai desc,revisi desc limit 1;
    if versi is distinct from awal.revisi::text then
      raise exception 'Tarif karyawan sudah diubah. Muat ulang sebelum menyimpan.';
    end if;

    if (tunjangan,label,loyalitas,setor,tarif)
       is distinct from (awal.tunjangan_khusus,awal.label_tunjangan,awal.loyalitas,awal.setor_tunai_tetap,awal.tarif_jam_khusus) then
      insert into hrd.gaji_tarif_karyawan (
        berlaku_mulai,karyawan_id,tunjangan_khusus,label_tunjangan,loyalitas,setor_tunai_tetap,tarif_jam_khusus
      ) values (bulan,k.id,tunjangan,label,loyalitas,setor,tarif);
      if (setor,tarif) is distinct from (k.setor_tunai_tetap,k.tarif_jam_khusus) then
        update hrd.karyawan set setor_tunai_tetap=setor,tarif_jam_khusus=tarif where id=k.id;
      end if;
    end if;
  end loop;
end $$;
