create or replace function public.boleh_buka_ck() returns boolean
language sql stable security definer set search_path='' as $$
  select coalesce(public.peran_saya() in ('owner','manager','inventory','purchasing','finance'),false)
$$;

create function public.ck_boleh_menulis() returns boolean
language sql stable security definer set search_path='' as $$
  select coalesce(public.peran_saya() in ('owner','manager','inventory','purchasing'),false)
$$;
revoke all on function public.ck_boleh_menulis() from public,anon;
grant execute on function public.ck_boleh_menulis() to authenticated;

create or replace function ck.periksa_akses(hapus boolean default false) returns void
language plpgsql stable set search_path='' as $$
begin
  if not public.ck_boleh_menulis() or (hapus and public.peran_saya() in ('inventory','purchasing')) then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
end $$;

create function ck.periksa_baca() returns void
language plpgsql stable set search_path='' as $$
begin
  if not public.boleh_buka_ck() then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
end $$;
revoke all on function ck.periksa_baca() from public,anon,authenticated;

-- Alihkan guard pada RPC baca yang sudah ada. Isi query dan hasilnya tetap sama.
do $$
declare
  fungsi regprocedure;
  asli text;
  definisi text;
begin
  foreach fungsi in array array[
    'ck.ck_beranda(jsonb)', 'public.ck_acuan_packing(jsonb)', 'public.ck_acuan_produksi(jsonb)',
    'public.ck_barang_luar_po(jsonb)', 'public.ck_daftar_satuan_kemasan(jsonb)',
    'public.ck_data_produksi(jsonb)', 'public.ck_kategori_daftar(text)', 'public.ck_log_produksi(jsonb)',
    'public.ck_opname_hari_ini(date)', 'public.ck_po_belum_difaktur(date)', 'public.ck_pratinjau_telat_input(jsonb)',
    'public.ck_progres_baca_nota(jsonb)', 'public.ck_rekap_stok(date,date)', 'public.ck_rencana(jsonb)'
  ]::regprocedure[] loop
    asli:=pg_get_functiondef(fungsi);
    definisi:=replace(asli,'ck.periksa_akses()','ck.periksa_baca()');
    if definisi=asli then raise exception 'Guard baca tidak ditemukan pada %',fungsi; end if;
    execute definisi;
  end loop;
end $$;

-- Finance boleh membaca lampiran CK. Kebijakan unggah dan hapus tetap khusus pengisi CK.
do $$
declare aturan record;
begin
  for aturan in select policyname,qual,with_check from pg_policies
    where schemaname='storage' and tablename='objects' and cmd<>'SELECT'
    and policyname in ('ck_nota_foto_hapus','ck_nota_foto_unggah','log_qc_foto_hapus',
      'log_qc_foto_unggah','ck_terbuang_foto_hapus','ck_terbuang_foto_unggah','ck_terbuang_foto_ganti')
  loop
    execute format('alter policy %I on storage.objects %s %s',aturan.policyname,
      case when aturan.qual is not null then 'using (public.ck_boleh_menulis() and '||aturan.qual||')' else '' end,
      case when aturan.with_check is not null then 'with check (public.ck_boleh_menulis() and '||aturan.with_check||')' else '' end);
  end loop;
end $$;

create or replace function public.ck_izin_kirim_po(data jsonb) returns void
language plpgsql stable security definer set search_path='' as $$
begin
  if public.peran_saya()='finance' then perform ck.periksa_baca();
  else perform ck.periksa_purchasing();
  end if;
  if not exists(select from ck.purchase_order where id=(data->>'id')::uuid and status<>'Draf') then
    raise exception 'TIDAK_DITEMUKAN';
  end if;
end $$;

create function fin.catatan_bayar(ids uuid[], pemasok uuid) returns text
language sql stable set search_path='' as $$
  select concat_ws(' · ',
    (select string_agg(concat(b.nama,' ',ck.format_angka(l.qty_diterima),l.satuan,' @',
      case when l.harga_satuan>=1000 then ck.format_angka(l.harga_satuan/1000)||'rb'
      else ck.format_angka(l.harga_satuan) end),'; ' order by f.nomor,l.urutan)
      from ck.faktur_baris l join ck.bahan b on b.id=l.bahan_id join ck.faktur f on f.id=l.faktur_id
      where l.faktur_id=any(ids) and l.qty_diterima>0),
    (select nama from ck.supplier where id=pemasok),
    (select string_agg(nomor,', ' order by nomor) from ck.faktur where id=any(ids)))
$$;
revoke all on function fin.catatan_bayar(uuid[],uuid) from public,anon,authenticated;

do $$
declare
  asli text:=pg_get_functiondef('fin.bayar_faktur(jsonb)'::regprocedure);
  mulai integer:=strpos(asli,'  select concat_ws');
  akhir integer:=strpos(asli,'  insert into fin.pembayaran');
begin
  if mulai=0 or akhir<=mulai then raise exception 'Pembentuk catatan pembayaran tidak ditemukan'; end if;
  execute left(asli,mulai-1)||'  catatan_bayar:=fin.catatan_bayar(ids,pemasok);'||chr(10)||substr(asli,akhir);
end $$;

create function public.fin_pilihan_bayar(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  pemasok uuid:=(data->>'supplier')::uuid;
  metode jsonb:='[]';
  ids uuid[];
begin
  if not public.fin_boleh_bayar() then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
  ids:=array(select f.id from ck.faktur f where f.supplier_id=pemasok and f.status_bayar='siap_bayar'
    and f.id in (select x::uuid from jsonb_array_elements_text(coalesce(data->'faktur','[]')) x));
  if to_regclass('ck.supplier_metode_bayar') is not null then
    execute 'select coalesce(jsonb_agg(to_jsonb(m) order by case m.jenis::text
      when ''qris'' then 1 when ''transfer'' then 2 else 3 end,m.prioritas),''[]'')
      from ck.supplier_metode_bayar m where m.supplier=$1'
      into metode using pemasok;
  end if;
  return jsonb_build_object(
    'metode',metode,
    'catatan',fin.catatan_bayar(ids,pemasok),
    'akun',(select coalesce(jsonb_agg(to_jsonb(a)), '[]') from fin.akun_bayar() a),
    'akun_terakhir',(select akun_wallet from fin.pembayaran where dibuat_oleh=auth.uid() order by dibuat_pada desc,id desc limit 1),
    'kategori',(select coalesce(nullif(to_jsonb(s)->>'kategori_wallet',''),'Bahan Pasar dan Bahan') from ck.supplier s where id=pemasok)
  );
end $$;

create function public.fin_info_bayar(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform ck.periksa_baca();
  return (select jsonb_build_object('nomor',p.nomor,'tanggal',p.tanggal,'metode',p.metode,'status_wallet',p.status_wallet,
    'bukti',p.bukti,'total',p.total,'jumlah',(select count(*) from fin.pembayaran_faktur x where x.pembayaran_id=p.id),
    'pelaku',coalesce(nullif(u.raw_user_meta_data->>'full_name',''),'Pengguna'))
    from fin.pembayaran_faktur pf join fin.pembayaran p on p.id=pf.pembayaran_id
    join auth.users u on u.id=p.dibuat_oleh
    where pf.faktur_id=(data->>'faktur')::uuid);
end $$;

create or replace function public.fin_boleh_baca_bukti(jalur text) returns boolean
language sql stable security definer set search_path='' as $$
  select (public.fin_boleh_bayar() and split_part(jalur,'/',1)=auth.uid()::text)
    or (public.boleh_buka_ck() and exists(select from fin.pembayaran where bukti=jalur))
$$;

revoke all on function public.fin_pilihan_bayar(jsonb),public.fin_info_bayar(jsonb) from public,anon;
grant execute on function public.fin_pilihan_bayar(jsonb),public.fin_info_bayar(jsonb) to authenticated;

-- P14c-2 mengisi jatuh tempo historis tanpa mengubah transaksi Lunas.
create or replace function fin.jaga_faktur_lunas() returns trigger
language plpgsql set search_path='' as $$
begin
  if old.status_bayar='lunas' and (to_jsonb(new)-'jatuh_tempo') is distinct from (to_jsonb(old)-'jatuh_tempo') then
    raise exception 'Faktur Lunas tidak dapat diubah atau di-Void.';
  end if;
  return new;
end $$;
