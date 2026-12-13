import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bekukanRekapGaji, siapkanRekapGaji, tampilkanRekap } from "../../packages/domain/src/hrd/rekap-gaji.ts";

const fase = JSON.parse(readFileSync(0, "utf8"));
const rekap = (data) => data.map(({ bulan, sumber, overlay }) => {
  const snapshot = siapkanRekapGaji(bulan, sumber, overlay);
  return { beku: bekukanRekapGaji(snapshot, overlay.tf1Beku), hasil: tampilkanRekap(snapshot, overlay, null, null) };
});
const awal = rekap(fase[0]);
assert.ok(awal[1].hasil.orang.some(({ id, hasil }) => id === "UJI-A-P90" && hasil?.komponen.hadir === 1));
for (const berikut of fase.slice(1)) {
  assert.deepEqual(rekap(berikut), awal);
}
