import { expect, test, type Page } from "@playwright/test";
import type { HariAbsen, RekapAbsen } from "../apps/web/app/head-office/rekap-absen/data";
import { storagePeran } from "./local-auth.mjs";

const rekap = "/head-office/rekap-absen/";

async function rekapUji(page: Page, tertutup = false) {
  const diputus = new Map<string, "sah" | "tolak">();
  const kiriman: { p_items: { subjek: string }[]; p_putusan: "sah" | "tolak"; p_alasan?: string }[] = [];
  await page.route("**/rest/v1/rpc/hrd_p48_putus_hari", (route) => {
    const isi: typeof kiriman[number] = route.request().postDataJSON();
    kiriman.push(isi);
    for (const item of isi.p_items) diputus.set(item.subjek, isi.p_putusan);
    return route.fulfill({ json: isi.p_items.length });
  });
  await page.route("**/rest/v1/rpc/hrd_p48_rekap", (route) => {
    const { p_bulan, p_karyawan } = route.request().postDataJSON();
    const hari: HariAbsen = {
      tanggal: p_bulan, masuk: null, pulang: null, jam: null, jadwal: "masuk",
      bagian_kosong: "keduanya", penolakan: null, banding: [], izin_hari: null, izin_sebagian: null,
      lembur: false, outlet_id: "01", outlet: "Outlet Uji", revisi: null, sebab: ["gps_gagal"],
      perlu_dicek: true, jejak: [], belum_absen: false,
    };
    const data: RekapAbsen = {
      sampai: p_bulan, tertutup, outlet: [{ id: "01", nama: "Outlet Uji" }],
      orang: ["A", "B", "C"].filter((id) => !p_karyawan || p_karyawan === id).map((id) => ({
        id, nama: "Crew Uji " + id, outlet_id: "01", outlet: "Outlet Uji",
        hari: [{ ...hari, perlu_dicek: !diputus.has(id), jejak: diputus.has(id) ? [{
          jenis: "hari", putusan: diputus.get(id)!, alasan: null, dibuat: p_bulan + "T05:00:00Z",
          atribut: [], sebab: hari.sebab, peran_pelaku: "owner",
        }] : [] }],
      })),
    };
    return route.fulfill({ json: data });
  });
  return kiriman;
}

test.describe("P88 Owner · Rekap absen", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

  test("memutus massal di daftar dan tunggal lewat tautan rincian", async ({ page }, info) => {
    const kiriman = await rekapUji(page);
    await page.goto(rekap + "?bulan=2026-11&tab=perlu-dicek");
    const tabel = page.getByRole("table", { name: "Perlu dicek" });
    await tabel.getByRole("checkbox", { name: /Pilih Crew Uji A/ }).check();
    await tabel.getByRole("checkbox", { name: /Pilih Crew Uji B/ }).check();
    if (process.env.P88_BUKTI_AKSI && info.project.name.startsWith("chromium")) {
      await page.screenshot({ path: "docs/modul/hrd/qa-screenshot/p88/owner-rekap-massal-" + page.viewportSize()?.width + "-terang.png",
        animations: "disabled" });
    }
    await page.getByRole("button", { name: "Sah terpilih" }).click();
    await expect(page.getByText("2 hari disahkan.", { exact: true })).toBeVisible();
    expect(kiriman[0].p_items.map((x) => x.subjek)).toEqual(["A", "B"]);

    await page.goto(rekap + "?bulan=2026-11&karyawan=C");
    await page.getByRole("table", { name: "Rincian per hari" }).getByRole("button", { name: /^Tolak / }).click();
    const dialog = page.getByRole("dialog", { name: /Tolak absen/ });
    const tolak = dialog.getByRole("button", { name: "Tolak absen", exact: true });
    await expect(tolak).toBeDisabled();
    await dialog.getByRole("textbox", { name: /Alasan/ }).fill("Bukti lokal belum lengkap");
    await tolak.click();
    await expect(page.getByText("1 hari ditolak.", { exact: true })).toBeVisible();
    expect(kiriman[1]).toMatchObject({ p_putusan: "tolak", p_alasan: "Bukti lokal belum lengkap", p_items: [{ subjek: "C" }] });
    await page.getByRole("button", { name: /^Jejak keputusan/ }).click();
    await expect(page.getByRole("dialog", { name: "Jejak keputusan" })).toContainText("Owner · Hari ditolak");
  });

  test("tidak menerima aksi pada periode tertutup", async ({ page }) => {
    await rekapUji(page, true);
    await page.goto(rekap + "?bulan=2026-11&tab=perlu-dicek");
    await expect(page.getByRole("table", { name: "Perlu dicek" }).getByText("Crew Uji A")).toBeVisible();
    await expect(page.getByRole("checkbox", { name: /Pilih Crew Uji A/ })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Sah Crew Uji A/ })).toHaveCount(0);
  });
});

test.describe("P88 Manager · Rekap absen", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("manager")) });

  test("dapat membaca tautan langsung tanpa keputusan", async ({ page }) => {
    await rekapUji(page);
    await page.goto(rekap + "?bulan=2026-11&karyawan=A");
    await expect(page.getByRole("table", { name: "Rincian per hari" })).toBeVisible();
    await expect(page.getByRole("button", { name: /^(Sah|Tolak) / })).toHaveCount(0);
  });
});
