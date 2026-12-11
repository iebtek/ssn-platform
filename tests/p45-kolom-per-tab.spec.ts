import { expect, test } from "@playwright/test";
import { siapkanKolomTab } from "../apps/web/app/central-kitchen/_bersama/kolom-per-tab";

test("P45 · tab baru memakai kolom tersembunyi bawaan dan tab lama menyimpan pilihan", () => {
  const awal = ["Catatan"];
  const pertama = siapkanKolomTab(new Map(), "rutin", awal);
  expect(pertama.get("rutin")).toEqual(awal);
  const pilihan = new Map(pertama).set("rutin", []);
  const kedua = siapkanKolomTab(pilihan, "pengecualian", awal);
  expect(kedua.get("pengecualian")).toEqual(awal);
  expect(siapkanKolomTab(kedua, "rutin", ["Jenis"])).toBe(kedua);
  expect(kedua.get("rutin")).toEqual([]);
});
