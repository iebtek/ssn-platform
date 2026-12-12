import { existsSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ujiMundurGaji } from "../../packages/domain/src/hrd/uji-mundur-gaji.ts";
import { periodeUjiGajiFiktif } from "../../packages/domain/test/p53-fixture.mjs";

const akarSkrip = realpathSync(fileURLToPath(new URL("../../", import.meta.url)));

class RincianDalamRepo extends Error {}

function dalamRepo(folder) {
  for (let direktori = folder; ; direktori = dirname(direktori)) {
    if (direktori === akarSkrip || existsSync(join(direktori, ".git"))) return true;
    if (direktori === dirname(direktori)) return false;
  }
}

function tujuanRincian(path) {
  const target = resolve(path);
  const induk = dirname(target);
  const indukFisik = realpathSync(induk);
  if (dalamRepo(induk) || dalamRepo(indukFisik)) throw new RincianDalamRepo();
  return join(indukFisik, basename(target));
}

const [mode, masukanPath, opsiRincian, rincianPath, ...sisa] = process.argv.slice(2);
const contoh = mode === "--contoh" || mode === "--contoh-beda";
const dariBerkas = mode === "--berkas" && masukanPath && (
  opsiRincian === undefined || (opsiRincian === "--rincian" && rincianPath && sisa.length === 0)
);

if ((contoh && masukanPath) || (!contoh && !dariBerkas)) {
  console.error("Gunakan --contoh, --contoh-beda, atau --berkas masukan.json [--rincian hasil-baru.json].");
  process.exitCode = 2;
} else {
  try {
    const tujuan = rincianPath ? tujuanRincian(rincianPath) : null;
    const data = contoh ? periodeUjiGajiFiktif() : JSON.parse(readFileSync(masukanPath, "utf8"));
    if (mode === "--contoh-beda") data[0].acuan[0].komponen.tf2++;

    const hasil = ujiMundurGaji(data);
    if (tujuan) writeFileSync(tujuan, JSON.stringify(hasil, null, 2) + "\n", { flag: "wx", mode: 0o600 });
    for (const bulan of hasil.periode) {
      const status = bulan.selisih.length === 0 ? "Rp0 selisih" : `${bulan.selisih.length} temuan`;
      console.log(`${bulan.bulan} | Sheet ${bulan.barisSheet} | dihitung ${bulan.barisHitung} | ${status}`);
      if (contoh) for (const temuan of bulan.selisih) console.log(JSON.stringify(temuan));
    }
    process.exitCode = hasil.lulus ? 0 : 1;
  } catch (error) {
    console.error(error instanceof RincianDalamRepo
      ? "Simpan berkas --rincian di luar repo Git."
      : "Batch gagal dibaca, divalidasi, atau disimpan. Periksa format masukan, tarif efektif, dan lokasi berkas rincian.");
    process.exitCode = 2;
  }
}
