import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Fraction } from "#domain/decimal";
import * as acuan from "./acuan.ts";

const kasus = JSON.parse(readFileSync(new URL("../../fixtures/produksi-acuan.json", import.meta.url), "utf8"));

export function ujiAcuan(test) {
  for (const { name, source, fn, args, expected, error } of kasus) {
    test(source + " — " + name, () => {
      const jalankan = () => acuan[fn](...args);
      if (error) assert.throws(jalankan, { message: error });
      else {
        const hasil = JSON.stringify(jalankan() ?? null, (_, nilai) =>
          nilai instanceof Fraction ? nilai.decimal() : nilai);
        assert.deepEqual(JSON.parse(hasil), expected);
      }
    });
  }
}
