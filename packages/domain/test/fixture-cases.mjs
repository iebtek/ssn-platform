import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as domain from "@ssn/domain";

function read(name) {
  return JSON.parse(readFileSync(new URL("../fixtures/" + name + ".json", import.meta.url), "utf8"));
}

const { item, cases } = read("stock");
export function registerFixtures(test, skip) {
  test("P14z2: penerimaan luar PO tidak mengurangi sisa pesanan", () => {
    const receipt = { id: "uji", state: "Final", amounts: { kencur: "2", jahe: "1" } };
    assert.throws(() => domain.purchaseOrder({ kencur: "5" }, "Final", [receipt]), /tidak ada di PO/);
    const hasil = domain.purchaseOrder({ kencur: "5" }, "Final", [{ ...receipt, sumber: { jahe: "luar_po" } }]);
    assert.equal(hasil.lines.length, 1);
    assert.equal(hasil.lines[0].remaining, 3);
  });
  for (const scenario of cases) {
    const title = scenario.source + " — " + scenario.name;
    if (scenario.skip) {
      skip(title);
      continue;
    }
    test(title, () => {
      const { period, errors, warnings, lateRows, ...price } = scenario.expected;
      const result = domain.replayStock({ ...item, initialCost: scenario.initialCost }, scenario.events);
      assert.deepEqual(domain.stockPeriod(result.entries, ...scenario.period), period);
      const whole = domain.stockPeriod(result.entries, "0001-01-01", "9999-12-31");
      assert.equal(result.balance, whole.closing);
      assert.deepEqual(result.errors, errors);
      assert.deepEqual(result.warnings.map(w => w.document), warnings);
      for (const warning of result.warnings) assert.match(warning.message, /^[^\n]+$/);
      if (lateRows) assert.deepEqual(result.entries.filter(e => e.column === "late"), lateRows);
      for (const [key, expected] of Object.entries(price)) assert.deepEqual(result[key], expected);
    });
  }
  for (const c of read("purchase")) {
    test(c.source + " — " + c.name, () => {
      assert.deepEqual(domain.purchaseOrder(c.ordered, c.state, c.receipts, c.current), c.expected);
    });
  }
  for (const c of read("opname-jadwal")) {
    test(c.name, () => {
      const j = { setiap: 1, hari: ["Senin"], tanggal: 1, urutan: "pertama", bulanan: "hari", ...c.jadwal };
      assert.equal(domain.jadwalOpnameSampai(j, c.tanggal) ?? null, c.sampai);
      assert.equal(domain.jatuhJadwalOpname(j, c.tanggal), c.sampai === c.tanggal);
      if (c.sebelum) assert.equal(domain.jadwalOpnameSebelum(j, c.tanggal), c.sebelum);
      assert.equal(domain.opnameTerlewat(j, c.tanggal, c.akhir) ?? null, c.terlewat);
      assert.match(domain.ringkasJadwalOpname(j), new RegExp(j.periode));
    });
  }
  for (const c of read("rules")) {
    test(c.source + " — " + c.name, () => {
      const run = () => domain[c.fn](...c.args);
      if (c.error) assert.throws(run, { name: "RangeError", message: c.error });
      else assert.deepEqual(run(), c.expected);
    });
  }
}
