import { replayStock } from "../../packages/domain/src/index.ts";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const read = name => JSON.parse(readFileSync(new URL("../../packages/domain/fixtures/" + name + ".json", import.meta.url)));
const literal = value => "'" + JSON.stringify(value).replaceAll("'", "''") + "'::jsonb";
const db = process.argv[2] ?? "supabase_db_ssn-platform-local";
function query(sql) {
  const result = spawnSync("docker", ["exec", "-i", db, "psql", "-XAtq", "-U", "postgres", "-v", "ON_ERROR_STOP=1"], { input:sql, encoding:"utf8" });
  if (result.status !== 0) throw Error(result.stderr);
  return JSON.parse(result.stdout);
}
const {item,cases} = read("stock");
let passed = 0, skipped = 0;
for (const c of cases) {
  if (c.skip) { skipped++; continue; }
  const args = [literal({...item,initialCost:c.initialCost}),literal(c.events)];
  const r = query("select ck.buku(" + args.join(",") + ");");
  assert.deepEqual(r.entries,replayStock({...item,initialCost:c.initialCost},c.events).entries,c.name+" seluruh baris");
  const period = query("select ck.periode(" + [literal(r.entries), ...c.period.map(d=>"'"+d+"'")].join(",") + ");");
  assert.equal(r.balance,r.entries.reduce((sum,e)=>Math.round((sum+e.change)*1000)/1000,0),c.name);
  const actual = {...r,period,lateRows:r.entries.filter(e=>e.column==="late")};
  for (const [key,value] of Object.entries(c.expected)) assert.deepEqual(actual[key],value,c.name+" "+key);
  passed++;
}
console.log(passed+" kasus stok lulus, "+skipped+" dilewati");
for (const c of read("purchase")) {
  const q = "select ck.sisa_po("+literal(c.ordered).replace("::jsonb","::json")+",'"+c.state+"',"+literal(c.receipts)+","+literal(c.current)+");";
  assert.deepEqual(query(q), c.expected, c.name);
  passed++;
}
const expressions = {
  weightedCost:"ck.desimal(ck.modal(n0,n1,n2,n3))",
  invoiceBasePrice:"ck.desimal(ck.harga_faktur(a->0,a->>1,a->2,n3))",
  toBase:"ck.jumlah_dasar(a->0,n1,a->>2)",
  formatUnitCosts:"ck.format_modal(a->0,n1)",
  countUnits:"ck.hitung_unit(a->0,a->1)",
  stockStatus:"ck.status_min(n0,n1)",
  formatNumber:"ck.format_angka(n0)",
  formatRupiah:"ck.rupiah(n0)",
  parseNonNegativeNumber:"ck.angka_id(a->>0)",
  invoiceSubtotal:"ck.subtotal(ck.angka_id(a->>0),ck.angka_id(a->>1))",
  stockBalance:"ck.periode(jsonb_build_array("+["opening","invoices","waste","counted","late"].map(key=>"jsonb_build_object('date','2026-01-01','column','"+key+"','change',"+(key==="waste"?"-":"")+"(a->0->>'"+key+"')::numeric)").join(",")+"),'2026-01-01','2026-01-01')"
};
for (const c of read("rules")) {
  assert.ok(Object.hasOwn(expressions,c.fn),c.fn);
  const expr=expressions[c.fn].replace(/\bn([0-3])\b/g,"(a->>$1)::numeric");
  const run=()=>query("select to_jsonb("+expr+") from (select "+literal(c.args)+" a) args;");
  if(c.error) assert.throws(run,e=>e.message.includes(c.error),c.name);
  else {
    const value=run();
    assert.deepEqual(c.fn==="stockBalance"?{adjustment:value.adjustment,closing:value.closing}:value,c.expected,c.name);
  }
  passed++;
}
console.log(passed+" kasus database lulus, "+skipped+" dilewati");
