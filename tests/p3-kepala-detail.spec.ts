import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, lanjut) => lanjut(await storagePeran("owner")) });

for (const tema of ["terang", "gelap"]) {
  test("U24 · kepala detail PO dan Opname · " + tema, async ({ page }, info) => {
    const dokumen = { id: "dok-c1", tanggal: "2026-11-27", dibuat_pada: "2026-11-27T00:00:00Z" };
    await page.route("**/rest/v1/ck_*", (r) => {
      const view = new URL(r.request().url()).pathname.split("/").pop();
      return r.fulfill({ json: view === "ck_purchase_order"
        ? [{ ...dokumen, nomor: "PO-C1", status: "Draf", total: 0 }]
        : view === "ck_stok_opname"
          ? [{ ...dokumen, nomor: "SO-C1", status: "Tersimpan" }] : [] });
    });
    await page.addInitScript((gelap) => localStorage.setItem("ssn-theme", gelap ? "dark" : "light"), tema === "gelap");
    for (const [slug, judul, status, nomor] of [
      ["purchase-order", "Purchase Order", "Draf", "PO-C1"],
      ["stok-opname", "Stok Opname", "Tersimpan", "SO-C1"],
    ]) {
      await page.goto("/central-kitchen/" + slug + "/?id=" + dokumen.id);
      const kepala = page.locator("[data-kepala-detail]");
      const h1 = kepala.getByRole("heading", { name: judul, exact: true });
      const lencana = kepala.getByText(status, { exact: true });
      await expect(lencana.locator("svg")).toBeVisible();
      const [tautan, kepalaBox, lencanaBox, nomorBox] = await Promise.all([
        kepala.getByRole("link").boundingBox(), h1.boundingBox(),
        lencana.boundingBox(), kepala.getByText(nomor, { exact: true }).boundingBox(),
      ]);
      expect(tautan!.y).toBeLessThan(kepalaBox!.y);
      expect(lencanaBox!.x).toBeGreaterThanOrEqual(kepalaBox!.x + kepalaBox!.width);
      expect(lencanaBox!.y).toBeLessThan(kepalaBox!.y + kepalaBox!.height);
      expect(nomorBox!.y).toBeGreaterThanOrEqual(kepalaBox!.y + kepalaBox!.height);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
      if (process.env.P3L15_SCREENSHOTS && info.project.name.startsWith("chromium")) {
        await kepala.screenshot({ path: "docs/modul/produksi-ck/qa-screenshot/p3/" +
          info.project.name + "-u24-" + tema + "-" + slug + ".png" });
      }
    }
  });
}
