import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Fraction } from "#domain/decimal";
import * as domain from "#domain/produksi/log";

const cases = JSON.parse(readFileSync(new URL("../../fixtures/produksi-log.json", import.meta.url), "utf8"));

export function registerLogFixtures(test) {
  for (const { name, source, fn, args, expected, error } of cases) {
    test(source + " — " + name, () => {
      // Koreksi dan Void menerima mutasi yang sudah dihitung, agar nilai modal lama tetap utuh.
      const nilai = fn === "koreksiMutasiLog" || fn === "voidMutasiLog" ? args.map(domain.hitungMutasiLog) : args;
      const run = () => domain[fn](...nilai);
      if (error) assert.throws(run, { name: "RangeError", message: error });
      else {
        const hasil = JSON.stringify(run(), (_, v) => v instanceof Fraction
          ? v.denominator === 1n ? String(v.numerator) : v.numerator + "/" + v.denominator
          : v);
        assert.deepEqual(JSON.parse(hasil), expected);
      }
    });
  }
}
