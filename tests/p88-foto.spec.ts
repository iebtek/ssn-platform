import { expect, test } from "@playwright/test";
import type { RekapAbsen } from "../apps/web/app/head-office/rekap-absen/data";
import type { FotoAbsen } from "../apps/web/app/head-office/periksa-foto/data";
import { storagePeran } from "./local-auth.mjs";

test("P88 Owner memutus foto tunggal dan massal, dan klik ganda menyimpan sekali", async ({ browser }, info) => {
  const konteks = await browser.newContext({ ...info.project.use, storageState: await storagePeran("owner") });
  try {
    const page = await konteks.newPage();
    const tanggal = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" });
    const row = (subjek: string, nama: string, terkunci: boolean): FotoAbsen => ({
      sumber: "crew", subjek, tanggal, nama, terkunci, status: "belum",
      outlet_id: "01", outlet: "Outlet Contoh", bukti: [], masuk: null, pulang: null, atribut: [],
      alasan: null, revisi: null,
    });
    const data = [row("P88-A", "Baris Terbuka A", false), row("P88-B", "Baris Terbuka B", false),
      row("P88-C", "Baris Terbuka C", false), row("P88-K", "Baris Terkunci", true)];
    const kiriman: { subjek: string[]; putusan: string; alasan: string | null }[] = [];
    const diputus = new Set<string>();
    await page.route("**/rest/v1/rpc/hrd_p48_foto", (route) => route.fulfill({
      json: data.filter((item) => !diputus.has(item.subjek)),
    }));
    await page.route("**/rest/v1/rpc/hrd_p48_putus_foto", async (route) => {
      const isi = route.request().postDataJSON();
      const subjek = isi.p_items.map((item: { subjek: string }) => item.subjek) as string[];
      kiriman.push({ subjek, putusan: isi.p_putusan, alasan: isi.p_alasan });
      subjek.forEach((id) => diputus.add(id));
      await route.fulfill({ json: subjek.length });
    });

    await page.goto("/head-office/periksa-foto/");
    const tabel = page.getByRole("table", { name: "Periksa foto" });
    const terkunci = tabel.getByRole("row", { name: /Baris Terkunci/ });
    await expect(terkunci).toBeVisible();
    await expect(terkunci.getByRole("button", { name: /^(OK|Tolak) / })).toHaveCount(0);

    for (const nama of ["Baris Terbuka A", "Baris Terbuka B"]) {
      await tabel.getByRole("checkbox", { name: new RegExp("Pilih " + nama) }).check();
    }
    await page.getByRole("button", { name: "Tolak terpilih" }).click();
    const dialog = page.getByRole("dialog", { name: /Tolak 2 absen terpilih/ });
    await expect(dialog.getByRole("button", { name: "Tolak absen" })).toBeDisabled();
    await dialog.getByRole("button", { name: "Batal", exact: true }).click();
    await expect(dialog).toHaveCount(0);
    expect(kiriman).toHaveLength(0);
    await page.getByRole("button", { name: "OK terpilih" }).evaluate((tombol: HTMLButtonElement) => {
      tombol.click();
      tombol.click();
    });
    await expect(page.getByText("2 pemeriksaan foto tersimpan.")).toBeVisible();
    expect(kiriman).toHaveLength(1);
    expect(kiriman[0]).toMatchObject({ subjek: ["P88-A", "P88-B"], putusan: "ok" });

    await tabel.getByRole("button", { name: "Tolak Baris Terbuka C", exact: true }).click();
    const tunggal = page.getByRole("dialog", { name: /Tolak absen Baris Terbuka C/ });
    await expect(tunggal.getByRole("button", { name: "Tolak absen" })).toBeDisabled();
    await tunggal.getByRole("textbox", { name: /Alasan/ }).fill("Foto uji kurang jelas");
    await tunggal.getByRole("button", { name: "Tolak absen" }).click();
    await expect(tunggal).toHaveCount(0);
    expect(kiriman).toHaveLength(2);
    expect(kiriman[1]).toEqual({ subjek: ["P88-C"], putusan: "tolak", alasan: "Foto uji kurang jelas" });
    await expect(terkunci).toBeVisible();

    const riwayat: RekapAbsen = {
      sampai: tanggal, tertutup: false, outlet: [{ id: "01", nama: "Outlet Contoh" }],
      orang: [{ id: "P88-C", nama: "Baris Terbuka C", outlet_id: "01", outlet: "Outlet Contoh",
        hari: [{ tanggal, masuk: null, pulang: null, jam: null, jadwal: "masuk",
          perlu_dicek: false, bagian_kosong: "keduanya", penolakan: null, banding: [],
          izin_hari: null, izin_sebagian: null, lembur: false, outlet_id: "01", outlet: "Outlet Contoh",
          revisi: null, sebab: [], belum_absen: false,
          jejak: [{ jenis: "foto", putusan: "tolak", alasan: kiriman[1].alasan, peran_pelaku: "owner",
            dibuat: new Date().toISOString(), atribut: [], sebab: [] }],
        }],
      }],
    };
    await page.route("**/rest/v1/rpc/hrd_p48_rekap", (route) => route.fulfill({ json: riwayat }));
    await page.goto("/head-office/rekap-absen/?bulan=" + tanggal.slice(0, 7) + "&karyawan=P88-C");
    await page.getByRole("button", { name: /^Jejak keputusan/ }).click();
    await expect(page.getByRole("dialog", { name: "Jejak keputusan" }))
      .toContainText("Owner · Foto ditolak · Foto uji kurang jelas");
  } finally {
    await konteks.close();
  }
});
