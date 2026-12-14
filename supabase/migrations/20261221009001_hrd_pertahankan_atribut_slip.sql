-- P88, keputusan Owner 14 Des. Slip revisi untuk TF 2 terbayar membawa
-- nominal serta alokasi atribut dari slip resmi, tanpa membaca tarif aktif.
create function hrd.p58_pertahankan_atribut(p_baru jsonb,p_lama jsonb,p_pembanding jsonb,p_tf1_beku bigint) returns jsonb
language plpgsql immutable set search_path='' as $$
declare
  lama jsonb:=p_lama#>'{hasil,komponen}';
  baru jsonb:=p_baru#>'{hasil,komponen}';
  nominal jsonb:=p_baru->'nominalTercatat';
  denda numeric:=coalesce((lama->>'dendaAtribut')::numeric,0);
  bersih_tanpa_atribut numeric:=(lama->>'gajiPokokBersih')::numeric+denda;
  fraksi_tf1 numeric:=(lama->>'fraksiTf1')::numeric;
  skema text:=p_lama#>>'{hasil,skema}';
  hasil_tf1 double precision:=bersih_tanpa_atribut::double precision*fraksi_tf1::double precision;
  tf1_tanpa_atribut numeric;
  sisa_tanpa_atribut numeric;
  denda_tf1 numeric;
  denda_tf2 numeric;
  koreksi numeric:=coalesce((p_baru->>'koreksiTf2')::numeric,0);
  koreksi_lama numeric:=coalesce((p_lama->>'koreksiTf2')::numeric,0);
  dasar_koreksi numeric:=(p_lama->>'dasarKoreksiTf2')::numeric;
  selisih_koreksi numeric:=0;
  tf1 numeric;
  tf2 numeric;
  nominal_tf1 numeric;
  nominal_tf2 numeric;
begin
  if denda<>0 and coalesce((baru->>'dendaAtribut')::numeric,0)<>0 then
    raise exception 'Muat ulang hitungan slip dari layanan gaji terbaru.';
  end if;

  -- Untuk slip sebelum P88, balikkan potongan pada basis, pecahan dan
  -- pembulatan P53 yang tersimpan. Revisi berikut memakai alokasi yang disimpan.
  -- P53 memakai perkalian floating-point sebelum membulatkan rupiah.
  tf1_tanpa_atribut:=sign(hasil_tf1)*(floor(abs(hasil_tf1))
    +case when abs(hasil_tf1)-floor(abs(hasil_tf1))>=0.5 then 1 else 0 end);
  denda_tf1:=coalesce((p_lama->>'atributHistorisTf1')::numeric,
    tf1_tanpa_atribut-(lama->>'tf1')::numeric,0);
  sisa_tanpa_atribut:=case skema
    when 'probation' then bersih_tanpa_atribut-tf1_tanpa_atribut
    when 'dikeluarkan' then round(bersih_tanpa_atribut*0.5)
    when 'resign_mendadak_sampai_sebulan' then round(bersih_tanpa_atribut*0.5)
    when 'resign_mendadak_lebih_sebulan' then round(bersih_tanpa_atribut*0.75)
    else 0 end;
  denda_tf2:=coalesce((p_lama->>'atributHistorisTf2')::numeric,sisa_tanpa_atribut-(lama->>'sisaGajiPokok')::numeric,0);
  if denda=0 then
    return jsonb_set(p_baru,'{hasil,komponen,kejadianAtribut}',coalesce(lama->'kejadianAtribut','0'));
  end if;

  -- Bila pembanding P58 menunjukkan koreksi Banding yang sama, perubahan
  -- selisih akibat menonaktifkan atribut tidak menjadi pengembalian baru.
  if dasar_koreksi is not null then
    selisih_koreksi:=koreksi_lama-dasar_koreksi;
  elsif p_lama ? 'koreksiTf2' or p_baru ? 'koreksiTf2' or p_pembanding ? 'koreksiTf2' then
    -- Slip lama tidak menyimpan koreksi tanpa atribut. Pembanding dengan
    -- tarif terkini saja tidak cukup untuk memisahkan bagian historisnya.
    if jsonb_typeof(p_baru#>'{bandingSaatTerbit,tanpaAtribut}') is distinct from 'number'
      or (p_baru#>>'{bandingSaatTerbit,denganAtribut}')::numeric is distinct from koreksi_lama then return null; end if;
    selisih_koreksi:=koreksi_lama-(p_baru#>>'{bandingSaatTerbit,tanpaAtribut}')::numeric;
  end if;
  tf1:=(baru->>'tf1')::numeric-denda_tf1;
  tf2:=(baru->>'tf2')::numeric-denda_tf2;
  nominal_tf1:=coalesce(p_tf1_beku,(nominal->>'tf1')::numeric-denda_tf1);
  nominal_tf2:=(nominal->>'tf2')::numeric-denda_tf2+selisih_koreksi;

  p_baru:=jsonb_set(p_baru,'{hasil,komponen}',baru||jsonb_build_object(
    'kejadianAtribut',coalesce(lama->'kejadianAtribut','0'),'dendaAtribut',denda,
    'totalDenda',(baru->>'totalDenda')::numeric+denda,
    'gajiPokokBersih',(baru->>'gajiPokokBersih')::numeric-denda,
    'tf1',tf1,'sisaGajiPokok',(baru->>'sisaGajiPokok')::numeric-denda_tf2,'tf2',tf2,'total',tf1+tf2));
  if jsonb_typeof(nominal)='object' then
    p_baru:=p_baru || jsonb_build_object('nominalTercatat',nominal||jsonb_build_object(
      'tf1',nominal_tf1,'tf2',nominal_tf2,'total',nominal_tf1+nominal_tf2));
  end if;
  if p_baru ? 'koreksiTf2' or selisih_koreksi<>0 then
    p_baru:=p_baru||jsonb_build_object('koreksiTf2',koreksi+selisih_koreksi);
  end if;
  return p_baru||jsonb_build_object('atributHistorisTf1',denda_tf1,'atributHistorisTf2',denda_tf2,'dasarKoreksiTf2',koreksi);
end $$;
revoke all on function hrd.p58_pertahankan_atribut(jsonb,jsonb,jsonb,bigint) from public,anon,authenticated;

create or replace function hrd.p58_terbit(p_bulan date,p_id text,p_isi jsonb,p_revisi boolean) returns void
language plpgsql set search_path='' as $$
declare
  lama hrd.p54_slip_resmi;
  isi_baru jsonb;
  isi_beratribut jsonb;
  pembanding jsonb:=p_isi->'pembandingAtributLama';
  slip_beratribut boolean;
  nominal_tf1_beku bigint;
  komponen_tf1_beku jsonb;
  tf1 date;
  tf2 date;
begin
  select * into lama from hrd.p54_slip_resmi where (bulan,karyawan_id)=(p_bulan,p_id) order by versi desc limit 1;
  if p_revisi and lama.versi is null then return; end if;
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
    or jsonb_typeof(pembanding#>'{hasil,komponen}') is distinct from 'object') then
    if p_isi->'tutupPeriode'='true'::jsonb then
      raise exception 'Penutupan menunggu pembaruan layanan gaji. Coba lagi.';
    end if;
    return;
  end if;

  isi_baru:=(p_isi - array['nominal','ringkasanHadir','bolehRinci','pembandingAtributLama','tutupPeriode',
    'atributHistorisTf1','atributHistorisTf2','dasarKoreksiTf2','rincianTf1Beku']) || jsonb_build_object(
    'mode',case when p_isi->>'outlet_id'='00' then 'CK' else 'Outlet' end,
    'tanggalTf1',coalesce(tf1,(lama.isi->>'tanggalTf1')::date),
    'tanggalTf2',coalesce(tf2,(lama.isi->>'tanggalTf2')::date));

  if lama.versi is not null then
    select nominal into nominal_tf1_beku from hrd.p54_tf1_beku
      where (bulan,karyawan_id)=(p_bulan,p_id);
    komponen_tf1_beku:=coalesce(lama.isi->'rincianTf1Beku',lama.isi#>'{hasil,komponen}');
    if nominal_tf1_beku is not null and (hrd.p58_slip_beratribut(lama.isi) or lama.isi ? 'rincianTf1Beku')
      and (komponen_tf1_beku->>'tf1')::bigint=nominal_tf1_beku then
      isi_baru:=isi_baru || jsonb_build_object('tf1Dibekukan',true,'rincianTf1Beku',jsonb_build_object(
        'gajiBruto',komponen_tf1_beku->'gajiBruto','dendaTelat',komponen_tf1_beku->'dendaTelat',
        'dendaAtribut',komponen_tf1_beku->'dendaAtribut','gajiPokokBersih',komponen_tf1_beku->'gajiPokokBersih',
        'tf1',komponen_tf1_beku->'tf1'));
    end if;
    if slip_beratribut then
      -- Tanda sumber gaji tidak mengikat nomor versi slip. Abaikan bukti
      -- historis bila slip telah berubah sejak dibaca pekerja.
      if (isi_baru#>>'{bandingSaatTerbit,versi}')::integer is distinct from lama.versi then
        isi_baru:=isi_baru-'bandingSaatTerbit';
      end if;
      isi_beratribut:=hrd.p58_pertahankan_atribut(isi_baru,lama.isi,pembanding,nominal_tf1_beku);
      if tf2 is not null then
        if isi_beratribut is null then
          if p_isi->'tutupPeriode'='true'::jsonb then
            raise exception 'Koreksi Banding TF 2 pada slip historis karyawan % belum bisa diverifikasi.',
              p_id;
          end if;
          return;
        end if;
        isi_baru:=isi_beratribut;
      end if;
    end if;
  end if;
  if lama.versi is not null and (tf2 is null or tf2 is not distinct from (lama.isi->>'tanggalTf2')::date)
    and (
      (isi_baru->'hasil'->'komponen',isi_baru->'nominalTercatat',coalesce(isi_baru->'koreksiTf2','0'))
        is not distinct from
      (lama.isi->'hasil'->'komponen',lama.isi->'nominalTercatat',coalesce(lama.isi->'koreksiTf2','0'))
      or (slip_beratribut
        and (isi_beratribut->'hasil'->'komponen',isi_beratribut->'nominalTercatat',coalesce(isi_beratribut->'koreksiTf2','0'))
          is not distinct from
        (lama.isi->'hasil'->'komponen',lama.isi->'nominalTercatat',coalesce(lama.isi->'koreksiTf2','0')))
      or (slip_beratribut
        and (tf2 is null or coalesce(isi_baru->'koreksiTf2','0')=coalesce(lama.isi->'koreksiTf2','0'))
        and (pembanding->'hasil'->'komponen',pembanding->'nominalTercatat',coalesce(pembanding->'koreksiTf2','0'))
          is not distinct from
        (lama.isi->'hasil'->'komponen',lama.isi->'nominalTercatat',coalesce(lama.isi->'koreksiTf2','0')))
    ) then
    return;
  end if;

  insert into hrd.p54_slip_resmi(bulan,karyawan_id,versi,terbit_pada,isi)
    values(p_bulan,p_id,coalesce(lama.versi,0)+1,clock_timestamp(),isi_baru-array['pembandingKoreksiHistorisTf2','bandingSaatTerbit']);
end $$;

-- P57 menulis status resmi sebelum P58 menyimpan slip. Hanya perubahan
-- tanggal pembayaran yang masih sah menyalin isi slip lewat trigger.
create or replace function hrd.p58_revisi_tanggal_tf2() returns trigger
language plpgsql set search_path='' as $$
declare
  lama hrd.p54_slip_resmi;
  tanggal_tf2 date:=(new.pada at time zone 'Asia/Jakarta')::date;
begin
  if tg_op<>'UPDATE' or old.status<>'dibayar' then return new; end if;
  select * into lama from hrd.p54_slip_resmi
    where (bulan,karyawan_id)=(new.bulan,new.karyawan_id) order by versi desc limit 1;
  if not found or tanggal_tf2 is not distinct from (lama.isi->>'tanggalTf2')::date then return new; end if;
  insert into hrd.p54_slip_resmi(bulan,karyawan_id,versi,terbit_pada,isi)
    values(new.bulan,new.karyawan_id,lama.versi+1,clock_timestamp(),
      jsonb_set(lama.isi,'{tanggalTf2}',to_jsonb(tanggal_tf2)));
  return new;
end $$;

create or replace function public.hrd_p58_bayar_tf2(data jsonb,p_isi jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare
  hasil uuid;
  sudah_ada boolean;
begin
  if data->>'jenis' is distinct from 'tf2' then raise exception 'Tahap transfer tidak valid.'; end if;
  perform hrd.p54_periksa_aktor((data->>'aktor')::uuid,array['owner','finance']::public.peran[]);
  -- Urutan kunci sama dengan P57: Wallet, lalu periode. Cek ID sebelum
  -- P57 menyimpan supaya kiriman ulang tidak memakai hitungan baru.
  perform 1 from fin.pengaturan_wallet where tunggal for update;
  select exists(select from hrd.p57_transfer where id=(data->>'id')::uuid) into sudah_ada;
  hasil:=public.hrd_p57_bayar_gaji(data);
  if sudah_ada then return hasil; end if;
  if (p_isi#>>'{nominalTercatat,tf2}')::bigint is distinct from (data->>'nominal')::bigint then
    raise exception 'Nominal slip TF 2 berbeda dari nominal pembayaran. Muat ulang.';
  end if;
  perform hrd.p58_terbit((data->>'bulan')::date,data->>'karyawan_id',p_isi,false);
  return hasil;
end $$;

-- Bukti P58 memakai keadaan hari saat komponen slip dihitung. Putusan
-- P48 bersifat append-only dan pengajuan menyimpan waktu pemeriksaan.
create function hrd.p58_hari_saat_terbit(
  p_id text,p_outlet text,p_bulan date,p_terbit timestamptz,p_beku timestamptz
) returns jsonb
language sql stable set search_path='' as $$
  with kejadian as (
    select a.tanggal,min(a.waktu) filter(where a.jenis='masuk') as masuk,
      min(a.waktu) filter(where a.jenis='pulang') as pulang,
      coalesce(max(a.outlet_id) filter(where a.jenis='masuk'),max(a.outlet_id),p_outlet) as outlet_id,
      bool_or(a.lokasi in ('luar_radius','gps_gagal')) as perlu_periksa
    from hrd.absen_kejadian a where a.subjek_id=p_id and a.tanggal>=p_bulan
      and a.tanggal<p_bulan+interval '1 month' and a.tanggal<=(p_terbit at time zone 'Asia/Jakarta')::date
      and a.diterima_pada<=p_terbit
    group by a.tanggal
  ), pengajuan as (
    select a.* from hrd.pengajuan a where a.pengaju=p_id and a.tanggal>=p_bulan
      and a.tanggal<p_bulan+interval '1 month' and a.tanggal<=(p_terbit at time zone 'Asia/Jakarta')::date
      and a.jenis in ('izin','banding')
      and a.dibuat<=p_terbit and a.diperiksa<=p_terbit and a.status='Disetujui'
  ), hari as (
    select tanggal from kejadian union select tanggal from pengajuan
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'tanggal',h.tanggal,'masuk',to_char(k.masuk at time zone 'Asia/Jakarta','HH24:MI:SS.US'),
    'pulang',to_char(k.pulang at time zone 'Asia/Jakarta','HH24:MI:SS.US'),
    'durasi',extract(epoch from (k.pulang-k.masuk))/60,'jam',to_jsonb(j),
    'perlu_dicek',temuan.perlu_dicek,
    'penolakan',tolak.status,'atribut_lama',coalesce(f.atribut,'{}'),
    'izin_hari',a.izin_hari,'izin_sebagian',a.izin_sebagian,'lembur',a.lembur,
    'banding',a.banding,'koreksi_tf2',tolak.status is null and not temuan.perlu_dicek and a.koreksi_tf2
  ) order by h.tanggal),'[]')
  from hari h left join kejadian k on k.tanggal=h.tanggal
  left join lateral (
    select p.id,p.putusan,p.dibuat from hrd.p48_putusan p
    where (p.jenis,p.sumber,p.subjek,p.tanggal)=('hari','crew',p_id,h.tanggal)
      and p.dibuat<=p_terbit order by p.dibuat desc limit 1
  ) d on true
  left join lateral (
    select p.putusan,p.dibuat,p.atribut from hrd.p48_putusan p
    where (p.jenis,p.sumber,p.subjek,p.tanggal)=('foto','crew',p_id,h.tanggal)
      and p.dibuat<=p_terbit order by p.dibuat desc limit 1
  ) f on true
  left join lateral (
    select calon.status from (values ('foto_ditolak',f.putusan,f.dibuat),
      ('ditolak_hrd',d.putusan,d.dibuat)) calon(status,putusan,waktu)
    where calon.putusan='tolak' and not exists (
      select from pengajuan p where p.tanggal=h.tanggal and p.jenis='banding'
        and p.rincian='penolakan_absen' and p.banding_ditolak_pada=calon.waktu
    ) order by calon.waktu desc limit 1
  ) tolak on true
  cross join lateral (
    select
      (select p.sebab from pengajuan p where p.tanggal=h.tanggal and p.jenis='izin' and p.rincian='tidak_masuk'
        order by p.diperiksa desc,p.dibuat desc,p.id limit 1) as izin_hari,
      (select jsonb_build_object('masuk',p.masuk,'pulang',p.pulang) from pengajuan p
        where p.tanggal=h.tanggal and p.jenis='izin' and p.rincian='masuk_sebagian'
        order by p.diperiksa desc,p.dibuat desc,p.id limit 1) as izin_sebagian,
      exists(select from pengajuan p where p.tanggal=h.tanggal and p.jenis='izin' and p.rincian='lembur') as lembur,
      coalesce((select jsonb_agg(jsonb_build_object('rincian',p.rincian,'status',p.status))
        from pengajuan p where p.tanggal=h.tanggal and p.jenis='banding' and p.rincian<>'penolakan_absen'),'[]') as banding,
      exists(select from pengajuan p join hrd.p48_putusan q on q.dibuat=p.banding_ditolak_pada
        where p.tanggal=h.tanggal and p.jenis='banding' and p.rincian='penolakan_absen' and p.banding_tf2
          and p.diperiksa>p_beku and (q.sumber,q.subjek,q.tanggal,q.putusan)=('crew',p_id,h.tanggal,'tolak')) as koreksi_tf2
  ) a
  cross join lateral (
    select coalesce(d.id is null and k.masuk is not null and k.pulang is not null and
      (k.perlu_periksa or (k.masuk at time zone 'Asia/Jakarta')::time>=time '20:00'
        or k.pulang-k.masuk>interval '12 hours'
        or (hrd.riwayat_jadwal(p_id,h.tanggal)='libur' and not a.lembur)),false) as perlu_dicek
  ) temuan
  left join lateral hrd.jam_kerja_efektif(case when (p_outlet='00')=(k.outlet_id='00')
    then k.outlet_id else p_outlet end,h.tanggal) j on true
$$;
revoke all on function hrd.p58_hari_saat_terbit(text,text,date,timestamptz,timestamptz) from public,anon,authenticated;

create function public.hrd_p58_hari_historis(p_bulan date) returns jsonb
language sql stable security definer set search_path='' set jit=off as $$
  with terbaru as (
    select distinct on (s.karyawan_id) s.karyawan_id,s.versi,s.isi
    from hrd.p54_slip_resmi s join hrd.p54_transfer_resmi t
      on (t.bulan,t.karyawan_id,t.tahap,t.status)=(s.bulan,s.karyawan_id,2,'dibayar')
    where s.bulan=p_bulan
    order by s.karyawan_id,s.versi desc
  )
  select coalesce(jsonb_object_agg(s.karyawan_id,jsonb_build_object('versi',s.versi,
    'hari',hrd.p58_hari_saat_terbit(s.karyawan_id,s.isi->>'outlet_id',p_bulan,asal.terbit_pada,b.dibekukan_pada))),'{}')
  from terbaru s
  -- Revisi yang hanya menyalin tanggal pembayaran tidak menghitung ulang
  -- komponen. Gunakan awal rangkaian versi yang isinya sama.
  cross join lateral (
    select r.terbit_pada from hrd.p54_slip_resmi r
    where (r.bulan,r.karyawan_id)=(p_bulan,s.karyawan_id)
      and r.versi>coalesce((select max(l.versi) from hrd.p54_slip_resmi l
        where (l.bulan,l.karyawan_id)=(p_bulan,s.karyawan_id) and l.versi<s.versi
          and l.isi-'tanggalTf2' is distinct from s.isi-'tanggalTf2'),0)
    order by r.versi limit 1
  ) asal
  left join hrd.p54_tf1_beku b on (b.bulan,b.karyawan_id)=(p_bulan,s.karyawan_id)
  where hrd.p58_slip_beratribut(s.isi) and not s.isi ? 'dasarKoreksiTf2'
$$;
revoke all on function public.hrd_p58_hari_historis(date) from public,anon,authenticated;
grant execute on function public.hrd_p58_hari_historis(date) to service_role;
