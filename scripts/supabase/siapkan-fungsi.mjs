import { copyFileSync } from "node:fs";
import { join } from "node:path";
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
