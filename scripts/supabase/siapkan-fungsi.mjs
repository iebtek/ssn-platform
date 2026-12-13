import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const repo = fileURLToPath(new URL("../../", import.meta.url));
const fungsi = process.argv[2] ?? join(repo, "supabase/functions");
const modul = {
  "nota-baca": ["nota.ts"],
  "dokumen-sinkron": ["hrd/blok-docs.ts", "hrd/komunikasi.ts"],
};

// Runtime hanya me-mount direktori fungsi. Ambil salinan dari sumber domain saat menyiapkan fungsi.
for (const [nama, berkas] of Object.entries(modul)) {
  for (const sumber of berkas) {
    copyFileSync(join(repo, "packages/domain/src", sumber), join(fungsi, nama, sumber.split("/").at(-1)));
  }
}

// Perhitungan periode memakai modul P53 yang sama dengan paket domain.
const periode = join(fungsi, "periode-gaji");
for (const sumber of ["logistik.ts", "karyawan-resign.ts", ...["kontrak-gaji", "rumus-gaji", "rekap-gaji", "periode-gaji",
  "rekap-absen", "pengajuan", "jam-absen", "tarif-gaji", "payslip"].map(nama => "hrd/" + nama + ".ts")]) {
  const tujuan = join(periode, "domain", sumber);
  mkdirSync(dirname(tujuan), { recursive: true });
  copyFileSync(join(repo, "packages/domain/src", sumber), tujuan);
}
