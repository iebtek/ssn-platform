import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";
import { pilihTanggal } from "./pilih-tanggal";

const tanggalSelasa = "2026-12-22";
const pesanTanggal = "Pilih tanggal hari rute Logistik.";

test.use({
  storageState: async ({}, pakai) => pakai(await storagePeran("owner")),
  timezoneId: "Asia/Jakarta",
});

const skenario = [
  { nama: "Selasa reguler tanpa Jadwal Khusus", hari: [2], khusus: null, diterima: true },
  { nama: "Selasa reguler dengan Tidak jalan", hari: [2], khusus: "Tidak jalan", diterima: false },
  { nama: "Selasa reguler dengan Diganti", hari: [2], khusus: "Diganti", diterima: false },
  { nama: "Selasa reguler dengan Tambah rute", hari: [2], khusus: "Tambah rute", diterima: true },
  { nama: "opsi hari kosong tanpa Jadwal Khusus", hari: [], khusus: null, diterima: false },
  { nama: "opsi hari kosong dengan Tambah rute", hari: [], khusus: "Tambah rute", diterima: true },
];

for (const { nama, hari, khusus, diterima } of skenario) {
  test(`PO 22 Des 2026 · ${nama}`, async ({ page }) => {
    await page.route("**/rpc/hrd_pengambilan_po", (route) => route.fulfill({ json: {
      boleh_atur: true,
      boleh_putus: false,
      hari_ini: "2026-12-16",
      hari,
      tujuan: [{ id: "00", nama: "CK Uji" }],
      pengecualian: khusus ? { [tanggalSelasa]: khusus } : {},
      pengambilan: null,
    } }));

    await page.goto("/central-kitchen/purchase-order/");
    await page.getByRole("button", { name: "Buat dokumen", exact: true }).click();
    const panel = page.getByRole("region", { name: "Pengambilan barang", exact: true });
    await panel.getByRole("switch", { name: "Diambil tim Logistik" }).click();
    await page.clock.setFixedTime(new Date("2026-12-16T10:00:00+07:00"));
    await pilihTanggal(page, tanggalSelasa, "Ambil kapan");

    const tanggal = panel.getByRole("button", { name: "Ambil kapan", exact: true });
    if (diterima) {
      await expect(tanggal).toContainText(/22 Des/);
      await expect(panel.getByRole("alert")).toHaveCount(0);
    } else {
      await expect(tanggal).toHaveText("Tanggal");
      await expect(panel.getByRole("alert")).toHaveText(pesanTanggal);
    }
  });
}
