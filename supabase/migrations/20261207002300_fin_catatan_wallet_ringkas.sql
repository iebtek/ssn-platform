alter table fin.pembayaran add column wallet_catatan_lama text;

-- Simpan persis catatan dari protokol lama untuk pencocokan, termasuk klaim aktif.
-- Catatan pembayaran internal dan syarat TES tetap memakai snapshot aslinya.
update fin.pembayaran
set wallet_catatan_lama=wallet_catatan,wallet_catatan=null
where wallet_catatan is not null and transaksi_wallet_id is null
  and status_wallet in ('belum_tercatat','gagal');

create function fin.ringkas_catatan_wallet(catatan text, nomor text) returns text
language plpgsql immutable set search_path='' as $$
declare
  -- Nomor Faktur dari ck.nomor selalu berformat FP-YYYYMMDD-NNN.
  isi text:=regexp_replace(catatan,' · FP-[0-9]{8}-[0-9]{3}(, FP-[0-9]{8}-[0-9]{3})*$','');
  akhiran text:=' · '||nomor;
  ruang integer:=greatest(0,255-char_length(akhiran));
  bagian text[];
  pemasok text;
begin
  if char_length(isi)<=ruang then return isi||akhiran; end if;
  bagian:=regexp_match(isi,'^(.*) · (.*)$');
  if bagian is null then return rtrim(left(isi,ruang))||akhiran; end if;
  -- Sisakan nama supplier dan nomor pembayaran saat ringkasan barang panjang.
  pemasok:=rtrim(left(bagian[2],least(80,greatest(0,ruang-4))));
  return rtrim(left(bagian[1],greatest(0,ruang-char_length(pemasok)-3)))||' · '||pemasok||akhiran;
end $$;
revoke all on function fin.ringkas_catatan_wallet(text,text) from public,anon,authenticated;

create or replace function public.fin_wallet_ambil(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  w fin.pengaturan_wallet;
  p fin.pembayaran;
  token_wallet text;
  k uuid:=gen_random_uuid();
  kandidat text[];
begin
  -- Saat migrasi mendahului deploy, pekerja lama belum bisa mencocokkan dua versi.
  if data->>'versi_catatan' is distinct from '2' then return null; end if;
  select * into w from fin.pengaturan_wallet where tunggal for update;
  if w.token_id is null or w.terputus_pada is not null
    or w.tahan_sampai>now() or w.pekerja_sampai>now() then return null; end if;

  if w.ambil_daftar_pada>now() then
    if w.generasi_daftar is distinct from w.generasi then return null; end if;
    select * into p from fin.pembayaran where status_wallet='belum_tercatat'
      and transaksi_wallet_id is null and wallet_coba_pada<=now()
    order by tanggal,dibuat_pada,id limit 1 for update;
    if p.id is null then return null; end if;
  end if;
  select decrypted_secret into token_wallet from vault.decrypted_secrets where id=w.token_id;
  if token_wallet is null then return null; end if;

  update fin.pengaturan_wallet set pekerja=k,pekerja_sampai=clock_timestamp()+interval '5 minutes',
    pembayaran_aktif=p.id where tunggal;
  if p.id is null then return jsonb_build_object('klaim',k,'generasi',w.generasi,'token',token_wallet); end if;

  update fin.pembayaran set wallet_perlu_cocok=true,
    wallet_upaya=least(wallet_upaya+1,4),
    wallet_catatan=coalesce(wallet_catatan,fin.ringkas_catatan_wallet(catatan,nomor))
    where id=p.id returning wallet_catatan into p.wallet_catatan;
  select array_agg(id order by id) into kandidat from fin.wallet_kategori where nama=p.kategori_wallet;
  return jsonb_build_object(
    'klaim',k,'generasi',w.generasi,'token',token_wallet,
    'bayar',jsonb_build_object('akun',p.akun_wallet,'metode',p.metode,'kategori',case when cardinality(kandidat)=1 then kandidat[1] end,
      'kategori_ambigu',coalesce(cardinality(kandidat)>1,false),'total',p.total,
      'waktu',((p.tanggal+(p.dibuat_pada at time zone 'Asia/Jakarta')::time) at time zone 'Asia/Jakarta'),
      'catatan',p.wallet_catatan,'catatan_lama',p.wallet_catatan_lama,
      'cocokkan',p.wallet_perlu_cocok,'boleh_post',p.wallet_upaya<4)
  );
end $$;

create or replace function public.fin_pilihan_bayar(data jsonb) returns jsonb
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
    'catatan',fin.ringkas_catatan_wallet(fin.catatan_bayar(ids,pemasok),'BYR-…'),
    'akun',(select coalesce(jsonb_agg(to_jsonb(a)), '[]') from fin.akun_bayar() a),
    'akun_terakhir',(select akun_wallet from fin.pembayaran where dibuat_oleh=auth.uid() order by dibuat_pada desc,id desc limit 1),
    'kategori',(select coalesce(nullif(to_jsonb(s)->>'kategori_wallet',''),'Bahan Pasar dan Bahan') from ck.supplier s where id=pemasok)
  );
end $$;
