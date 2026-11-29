import { readFileSync } from "node:fs";
import * as domain from "./penjualan.ts";

export function kasusP9a3(tes, periksa) {
  for (const nama of ["penjualan", "produksi-rencana"]) {
    const data = JSON.parse(readFileSync(new URL("../fixtures/" + nama + ".json", import.meta.url), "utf8"));
    for (const { source, name, fn, args, expected } of data)
      tes(source + " — " + name, () => periksa(domain[fn](...args), expected));
  }
}
