import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ujiAntreanWallet } from "../finance/uji-antrean-wallet.mjs";

const container = process.argv[2] ?? "supabase_db_ssn-platform-local";
const database = "p2b_" + randomUUID().replaceAll("-", "");
function sql(query, db = database, user = "postgres") {
  return new Promise((resolve, reject) => {
    const child = spawn("docker", ["exec","-i",container,"psql","-XAtq","-v","ON_ERROR_STOP=1","-U",user,"-d",db]);
    let output = "", error = "";
    child.stdout.on("data", data => output += data);
    child.stderr.on("data", data => error += data);
    child.once("error",reject);
    child.on("close", code => code ? reject(Error(error)) : resolve(output.trim()));
    child.stdin.end(query);
  });
}
// Klon template0 diisi hanya skema dan identitas uji. Produksi dan Staging tidak menjadi sasaran.
if (!/^supabase_db_ssn-(platform-(local|p2b)|ck-jalur-([123]|ci2?))$/.test(container)) throw Error("Kontainer lokal diperlukan");
await sql("create database "+database+" template template0","postgres");
try {
  const dump = spawn("docker", ["exec",container,"pg_dump","-U","postgres","-d","postgres","--schema-only","--no-owner","--no-acl",
    "--schema=auth","--schema=storage","--exclude-extension=pgtap"]);
  let schema = "", err = "";
  dump.stdout.on("data", chunk=>schema+=chunk);
  dump.stderr.on("data", chunk=>err+=chunk);
  const exit = await new Promise(resolve=>dump.once("close",resolve));
  if(exit) throw Error(err);
  const skemaDasar = schema
    .replace(/^CREATE TRIGGER buat_profil .*;$/m,"")
    .replace(/^CREATE SCHEMA public;$/m,"")
    // Migrasi membuat ulang kebijakan foto CK (termasuk foto nota), foto nota/produk/terbuang Outlet, dan kebijakan storage HRD.
    .replace(/^CREATE POLICY (?:ck_terbuang_foto_|log_qc_foto_|ck_nota_foto_|fin_bukti_|outlet_nota_|outlet_produk_foto_|outlet_terbuang_foto_|hrd_[a-z0-9_]* ON storage\.)[\s\S]*?;$/gm,"");
  await sql("grant usage on schema public to authenticated,anon; create schema extensions; grant usage on schema extensions to authenticated,anon; create extension if not exists pgcrypto with schema extensions;\n"+skemaDasar);
  const { readdirSync } = await import("node:fs");
  const migrations = new URL("../../supabase/migrations/",import.meta.url);
  for (const file of readdirSync(migrations).filter(f=>f.endsWith(".sql")).sort()) {
    // Klon ini tidak memasang pg_cron/pg_net. Jadwal dan antrean HRD diuji oleh supabase test db.
    if (file === "20261205000400_hrd_jadwal_sinkron_dokumen.sql") continue;
    await sql(readFileSync(new URL(file,migrations),"utf8"));
  }
  await sql("grant usage on schema storage to authenticated; grant select, insert on storage.objects to authenticated;");
  const setup = readFileSync(new URL("../../supabase/tests/undangan.test.sql",import.meta.url),"utf8");
  const seed=await sql(setup.replace(/rollback;\s*$/,"commit;"));
  assert.doesNotMatch(seed,/^not ok /m);
  const [actor,item,supplier] = (await sql("select p.id,b.id,s.id from public.profil p join public.undangan u on u.id=p.undangan_id cross join ck.bahan b cross join ck.supplier s where u.peran='owner' and b.sku='U-B' and s.nama='Supplier uji'")).split("|");
  const prefix="begin; set local statement_timeout='12s'; set local role authenticated; select set_config('request.jwt.claim.sub','"+actor+"',true);";
  const foto = [23, 24].map(() => actor + "/" + randomUUID() + ".png");
  await sql("insert into storage.objects (bucket_id,name) values " +
    foto.map(jalur => "('ck-nota','" + jalur + "')").join(","));
  const write = (hari, qty, jalur) => "select public.ck_simpan_faktur('" + JSON.stringify({
    tanggal: "2026-11-" + hari,
    supplier_id: supplier,
    foto_nota: [jalur],
    baris: [{ bahan_id: item, qty_diterima: qty, harga_satuan: 4 }],
  }) + "');";
  const first=sql(prefix+"set local application_name='p2b_penulis_satu';"+write(23,2,foto[0])+"select pg_sleep(2); commit;");
  let sleeping=false;
  for(let i=0;i<45&&!sleeping;i++) {
    sleeping=(await sql("select exists(select from pg_stat_activity where datname=current_database() and application_name='p2b_penulis_satu' and wait_event='PgSleep')"))==="t";
    if(!sleeping) await new Promise(resolve=>setTimeout(resolve,40));
  }
  assert.ok(sleeping,"Sesi pertama harus memegang kunci");
  await Promise.all([first,sql(prefix+write(24,3,foto[1])+"commit;")]);
  assert.equal(await sql("select trim_scale(saldo) from ck.stok_saldo where item_id='"+item+"'"),"75");
  console.log("Dua Faktur bersamaan menambah 2 dan 3. Saldo 70 menjadi 75.");
  // LOAD perlu admin lokal. RPC berjalan dengan otorisasi awal dan peran API.
  const sqlApi = (query) => sql("LOAD 'safeupdate'; SET SESSION AUTHORIZATION authenticator;\n" + query,
    database, "supabase_admin");
  await ujiAntreanWallet(sql,sqlApi,actor,supplier);
} finally {
  await sql("drop database "+database+" with (force)","postgres");
}
