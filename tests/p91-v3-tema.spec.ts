import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";
import { buktiVisualP91 } from "./p91-bukti-visual";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

test("status dan ikon Maintenance dihitung dari tema terang serta gelap", async ({ page }, info) => {
  const status = [
    { teks: "Perlu validasi", ikon: "clock" },
    { teks: "Perlu verifikasi", ikon: "clipboard-check" },
    { teks: "Terverifikasi", ikon: "circle-check" },
    { teks: "Belum sesuai", ikon: "triangle-alert" },
  ];
  const waktu = "2026-12-14T04:00:00Z";
  await page.route("**/rpc/hrd_daftar_maintenance", (rute) => rute.fulfill({ json: {
    sekarang: waktu, outlet: "01", bulan: [],
    aturan: { tarif: {}, maks_pokok: 0, pembulatan: 1000 },
    laporan: status.map(({ teks }, i) => ({ id: "p91-status-" + i, nomor: "KR-UJI-" + i, aset: "Peralatan uji " + i,
      outlet_id: "01", outlet: "Outlet uji", lokasi: "Outlet", dibuat: waktu, status: teks,
      tingkat: i ? "Ringan" : null, pelaksana: i ? "Sendiri" : null, nominal: i ? 25000 : null, jatuh_tempo: i ? waktu : null, revisi: 0 })),
  } }));
  await page.goto("/head-office/maintenance/");
  const tabel = page.getByRole("table", { name: "Maintenance", exact: true });
  await page.addStyleTag({ content: "*, *::before, *::after { transition: none !important; }" });
  const warnaTema = [];
  for (const gelap of [false, true]) {
    await page.evaluate((aktif) => document.documentElement.classList.toggle("dark", aktif), gelap);
    const warna = await Promise.all(status.map(async ({ teks, ikon }, i) => {
      const lencana = tabel.getByRole("row", { name: new RegExp("KR-UJI-" + i) }).getByText(teks, { exact: true });
      await expect(lencana.locator("svg.lucide-" + ikon)).toHaveCount(1);
      return lencana.evaluate((el) => {
        const { color, backgroundColor } = getComputedStyle(el);
        return color + "|" + backgroundColor;
      });
    }));
    expect(new Set(warna).size).toBe(4);
    warnaTema.push(warna);
  }
  for (const [indeks, warna] of warnaTema[0].entries()) expect(warnaTema[1][indeks]).not.toBe(warna);
  await buktiVisualP91(page, info, "status-maintenance");
});

test("Kelola kategori tetap memakai ikon Settings2 dan warna komponen outline", async ({ page }, info) => {
  await page.goto("/head-office/dokumen/");
  const kelola = page.getByRole("link", { name: "Kelola kategori", exact: true });
  await expect(kelola).toHaveAttribute("data-variant", "outline");
  await expect(kelola.locator("svg.lucide-settings-2")).toHaveCount(1);
  await page.addStyleTag({ content: "*, *::before, *::after { transition: none !important; }" });
  const warnaTema = [];
  for (const gelap of [false, true]) {
    await page.evaluate((aktif) => document.documentElement.classList.toggle("dark", aktif), gelap);
    warnaTema.push(await kelola.evaluate((el) => {
      const { color, borderTopWidth, borderTopColor } = getComputedStyle(el);
      return { color, borderTopWidth, borderTopColor };
    }));
  }
  expect(warnaTema.map(({ borderTopWidth }) => borderTopWidth)).toEqual(["1px", "1px"]);
  expect(warnaTema[0].color).not.toBe(warnaTema[1].color);
  await buktiVisualP91(page, info, "kelola-kategori");
});
