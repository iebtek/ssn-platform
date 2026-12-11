-- Simpan ID yang stabil. Nama lama tetap tersedia untuk riwayat dan kategori
-- yang belum bisa diselesaikan secara unik dari daftar Wallet.
alter table ck.supplier add column kategori_wallet_id text;
alter table fin.pembayaran add column kategori_wallet_id text;

create function fin.id_kategori_wallet(nama_lama text) returns text
language sql stable set search_path='' as $$
  select min(id) from fin.wallet_kategori where nama=nama_lama having count(*)=1
$$;
revoke all on function fin.id_kategori_wallet(text) from public,anon,authenticated;
update ck.supplier set kategori_wallet_id=fin.id_kategori_wallet(kategori_wallet) where true;
update fin.pembayaran set kategori_wallet_id=fin.id_kategori_wallet(kategori_wallet) where true;

create function fin.salin_kategori_pembayaran() returns trigger
language plpgsql set search_path='' as $$
begin
  select coalesce(s.kategori_wallet_id,fin.id_kategori_wallet(new.kategori_wallet))
  into new.kategori_wallet_id from ck.supplier s where s.id=new.supplier_id;
  return new;
end $$;
revoke all on function fin.salin_kategori_pembayaran() from public,anon,authenticated;
create trigger salin_kategori_pembayaran before insert on fin.pembayaran
for each row execute function fin.salin_kategori_pembayaran();

alter table hrd.wallet_outlet drop constraint wallet_outlet_outlet_id_check;
alter table hrd.wallet_outlet add check (outlet_id in ('00','01','02','03','04','05','HO'));

create table hrd.wallet_kategori_transfer (
  jenis text primary key check (jenis in ('gaji','freelance','seblak_berkah','kompensasi')),
  kategori_id text,
  nama_lama text not null
);
alter table hrd.wallet_kategori_transfer enable row level security;
revoke all on hrd.wallet_kategori_transfer from public,anon,authenticated,service_role;
insert into hrd.wallet_kategori_transfer (jenis,nama_lama) values
  ('gaji','Gaji Karyawan'),('freelance','Gaji Karyawan'),
  ('seblak_berkah','Bonus karyawan'),('kompensasi','Beban Karyawan');

create function public.fin_pilihan_kategori_wallet() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not coalesce(public.peran_saya()::text in ('owner','manager','purchasing','finance'),false) then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id',id,'nama',nama) order by nama,id),'[]')
    from fin.wallet_kategori);
end $$;

create function public.fin_kategori_wallet_pengaturan() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform fin.periksa_owner();
  return jsonb_build_object(
    'pilihan',public.fin_pilihan_kategori_wallet(),
    'supplier',(select coalesce(jsonb_agg(jsonb_build_object('id',id,'nama',nama,'kategori_id',kategori_id,
      'kategori_nama',kategori_nama) order by nama,id),'[]')
      from (select s.id,s.nama,coalesce(s.kategori_wallet_id,fin.id_kategori_wallet(s.kategori_wallet)) kategori_id,
        s.kategori_wallet kategori_nama from ck.supplier s where s.status='aktif' and s.dihapus_pada is null) aktif),
    'transfer',(select jsonb_agg(jsonb_build_object('jenis',jenis,'kategori_id',
      coalesce(kategori_id,fin.id_kategori_wallet(nama_lama)),'kategori_nama',nama_lama) order by jenis)
      from hrd.wallet_kategori_transfer)
  );
end $$;

create function public.fin_simpan_kategori_wallet(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  perubahan jsonb:=data->'perubahan';
begin
  perform fin.periksa_owner();
  if jsonb_typeof(perubahan) is distinct from 'object' or coalesce(data->>'tab','') not in ('supplier','transfer')
    or exists(select from jsonb_each_text(perubahan) p where not exists(select from fin.wallet_kategori k where k.id=p.value)) then
    raise exception 'Pilih kategori yang masih tersedia di Wallet.';
  end if;
  if data->>'tab'='supplier' then
    if exists(select from jsonb_each_text(perubahan) p where not exists(
      select from ck.supplier s where s.id=p.key::uuid and s.status='aktif' and s.dihapus_pada is null)) then
      raise exception 'Supplier sudah tidak aktif.';
    end if;
    update ck.supplier s set kategori_wallet_id=k.id,kategori_wallet=k.nama
    from jsonb_each_text(perubahan) p join fin.wallet_kategori k on k.id=p.value
    where s.id=p.key::uuid and s.status='aktif' and s.dihapus_pada is null;
  else
    update hrd.wallet_kategori_transfer w set kategori_id=k.id,nama_lama=k.nama
    from jsonb_each_text(perubahan) p join fin.wallet_kategori k on k.id=p.value where w.jenis=p.key;
  end if;
end $$;

revoke all on function public.fin_pilihan_kategori_wallet(),public.fin_kategori_wallet_pengaturan(),
  public.fin_simpan_kategori_wallet(jsonb) from public,anon,authenticated,service_role;
grant execute on function public.fin_pilihan_kategori_wallet(),public.fin_kategori_wallet_pengaturan(),
  public.fin_simpan_kategori_wallet(jsonb) to authenticated;

create or replace function public.ck_simpan_supplier(data jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare
  k uuid;
  kategori fin.wallet_kategori;
begin
  perform ck.periksa_akses();
  if data ?| array['termin_hari','kategori_wallet','kategori_wallet_id','metode_bayar'] and not ck.boleh_atur_tujuan_bayar() then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  if coalesce(data->>'telepon','') !~ '[^[:space:]]' then raise exception 'TELEPON_WAJIB'; end if;
  if nullif(data->>'kategori_wallet_id','') is not null then
    select * into kategori from fin.wallet_kategori where id=data->>'kategori_wallet_id';
    if not found then raise exception 'Pilih kategori yang masih tersedia di Wallet.'; end if;
  end if;
  k:=ck.ck_simpan_supplier(data);
  if data ?| array['termin_hari','kategori_wallet','kategori_wallet_id'] then
    update ck.supplier set
      termin_hari=case when data ? 'termin_hari' then (data->>'termin_hari')::smallint else termin_hari end,
      kategori_wallet=coalesce(kategori.nama,nullif(btrim(data->>'kategori_wallet'),''),kategori_wallet),
      kategori_wallet_id=case when kategori.id is not null then kategori.id
        when data ? 'kategori_wallet' and btrim(data->>'kategori_wallet') is distinct from kategori_wallet
          then fin.id_kategori_wallet(btrim(data->>'kategori_wallet'))
        else coalesce(kategori_wallet_id,fin.id_kategori_wallet(kategori_wallet)) end
    where id=k;
  end if;
  if data ? 'metode_bayar' then perform ck.simpan_metode_supplier(k,data->'metode_bayar'); end if;
  return k;
end $$;

create or replace view public.ck_supplier with (security_barrier=true) as
select id,nama,telepon,alamat,kota,keterangan,status,dihapus_pada,termin_hari,kategori_wallet,
  exists(select from ck.supplier_metode_bayar m where m.supplier=s.id) as ada_metode_bayar,
  kategori_wallet_id as kategori_wallet_id
from ck.supplier s where public.boleh_buka_ck() and dihapus_pada is null;
create or replace function public.hrd_m2_wallet_pengaturan(data jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform hrd.periksa(array['owner']::public.peran[]);
  return (select jsonb_agg(jsonb_build_object('outlet',o.id,'nama',o.nama,'akun',w.akun) order by o.id)
    from hrd.outlet o left join hrd.wallet_outlet w on w.outlet_id=o.id
    where o.id in ('00','01','02','03','04','05','HO'));
end $$;

create or replace function public.hrd_m2_wallet_simpan(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  pemetaan jsonb := data->'outlet';
  akun_supplier jsonb;
begin
  perform hrd.periksa(array['owner']::public.peran[]);
  if data->>'aksi'='putuskan' then perform public.fin_simpan_pengaturan_wallet(data); return; end if;
  perform 1 from fin.pengaturan_wallet where tunggal for update;
  akun_supplier:=case when data->>'aksi'='outlet' then
    (select coalesce(jsonb_agg(id_akun),'[]') from fin.wallet_akun_diizinkan where diizinkan)
    else data->'akun' end;
  if pemetaan is null then
    if exists(select from hrd.wallet_outlet o where akun_supplier ? o.akun) then
      raise exception 'Pilih akun outlet yang tersedia dan terpisah dari akun supplier.';
    end if;
    perform public.fin_simpan_pengaturan_wallet(data);
    return;
  end if;
  if jsonb_typeof(pemetaan) is distinct from 'object' or
    exists(select from jsonb_each_text(pemetaan) p(outlet,akun) where outlet not in ('00','01','02','03','04','05','HO')
      or (nullif(p.akun,'') is not null and (akun_supplier ? p.akun or not exists(
        select from fin.wallet_akun_diizinkan a where a.id_akun=p.akun and a.tersedia)))) then
    raise exception 'Pilih akun outlet yang tersedia dan terpisah dari akun supplier.';
  end if;
  if exists(select from jsonb_each_text(pemetaan) p(outlet,akun) where nullif(p.akun,'') is not null
    group by p.akun having count(*)>1) then
    raise exception 'Tiap outlet harus memakai akun Wallet yang berbeda.';
  end if;
  if data->>'aksi' is distinct from 'outlet' then perform public.fin_simpan_pengaturan_wallet(data); end if;
  delete from hrd.wallet_outlet where outlet_id in ('00','01','02','03','04','05','HO');
  insert into hrd.wallet_outlet(outlet_id,akun)
  select outlet,akun from jsonb_each_text(pemetaan) p(outlet,akun) where nullif(akun,'') is not null;
end $$;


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
  select array_agg(id order by id) into kandidat from fin.wallet_kategori where case when p.kategori_wallet_id is not null then id=p.kategori_wallet_id else nama=p.kategori_wallet end;
  return jsonb_build_object(
    'klaim',k,'generasi',w.generasi,'token',token_wallet,
    'bayar',jsonb_build_object('akun',p.akun_wallet,'metode',p.metode,'kategori',case when cardinality(kandidat)=1 then kandidat[1] end,
      'kategori_ambigu',coalesce(cardinality(kandidat)>1,false),'total',p.total,
      'waktu',((p.tanggal+(p.dibuat_pada at time zone 'Asia/Jakarta')::time) at time zone 'Asia/Jakarta'),
      'catatan',p.wallet_catatan,'catatan_lama',p.wallet_catatan_lama,
      'cocokkan',p.wallet_perlu_cocok,'boleh_post',p.wallet_upaya<4)
  );
end $$;

create or replace function public.hrd_m2_wallet_ambil(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  w fin.pengaturan_wallet;
  q hrd.wallet_kompensasi;
  rincian record;
  token_wallet text;
  kategori hrd.wallet_kategori_transfer;
  k uuid := gen_random_uuid();
begin
  select * into w from fin.pengaturan_wallet where tunggal for update;
  if w.token_id is null or w.terputus_pada is not null or w.tahan_sampai>now() or w.pekerja_sampai>now()
    or w.generasi_daftar is distinct from w.generasi then return null; end if;
  select * into q from hrd.wallet_kompensasi where status='belum' and coba_pada<=now()
    order by coba_pada,id limit 1 for update;
  if not found then return null; end if;
  select k.nominal,k.ditransfer,a.nomor,coalesce(q.akun,o.akun) akun into strict rincian
    from hrd.pengajuan_kompensasi k join hrd.pengajuan a on a.id=k.id
    left join hrd.wallet_outlet o on o.outlet_id=a.outlet_id where k.id=q.id;
  if rincian.akun is null then
    update hrd.wallet_kompensasi set status='gagal',galat='Akun Wallet outlet belum dipilih.' where id=q.id;
    return null;
  end if;
  select decrypted_secret into token_wallet from vault.decrypted_secrets where id=w.token_id;
  if token_wallet is null then return null; end if;
  update fin.pengaturan_wallet set pekerja=k,pekerja_sampai=clock_timestamp()+interval '5 minutes',
    pembayaran_aktif=null where tunggal;
  update hrd.wallet_kompensasi set akun=rincian.akun,klaim=k,perlu_cocok=true,upaya=least(upaya+1,4) where id=q.id;
  select * into strict kategori from hrd.wallet_kategori_transfer where jenis='kompensasi';
  return jsonb_build_object('klaim',k,'generasi',w.generasi,'token',token_wallet,'bayar',jsonb_build_object(
    'kompensasi',true,'akun',rincian.akun,'metode','transfer','kategori',
    (select id from fin.wallet_kategori where id=kategori.kategori_id),
    'kategori_diatur',kategori.kategori_id is not null,'kategori_ambigu',false,
    'total',rincian.nominal,'waktu',rincian.ditransfer,'catatan','Kompensasi HRD · '||rincian.nomor,
    'cocokkan',q.perlu_cocok,'boleh_post',q.upaya<4));
end $$;
