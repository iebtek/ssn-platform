import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";
import { gambarP89 } from "./p89-bukti";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

test("tahapan dan angka ringkas memberi ruang untuk Temuan", async ({ page }) => {
  const lebar = page.viewportSize()!.width;
  await page.setViewportSize({ width: lebar, height: lebar === 360 ? 800 : 720 });
  await page.clock.setFixedTime(new Date("2026-12-14T04:00:00Z"));
  await page.route("**/functions/v1/periode-gaji", (route) => route.fulfill({ json: {
    bulan: "2026-12-01", ditutup: null, tanda: null, orang: [], tidakTampil: [], bayar: [],
    temuan: { perluDicek: 0, absenKosong: 1, fotoBelum: 1, izinMenunggu: 0, bandingMenunggu: 0 },
    tf1Beku: {}, slip: {}, seblak: null,
  } }));
  await page.goto("/head-office/periode-gaji/?bulan=2026-12");
  const tabel = page.getByRole("table", { name: "Temuan periode" });
  await expect(tabel.getByRole("row")).toHaveCount(8);
  const barisPenuh = await tabel.locator("tbody tr").evaluateAll((rows) => rows.filter((row) => {
    const kotak = row.getBoundingClientRect();
    const gulir = row.closest('[role="region"][tabindex]')?.getBoundingClientRect();
    return kotak.top >= Math.max(0, gulir?.top ?? 0) && kotak.bottom <= Math.min(innerHeight, gulir?.bottom ?? innerHeight);
  }).length);
  console.log("P89 Temuan · " + lebar + " px · " + barisPenuh + " baris penuh");
  expect(barisPenuh).toBeGreaterThanOrEqual(lebar === 360 ? 3 : 4);
  await expect(page.getByRole("heading", { name: "Periode gaji", exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Ringkasan periode" })).toContainText("Rp0");
  const langkah = page.getByRole("region", { name: "Langkah aktif" });
  await expect(langkah.getByRole("link", { name: "Buka Rekap gaji" })).toBeVisible();
  await gambarP89(page, "periode-gaji");
  if (lebar === 360) {
    const tampilkan = page.getByRole("button", { name: "4 tahap" });
    await expect(tampilkan).toHaveAttribute("aria-expanded", "false");
    await tampilkan.click();
    await expect(tampilkan).toHaveAttribute("aria-expanded", "true");
    await expect(langkah.getByText("TF 1", { exact: true })).toBeVisible();
  }
  if (lebar === 360) {
    for (const nama of ["Absen perlu dicek", "Pembayaran menunggu", "Karyawan tanpa absen"]) {
      const label = tabel.getByText(nama, { exact: true });
      await label.scrollIntoViewIfNeeded();
      await expect(label).toBeInViewport({ ratio: 0.99 });
      expect(await label.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    }
  }
  expect(await page.getByRole("main").evaluate((main) => main.scrollWidth - main.clientWidth)).toBeLessThanOrEqual(1);
});
