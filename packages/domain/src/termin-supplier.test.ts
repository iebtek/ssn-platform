import { expect, test } from "vitest";
import { hariTerhadapJatuhTempo, labelTermin, ringkasJatuhTempo } from "./termin-supplier";

test("Termin tunai dan ringkasan jatuh tempo hingga besok", () => {
  expect(labelTermin(0)).toBe("Tunai");
  expect(labelTermin(3)).toBe("3 hari");
  expect(hariTerhadapJatuhTempo("2027-01-01", "2026-12-31")).toBe(1);
  expect(ringkasJatuhTempo([
    { jatuhTempo: "2026-12-30", total: 200 },
    { jatuhTempo: "2026-12-31", total: 300 },
    { jatuhTempo: "2027-01-01", total: 400 },
    { jatuhTempo: "2027-01-02", total: 500 },
    { jatuhTempo: null, total: 600 },
  ], "2026-12-31")).toEqual({ jumlah: [1, 1, 1], total: 900 });
});
