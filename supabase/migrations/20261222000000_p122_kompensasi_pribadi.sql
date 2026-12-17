-- P122: karyawan aktif, Tampil di Web, tertaut, dan masih berhak.
create or replace function public.hrd_boleh_ajukan_kompensasi() returns boolean
language sql stable security definer set search_path='' as $$
  select hrd.karyawan_komunikasi() is not null
$$;

create or replace function public.hrd_m2_konteks(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  k hrd.karyawan;
  khusus_kompensasi boolean := coalesce(data->>'jenis'='kompensasi',false);
  peran public.peran := public.peran_saya();
  input_tanggal_banding text := data->>'tanggal_banding';
  tanggal_banding date;
  hari_ini date := (statement_timestamp() at time zone 'Asia/Jakarta')::date;
begin
  select * into k from hrd.karyawan where id=hrd.karyawan_komunikasi();
  if k.id is null or (not khusus_kompensasi and peran not in ('crew','owner','manager','hrd'))
    or (khusus_kompensasi and input_tanggal_banding is not null) then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  if khusus_kompensasi then
    return jsonb_build_object('nama',k.nama_lengkap,'id',k.id,'hari_ini',hari_ini,
      'rekan',coalesce((
        select jsonb_agg(jsonb_build_object('id',r.id,'nama',r.nama_lengkap) order by r.nama_lengkap,r.id)
        from hrd.karyawan r where r.outlet_id=k.outlet_id and r.id<>k.id and r.tampil_di_web
        and (r.tanggal_keluar is null or r.tanggal_keluar>=hari_ini)
      ),'[]'::jsonb));
  end if;
  if input_tanggal_banding is not null then
    if input_tanggal_banding !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
      or not pg_input_is_valid(input_tanggal_banding,'date') then
      raise exception 'Tanggal Banding tidak valid.';
    end if;
    tanggal_banding:=input_tanggal_banding::date;
  end if;
  return (select to_jsonb(p)-array['tunggal','tenggat_banding'] from hrd.pengaturan_pengajuan p where p.tunggal) ||
    jsonb_build_object('nama', k.nama_lengkap, 'id', k.id, 'outlet_id', k.outlet_id, 'hari_ini',hari_ini,
      'jabatan', k.jabatan, 'sakit', coalesce((select jsonb_object_agg(bulan,jumlah) from (
        select to_char(tanggal,'YYYY-MM') bulan,count(*) jumlah from hrd.pengajuan a
        where a.pengaju=k.id and a.sebab='sakit' and a.status<>'Ditolak' group by 1
      ) ringkas),'{}'::jsonb), 'rekan', case when public.peran_saya()='crew' and k.jabatan in ('SPV','Wakil SPV') then coalesce((
        select jsonb_agg(jsonb_build_object('id',r.id,'nama',r.nama_lengkap) order by r.nama_lengkap,r.id)
        from hrd.karyawan r where r.outlet_id=k.outlet_id and r.id<>k.id and r.tampil_di_web
        and (r.tanggal_keluar is null or r.tanggal_keluar>=hari_ini)
      ),'[]'::jsonb) else '[]'::jsonb end)
    || case when tanggal_banding is null then '{}'::jsonb else jsonb_build_object('banding',
      hrd.riwayat_absen_hari(k.id,k.outlet_id,tanggal_banding,statement_timestamp())
      -array['outlet_id','masuk','pulang','sebab_cepat','jadwal','ditolak_pada','perlu_dicek','atribut','jam','izin_hari','izin_sebagian','lembur'])
    end;
end $$;

create or replace function hrd.p54_ajukan_m2(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  k hrd.karyawan;
  pengaturan hrd.pengaturan_pengajuan;
  jenis_baru text := data->>'jenis';
  rincian_baru text := data->>'rincian';
  sebab_baru text := data->>'sebab';
  alasan_baru text := btrim(data->>'alasan');
  awal date := (data->>'tanggal')::date;
  akhir date := coalesce((data->>'sampai')::date,awal);
  masuk_baru time := nullif(data->>'masuk','')::time;
  pulang_baru time := nullif(data->>'pulang','')::time;
  absen_baru text := data->>'absen';
  absen_kosong_baru text := data->>'absen_kosong';
  foto text[];
  hari_ini date := (statement_timestamp() at time zone 'Asia/Jakarta')::date;
  tanggal_baru date;
  nomor_ganda text;
  kelompok_baru uuid := gen_random_uuid();
  id_baru uuid;
  nomor_baru text;
  nomor_pertama text;
  nomor_urut bigint;
  peran_tujuan public.peran;
  urutan_sakit integer;
  info_baru text;
  hari_banding jsonb;
  tf2_baru boolean := false;
  penolakan_baru timestamptz;
  id_pertama uuid;
  hasil jsonb := '[]';
begin
  if jenis_baru is distinct from 'kompensasi' then
    perform hrd.periksa(array['crew','owner','manager','hrd']::public.peran[]);
    if public.peran_saya()<>'crew' and jenis_baru is distinct from 'izin' and jenis_baru is distinct from 'banding' then
      raise exception using errcode='42501',message='AKSES_DITOLAK';
    end if;
  end if;
  select * into k from hrd.karyawan where id=hrd.karyawan_komunikasi() for no key update;
  if k.id is null then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
  select * into strict pengaturan from hrd.pengaturan_pengajuan;
  if awal is null or awal not between date '0001-01-01' and date '9999-12-31' or akhir<awal
    or akhir>date '9999-12-31' or (jenis_baru is distinct from 'izin' and awal<>akhir) then
    raise exception 'Rentang tanggal pengajuan tidak valid.';
  end if;
  if akhir-awal>=31 then raise exception 'Rentang pengajuan maksimal 31 hari.'; end if;
  if jenis_baru not in ('izin','banding','kompensasi') or jenis_baru is null or
    coalesce(length(alasan_baru),0) not between 1 and (case when jenis_baru='izin' then 480 else 500 end) then
    raise exception 'Jenis dan alasan pengajuan wajib diisi dengan benar.';
  end if;
  select coalesce(array_agg(distinct value),'{}') into foto
    from jsonb_array_elements_text(coalesce(data->'bukti','[]')) f(value);
  if cardinality(foto)>3 or exists(select from unnest(foto) f where hrd.m2_periksa_berkas(f,'ajuan') is not true) then
    raise exception 'Bukti foto tidak valid. Unggah paling banyak 3 foto.';
  end if;
  if jenis_baru='izin' then
    if rincian_baru is null or rincian_baru not in ('tidak_masuk','masuk_sebagian','lembur') then
      raise exception 'Pilih jenis perizinan.';
    end if;
    if rincian_baru='tidak_masuk' then
      if sebab_baru is null or sebab_baru not in ('sakit','pribadi') then raise exception 'Pilih alasan tidak masuk.'; end if;
      if hari_ini-awal>pengaturan.batas_sesudah then raise exception 'Tanggal izin melewati batas kirim.'; end if;
    else
      sebab_baru:=null;
      if rincian_baru='masuk_sebagian' and (masuk_baru is null or pulang_baru is null or masuk_baru>=pulang_baru) then
        raise exception 'Jam pulang harus setelah jam masuk.';
      end if;
    end if;
  elsif jenis_baru='banding' then
    if (data ? 'subjek_id' and data->>'subjek_id' is distinct from k.id) then
      raise exception using errcode='42501',message='AKSES_DITOLAK';
    end if;
    if awal>hari_ini or awal<k.tanggal_tercatat or awal>k.tanggal_keluar then
      raise exception 'Tanggal Banding di luar masa kerja.';
    end if;
    hari_banding:=hrd.riwayat_absen_hari(k.id,k.outlet_id,awal,statement_timestamp());
    case hari_banding->>'fase_banding'
      when 'periode_tutup' then raise exception 'Periode gaji sudah ditutup.';
      when 'lewat' then raise exception 'Batas banding % sudah lewat (% WIB).',to_char(awal,'MM/YYYY'),
        to_char((hari_banding->>'batas_banding')::timestamptz at time zone 'Asia/Jakarta','DD/MM/YYYY HH24:MI');
      when 'tf2' then tf2_baru:=true;
      when 'normal' then null;
      else raise exception 'Tanggal Banding tidak tersedia.';
    end case;
    if rincian_baru is null or rincian_baru not in ('lupa_absen','telat','penolakan_absen') then
      raise exception 'Pilih jenis banding.';
    end if;
    if rincian_baru='penolakan_absen' then
      penolakan_baru:=(hari_banding->>'ditolak_pada')::timestamptz;
      if penolakan_baru is null then raise exception 'Belum ada penolakan absensi pada tanggal ini.'; end if;
    elsif tf2_baru then
      raise exception 'Setelah batas banding, hanya penolakan absensi ini yang bisa dibanding.';
    elsif rincian_baru='lupa_absen' then
      if hari_banding->>'bagian_kosong' is null
        or absen_kosong_baru is distinct from hari_banding->>'bagian_kosong' then
        raise exception 'Jam absen kosong tidak sesuai dengan catatan tanggal ini.';
      end if;
      if absen_kosong_baru='pulang' and awal>=hari_ini then
        raise exception 'Banding Pulang kosong baru bisa diajukan setelah tanggal absen.';
      end if;
    elsif (hari_banding->>'bisa_banding_telat')::boolean is not true then
      raise exception 'Tidak ada keterlambatan yang bisa dibanding pada tanggal ini.';
    end if;
    -- Karyawan sudah dikunci di awal, jadi dua kiriman dari akun yang sama diperiksa bergiliran.
    if exists(select from hrd.pengajuan a where a.pengaju=k.id and a.tanggal=awal and a.jenis='banding'
      and a.status in ('Menunggu HRD','Disetujui') and a.rincian=rincian_baru
      and (rincian_baru<>'penolakan_absen' or a.banding_ditolak_pada=penolakan_baru)) then
      raise exception 'Banding untuk catatan ini sudah diajukan.';
    end if;
  else
    if not k.tampil_di_web or k.tanggal_keluar<hari_ini then
      raise exception using errcode='42501',message='AKSES_DITOLAK';
    end if;
    if awal>hari_ini then raise exception 'Tanggal kompensasi tidak boleh di masa depan.'; end if;
    if not exists(select from hrd.karyawan r where r.id=absen_baru and r.id<>k.id and r.outlet_id=k.outlet_id
      and r.tampil_di_web and (r.tanggal_keluar is null or r.tanggal_keluar>=hari_ini)) then
      raise exception 'Pilih karyawan lain dari outlet yang sama.';
    end if;
    perform pg_advisory_xact_lock(hashtextextended('m2-kompensasi/'||absen_baru||'/'||awal,0));
    select case when a.pengaju=k.id then a.nomor end into nomor_ganda from hrd.pengajuan_kompensasi c join hrd.pengajuan a on a.id=c.id
      where c.absen=absen_baru and a.tanggal=awal and a.status<>'Ditolak';
    if found then
      if nomor_ganda is not null then raise exception 'Kompensasi sudah pernah diajukan (%).',nomor_ganda; end if;
      raise exception 'Kompensasi sudah pernah diajukan.';
    end if;
    rincian_baru:='tidak_hadir';
  end if;
  tanggal_baru:=awal;
  while tanggal_baru<=akhir loop
    if jenis_baru='izin' and sebab_baru='sakit' then
      select count(*)+1 into urutan_sakit from hrd.pengajuan a where a.pengaju=k.id and a.sebab='sakit'
        and a.status<>'Ditolak' and a.tanggal>=date_trunc('month',tanggal_baru)::date
        and a.tanggal<(date_trunc('month',tanggal_baru)+interval '1 month')::date;
      if urutan_sakit>pengaturan.kuota_sakit and cardinality(foto)=0 then
        raise exception 'Bukti sakit wajib setelah kuota tanpa bukti habis.';
      end if;
      info_baru:='Sakit ke-'||urutan_sakit||' bulan ini';
    elsif jenis_baru='izin' and sebab_baru='pribadi' then
      info_baru:=case when tanggal_baru-hari_ini<pengaturan.batas_mendadak then 'Mendadak · ' else '' end ||
        case when tanggal_baru>=hari_ini then 'H-'||(tanggal_baru-hari_ini) else 'H+'||(hari_ini-tanggal_baru) end;
    end if;
    insert into hrd.nomor_pengajuan as n(jenis,hari,urutan) values(jenis_baru,hari_ini,1)
      on conflict(jenis,hari) do update set urutan=n.urutan+1 returning urutan into nomor_urut;
    nomor_baru:=(case jenis_baru when 'izin' then 'IZ' when 'banding' then 'BD' else 'KP' end)
      ||'-'||to_char(hari_ini,'YYYYMMDD')||'-'||lpad(nomor_urut::text,greatest(3,length(nomor_urut::text)),'0');
    nomor_pertama:=coalesce(nomor_pertama,nomor_baru);
    insert into hrd.pengajuan(nomor,jenis,rincian,pengaju,outlet_id,tanggal,kelompok,sebab,masuk,pulang,absen_kosong,alasan,info,banding_ditolak_pada,banding_tf2)
      values(nomor_baru,jenis_baru,rincian_baru,k.id,k.outlet_id,tanggal_baru,kelompok_baru,
        case when jenis_baru='izin' then sebab_baru end,
        case when jenis_baru='izin' and rincian_baru='masuk_sebagian' then masuk_baru end,
        case when jenis_baru='izin' and rincian_baru='masuk_sebagian' then pulang_baru end,
        case when jenis_baru='banding' and rincian_baru='lupa_absen' then absen_kosong_baru end,alasan_baru,info_baru,penolakan_baru,tf2_baru)
      returning id into id_baru;
    id_pertama:=coalesce(id_pertama,id_baru);
    insert into hrd.pengajuan_bukti select id_baru,f from unnest(foto) f;
    insert into hrd.pengajuan_riwayat(pengajuan_id,aksi,pelaku) values(id_baru,'Diajukan',auth.uid());
    if jenis_baru='kompensasi' then
      insert into hrd.pengajuan_kompensasi(id,absen,penerima,nominal) values(id_baru,absen_baru,k.id,pengaturan.nominal_kompensasi);
    end if;
    hasil:=hasil||jsonb_build_object('id',id_baru,'nomor',nomor_baru);
    tanggal_baru:=tanggal_baru+1;
  end loop;
  foreach peran_tujuan in array array['owner','manager','hrd']::public.peran[] loop
    perform hrd.m2_kabar_baru(id_pertama,nomor_pertama,jenis_baru,peran_tujuan);
  end loop;
  return hasil;
end $$;

create or replace function public.hrd_m2_ajukan(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  awal date;
  akhir date;
  bulan date;
begin
  if data->>'jenis' is distinct from 'kompensasi' then
    perform hrd.periksa(array['crew','owner','manager','hrd']::public.peran[]);
  end if;
  if hrd.karyawan_komunikasi() is null then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
  awal:=(data->>'tanggal')::date;
  akhir:=coalesce((data->>'sampai')::date,awal);
  if awal between date '0001-01-01' and date '9999-12-31' and akhir between awal and date '9999-12-31'
    and akhir-awal<31 then
    for bulan in
      select g::date from generate_series(hrd.p54_bulan(awal)::timestamp,hrd.p54_bulan(akhir)::timestamp,interval '1 month') g
      order by g
    loop
      perform hrd.p48_kunci_periode(bulan);
    end loop;
  end if;
  return hrd.p54_ajukan_m2(data);
end $$;

create or replace function public.hrd_m2_daftar(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  peran text := public.peran_saya();
  pengaju_sendiri text;
  lingkup_sendiri boolean := coalesce(data->>'lingkup'='sendiri',false);
  jenis_pribadi_lengkap boolean := peran in ('crew','owner','manager','hrd');
  lingkup_finance boolean := coalesce(data->>'lingkup'='finance',false);
begin
  if peran='crew' or lingkup_sendiri then pengaju_sendiri:=hrd.karyawan_komunikasi(); end if;
  if peran is null
    or (not lingkup_sendiri and peran not in ('crew','owner','manager','hrd','finance'))
    or ((peran='crew' or lingkup_sendiri) and pengaju_sendiri is null) then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  if lingkup_finance and peran not in ('owner','manager','finance') then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  return coalesce((
    select jsonb_agg((to_jsonb(a)-'pemeriksa'-'kelompok') || jsonb_build_object(
      'info',case when a.jenis='banding' and a.info='Terlambat' then null else a.info end,
      'nama',k.nama_lengkap,'outlet',o.nama,'nominal',c.nominal,'nama_absen',absen.nama_lengkap,
      'nama_penerima',penerima.nama_lengkap,'ditransfer',c.ditransfer,'cek_sistem','Menunggu data absen',
      'bukti_tf',case when public.hrd_m2_boleh_foto(c.bukti_tf,false) then c.bukti_tf end,
      'bukti', case when peran in ('owner','hrd','crew') or (lingkup_sendiri and jenis_pribadi_lengkap) then coalesce((
        select jsonb_agg(b.berkas order by b.berkas) from hrd.pengajuan_bukti b where b.pengajuan_id=a.id
      ),'[]'::jsonb) else '[]'::jsonb end
    ) order by a.dibuat desc,a.nomor desc)
    from hrd.pengajuan a join hrd.karyawan k on k.id=a.pengaju join hrd.outlet o on o.id=a.outlet_id
    left join hrd.pengajuan_kompensasi c on c.id=a.id
    left join hrd.karyawan absen on absen.id=c.absen
    left join hrd.karyawan penerima on penerima.id=c.penerima
    where ((peran<>'crew' and not lingkup_sendiri) or a.pengaju=pengaju_sendiri)
    and (not lingkup_sendiri or jenis_pribadi_lengkap or a.jenis='kompensasi')
    and (not lingkup_finance and (peran<>'finance' or lingkup_sendiri) or
      (a.jenis='kompensasi' and a.status in ('Disetujui','Ditransfer')))
    and (data->>'id' is null or a.id=(data->>'id')::uuid)
  ),'[]'::jsonb);
end $$;
