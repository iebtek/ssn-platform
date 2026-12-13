import { expect, test, type Page, type TestInfo } from "@playwright/test";
import type { PegawaiTersaji, PeriodeGajiTersaji } from "../packages/domain/src/hrd/rekap-gaji";
import type { NilaiTersimpan } from "../apps/web/app/head-office/tunjangan-penyesuaian/data";
import { storagePeran } from "./local-auth.mjs";
import { contohPagination } from "./p21f-fixture-pagination";

const bulan = "2026-11-01";
const url = "/head-office/tunjangan-penyesuaian/?bulan=2026-11";
const judul = "Tunjangan/Penyesuaian";
const komponen = {
  hadir: 0, jamReguler: 0, hariLembur: 0, menitLemburCK: 0, gajiBruto: 0, kejadianTelat: 0,
  dendaTelat: 0, kejadianAtribut: 0, dendaAtribut: 0, totalDenda: 0, gajiPokokBersih: 0, fraksiTf1: 1,
  tf1: 10000, berhakTunjangan: 1, transport: 0, makan: 0, tunjanganJabatan: 0,
  tunjanganLembur: 0, setorTunai: 0, rewardCheckpoint: 0, loyalitas: 0, bonus: 0, sisaGajiPokok: 0,
  selisihStok: 0, potonganLain: 0, tf2: 0, total: 10000,
};
const orang: PegawaiTersaji[] = Array.from({ length: 28 }, (_, i) => {
  const hari = i === 0 ? 2 : i === 1 ? 1 : 0;
  const nomor = String(i + 1).padStart(2, "0");
  const outlet_id = i < 3 ? "01" : "02";
  return {
    id: "P55-" + nomor, nama: "Crew Uji " + nomor, outlet_id, outlet: "Outlet Uji " + outlet_id,
    jabatan: "Staff", hasil: { skema: "normal", labelTunjangan: null,
      komponen: { ...komponen, hadir: hari, berhakTunjangan: i === 1 ? 0 : 1 } },
    nominal: { tf1: 10000, tf2: 0, total: 10000 }, ringkasanHadir: hari, bolehRinci: true, alasan: null, terlambat: [],
  };
});

async function contoh(page: Page, ditutup = false) {
  const periode: PeriodeGajiTersaji = {
    bulan, tanda: "0".repeat(32), ditutup: ditutup ? "2026-12-13T00:00:00Z" : null, orang, tidakTampil: [],
    temuan: { perluDicek: 0, fotoBelum: 0, absenKosong: 0, bandingMenunggu: 0, izinMenunggu: 0 },
    bayar: [], tf1Beku: {}, slip: {}, seblak: null,
  };
  const data = { ditutup, checkpoint: { "01": true, "02": false }, nilai: {} as Record<string, NilaiTersimpan> };
  const kiriman: Record<string, NilaiTersimpan>[] = [];
  await page.route("**/functions/v1/periode-gaji", (route) => route.request().method() === "OPTIONS"
    ? route.fulfill({ status: 204, headers: {
      "access-control-allow-origin": "*", "access-control-allow-methods": "POST, OPTIONS",
      "access-control-allow-headers": "authorization, x-client-info, apikey, content-type",
    } }) : route.fulfill({ json: periode }));
  await page.route("**/rest/v1/rpc/hrd_p55_baca", (route) => route.fulfill({ json: data }));
  await page.route("**/rest/v1/rpc/hrd_p55_simpan", (route) => {
    const body = route.request().postDataJSON();
    expect(body.p_bulan).toBe(bulan);
    const perubahan: Record<string, NilaiTersimpan> = body.p_perubahan;
    kiriman.push(perubahan);
    Object.entries(perubahan).forEach(([id, nilai]) => { data.nilai[id] = { ...nilai, revisi: nilai.revisi + 1 }; });
    return route.fulfill({ json: data });
  });
  return kiriman;
}

async function gambar(page: Page, info: TestInfo, nama: string) {
  if (process.env.P55_GAMBAR && info.project.name.startsWith("chromium")) {
    await page.screenshot({ path: process.env.P55_GAMBAR + "/" + nama + "-" + page.viewportSize()!.width + ".png",
      animations: "disabled" });
  }
}

test.describe("P55 · HRD", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("hrd")) });

  test("membagi selisih stok, mempertahankan edit, dan menyimpan sekali dengan catatan", async ({ page }, info) => {
    const kiriman = await contoh(page);
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto(url);
    const tabel = page.getByRole("table", { name: judul });
    const pembungkus = page.locator("[data-slot=table-container]").first();
    const nama = tabel.getByRole("columnheader", { name: "Nama", exact: true });
    const simpan = page.getByRole("button", { name: "Simpan", exact: true });
    await expect(page.getByRole("heading", { name: judul + " · November 2026" })).toBeVisible();
    await expect(tabel.getByRole("row")).toHaveCount(26);
    await expect(page.getByRole("navigation", { name: "Pagination tabel" })).toBeVisible();
    await expect(simpan).toBeDisabled();
    const kiriSebelum = await nama.evaluate((e) => e.getBoundingClientRect().left);
    const lebar = page.viewportSize()!.width;
    if (lebar === 360) {
      expect(await pembungkus.evaluate((e) => e.scrollWidth > e.clientWidth)).toBe(true);
      await pembungkus.evaluate((e) => { e.scrollLeft = 250; });
      expect(await nama.evaluate((e) => e.getBoundingClientRect().left)).toBeCloseTo(kiriSebelum, 0);
      await pembungkus.evaluate((e) => { e.scrollLeft = 0; });
    }
    expect(await page.getByRole("main").evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
    await gambar(page, info, "input");

    await page.getByRole("button", { name: "Bagi per Outlet" }).click();
    const dialog = page.getByRole("dialog", { name: "Bagi per Outlet" });
    await expect(dialog.getByRole("row").filter({ hasText: "Crew Uji 01" })).toBeVisible();
    await expect(dialog.getByRole("row").filter({ hasText: "Crew Uji 02" })).toHaveCount(0);
    const pilihOutlet = dialog.getByRole("combobox", { name: "Outlet pembagian" });
    await pilihOutlet.click();
    await page.getByRole("option", { name: "Outlet Uji 02" }).click();
    await expect(dialog.getByText("Bonus checkpoint tidak aktif")).toBeVisible();
    await expect(dialog.getByRole("textbox", { name: "Total Reward Checkpoint Outlet" })).toBeDisabled();
    await expect(dialog.getByRole("status").filter({ hasText: "Total aktual" })).toContainText("Rp0");
    await expect(dialog.getByRole("button", { name: "Masukkan ke tabel" })).toBeDisabled();
    await pilihOutlet.click();
    await page.getByRole("option", { name: "Outlet Uji 01" }).click();
    const totalReward = dialog.getByRole("textbox", { name: "Total Reward Checkpoint Outlet" });
    await expect(totalReward).toHaveValue("");
    await totalReward.fill("900");
    await expect(dialog.getByRole("textbox", { name: "Bagian Crew Uji 01" })).toHaveValue("900");
    await dialog.getByRole("radio", { name: "Selisih stok (−)", exact: true }).click();
    const total = dialog.getByRole("textbox", { name: "Total Selisih stok Outlet" });
    await total.fill("3001");
    const bagianPertama = dialog.getByRole("textbox", { name: "Bagian Crew Uji 01" });
    await expect(bagianPertama).toHaveValue("2.001");
    await expect(dialog.getByRole("textbox", { name: "Bagian Crew Uji 02" })).toHaveValue("1.000");
    await expect(dialog.getByRole("textbox", { name: "Bagian Crew Uji 03" })).toHaveValue("0");
    await bagianPertama.fill("2100");
    await expect(dialog.getByRole("status").filter({ hasText: "Total aktual" })).toContainText("Rp3.100");
    await gambar(page, info, "input-bagi");
    await dialog.getByRole("button", { name: "Masukkan ke tabel" }).click();

    expect(kiriman).toHaveLength(0);
    const potongan = tabel.getByRole("textbox", { name: "Selisih stok (−) Crew Uji 01" });
    await expect(potongan).toHaveValue("2.100");
    await page.getByRole("button", { name: "Bagi per Outlet" }).click();
    await expect(bagianPertama).toHaveValue("2.100");
    await total.fill("6000");
    await expect(bagianPertama).toHaveValue("2.100");
    await expect(dialog.getByRole("textbox", { name: "Bagian Crew Uji 02" })).toHaveValue("2.000");
    await dialog.getByRole("button", { name: "Batal", exact: true }).click();
    await expect(tabel.getByRole("textbox", { name: "Selisih stok (−) Crew Uji 02" })).toHaveValue("1.000");

    const cari = page.getByRole("searchbox", { name: "Cari nama" });
    await cari.fill("Crew Uji 01");
    const baris = tabel.getByRole("row").nth(1);
    const sebelum = await baris.evaluate((e) => e.getBoundingClientRect().height);
    await tabel.getByRole("textbox", { name: "Bonus (+) Crew Uji 01" }).fill("500");
    const catatan = tabel.getByRole("textbox", { name: "Catatan Crew Uji 01", exact: true });
    await expect(catatan).toHaveAttribute("aria-invalid", "true");
    expect(await baris.evaluate((e) => e.getBoundingClientRect().height)).toBe(sebelum);
    await expect(page.getByText("1 perlu catatan")).toBeVisible();
    await expect(simpan).toBeDisabled();
    const peringatan = tabel.getByRole("button", { name: "Catatan wajib Crew Uji 01" });
    const penjelasan = "Catatan wajib bila Bonus atau Potongan lain diisi.";
    if (lebar === 360) {
      await peringatan.tap();
      await expect(page.getByRole("dialog", { name: "Alasan catatan wajib" })).toContainText(penjelasan);
    } else {
      await peringatan.hover();
      await expect(page.getByRole("tooltip")).toContainText(penjelasan);
    }
    expect(kiriman).toHaveLength(0);
    await catatan.fill("Bonus uji");
    await simpan.click();
    expect(kiriman).toHaveLength(1);
    expect(kiriman[0]).toEqual({
      "P55-01": { reward_checkpoint: 0, selisih_stok: 2100, bonus: 500, potongan_lain: 0, catatan: "Bonus uji", revisi: 0 },
      "P55-02": { reward_checkpoint: 0, selisih_stok: 1000, bonus: 0, potongan_lain: 0, catatan: "", revisi: 0 },
    });
    await expect(page.getByText("Penyesuaian tersimpan.", { exact: true })).toHaveCount(1);
    await cari.clear();
    await page.getByRole("switch", { name: "Hanya yang terisi" }).click();
    await expect(tabel.getByRole("row")).toHaveCount(3);
    await expect(page.getByRole("navigation", { name: "Pagination tabel" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Buka Rekap gaji" })).toHaveAttribute("href", /bulan=2026-11&layar=rekap/);
  });

  test("menampilkan bulan terkunci tanpa isian atau tombol simpan bagi HRD", async ({ page }) => {
    await contoh(page, true);
    await page.goto(url);
    await expect(page.getByText("Ditutup", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Bagi per Outlet" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Simpan", exact: true })).toHaveCount(0);
    await expect(page.getByRole("textbox", { name: "Bonus (+) Crew Uji 01" })).toHaveCount(0);
  });
});

test.describe("P55 · Owner", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

  test("membaca P55 dengan posisi tabel dan pagination yang mengikuti Supplier", async ({ page, context }) => {
    await contoh(page);
    await page.goto(url);
    const p55 = page.getByRole("table", { name: judul });
    await expect(p55.getByRole("row")).toHaveCount(26);
    await expect(page.getByRole("button", { name: "Simpan", exact: true })).toHaveCount(0);
    const supplier = await context.newPage();
    const lepas = await contohPagination(supplier, "supplier");
    try {
      await supplier.goto("/central-kitchen/supplier/");
      const ukur = async (target: Page) => {
        const main = target.getByRole("main");
        const tabel = main.getByRole("table");
        const nav = main.getByRole("navigation", { name: "Pagination tabel" });
        const cari = main.getByRole("searchbox", { name: /^Cari/ }).or(main.getByRole("textbox", { name: /^Cari/ }));
        await expect(nav).toBeVisible();
        return Promise.all([main.getByRole("heading", { level: 1 }), cari,
          tabel.locator(".."), nav].map(async (e) => (await e.boundingBox())!));
      };
      const [a, b] = await Promise.all([ukur(page), ukur(supplier)]);
      for (let i = 0; i < a.length; i++) expect(Math.abs(a[i].x - b[i].x)).toBeLessThanOrEqual(2);
      expect(a[3].y).toBeGreaterThanOrEqual(a[2].y + a[2].height);
    } finally {
      await lepas();
      await supplier.close();
    }
  });
});
