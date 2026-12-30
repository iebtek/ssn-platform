import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";
import { buktiVisualP91 } from "./p91-bukti-visual";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

test("nama outlet di form rute muat di dalam pemilih", async ({ page }, info) => {
  await page.route("**/rpc/hrd_atur_rute", (route) => route.fulfill({ json: {
    rutin: [], pengecualian: [],
    lokasi: [{ id: "01", nama: "Loceret" }, { id: "02", nama: "Warujayeng" }],
  } }));
  await page.goto("/head-office/atur-rute/");
  await page.getByRole("toolbar").getByRole("button", { name: "Tambah jadwal reguler", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Tambah jadwal reguler", exact: true });
  await dialog.getByRole("button", { name: "Tambah tujuan", exact: true }).click();
  for (const [baris, nama] of [[1, "01 · Loceret"], [2, "02 · Warujayeng"]] as const) {
    const pemilih = dialog.getByRole("button", { name: new RegExp("^Outlet " + baris + "(?::|$)") });
    await pemilih.click();
    await page.getByRole("option", { name: nama, exact: true }).click();
    const nilai = pemilih.getByText(nama, { exact: true });
    await expect(nilai).toHaveText(nama);
    expect.soft(await nilai.evaluate((el) => el.scrollWidth - el.clientWidth), nama).toBeLessThanOrEqual(1);
  }
  await buktiVisualP91(page, info, "rute-nama-utuh");
});
