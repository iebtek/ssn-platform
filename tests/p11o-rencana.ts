import { expect, type Page, type TestInfo } from "@playwright/test";
import type { fixtureSatuHari } from "./p11l-fixture";
import { klikAksiBilah } from "./bilah-aksi";

const bulanKalender = new Intl.DateTimeFormat("id-ID", { month: "long", timeZone: "UTC" });

export async function simpanRencanaSebagaiOperator(page: Page, f: Awaited<ReturnType<typeof fixtureSatuHari>>, info: TestInfo) {
  // Satu slot tanggal per pekerja, di luar tanggal yang dipilih otomatis oleh tes Rencana harian.
  const daftar = await f.rpc<{ tanggal: string }[]>("ck_rencana", {});
  const hari = new Date(f.hari + "T00:00:00Z");
  hari.setUTCDate(hari.getUTCDate() + 14 + info.parallelIndex);
  const iso = () => hari.toISOString().slice(0, 10);
  while (daftar.some((r) => r.tanggal === iso())) hari.setUTCDate(hari.getUTCDate() + info.config.workers);

  await page.goto("/central-kitchen/rencana-produksi/");
  await page.getByRole("button", { name: "Buat Rencana", exact: true }).click();
  await page.getByLabel("Tanggal Produksi", { exact: true }).click();
  const kalender = page.getByRole("dialog", { name: "Pilih tanggal", exact: true });
  const region = kalender.getByRole("region");
  const [bulan, tahun] = (await region.getAttribute("aria-label"))!.split(" ");
  const indeks = Array.from({ length: 12 }, (_, i) => bulanKalender.format(new Date(Date.UTC(2026, i, 1)))).indexOf(bulan);
  const selisih = (hari.getUTCFullYear() - Number(tahun)) * 12 + hari.getUTCMonth() - indeks;
  const panah = kalender.getByRole("button", { name: selisih < 0 ? "Bulan sebelumnya" : "Bulan berikutnya" });
  for (let i = 0; i < Math.abs(selisih); i++) await panah.click();
  await kalender.getByRole("button", {
    name: hari.getUTCDate() + " " + bulanKalender.format(hari) + " " + hari.getUTCFullYear(), exact: true,
  }).click();
  await expect(kalender).toBeHidden();

  await page.getByRole("button", { name: "Atur Produk", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Atur Produk" });
  await dialog.getByRole("searchbox", { name: "Cari produk" }).fill(f.nama);
  await dialog.getByRole("checkbox", { name: f.nama, exact: true }).check();
  await dialog.getByRole("button", { name: "Terapkan (1)", exact: true }).click();
  await page.getByRole("textbox", { name: "PIC " + f.nama, exact: true }).fill("Tim uji");
  for (const [label, jumlah] of [[f.label[0], "4"], [f.label[1], "3"]]) {
    await page.getByRole("textbox", { name: "Jumlah " + label + " " + f.nama, exact: true }).fill(jumlah);
  }
  await page.getByRole("button", { name: "Simpan", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Rencana produksi tersimpan." })).toBeVisible();
  const [rencana] = await f.rpc<{ status: string; baris: { produk_id: string; batch: number; packing: { jumlah: number }[] }[] }[]>("ck_rencana", { tanggal: iso() });
  expect(rencana).toMatchObject({ status: "Aktif", baris: [{ produk_id: f.acuan.produk_id, batch: 1 }] });
  expect(rencana.baris[0].packing.map((p) => p.jumlah).sort((a, b) => a - b)).toEqual([3, 4]);

  await klikAksiBilah(page, "Void");
  const konfirmasi = page.getByRole("alertdialog", { name: "Void Rencana?" });
  await konfirmasi.getByRole("textbox", { name: "Alasan Void" }).fill("Uji pembatalan Rencana");
  await konfirmasi.getByRole("button", { name: "Void Rencana", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Rencana produksi di-Void." })).toBeVisible();
}
