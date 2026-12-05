import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { GalatJudulMasterKaryawan, parseImporKaryawan } from "../../packages/domain/src/karyawan-impor.ts";
import { labelValidasi, validasiDataKaryawan } from "../../packages/domain/src/karyawan-validasi.ts";

const { readFile, utils } = createRequire(new URL("../../apps/web/package.json", import.meta.url))("xlsx");

export function siapkanImpor(masukan, ganti = false) {
  const lembar = readFile(masukan).Sheets.Master_Karyawan;
  if (!lembar?.["!ref"]) throw new Error("Tab Master_Karyawan tidak ditemukan atau kosong.");
  const rentang = utils.decode_range(lembar["!ref"]);
  rentang.s = { r: 0, c: 0 };
  // Gunakan teks tampilan Excel agar format nol di depan ikut terbaca.
  const csv = utils.sheet_to_csv(lembar, { range: rentang, blankrows: true });
  const { data, temuan, undangan, ringkasanWilayah } = parseImporKaryawan(csv, (baris, kolom) => {
    const sel = lembar[utils.encode_cell({ r: baris - 1, c: kolom })];
    return sel?.l?.Target ?? /^HYPERLINK\(\s*"([^"]+)"/i.exec(sel?.f ?? "")?.[1];
  });
  const perOutlet = {};
  const tidakLolos = Object.fromEntries(Object.keys(labelValidasi).map((k) => [k, 0]));
  const jumlahNik = new Map();
  for (const baris of data) {
    perOutlet[baris.outlet_id || "tidak_dikenali"] = (perOutlet[baris.outlet_id || "tidak_dikenali"] ?? 0) + 1;
    for (const k of Object.keys(validasiDataKaryawan(baris, undefined, false))) tidakLolos[k]++;
    if (/^\d{16}$/.test(baris.nik ?? "")) jumlahNik.set(baris.nik, (jumlahNik.get(baris.nik) ?? 0) + 1);
  }
  const nikGanda = [...jumlahNik.values()].filter((n) => n > 1).reduce((total, n) => total + n, 0);
  const fatal = temuan.filter((t) => t.fatal).length;
  const ringkasan = { baris: data.length, perOutlet, tidakLolos, nikGanda, undangan, fatal, ...ringkasanWilayah };
  const muatan = Buffer.from(JSON.stringify(data), "utf8").toString("base64");
  const sql = fatal ? null : "begin;\nselect hrd.impor_master_dengan_tautan(convert_from(decode('" + muatan +
    "','base64'),'UTF8')::jsonb," + String(ganti) + ");\ncommit;\n";
  return { ringkasan, sql };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [masukan, keluaran, opsi, ...lain] = process.argv.slice(2);
  if (!masukan?.toLowerCase().endsWith(".xlsx") || !keluaran?.endsWith(".impor-karyawan.sql") ||
      (opsi && opsi !== "--ganti") || lain.length) {
    console.error("Gunakan: node scripts/hrd/impor-karyawan.mjs <master.xlsx> <hasil.impor-karyawan.sql> [--ganti]");
    process.exitCode = 1;
  } else {
    try {
      const { ringkasan, sql } = siapkanImpor(masukan, opsi === "--ganti");
      process.stdout.write(JSON.stringify(ringkasan, null, 2) + "\n");
      if (!sql) throw new Error("Pemetaan gagal.");
      writeFileSync(keluaran, sql, { mode: 0o600, flag: "wx" });
    } catch (galat) {
      console.error(galat instanceof GalatJudulMasterKaryawan ? galat.message
        : "Impor belum disiapkan. Periksa format workbook, jumlah temuan dan tujuan keluaran.");
      process.exitCode = 1;
    }
  }
}
