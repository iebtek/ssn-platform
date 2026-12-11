-- Transfer lama tanpa antrean bukan instruksi pengiriman baru.
begin;
lock table fin.pengaturan_wallet in share row exclusive mode;

create or replace function fin.wallet_salin_kompensasi(id_ajuan uuid) returns uuid
language plpgsql set search_path='' as $$
declare
  k record;
  id_bayar uuid;
  putaran integer;
  nomor_bayar text;
begin
  select id into id_bayar from fin.wallet_bayar where kompensasi=id_ajuan and batal_pada is null;
  if found then return id_bayar; end if;
  select a.nomor,a.outlet_id,c.nominal,c.ditransfer,c.biaya_admin,
    q.id as id_antrean,q.status,q.akun,q.wallet_id,q.perlu_cocok,q.galat,o.akun as akun_outlet,t.kategori_id,t.nama_lama
  into strict k from hrd.pengajuan a join hrd.pengajuan_kompensasi c on c.id=a.id
  left join hrd.wallet_kompensasi q on q.id=a.id
  left join hrd.wallet_outlet o on o.outlet_id=a.outlet_id
  cross join hrd.wallet_kategori_transfer t where t.jenis='kompensasi' and a.id=id_ajuan;
  if k.ditransfer is null then return null; end if;
  select count(*)+1 into putaran from fin.wallet_bayar where kompensasi=id_ajuan;
  nomor_bayar:=k.nomor||case when putaran=1 then '' else '.'||putaran::text end;
  insert into fin.wallet_bayar(kompensasi,nomor,akun,kategori_id,kategori_nama,waktu)
  values(id_ajuan,nomor_bayar,coalesce(k.akun,k.akun_outlet),k.kategori_id,k.nama_lama,k.ditransfer) returning id into id_bayar;
  insert into fin.wallet_catatan(bayar,admin,jumlah,catatan,status,wallet_id,akun_kirim,perlu_cocok,galat)
  values(id_bayar,false,k.nominal,'Kompensasi HRD · '||nomor_bayar,
    case when k.id_antrean is null then 'manual'
      when k.status in ('tercatat','gagal') then k.status else 'menunggu' end,k.wallet_id,k.akun,
    coalesce(k.perlu_cocok,false),case when k.id_antrean is null
      then 'Transfer lama tanpa antrean. Periksa catatan di Wallet.' else k.galat end);
  if k.biaya_admin>0 then
    insert into fin.wallet_catatan(bayar,admin,jumlah,catatan,status)
    values(id_bayar,true,k.biaya_admin,'Biaya admin · '||nomor_bayar,case when k.id_antrean is null then 'manual' else 'menunggu' end);
  end if;
  return id_bayar;
end $$;

-- Tangani juga salinan yang sudah terbentuk sebelum perbaikan dan belum diklaim.
update fin.wallet_catatan c set status='manual',galat='Transfer lama tanpa antrean. Periksa catatan di Wallet.'
from fin.wallet_bayar b
where b.id=c.bayar and b.kompensasi is not null and b.batal_pada is null
  and not exists(select from hrd.wallet_kompensasi q where q.id=b.kompensasi)
  and c.status='menunggu' and c.klaim is null and c.wallet_id is null and not c.perlu_cocok;
commit;
