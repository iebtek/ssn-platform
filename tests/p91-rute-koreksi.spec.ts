import { expect, test } from "@playwright/test";
import { buktiVisualP91 } from "./p91-bukti-visual";
import { storagePeran } from "./local-auth.mjs";

test("Jadwal Khusus lama memakai jam efektif pada daftar dan editor", async ({ browser }, info) => {
  const page = await browser.newPage({ ...info.project.use, storageState: await storagePeran("owner") });
  try {
    await page.route("**/rpc/hrd_atur_rute", (r) => r.fulfill({ json: {
      rutin: [{ hari: 3, outlet: ["01", "02"], tiba: ["09:00", "12:30"] }],
      pengecualian: [{ tanggal: "2026-12-02", jenis: "Tambah rute", outlet: ["01", "03"], tiba: [],
        tiba_efektif: ["09:00", "12:30"], keterangan: "Rute lama sintetis" }],
      lokasi: ["01", "02", "03"].map((id) => ({ id, nama: "Outlet Uji " + id })),
    } }));
    await page.goto("/head-office/atur-rute/");
    await page.getByRole("tab", { name: "Jadwal Khusus", exact: true }).click();
    const row = page.getByRole("row").filter({ hasText: "Rute lama sintetis" });
    await expect(row).toContainText("Outlet Uji 01 09.00 · Outlet Uji 03 12.30");
    await buktiVisualP91(page, info, "rute-jam-efektif");
    await row.getByRole("button", { name: "Ubah 02/12/2026", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Ubah jadwal khusus", exact: true });
    await expect(dialog.getByRole("textbox", { name: "Jam tiba 1", exact: true })).toHaveValue("09:00");
    await expect(dialog.getByRole("textbox", { name: "Jam tiba 2", exact: true })).toHaveValue("12:30");
    await buktiVisualP91(page, info, "rute-editor-jam-efektif");
  } finally {
    await page.context().close();
  }
});
