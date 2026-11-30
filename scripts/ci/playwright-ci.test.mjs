import assert from "node:assert/strict";
import { test } from "node:test";
import { join } from "node:path";
import { diCI, jumlahWorker, ringkasanFlaky } from "./playwright-ci.mjs";

test("retry dan reporter CI hanya berlaku saat penanda CI aktif", () => {
  assert.equal(diCI({ CI: "true" }), true);
  assert.equal(diCI({ GITHUB_ACTIONS: "true" }), true);
  assert.equal(diCI({ CI: "false", GITHUB_ACTIONS: "false" }), false);
  assert.equal(diCI({ SSN_JALUR: "3" }), false);
});

test("worker turun saat load semenit mencapai kapasitas CPU", () => {
  assert.equal(jumlahWorker(7.99, 8), 3);
  assert.equal(jumlahWorker(8, 8), 2);
  assert.equal(jumlahWorker(99, 8), 2);
  assert.equal(jumlahWorker(0, 1), 1);
});

test("ringkasan menggabungkan kasus flaky dari berbagai proyek menurut spec", () => {
  const tes = (file, status) => ({ location: { file: join("/repo", file) }, outcome: () => status });
  assert.equal(ringkasanFlaky([
    tes("tests/z.spec.ts", "flaky"),
    tes("tests/a.spec.ts", "flaky"),
    tes("tests/a.spec.ts", "flaky"),
    tes("tests/a.spec.ts", "expected"),
    tes("tests/a.spec.ts", "unexpected"),
    tes("tests/b.spec.ts", "skipped"),
  ], "/repo"), "## Tes Playwright flaky\n\n**3** tes lulus pada retry dari **2** spec.\n- `tests/a.spec.ts` — 2\n- `tests/z.spec.ts` — 1\n\n");
  assert.match(ringkasanFlaky([tes("tests/b.spec.ts", "unexpected")], "/repo"), /\*\*0\*\* tes.*\*\*0\*\* spec/);
});
