import { mkdir } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("purchasing")) });

test("Purchasing mencari Supplier di PO Central Kitchen", async ({ page, browserName }) => {
  await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
  await page.route("**/rest/v1/ck_supplier?**", (r) => r.fulfill({ json: [
    { id: "sup-utara", nama: "Pemasok Utara", status: "aktif" },
    { id: "sup-selatan", nama: "Pemasok Selatan", status: "aktif" },
  ] }));
  await page.goto("/central-kitchen/purchase-order/");
  await page.getByRole("button", { name: "Buat dokumen", exact: true }).click();
  const pemicu = page.getByRole("button", { name: /^Supplier(?::|$)/ });
  await pemicu.click();
  await page.getByRole("combobox", { name: "Cari Supplier", exact: true }).fill("utara");
  const hasil = page.getByRole("listbox", { name: "Supplier" }).getByRole("option");
  await expect(hasil).toHaveText(["Pemasok Utara"]);
  const folder = process.env.P181D_QA_DIR;
  if (folder && browserName === "chromium") {
    await mkdir(folder, { recursive: true });
    for (const tema of ["light", "dark"]) {
      await page.evaluate((gelap) => document.documentElement.classList.toggle("dark", gelap), tema === "dark");
      await page.screenshot({ path: `${folder}/po-ck-${page.viewportSize()!.width}-${tema}.png`, animations: "disabled" });
    }
  }
  await hasil.click();
  await expect(pemicu).toHaveText("Pemasok Utara");
});
