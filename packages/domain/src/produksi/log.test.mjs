import assert from "node:assert/strict";
import { it } from "vitest";
import { tahapTampilanLog } from "#domain/produksi/log";
import { registerLogFixtures } from "./log-cases.mjs";

registerLogFixtures(it);

it("P143 — tahap tampilan Log: status tersimpan, bisa dikemas, isian terbuka", () => {
  for (const [status, bisaDikemas, isian, tahap] of [
    ["Belum dicatat", false, undefined, "Belum dicatat"],
    ["Belum dicatat", false, "masak", "Dimasak"],
    ["Dimasak", true, "masak", "Dimasak"],
    ["Dimasak", true, undefined, "Dipacking"],
    ["Dimasak", true, "packing", "Dipacking"],
    ["Dimasak", false, undefined, "Periksa"],
    ["Dipacking", true, undefined, "Periksa"],
    ["Dipacking", true, "packing", "Dipacking"],
    ["Dipacking", true, "masak", "Dimasak"],
    ["Selesai", true, undefined, "Selesai"],
    ["Selesai", false, undefined, "Selesai"],
    ["Void", true, undefined, "Void"],
    ["Void", false, undefined, "Void"],
  ]) assert.equal(tahapTampilanLog(status, bisaDikemas, isian), tahap, [status, bisaDikemas, isian].join(" / "));
});
