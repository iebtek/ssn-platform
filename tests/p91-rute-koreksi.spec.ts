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

for (const peran of ["owner", "manager", "logistik"] as const) {
  test("Koreksi pengambilan hanya di Pantau dan sesuai hak · " + peran, async ({ browser }, info) => {
    const page = await browser.newPage({ ...info.project.use, storageState: await storagePeran(peran) });
    const tanggal = "2026-12-14";
    const nomor = "PO-UJI-P91";
    try {
      await page.route("**/rpc/hrd_daftar_ambil", (r) => r.fulfill({ json: {
        hari_ini: tanggal, akun_id: "p91-akun", koreksi: peran !== "logistik", lapor: peran !== "manager", konfirmasi: peran !== "logistik",
        daftar: [{ id: "00000000-0000-4000-8000-000000000001", nomor, tanggal, supplier: "Pemasok Uji", barang: [],
          tujuan: "ck", antar_ke: "Central Kitchen", status: "Terambil", status_sistem: "Terambil",
          boleh_lapor: false, boleh_koreksi: true, hasil: "Sudah diambil", riwayat: [] }],
      } }));
      await page.goto("/head-office/pengantaran-barang/");
      const menu = page.getByRole("button", { name: "Aksi " + nomor, exact: true });
      const lihat = page.getByRole("menuitem", { name: "Lihat rincian", exact: true });
      const koreksi = page.getByRole("menuitem", { name: "Koreksi", exact: true });
      await expect(page.getByRole("table", { name: "Tugas pengantaran terbuka", exact: true })).toBeVisible();
      // Tugas hari ini tetap tampil di Catat; yang dijaga hanya Koreksi-nya.
      await menu.click();
      await expect(lihat).toBeVisible();
      await expect(koreksi).toHaveCount(0);
      await page.keyboard.press("Escape");
      await expect(lihat).toHaveCount(0);
      if (peran === "owner") await buktiVisualP91(page, info, "ambil-koreksi-catat");
      await page.getByRole("tab", { name: "Pantau", exact: true }).click();
      await menu.click();
      await expect(lihat).toBeVisible();
      if (peran === "logistik") {
        await expect(koreksi).toHaveCount(0);
        await page.keyboard.press("Escape");
      } else {
        await expect(koreksi).toBeVisible();
        if (peran === "owner") await buktiVisualP91(page, info, "ambil-koreksi-pantau");
        await koreksi.click();
        await expect(page.getByRole("dialog", { name: "Koreksi · " + nomor })).toBeVisible();
      }
    } finally {
      await page.context().close();
    }
  });
}
