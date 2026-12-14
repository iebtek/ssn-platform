-- BUG-38: Owner dan HRD memakai kunci, revisi, dan jejak akun yang sama.
alter table hrd.p48_putusan add column peran_pelaku public.peran
  check (peran_pelaku in ('owner','hrd'));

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
    select array(select distinct a from jsonb_array_elements_text(coalesce(item->'atribut','[]')) a order by a) into atribut;
    if not (atribut <@ array['Topi','Apron','Sarung tangan','Sepatu']::text[]) then
      raise exception 'Pilih atribut yang tersedia.';
    end if;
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

create or replace function public.hrd_p48_rekap(p_bulan date,p_outlet text default null,p_karyawan text default null)
returns jsonb language plpgsql stable security definer set search_path='' set jit=off as $$
declare
  sekarang timestamptz := statement_timestamp();
  hari date := (sekarang at time zone 'Asia/Jakarta')::date;
  akhir date;
begin
  perform hrd.periksa(array['owner','manager','hrd']::public.peran[]);
  if p_bulan is null or p_bulan<>date_trunc('month',p_bulan::timestamp)::date or p_bulan>hari then
    raise exception 'Pilih bulan kalender sampai bulan ini.';
  end if;
  akhir:=least(hari,(p_bulan+interval '1 month - 1 day')::date);
  return jsonb_build_object('sampai',akhir,
    'tertutup',hrd.riwayat_periode_tertutup(p_bulan) is true,
    'outlet',coalesce((select jsonb_agg(jsonb_build_object('id',o.id,'nama',o.nama) order by o.id)
      from hrd.outlet o where o.id<>'HO'),'[]'),
    'orang',coalesce((select jsonb_agg(jsonb_build_object('id',k.id,'nama',k.nama_lengkap,
      'outlet_id',k.outlet_id,'outlet',o.nama,'hari',data.hari) order by k.nama_lengkap,k.id)
      from hrd.karyawan k join hrd.outlet o on o.id=k.outlet_id
      cross join lateral (
        select jsonb_agg(b.isi || jsonb_build_object('sebab',coalesce(h.sebab,'{}'),'perlu_dicek',coalesce(h.perlu_dicek,false),
          'revisi',h.revisi,'outlet',coalesce(ol.nama,o.nama),'belum_absen',b.belum_absen,
          'jejak',case when p_karyawan is not null then coalesce((
            select jsonb_agg(jsonb_build_object('jenis',a.jenis,'putusan',a.putusan,'alasan',a.alasan,
              'dibuat',a.dibuat,'atribut',a.atribut,'sebab',a.sebab,
              'peran_pelaku',coalesce(a.peran_pelaku,'hrd')) order by a.dibuat desc)
            from hrd.p48_putusan a where a.sumber='crew' and a.subjek=k.id and a.tanggal=d.tanggal
          ),'[]') else '[]'::jsonb end) order by d.tanggal desc) hari
        from (select g::date tanggal from generate_series(greatest(p_bulan,k.tanggal_tercatat)::timestamp,
          least(akhir,k.tanggal_keluar)::timestamp,interval '1 day') g) d
        cross join lateral hrd.p48_kalender_hari(k.id,k.outlet_id,d.tanggal,sekarang) b
        left join lateral (
          select hasil.* from hrd.p48_hari(k.id,d.tanggal) hasil
          where b.isi->>'masuk' is not null and b.isi->>'pulang' is not null
          offset 0
        ) h on true
        left join hrd.outlet ol on ol.id=b.isi->>'outlet_id'
        where p_outlet is null or b.isi->>'outlet_id'=p_outlet
      ) data
      where (p_karyawan is null or k.id=p_karyawan) and k.outlet_id<>'HO' and data.hari is not null
        -- Crew dari Outlet lain tetap perlu dipertimbangkan jika absen di Outlet yang dipilih.
        and (p_outlet is null or k.outlet_id=p_outlet or exists (
          select from hrd.absen_kejadian a
          where a.subjek_id=k.id and a.outlet_id=p_outlet and a.tanggal between p_bulan and akhir
        ))
        and (k.tampil_di_web or k.wajib_absen or exists (select from hrd.absen_kejadian a
          where a.subjek_id=k.id and a.tanggal between p_bulan and akhir))
    ),'[]'));
end $$;
