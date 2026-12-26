import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

const baca = (jalur: string) => readFileSync(jalur, "utf8");

test("P169-B menjaga fokus foto dan tombol hapus selama proses", () => {
  const formulir = baca("apps/web/app/head-office/data-karyawan/form-pengajuan.tsx");
  expect(formulir).toContain('input:not([type="hidden"]):not([type="file"])');
  expect(formulir).toContain('aria-label={"Pilih foto " + bidang[kunci]}');
  expect(formulir).toContain('{...akses}');
  expect(formulir).toContain('disabled={sibuk} onClick={() => inputFoto.current[jenisFoto]?.click()}');
  expect(baca("apps/web/app/central-kitchen/bahan-baku/impor.tsx")).toContain("disabled={disabled} aria-label={\"Hapus \" + label}");
  expect(baca("apps/web/app/central-kitchen/acuan-produksi/impor.tsx")).toContain("disabled={sibuk} aria-label=\"Hapus berkas\"");
  expect(baca("apps/web/app/head-office/broadcast/page.tsx")).toContain("disabled={sibuk} aria-label=\"Hapus berkas\"");
});
