import assert from "node:assert/strict";
import { test } from "node:test";
import { join } from "node:path";
import { diCI, jumlahWorker, ringkasanDurasi, ringkasanFlaky } from "./playwright-ci.mjs";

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
  ], "/repo"), "### Tes Playwright flaky\n\n**3** tes lulus pada retry dari **2** spec.\n- `tests/a.spec.ts` — 2\n- `tests/z.spec.ts` — 1\n\n");
  assert.match(ringkasanFlaky([tes("tests/b.spec.ts", "unexpected")], "/repo"), /\*\*0\*\* tes.*\*\*0\*\* spec/);
});

test("durasi menjumlahkan percobaan, membedakan profil dan mengambil paling banyak sepuluh", () => {
  const kasus = (judul, profil, results, file = "tes.spec.ts") => ({
    titlePath: () => ["", profil, file, "Grup", judul],
    parent: { project: () => ({ name: profil }) },
    location: { file: join("/repo", "tests", file), line: 1, column: 1 },
    results: results.map(([status, duration]) => ({ status, duration, steps: [] })),
  });
  const data = [
    kasus("Sama", "webkit-360", [["timedOut", 120000], ["passed", 1500]]),
    kasus("Sama", "chromium-360", [["passed", 3000]]),
    kasus("Dilewati", "webkit-360", [["skipped", 999999]]),
    kasus("Belum dijalankan", "webkit-360", []),
    ...Array.from({ length: 12 }, (_, n) => kasus("Kasus " + String(n).padStart(2, "0"), "webkit-360", [["passed", 1000]])),
  ];
  const laporan = ringkasanDurasi(data, "/repo");
  assert.equal(ringkasanDurasi(data.toReversed(), "/repo"), laporan);
  const isi = laporan.split("\n").filter((baris) => /^\| (chromium|webkit)/.test(baris));
  assert.equal(isi.length, 10);
  assert.equal(isi[0], "| webkit-360 | tests/tes.spec.ts | Grup › Sama | 121.50 | 2 |");
  assert.equal(isi[1], "| chromium-360 | tests/tes.spec.ts | Grup › Sama | 3.00 | 1 |");
  assert.equal(isi[2], "| webkit-360 | tests/tes.spec.ts | Grup › Kasus 00 | 1.00 | 1 |");
  assert.match(isi.at(-1), /Kasus 07/);
  assert.doesNotMatch(laporan, /Dilewati|Belum dijalankan/);
  assert.match(ringkasanDurasi([kasus("Kecil | satu", "webkit-360", [["passed", 42]])], "/repo"),
    /Kecil &#124; satu \| 0.04 \| 1 \|/);
  assert.match(ringkasanDurasi([], "/repo"), /Tidak ada tes yang dijalankan/);
});

test("pengulangan dari lokasi yang sama dijumlahkan per profil", () => {
  const item = {
    titlePath: () => ["", "webkit-360", "a.spec.ts", "Alur"],
    parent: { project: () => ({ name: "webkit-360" }) },
    location: { file: join("/repo", "tests", "a.spec.ts"), line: 2, column: 1 },
    results: [{ status: "passed", duration: 1250 }],
  };
  const laporan = ringkasanDurasi([item, { ...item, results: [{ status: "passed", duration: 2750 }] }], "/repo");
  assert.match(laporan, /\| webkit-360 \| tests\/a.spec.ts \| Alur \| 4.00 \| 2 \|/);
});

test("percobaan yang dilewati setelah menjalankan langkah tetap dihitung", () => {
  const item = {
    titlePath: () => ["", "webkit-360", "a.spec.ts", "Dilewati saat berjalan"],
    parent: { project: () => ({ name: "webkit-360" }) },
    location: { file: join("/repo", "tests", "a.spec.ts"), line: 2, column: 1 },
    results: [
      { status: "skipped", duration: 700, steps: [{ category: "hook" }] },
      { status: "skipped", duration: 2100, steps: [{ category: "hook" }, { category: "test.step" }] },
    ],
  };
  assert.match(ringkasanDurasi([item], "/repo"), /Dilewati saat berjalan \| 2.10 \| 1 \|/);
});

test("grup dan judul yang berbeda tetap terpisah meski teks tampil sama", () => {
  const kasus = (jalurJudul, duration) => ({
    titlePath: () => ["", "webkit-360", "a.spec.ts", ...jalurJudul],
    parent: { project: () => ({ name: "webkit-360" }) },
    location: { file: join("/repo", "tests", "a.spec.ts"), line: 2, column: 1 },
    results: [{ status: "passed", duration }],
  });
  const data = [kasus(["Grup › Anak", "Alur"], 1500), kasus(["Grup", "Anak › Alur"], 2500)];
  const laporan = ringkasanDurasi(data, "/repo");
  assert.equal(ringkasanDurasi(data.toReversed(), "/repo"), laporan);
  assert.match(laporan, /Grup › "Anak › Alur" \| 2.50 \| 1 \|/);
  assert.match(laporan, /"Grup › Anak" › Alur \| 1.50 \| 1 \|/);
});
