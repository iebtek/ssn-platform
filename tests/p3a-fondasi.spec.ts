import { mkdir } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

const menus = [
  "Daftar Stok",
  "Stok Opname",
  "Stok Terbuang",
  "Purchase Order",
  "Faktur Pembelian",
  "Supplier",
  "Bahan Baku",
];
for (const role of ["owner", "manager", "inventory", "hrd", "logistik"]) {
  test("P3a · akses " + role, async ({ browser, baseURL, viewport }) => {
    const ctx = await browser.newContext({ baseURL, viewport, storageState: await storagePeran(role) });
    try {
      const page = await ctx.newPage();
      for (const nama of menus) {
        await page.goto("/central-kitchen/" + nama.toLowerCase().replaceAll(" ", "-") + "/");
        if (role === "hrd" || role === "logistik") {
          await expect(page.getByRole("heading", { name: "Halaman ini bukan untuk peranmu" })).toBeVisible();
        } else {
          // Gelombang 1 mengganti "Segera hadir" dengan layar asli; judul halaman tetap nama menu.
          await expect(page.getByRole("heading", { name: nama, exact: true })).toBeVisible();
        }
      }
    } finally {
      await ctx.close();
    }
  });
}
for (const mode of ["terang", "gelap"]) {
  test("P3a · komponen " + mode, async ({ page }, info) => {
    page.setDefaultTimeout(8000);
    await page.goto("/central-kitchen/contoh-komponen/");
    if (mode === "gelap") {
      await page.getByRole("button", { name: /Ganti tema/ }).click();
      await page.reload();
      await expect(page.locator("html")).toHaveClass(/dark/);
    }
    async function periksa(nama: string) {
      const lebar = page.viewportSize()!.width;
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => [v.id, v.nodes.map((n) => [n.target, n.failureSummary])])).toEqual([]);
      if (process.env.P3A_SCREENSHOTS && info.project.name.startsWith("chromium")) {
        const dir = "docs/modul/produksi-ck/qa-screenshot/p3a";
        await mkdir(dir, { recursive: true });
        await page.screenshot({ path: dir + "/" + mode + "-" + lebar + "-" + nama + ".png" });
      }
    }
    await expect(page.getByRole("table")).toContainText("27 November 2026");
    await periksa("daftar");
    await page.getByRole("button", { name: "Filter Status" }).click();
    await page.getByRole("option", { name: "Void", exact: true }).click();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("status")).toContainText("Belum ada");
    await page.getByRole("button", { name: "Buat dokumen" }).click();
    for (const [label, query] of [
      ["Bahan", "P3A-G"],
      ["Supplier", "Pemasok"],
    ]) {
      await page.getByRole("button", { name: new RegExp("^" + label + ":") }).click();
      await page.getByRole("dialog").getByRole("combobox").fill(query);
      await page.getByRole("dialog").getByRole("option").click();
    }
    await page.getByLabel("Jumlah", { exact: true }).fill("1,5");
    await expect(page.getByLabel("Jumlah dasar")).toHaveText("750 gram");
    await expect(page.getByRole("region", { name: "Ringkasan" })).toContainText("Rp12.000");
    await page.getByRole("button", { name: "Simpan Draf" }).click();
    await periksa("form");
    await page.getByRole("button", { name: "Simpan Final" }).click();
    const voidBtn = page.getByRole("button", { name: "Void dokumen" });
    await expect(voidBtn).toBeDisabled();
    await page.getByLabel("Alasan Void").fill("Koreksi uji");
    await voidBtn.click();
    await expect(page.getByRole("status").filter({ hasText: "Koreksi uji" })).toBeVisible();
  });
}

test("P3a · sembunyikan harga jika database menolak izin", async ({ page }) => {
  await page.route("**/rest/v1/rpc/boleh_lihat_harga", (route) =>
    route.fulfill({ contentType: "application/json", body: "false" }),
  );
  const izin = page.waitForResponse("**/rest/v1/rpc/boleh_lihat_harga");
  await page.goto("/central-kitchen/contoh-komponen/");
  await izin;
  await page.getByRole("button", { name: "Buat dokumen" }).click();
  await expect(page.getByRole("region", { name: "Ringkasan" })).toBeVisible();
  await expect(page.getByText(/Harga per pak/)).toHaveCount(0);
});
