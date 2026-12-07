import { expect, test } from "vitest";
import { pratinjauResign } from "./karyawan-resign";

test.each([
  ["2026-02-06", 0],
  ["2026-02-07", 50],
  ["2026-02-28", 50],
  ["2026-03-01", 75],
] as const)("resign mendadak sejak 31 Januari sampai %s membayar %s persen", (keluar, persen) => {
  expect(pratinjauResign("mendadak", "2026-01-31", keluar).persen).toBe(persen);
});

test("mendadak memerlukan tanggal valid, sementara jenis lain memakai aturan tetap", () => {
  expect(pratinjauResign("mendadak", null, "2026-12-08").persen).toBeNull();
  expect(pratinjauResign("mendadak", "2026-12-08", "2026-12-07").hari).toBeNull();
  expect(pratinjauResign("mendadak", "2026-12-08").persen).toBeNull();
  expect(pratinjauResign("dikeluarkan").persen).toBe(50);
  expect(pratinjauResign("dikeluarkan").transfer1Normal).toBe(false);
  expect(pratinjauResign("baik-baik").persen).toBe(100);
  expect(pratinjauResign("baik-baik").tunjanganNormal).toBe(true);
});
