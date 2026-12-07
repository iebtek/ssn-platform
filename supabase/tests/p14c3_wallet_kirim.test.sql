begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

select is(fin.ringkas_catatan_wallet('Gula · Supplier TES · FP-20261207-001, FP-20261207-002','BYR-20261207-001'),
  'Gula · Supplier TES · BYR-20261207-001','Catatan gabungan tetap memuat supplier TES dan nomor pembayaran');
select is(char_length(fin.ringkas_catatan_wallet(repeat('é',400)||' · Supplier contoh · FP-20261207-001','BYR-20261207-001')),
  255,'Batas memakai karakter, termasuk Unicode');
select ok(fin.ringkas_catatan_wallet(repeat('é',400)||' · Supplier contoh · FP-20261207-001','BYR-20261207-001')
  like '% · Supplier contoh · BYR-20261207-001','Catatan panjang tetap memuat supplier dan nomor BYR utuh');

create function pg_temp.uid(nama text) returns uuid language sql immutable as $$
  select md5('p14c3-'||nama)::uuid
$$;
insert into public.undangan(alamat,peran)
select 'wallet-uji-'||r||chr(64)||'example.test',r::public.peran
from unnest(array['owner','manager','finance','purchasing','inventory']) r;
insert into auth.users(id,email,raw_app_meta_data)
select pg_temp.uid(r),'wallet-uji-'||r||chr(64)||'example.test','{"provider":"google"}'
from unnest(array['owner','manager','finance','purchasing','inventory']) r;
create function pg_temp.pakai(p text) returns void language sql as $$
  select set_config('request.jwt.claim.sub',pg_temp.uid(p)::text,true)
$$;

insert into ck.supplier(id,nama,telepon)
values(pg_temp.uid('supplier'),'Supplier Wallet contoh','uji');
insert into fin.pembayaran(id,nomor,supplier_id,tanggal,total,metode,akun_wallet,kategori_wallet,
                           catatan,bukti,dibuat_oleh,dibuat_pada)
select pg_temp.uid(n), 'BYR-CONTOH-'||n, pg_temp.uid('supplier'), d::date, 155000, 'qris',
  'contoh-kasir', 'Bahan Pasar dan Bahan', 'Gula 10kg @15,5rb · Supplier Wallet contoh · FP-20261207-001',
  n||'.pdf', pg_temp.uid('finance'), '2026-12-07 17:30:00+00'::timestamptz
from (values ('lama','2026-12-05'),('baru','2026-12-06'),('retry','2026-12-07')) x(n,d);
update fin.pembayaran set status_wallet='gagal' where id=pg_temp.uid('retry');
update fin.pembayaran set wallet_perlu_cocok=true,
  wallet_catatan_lama='Gula 10kg @15,5rb · Supplier Wallet contoh · FP-20261207-001 · BYR-CONTOH-lama · https://contoh.invalid'
where id=pg_temp.uid('lama');

create temp table klaim_uji (nama text primary key, data jsonb);
grant insert,select,update on klaim_uji to service_role;
select is(fin_wallet_ambil('{"versi_catatan":2}'),null::jsonb,'Belum ada token, kiriman tertahan');
select ok(exists(select from cron.job where jobname='fin-kirim-wallet' and active),
  'Cron memeriksa kiriman yang sudah jatuh tempo');
-- Antrean pg_net baru mulai sesudah commit. Fixture ini selalu rollback.
select vault.create_secret('http://127.0.0.1:1','wallet_project_url');
select vault.create_secret(gen_random_uuid()::text,'wallet_cron_secret');

set local role authenticated;
select pg_temp.pakai('owner');
select throws_ok($$select fin_wallet_ambil('{"versi_catatan":2}')$$,'42501',null,'Owner tidak dapat memanggil RPC pembaca token');
select throws_ok($$select fin_wallet_selesai('{}')$$,'42501',null,'Owner tidak dapat memalsukan hasil');
select lives_ok($$select fin_simpan_pengaturan_wallet(jsonb_build_object('aksi','simpan',
  'akun','["contoh-kasir"]'::jsonb,'token',concat('tiruan','-','wallet')))$$,'Owner menyambungkan token uji');
select ok(not (fin_pengaturan_wallet() ?| array['token','token_id','secret','generasi']),'RPC UI tidak membuka token');
select pg_temp.pakai('purchasing');
select throws_ok($$select fin_coba_lagi_wallet('{}')$$,'42501','AKSES_DITOLAK','Purchasing hanya baca');
select pg_temp.pakai('inventory');
select throws_ok($$select fin_coba_lagi_wallet('{}')$$,'42501','AKSES_DITOLAK','Inventory ditolak server');
reset role;
select ok(exists(select from net.http_request_queue where url='http://127.0.0.1:1/functions/v1/wallet-kirim'
  and headers ? 'x-wallet-cron'),'Simpan token membangunkan pekerja tanpa menunggu browser');


set local role service_role;
select is(fin_wallet_ambil('{}'),null::jsonb,'Pekerja lama tidak mengambil klaim setelah migrasi');
insert into klaim_uji values('daftar', fin_wallet_ambil('{"versi_catatan":2}'));
select ok((data ? 'klaim') and not (data ? 'bayar'),'Server menyinkronkan daftar lebih dulu') from klaim_uji where nama='daftar';
select is(fin_wallet_ambil('{"versi_catatan":2}'),null::jsonb,'Pemicu kedua ditolak selama klaim aktif');
select fin_wallet_selesai(data- 'token' || '{"hasil":"daftar","akun":[{"id":"contoh-kasir","nama":"Kasir"}],
  "kategori":[{"id":"bahan","nama":"Bahan Pasar dan Bahan"}]}') from klaim_uji where nama='daftar';
insert into klaim_uji values('lama', fin_wallet_ambil('{"versi_catatan":2}'));
select is(data->'bayar'->>'metode','qris','Pekerja memakai metode aktual yang tersimpan') from klaim_uji where nama='lama';
select is(data->'bayar'->>'kategori','bahan','Kategori dicocokkan dari snapshot Supplier') from klaim_uji where nama='lama';
select is((data->'bayar'->>'waktu')::timestamptz,'2026-12-04 17:30:00+00'::timestamptz,
  'Tanggal bayar WIB digabung dengan jam bayar WIB dan disimpan sebagai waktu UTC') from klaim_uji where nama='lama';
select is(data->'bayar'->>'catatan','Gula 10kg @15,5rb · Supplier Wallet contoh · BYR-CONTOH-lama',
  'Catatan Wallet hanya barang, supplier, dan nomor pembayaran') from klaim_uji where nama='lama';
select ok((data->'bayar'->>'cocokkan')::boolean and data->'bayar'->>'catatan_lama'=
  'Gula 10kg @15,5rb · Supplier Wallet contoh · FP-20261207-001 · BYR-CONTOH-lama · https://contoh.invalid',
  'Klaim lama membawa catatan persis untuk pencocokan') from klaim_uji where nama='lama';
select is(fin_wallet_ambil('{"versi_catatan":2}'),null::jsonb,'Pemicu kedua tidak mengirim Faktur yang sama');
select ok(fin_wallet_kuota(data-'token'-'bayar'),'Pekerja pemegang klaim boleh memanggil Wallet')
from klaim_uji where nama='lama';
select fin_wallet_selesai(data-'token'-'bayar'||'{"hasil":"ulang","cocokkan":true}')
from klaim_uji where nama='lama';
reset role;
select ok(wallet_perlu_cocok and wallet_coba_pada>now() and wallet_upaya=1,
  'Hasil tak pasti menunggu jeda sebelum pencocokan') from fin.pembayaran where id=pg_temp.uid('lama');
update fin.pembayaran set wallet_coba_pada=now() where id=pg_temp.uid('lama');

set local role service_role;
insert into klaim_uji values('cocok', fin_wallet_ambil('{"versi_catatan":2}'));
select ok((data->'bayar'->>'cocokkan')::boolean,'Ambil ulang mewajibkan pencocokan') from klaim_uji where nama='cocok';
select is((select data->'bayar'->>'catatan' from klaim_uji where nama='cocok'),
  (select data->'bayar'->>'catatan' from klaim_uji where nama='lama'),'Catatan pencocokan tetap sama setelah konfigurasi berubah');
select fin_wallet_selesai(data-'token'-'bayar'||'{"hasil":"tercatat","id_wallet":"record-lama"}')
from klaim_uji where nama='cocok';
insert into klaim_uji values('baru', fin_wallet_ambil('{"versi_catatan":2}'));
select ok((data->'bayar'->>'catatan') like '%BYR-CONTOH-baru%',
  'Pembayaran tercatat tidak dikirim lagi dan antrean lanjut ke tanggal berikutnya') from klaim_uji where nama='baru';
select fin_wallet_selesai(data-'token'-'bayar'||'{"hasil":"terputus"}')
from klaim_uji where nama='baru';
select is(fin_wallet_ambil('{"versi_catatan":2}'),null::jsonb,'401/403 menghentikan semua kiriman');
reset role;
select is(transaksi_wallet_id,'record-lama','ID hasil pencocokan tersimpan') from fin.pembayaran where id=pg_temp.uid('lama');

set local role authenticated;
select pg_temp.pakai('manager');
select ok((fin_ringkasan_wallet()->>'terputus_pada') is not null,'Manager bisa melihat kapan sambungan terputus');
select throws_ok($$select fin_coba_lagi_wallet(jsonb_build_object('id',pg_temp.uid('retry')))$$,
  'P0001','Sambungkan Wallet untuk mencoba lagi.','Coba lagi menunggu sambungan');
select pg_temp.pakai('owner');
select fin_simpan_pengaturan_wallet(jsonb_build_object('aksi','simpan',
  'akun','["contoh-kasir"]'::jsonb,'token',concat('tiruan','-','baru')));
select pg_temp.pakai('finance');
select lives_ok($$select fin_coba_lagi_wallet(jsonb_build_object('id',pg_temp.uid('retry')))$$,'Finance boleh menjadwalkan Coba lagi');
reset role;
set local role service_role;
insert into klaim_uji values('daftar-baru', fin_wallet_ambil('{"versi_catatan":2}'));
select fin_wallet_selesai(data-'token'||'{"hasil":"daftar","akun":[{"id":"contoh-kasir","nama":"Kasir"}],
  "kategori":[{"id":"bahan","nama":"Bahan Pasar dan Bahan"}]}') from klaim_uji where nama='daftar-baru';
insert into klaim_uji values('lanjut', fin_wallet_ambil('{"versi_catatan":2}'));
select ok((data->'bayar'->>'catatan') like '%BYR-CONTOH-baru%','Token baru melanjutkan pembayaran tertunda')
from klaim_uji where nama='lanjut';
select fin_wallet_selesai(data-'token'-'bayar'||'{"hasil":"tercatat","id_wallet":"record-baru"}') from klaim_uji where nama='lanjut';
insert into klaim_uji values('ulang', fin_wallet_ambil('{"versi_catatan":2}'));
select ok((data->'bayar'->>'cocokkan')::boolean,'Coba lagi mewajibkan pencocokan') from klaim_uji where nama='ulang';
select fin_wallet_selesai(data-'token'-'bayar'||'{"hasil":"gagal","kode":"tidak_pasti","cocokkan":true}')
from klaim_uji where nama='ulang';
reset role;
select is(wallet_pesan,'Hasil kiriman belum pasti, cek di Wallet sebelum Coba lagi',
  'Pencocokan gagal memberi pesan singkat dan menghentikan kiriman otomatis') from fin.pembayaran where id=pg_temp.uid('retry');

update fin.pembayaran set status_wallet='belum_tercatat',wallet_upaya=3,wallet_coba_pada=now(),wallet_perlu_cocok=false
where id=pg_temp.uid('retry');
set local role service_role;
insert into klaim_uji values('akhir', fin_wallet_ambil('{"versi_catatan":2}'));
select fin_wallet_selesai(data-'token'-'bayar'||'{"hasil":"ulang","tunggu":120}') from klaim_uji where nama='akhir';
select is(fin_wallet_ambil('{"versi_catatan":2}'),null::jsonb,'Retry-After menahan pengambilan berikutnya');
reset role;
select is(status_wallet,'gagal','Tiga percobaan ulang habis setelah empat upaya') from fin.pembayaran where id=pg_temp.uid('retry');
select ok(tahan_sampai>=now()+interval '120 seconds','Retry-After berlaku untuk seluruh sambungan') from fin.pengaturan_wallet;
-- Pastikan pesan server memakai metode tersimpan untuk ketiga pilihan.
update fin.pengaturan_wallet set tahan_sampai=null where tunggal;
do $$
declare
  jenis text;
  klaim jsonb;
begin
  foreach jenis in array array['qris','transfer','tunai'] loop
    update fin.pembayaran set status_wallet='belum_tercatat',metode=jenis,
      wallet_upaya=0,wallet_coba_pada=now() where id=pg_temp.uid('retry');
    klaim:=public.fin_wallet_ambil('{"versi_catatan":2}');
    perform public.fin_wallet_selesai(klaim-'token'-'bayar'||'{"hasil":"gagal","kode":"label_hilang"}');
    insert into klaim_uji values(jenis,(select to_jsonb(wallet_pesan) from fin.pembayaran where id=pg_temp.uid('retry')));
  end loop;
end $$;
select is(data #>> '{}','Label QRIS tidak ada di Wallet','Pesan label QRIS') from klaim_uji where nama='qris';
select is(data #>> '{}','Label Transfer tidak ada di Wallet','Pesan label Transfer') from klaim_uji where nama='transfer';
select is(data #>> '{}','Label Tunai tidak ada di Wallet','Pesan label Tunai') from klaim_uji where nama='tunai';
select * from finish();
rollback;
