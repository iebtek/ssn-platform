import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { koneksiDockerLokal, proyekUji } from "./p92-docker-lokal.mjs";

const kontainer = process.argv[2] ?? "";
const proyek = /^supabase_db_ssn-ck-jalur-ci2?$/.test(kontainer)
  ? proyekUji(kontainer, process.env)
  : `ssn-ck-jalur-${process.env.SSN_JALUR}-p111`;
assert.match(proyek, /^ssn-ck-jalur-(?:[1-6]-p111|ci2?)$/, "Pilih jalur uji P111 atau CI aktif.");
assert.equal(kontainer, `supabase_db_${proyek}`, "Kontainer harus milik jalur uji P111 atau CI aktif.");
const { docker, env, idKontainer } = koneksiDockerLokal(kontainer, proyek);
const direktori = new URL("../supabase/migrations/", import.meta.url);
const p54 = readFileSync(new URL("20261218005400_hrd_periode_gaji.sql", direktori), "utf8");
const masukan = p54.match(/create function hrd\.p54_masukan\(p_bulan date\)[\s\S]*?\n\$\$;/)?.[0];
assert.ok(masukan, "Fungsi sumber migrasi P54 harus ditemukan.");
const migrasi = [
  "20261219005500_hrd_penyesuaian_gaji.sql",
  "20261219005501_hrd_status_reward_checkpoint.sql",
  "20261219005502_hrd_pembagian_penyesuaian.sql",
  "20261219005503_hrd_reward_rekap_gaji.sql",
].map((file) => readFileSync(new URL(file, direktori), "utf8")).join("\n");

const sql = `
begin;
set local lock_timeout='5s';
set local statement_timeout='30s';
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(13);

-- Simpan definisi aktif agar data yang dimigrasi juga diuji lewat fungsi mutakhir.
create temporary table p55_fungsi_mutakhir on commit drop as
select pg_get_functiondef(fungsi) isi from unnest(array[
  'hrd.p54_masukan(date)'::regprocedure,
  'public.hrd_p55_simpan(date,jsonb,jsonb)'::regprocedure
]) fungsi;

-- Kembalikan hanya objek P55 ke bentuk awal P54 selama transaksi tes.
drop function public.hrd_p55_simpan(date,jsonb,jsonb);
drop function hrd.p55_simpan_pembagian(date,jsonb,jsonb);
drop function public.hrd_p55_baca(date);
drop trigger p55_reward_checkpoint on hrd.p54_penyesuaian;
drop function hrd.p55_jaga_reward_checkpoint();
drop function hrd.p55_rekap_berhak_reward(jsonb,date);
drop function hrd.p55_ada_hari_sah(jsonb);
drop function hrd.p55_skema_berhak_reward(jsonb,date);
drop function hrd.p55_nominal(jsonb,bigint);
drop function hrd.p55_nilai(hrd.p54_penyesuaian);
drop table hrd.p55_riwayat_penyesuaian,hrd.p55_pembagian;
alter table hrd.p54_penyesuaian drop column catatan, drop column revisi;
${masukan.replace("create function", "create or replace function")}

create function pg_temp.bulan() returns date language sql stable as $$
  select (date_trunc('month',now() at time zone 'Asia/Jakarta')-interval '10 months')::date
$$;
create function pg_temp.bulan_tutup() returns date language sql stable as $$
  select (pg_temp.bulan()-interval '1 month')::date
$$;
create function pg_temp.uid() returns uuid language sql immutable as $$
  select md5('p55-upgrade-hrd'||chr(64)||'example.test')::uuid
$$;
with akun as (
  insert into public.undangan(alamat,peran) values('p55-upgrade-hrd'||chr(64)||'example.test','hrd') returning alamat
)
insert into auth.users(id,email,raw_app_meta_data) select pg_temp.uid(),alamat,'{"provider":"google"}' from akun;
insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,wajib_absen,tanggal_tercatat)
values ('P55-UP','01','Crew Uji Migrasi','Staff',true,false,pg_temp.bulan()-100),
       ('P55-UP-BARU','01','Crew Uji Simpan Baru','Staff',true,false,pg_temp.bulan()-100);
insert into hrd.p54_penyesuaian(bulan,karyawan_id,reward_checkpoint,selisih_stok,bonus,potongan_lain)
values (pg_temp.bulan(),'P55-UP',100,123,9007199254740993,250),
       (pg_temp.bulan_tutup(),'P55-UP',200,300,999999999999,1000000000000);
insert into hrd.p54_tf1_beku(bulan,karyawan_id,nominal) values(pg_temp.bulan_tutup(),'P55-UP',34567);
insert into hrd.p54_periode_tutup(bulan,ditutup_oleh,tanda_sumber,snapshot,sumber)
values (pg_temp.bulan_tutup(),pg_temp.uid(),'tanda-uji',
  '{"orang":[{"id":"P55-UP","nominalHitung":{"tf1":34567,"tf2":1050}}]}','{"arsip":"sumber P54"}');
create temporary table p55_sebelum on commit drop as
  select bulan,to_jsonb(n) nilai from hrd.p54_penyesuaian n where karyawan_id='P55-UP';

${migrasi}

select isi from p55_fungsi_mutakhir \\gexec

select is((select count(*) from hrd.p54_penyesuaian n join p55_sebelum s using(bulan)
  where n.karyawan_id='P55-UP' and to_jsonb(n)-array['catatan','revisi']=s.nilai),2::bigint,
  'Nominal lama persis seperti P54 di kedua periode, termasuk di atas batas dan tepat di batas P55');
select is((select array_agg(catatan order by bulan) from hrd.p54_penyesuaian where karyawan_id='P55-UP'),
  array['','']::text[],'Pemasangan tidak mengarang catatan');
select is((select snapshot from hrd.p54_periode_tutup where bulan=pg_temp.bulan_tutup()),
  '{"orang":[{"id":"P55-UP","nominalHitung":{"tf1":34567,"tf2":1050}}]}'::jsonb,'Snapshot periode terkunci persis sama');
select is((select sumber from hrd.p54_periode_tutup where bulan=pg_temp.bulan_tutup()),
  '{"arsip":"sumber P54"}'::jsonb,'Sumber snapshot P54 persis sama');
select is((select nominal from hrd.p54_tf1_beku where bulan=pg_temp.bulan_tutup() and karyawan_id='P55-UP'),
  34567::bigint,'TF 1 beku tetap utuh');
select is((select count(*) from hrd.p55_riwayat_penyesuaian where karyawan_id='P55-UP'),
  0::bigint,'Pemasangan tidak membuat audit penyesuaian fiktif');

set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid()::text,true);
select is(hrd_p55_baca(pg_temp.bulan())#>'{nilai,P55-UP,bonus}','"9007199254740993"'::jsonb,
  'Bacaan menjaga digit lama yang melampaui angka aman JavaScript');
select throws_ok($$select hrd_p55_simpan(pg_temp.bulan(),'{"P55-UP":{"revisi":1,"selisih_stok":10}}')$$,
  'P0001','Catatan wajib bila Bonus atau Potongan lain diisi.','Validasi catatan tetap berlaku ketika baris lama diubah');
select is(hrd_p55_simpan(pg_temp.bulan(),'{"P55-UP":{"revisi":1,"catatan":"Alasan uji yang diisi HRD","selisih_stok":10}}')
  #>>'{nilai,P55-UP,bonus}','9007199254740993','Simpan isian lain tanpa menyentuh nominal warisan');
select throws_ok($$select hrd_p55_simpan(pg_temp.bulan(),'{"P55-UP":{"revisi":2,"bonus":1000000000000}}')$$,
  'P0001','Nominal harus rupiah utuh antara 0 dan 999.999.999.999.','Nominal lama tidak melonggarkan batas perubahan baru');
select is(hrd_p55_simpan(pg_temp.bulan(),'{"P55-UP-BARU":{"revisi":0,"bonus":999999999999,"catatan":"Tes batas"}}')
  #>>'{nilai,P55-UP-BARU,bonus}','999999999999','Batas maksimal sah untuk nominal baru');
select throws_ok($$select hrd_p55_simpan(pg_temp.bulan(),'{"P55-UP-BARU":{"revisi":1,"catatan":""}}')$$,
  'P0001','Catatan wajib bila Bonus atau Potongan lain diisi.','Simpan baru tetap wajib catatan');
select throws_ok($$select hrd_p55_simpan(pg_temp.bulan_tutup(),'{"P55-UP":{"revisi":1,"catatan":"Uji"}}')$$,
  'P0001','Periode gaji sudah ditutup.','Periode warisan tetap terkunci');
reset role;

select * from finish();
rollback;
`;

const argumen = [...docker, "exec", "-i", idKontainer, "psql", "-XAtq", "-v", "ON_ERROR_STOP=1", "-U", "postgres", "-d", "postgres"];
const hasil = execFileSync("docker", argumen, { input: sql, encoding: "utf8", env });
const [rencana, ...pemeriksaan] = hasil.split("\n").filter((baris) => /^(?:1\.\.|(?:not )?ok )/.test(baris));
console.log([rencana, ...pemeriksaan].join("\n"));
assert.equal(rencana, "1..13");
assert.equal(pemeriksaan.length, 13);
for (const [i, baris] of pemeriksaan.entries()) {
  assert.ok(baris.startsWith(`ok ${i + 1} - `) && !/ # (SKIP|TODO)\b/i.test(baris), baris);
}
