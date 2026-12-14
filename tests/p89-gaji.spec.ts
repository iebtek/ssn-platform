import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";
import { gambarP89 } from "./p89-bukti";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

test("tahapan dan angka ringkas memberi ruang untuk Temuan", async ({ page, hasTouch }) => {
  const lebar = page.viewportSize()!.width;
  await page.setViewportSize({ width: lebar, height: lebar === 360 ? 800 : 720 });
  await page.clock.setFixedTime(new Date("2026-12-14T04:00:00Z"));
  await page.route("**/functions/v1/periode-gaji", (route) => route.fulfill({ json: {
    bulan: "2026-12-01", ditutup: null, tanda: null, orang: [], tidakTampil: [], bayar: [],
    temuan: { perluDicek: 0, absenKosong: 1, fotoBelum: 1, izinMenunggu: 0, bandingMenunggu: 1234567 },
    tf1Beku: {}, slip: {}, seblak: null,
  } }));
  await page.goto("/head-office/periode-gaji/?bulan=2026-12");
  const tabel = page.getByRole("table", { name: "Temuan periode" });
  await expect(tabel.getByRole("row")).toHaveCount(8);
  const main = page.getByRole("main");
  async function periksaLebarMain(tahap: string) {
    await expect.poll(() => main.evaluate((el) => el.scrollWidth - el.clientWidth), tahap).toBeLessThanOrEqual(1);
  }
  await periksaLebarMain("Periode gaji saat dibuka");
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
    const region = page.getByRole("region", { name: "Temuan periode", exact: true });
    const ukur = () => tabel.evaluate((el) => {
      const ukurBaris = (baris: HTMLTableRowElement) => {
        const [nama, status, aksi] = [...baris.cells];
        const label = status.firstElementChild ?? status;
        const area = document.createRange();
        area.selectNodeContents(label);
        const teks = area.getBoundingClientRect();
        const kiri = teks.left - nama.getBoundingClientRect().right;
        const kanan = aksi.getBoundingClientRect().left - teks.right;
        return { kiri, kanan, teks: status.textContent };
      };
      return [...(el as HTMLTableElement).rows].map(ukurBaris);
    });
    for (const kolom of ["Temuan", "Aksi"]) {
      await expect(tabel.getByRole("columnheader", { name: kolom, exact: true })).toHaveCSS("position", "sticky");
    }
    const awal = await ukur();
    for (const hasil of awal) {
      expect(hasil.kiri, hasil.teks).toBeGreaterThanOrEqual(-1);
      expect(hasil.kanan, hasil.teks).toBeGreaterThanOrEqual(-1);
    }
    const baca = tabel.getByRole("button", { name: "Pembayaran menunggu", exact: true });
    const uraian = tabel.getByRole("button", { name: "Jam masuk atau pulang kosong tanpa banding aktif", exact: false });
    for (const isi of [baca, uraian]) {
      const ukuran = await isi.evaluate((el) => ({
        potong: el.scrollWidth - el.clientWidth,
        satuBaris: getComputedStyle(el).whiteSpace,
      }));
      expect(ukuran.potong).toBeGreaterThan(0);
      expect(ukuran.satuBaris).toBe("nowrap");
      if (hasTouch) await isi.tap();
      else await isi.click();
      await expect(page.getByRole("tooltip")).toHaveText((await isi.textContent())!);
      await page.keyboard.press("Escape");
    }
    await region.evaluate((el) => { el.scrollLeft = el.scrollWidth; el.scrollTop = el.scrollHeight; });
    await expect.poll(() => region.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    const akhir = await ukur();
    for (const hasil of akhir) {
      expect(hasil.kiri, hasil.teks).toBeGreaterThanOrEqual(-1);
      expect(hasil.kanan, hasil.teks).toBeGreaterThanOrEqual(-1);
    }
    await expect(region.getByText("1.234.567 pengajuan", { exact: true })).toBeInViewport({ ratio: 0.99 });
    await expect(tabel.getByText("Karyawan tanpa absen", { exact: true })).toBeInViewport({ ratio: 0.99 });
    await gambarP89(page, "periode-gaji-setelah-gulir");
    console.log("P89 Temuan HP · jarak teks", JSON.stringify({ awal, akhir }));
    await expect(page).toHaveURL(/periode-gaji\/\?bulan=2026-12/);
    await periksaLebarMain("Periode gaji sesudah gulir, sebelum membuka Banding");
    const aksi = tabel.getByRole("link", { name: "Buka sumber Banding menunggu", exact: true });
    if (hasTouch) await aksi.tap();
    else await aksi.click();
    await expect(page).toHaveURL(/verifikasi-pengajuan\/\?jenis=banding&status=menunggu&bulan=2026-12/);
  }
  await periksaLebarMain("setelah skenario selesai");
});
