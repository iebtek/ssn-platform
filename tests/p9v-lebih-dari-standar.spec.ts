import { cariDaftarLog, tungguDaftarLog } from "./siap-daftar-log";
import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";
import { fixtureProduksi, hariProduksi } from "./fixture-produksi-db";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("inventory")) });

const logProduksi = "/central-kitchen/log-produksi/";
const lebih = "Lebih dari standar";

function ringkasan(page: Page, judul: string) {
  return page.locator("[data-ringkasan] [data-slot=card]")
    .filter({ has: page.getByRole("heading", { name: judul, exact: true }) });
}
function nilai(kartu: Locator, label: string) {
  return kartu.locator("dt").filter({ hasText: new RegExp("^" + label + "$") }).locator("xpath=following-sibling::dd[1]");
}
async function tangkap(page: Page, info: TestInfo, kartu: Locator, nama: string) {
  if (!process.env.P9V_GAMBAR || !info.project.name.startsWith("chromium")) return;
  await kartu.evaluate((el) => el.scrollIntoView({ block: "nearest" }));
  await page.screenshot({
    path: "docs/modul/produksi-ck/qa-screenshot/p9v/" + page.viewportSize()!.width + "-" + nama + ".png",
    animations: "disabled",
  });
}

test("Hasil vs Standar menampilkan kelebihan bertanda dan tetap menghitung kekurangan", async ({ page }, info) => {
  await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
  const uji = await fixtureProduksi(25000, "Bumbu Kencur");
  await page.goto(logProduksi);
  await tungguDaftarLog(page);
  await page.getByRole("button", { name: "Di luar rencana", exact: true }).click();
  await page.getByRole("combobox", { name: "Produk", exact: true }).click();
  await page.getByRole("option", { name: uji.nama, exact: true }).click();
  const hasil = page.getByRole("textbox", { name: "Hasil Real", exact: true });
  const kartu = ringkasan(page, "Ringkasan masak");
  await hasil.fill("25875");
  await expect(nilai(kartu, "Selisih hasil real dari standar")).toHaveText("+875 g");
  await expect(nilai(kartu, "Total tidak terpakai")).toHaveText("0 g (0%)");
  await expect(kartu.getByText("Dalam toleransi 5%", { exact: true })).toBeVisible();
  await expect(kartu.getByText(/^Di atas toleransi/)).toHaveCount(0);
  await tangkap(page, info, kartu, "hasil-vs-standar");

  await hasil.fill("24500");
  await expect(nilai(kartu, "Selisih hasil real dari standar")).toHaveText("−500 g (2%)");
  await expect(nilai(kartu, lebih)).toHaveCount(0);
});

test("Waste dan cetakan memisahkan kelebihan pada Log selesai", async ({ page }, info) => {
  await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
  const uji = await fixtureProduksi(25000, "Bumbu Kencur");
  const selesai = await uji.rpc<{ id: string }>("ck_simpan_log_masak", {
    produk_id: uji.subId, tanggal: hariProduksi, batch: 1, hasil_real: 25875,
  });
  await uji.rpc("ck_selesaikan_log", { id: selesai.id });
  const lain = await fixtureProduksi(400, "Wonton");
  const batal = await lain.rpc<{ id: string }>("ck_simpan_log_masak", {
    produk_id: lain.subId, tanggal: hariProduksi, batch: 1, hasil_real: 380,
  });
  await lain.rpc("ck_void_log", { id: batal.id, alasan_void: "Dibatalkan sebagai data uji" });
  await page.goto(logProduksi + "?id=" + selesai.id);
  const kartu = ringkasan(page, "Waste");
  await expect(kartu.locator("p")).toHaveText(lebih + " +875 g");
  await expect(kartu.locator("dl")).not.toContainText("+875");
  await expect(nilai(kartu, "Kurang dari standar")).toHaveText("0 g");
  await expect(nilai(kartu, "Total waste")).toHaveText("0 g · 0%");
  await expect(kartu.getByText("Dalam toleransi 5%", { exact: true })).toBeVisible();
  await expect(kartu.getByText(/^Di atas toleransi/)).toHaveCount(0);
  await tangkap(page, info, kartu, "waste");

  await page.emulateMedia({ media: "print" });
  const cetak = page.getByRole("table", { name: "Waste", exact: true });
  await expect(cetak.getByRole("row").filter({ hasText: lebih })).toContainText("+875 g");
  await expect(cetak.getByRole("row").filter({ hasText: "Total waste" })).toContainText("0 g · 0%");
  await page.emulateMedia({ media: null });

  await page.getByRole("link", { name: "Kembali ke Log Produksi" }).click();
  await cariDaftarLog(page, lain.namaSub);
  await page.getByRole("button", { name: "Filter Status", exact: true }).click();
  await page.getByRole("dialog", { name: "Status" }).getByRole("option", { name: "Void", exact: true }).click();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Lihat " + lain.namaSub, exact: true }).click();
  await expect(nilai(kartu, "Kurang dari standar")).toHaveText("20 g");
  await expect(nilai(kartu, "Total waste")).toHaveText("20 g · 5%");
  await expect(kartu.getByText(lebih, { exact: false })).toHaveCount(0);
});
