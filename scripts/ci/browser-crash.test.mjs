import assert from "node:assert/strict";
import { test } from "node:test";
import { bacaJson, idTesLulus, tesCrash } from "./browser-crash.mjs";

const protokol = "Error: Cannot find parent object browser@uji to create debugger@uji";
const tertutup = "Error: page.goto: Target page, context or browser has been closed\nCall log: …";
const expectGagal = "Error: expect(locator).toBeVisible() failed\nTarget page, context or browser has been closed";
const timeout = "TimeoutError: locator.click: Timeout 5000ms exceeded.";

function spec(id, errors, status = "failed", proyek = "webkit-360") {
  return {
    id,
    nama: "uji.spec.ts › Grup uji › Uji " + id,
    proyek,
    status: status === "passed" ? "expected" : "unexpected",
    results: [{ status, errors }],
  };
}

const laporan = (...tests) => ({ errors: [], tests });
const terakhir = (...failedTests) => ({ status: "failed", failedTests });

test("semua kegagalan crash dipilih dan dicatat per proyek", () => {
  const gagal = tesCrash(laporan(spec("a", [protokol, tertutup]), spec("b", [
    "browser has disconnected",
    "Browser closed",
  ]), spec("c", [], "passed", "chromium-360")), terakhir("b", "a"));
  assert.deepEqual(gagal.map(({ id }) => id), ["a", "b"]);
  assert.deepEqual(gagal[0], {
    id: "a",
    nama: "uji.spec.ts › Grup uji › Uji a",
    proyek: "webkit-360",
    pesan: "Cannot find parent object browser@uji to create debugger@uji | Target page, context or browser has been closed",
  });
});

test("expect atau timeout mencegah ulang, termasuk galat sebelum pesan browser tertutup", () => {
  assert.deepEqual(tesCrash(laporan(spec("a", [protokol]), spec("b", [expectGagal])), terakhir("a", "b")), []);
  assert.deepEqual(tesCrash(laporan(spec("a", [expectGagal, tertutup])), terakhir("a")), []);
  assert.deepEqual(tesCrash(laporan(spec("a", [timeout, tertutup])), terakhir("a")), []);
  assert.deepEqual(tesCrash(laporan(spec("a", [tertutup], "timedOut")), terakhir("a")), []);
});

test("tanpa kegagalan, galat umum, atau daftar ID yang berbeda tidak memicu ulang", () => {
  assert.deepEqual(tesCrash(laporan(spec("a", [], "passed")), terakhir()), []);
  assert.deepEqual(tesCrash({ ...laporan(spec("a", [protokol])), errors: [protokol] }, terakhir("a")), []);
  assert.deepEqual(tesCrash(laporan(spec("a", [protokol])), terakhir("a", "belum-jalan")), []);
  assert.deepEqual(tesCrash(laporan(spec("a", [protokol])), terakhir("berbeda")), []);
  assert.deepEqual(tesCrash(laporan(spec("a", [protokol]), spec("b", [], "interrupted")), terakhir("a")), []);
});

test("laporan rusak atau hilang tidak memicu ulang", () => {
  const rusak = bacaJson(() => "{");
  const hilang = bacaJson(() => { throw new Error("ENOENT"); });
  assert.equal(rusak, undefined);
  assert.equal(hilang, undefined);
  assert.deepEqual(tesCrash(rusak, terakhir("a")), []);
  assert.deepEqual(tesCrash(laporan({ id: "a", results: null }), terakhir("a")), []);
  assert.deepEqual(tesCrash(laporan(spec("a", [protokol])), hilang), []);
});

test("ringkasan ulangan hanya mencatat ID tes yang sungguh lulus", () => {
  assert.deepEqual([...idTesLulus(laporan(spec("a", [], "passed"), spec("b", [protokol])))], ["a"]);
  assert.deepEqual([...idTesLulus(undefined)], []);
});
