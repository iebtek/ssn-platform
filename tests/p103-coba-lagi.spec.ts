import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("finance")) });

test("P103 · Coba lagi semua hanya muncul untuk pembayaran Gagal yang aktif", async ({ page }) => {
  const lebar = page.viewportSize()!.width;
  await page.setViewportSize({ width: lebar, height: 720 });
  await page.clock.setFixedTime(new Date("2026-12-16T05:00:00Z"));
  const contoh = { tanggal: "2026-12-16", supplier: "Supplier Uji", faktur: ["FP-P103-1"],
    metode: "tunai", akun: "Kasir Uji", total: 42000, bukti: "bukti-uji.pdf" };
  let adaGagal = false;
  await page.route("**/rpc/fin_laporan_pembayaran", (route) => route.fulfill({ json: [
    { ...contoh, id: "1", nomor: "BYR-UJI-1", status_wallet: "belum_tercatat" },
    { ...contoh, id: "2", nomor: "BYR-UJI-2", status_wallet: "menghapus", batal_pada: "2026-12-16" },
    { ...contoh, id: "3", nomor: "BYR-UJI-3", status_wallet: "gagal", batal_pada: "2026-12-16" },
    { ...contoh, id: "4", nomor: "BYR-UJI-4", status_wallet: "tercatat" },
    ...(adaGagal ? [{ ...contoh, id: "5", nomor: "BYR-UJI-5", status_wallet: "gagal" }] : []),
  ] }));
  const alamat = "/head-office/laporan-pembayaran/";
  const judul = page.getByRole("heading", { name: "Pembayaran Supplier" });
  const tabel = page.getByRole("table", { name: "Laporan Pembayaran" });
  const ulang = page.getByRole("button", { name: "Coba lagi semua yang gagal", exact: true });
  await page.goto(alamat);
  await expect(tabel.getByText("Menunggu Wallet", { exact: true })).toBeVisible();
  await expect(ulang).toHaveCount(0);
  adaGagal = true;
  await page.reload();
  await expect(ulang).toBeEnabled();
  const kotakJudul = (await judul.boundingBox())!;
  const kotakUlang = (await ulang.boundingBox())!;
  if (lebar === 360) {
    expect(kotakUlang.y).toBeGreaterThanOrEqual(kotakJudul.y + kotakJudul.height);
    expect(kotakUlang.x + kotakUlang.width).toBeLessThanOrEqual(lebar);
  } else {
    expect(kotakUlang.x).toBeGreaterThan(kotakJudul.x + kotakJudul.width / 2);
    expect(kotakUlang.y).toBeLessThan(kotakJudul.y + kotakJudul.height);
  }
  await ulang.click();
  await expect(page.getByRole("dialog")).toBeVisible();
});
