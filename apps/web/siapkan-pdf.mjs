import { cpSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const { version } = require("pdfjs-dist/package.json");
const paket = pathToFileURL(require.resolve("pdfjs-dist/package.json"));
const tujuan = new URL("./public/aset-pdf/" + version + "/", import.meta.url);
mkdirSync(tujuan, { recursive: true });

// Salin modul browser apa adanya agar worker berjalan pada hasil ekspor statis.
for (const jalur of [
  "legacy/build/pdf.min.mjs", "legacy/build/pdf.worker.min.mjs",
  "cmaps", "standard_fonts", "wasm", "iccs", "LICENSE",
]) {
  cpSync(new URL(jalur, paket), new URL(jalur.split("/").at(-1), tujuan), { recursive: true });
}
