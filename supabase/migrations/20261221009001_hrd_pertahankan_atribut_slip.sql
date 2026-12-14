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
  elsif coalesce((p_pembanding->>'koreksiTf2')::numeric,0)=koreksi_lama then
    selisih_koreksi:=koreksi_lama-koreksi;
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

  if p_revisi then
    select nominal into nominal_tf1_beku from hrd.p54_tf1_beku
      where (bulan,karyawan_id)=(p_bulan,p_id);
    komponen_tf1_beku:=coalesce(lama.isi->'rincianTf1Beku',lama.isi#>'{hasil,komponen}');
    if nominal_tf1_beku is not null and (slip_beratribut or lama.isi ? 'rincianTf1Beku')
      and (komponen_tf1_beku->>'tf1')::bigint=nominal_tf1_beku then
      isi_baru:=isi_baru || jsonb_build_object('tf1Dibekukan',true,'rincianTf1Beku',jsonb_build_object(
        'gajiBruto',komponen_tf1_beku->'gajiBruto','dendaTelat',komponen_tf1_beku->'dendaTelat',
        'dendaAtribut',komponen_tf1_beku->'dendaAtribut','gajiPokokBersih',komponen_tf1_beku->'gajiPokokBersih',
        'tf1',komponen_tf1_beku->'tf1'));
    end if;
    if slip_beratribut then
      isi_beratribut:=hrd.p58_pertahankan_atribut(isi_baru,lama.isi,pembanding,nominal_tf1_beku);
      if tf2 is not null then isi_baru:=isi_beratribut; end if;
    end if;
  end if;
  if p_revisi and (tf2 is null or tf2 is not distinct from (lama.isi->>'tanggalTf2')::date)
    and (
      (isi_baru->'hasil'->'komponen',isi_baru->'nominalTercatat',coalesce(isi_baru->'koreksiTf2','0'))
        is not distinct from
      (lama.isi->'hasil'->'komponen',lama.isi->'nominalTercatat',coalesce(lama.isi->'koreksiTf2','0'))
      or (slip_beratribut
        and (isi_beratribut->'hasil'->'komponen',isi_beratribut->'nominalTercatat',coalesce(isi_beratribut->'koreksiTf2','0'))
          is not distinct from
        (lama.isi->'hasil'->'komponen',lama.isi->'nominalTercatat',coalesce(lama.isi->'koreksiTf2','0')))
      or (slip_beratribut
        and (pembanding->'hasil'->'komponen',pembanding->'nominalTercatat',coalesce(pembanding->'koreksiTf2','0'))
          is not distinct from
        (lama.isi->'hasil'->'komponen',lama.isi->'nominalTercatat',coalesce(lama.isi->'koreksiTf2','0')))
    ) then
    return;
  end if;

  insert into hrd.p54_slip_resmi(bulan,karyawan_id,versi,terbit_pada,isi)
    values(p_bulan,p_id,coalesce(lama.versi,0)+1,clock_timestamp(),isi_baru);
end $$;
