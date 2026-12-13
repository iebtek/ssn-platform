import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bekukanRekapGaji, siapkanRekapGaji, tampilkanRekap } from "../../packages/domain/src/hrd/rekap-gaji.ts";

const data = JSON.parse(readFileSync(0, "utf8"));
const contoh = (id) => /^P87-0[12]$/.test(id);

function hitung({ bulan, sumber, overlay }) {
  const snapshot = siapkanRekapGaji(bulan, sumber, overlay);
  const rekap = tampilkanRekap(snapshot, overlay, null, null);
  assert.ok(!rekap.orang.some(({ id }) => contoh(id)));
  assert.ok(!rekap.tidakTampil.some(contoh));
  assert.ok(!rekap.bayar.some(({ karyawan_id }) => contoh(karyawan_id)));
  return { resmi: bekukanRekapGaji(snapshot, overlay.tf1Beku), rekap };
}

const hasil = {};
for (const awal of data.filter((d) => d.fase === "awal")) {
  const isi = data.find((d) => d.bulan === awal.bulan && d.fase === "isi");
  const putus = data.find((d) => d.bulan === awal.bulan && d.fase === "putus");
  const pembanding = hitung(awal);
  const setelahIsi = hitung(isi);
  const hasilPutus = hitung(putus);
  if (awal.bulan === awal.target) {
    assert.equal(isi.sumber.orang.filter(({ id }) => contoh(id)).length, 2);
    assert.equal(putus.sumber.orang.filter(({ id }) => contoh(id)).length, 2);
    assert.ok(pembanding.rekap.orang.some(({ id, hasil: nilai }) => id === "UJI-A-P87" && nilai?.komponen.hadir === 1));
    assert.ok(pembanding.rekap.tidakTampil.includes("UJI-B-P87"));
    assert.equal(setelahIsi.rekap.temuan.izinMenunggu - pembanding.rekap.temuan.izinMenunggu, 2);
    assert.notEqual(isi.tanda, awal.tanda);
    setelahIsi.rekap.temuan.izinMenunggu -= 2;
    hasil.awal = pembanding.resmi;
    hasil.putus = hasilPutus.resmi;
  } else {
    assert.deepEqual(isi, { ...awal, fase: "isi" });
    assert.deepEqual(putus, { ...awal, fase: "putus" });
  }
  assert.deepEqual(setelahIsi.rekap, pembanding.rekap);
  assert.deepEqual(hasilPutus.rekap, pembanding.rekap);
}
assert.ok(hasil.awal && hasil.putus);
process.stdout.write(JSON.stringify(hasil));
