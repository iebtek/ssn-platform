import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";
import { pilihTanggal } from "./pilih-tanggal";
import { buktiVisualP91 } from "./p91-bukti-visual";

const tanggalSelasa = "2026-12-22";

test.use({
  storageState: async ({}, pakai) => pakai(await storagePeran("owner")),
  timezoneId: "Asia/Jakarta",
});

const skenario = [
  { nama: "Selasa reguler tanpa Jadwal Khusus", hari: [2], khusus: null, pesan: null },
  { nama: "Selasa reguler dengan Tidak jalan", hari: [2], khusus: "Tidak jalan", pesan: "Tanggal pengambilan dibatalkan oleh Jadwal Khusus (Tidak jalan)." },
  { nama: "Selasa reguler dengan Diganti", hari: [2], khusus: "Diganti", pesan: "Tanggal pengambilan diganti oleh Jadwal Khusus (Diganti)." },
  { nama: "Selasa reguler dengan Tambah rute", hari: [2], khusus: "Tambah rute", pesan: null },
  { nama: "opsi hari kosong tanpa Jadwal Khusus", hari: [], khusus: null, pesan: "Jadwal rute Logistik kosong. Atur rute terlebih dahulu." },
  { nama: "opsi hari kosong dengan Tambah rute", hari: [], khusus: "Tambah rute", pesan: null },
  { nama: "bukan hari rute walau jadwal tersedia", hari: [5], khusus: null, pesan: "Tanggal ini bukan hari rute Logistik." },
];

for (const { nama, hari, khusus, pesan } of skenario) {
  test(`PO 22 Des 2026 · ${nama}`, async ({ page }, info) => {
    const lebar = page.viewportSize()!.width;
    await page.setViewportSize({ width: lebar, height: lebar === 360 ? 800 : 720 });
    await page.route("**/rpc/hrd_pengambilan_po", (route) => route.fulfill({ json: {
      boleh_atur: true,
      boleh_putus: false,
      hari_ini: "2026-12-16",
      hari,
      tanggal_otomatis: hari.includes(5) ? "2026-12-18" : khusus === "Tambah rute" ? tanggalSelasa :
        hari.length ? (khusus ? "2026-12-29" : tanggalSelasa) : null,
      tujuan: [{ id: "00", nama: "CK Uji" }],
      pengecualian: khusus ? { [tanggalSelasa]: khusus } : {},
      pengambilan: null,
    } }));

    await page.goto("/central-kitchen/purchase-order/");
    await page.getByRole("button", { name: "Buat dokumen", exact: true }).click();
    const panel = page.getByRole("region", { name: "Pengambilan barang", exact: true });
    await expect(panel.getByRole("button", { name: "Diantar ke" })
      .or(panel.getByRole("combobox", { name: "Diantar ke" }))).toHaveCount(0);
    if (khusus === null && hari.includes(2)) await buktiVisualP91(page, info, "form-nonaktif");
    await panel.getByRole("switch", { name: "Diambil tim Logistik" }).click();
    await panel.getByRole("radio", { name: "Otomatis", exact: true }).click();
    if (hari.length || khusus === "Tambah rute") {
      await expect(panel.getByText("Dihitung dari hari rute Logistik.")).toBeVisible();
      await expect(panel.getByText(/(?:Selasa|Jumat), \d+ Desember 2026/)).toBeVisible();
      if (khusus === null && hari.includes(2)) await buktiVisualP91(page, info, "form-otomatis");
    } else {
      await expect(panel.getByRole("alert")).toHaveText("Jadwal rute Logistik kosong. Atur rute terlebih dahulu.");
      if (khusus === null) await buktiVisualP91(page, info, "form-otomatis-kosong");
    }
    await panel.getByRole("radio", { name: "Manual", exact: true }).click();
    await expect(panel.getByText("Hari rute Logistik atau hari tambahan dari Atur rute.")).toBeVisible();
    await page.clock.setFixedTime(new Date("2026-12-16T10:00:00+07:00"));
    await pilihTanggal(page, tanggalSelasa, "Ambil kapan");

    const tanggal = panel.getByRole("button", { name: "Ambil kapan", exact: true });
    if (!pesan) {
      await expect(tanggal).toContainText(/22 Des/);
      await expect(panel.getByRole("alert")).toHaveCount(0);
      if (khusus === null && hari.includes(2)) await buktiVisualP91(page, info, "form-manual");
    } else {
      await expect(tanggal).toHaveText("Tanggal");
      await expect(panel.getByRole("alert")).toHaveText(pesan);
      if (hari.includes(5)) await buktiVisualP91(page, info, "form-manual-galat");
    }
  });
}
