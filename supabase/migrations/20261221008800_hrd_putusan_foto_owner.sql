-- BUG-38: Owner dan HRD memakai kunci, revisi, dan jejak akun yang sama.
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
    insert into hrd.p48_putusan(jenis,sumber,subjek,tanggal,putusan,alasan,atribut,bukti,akun,dibuat)
    values('foto',sumber,subjek,tanggal,p_putusan,alasan,atribut,bukti,auth.uid(),waktu_putusan);
    if sumber='freelance' then
      update hrd.freelance_absen a set status_foto=case when p_putusan='ok' then 'ok' else 'ditolak' end,
        diperiksa_oleh=auth.uid(),diperiksa_pada=waktu_putusan,catatan_foto=alasan
      where a.id=any(bukti);
    end if;
    jumlah:=jumlah+1;
  end loop;
  return jumlah;
end $$;
