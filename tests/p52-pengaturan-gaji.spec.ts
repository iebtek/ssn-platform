import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { tarifKaryawanKosong, type TarifGajiPeriode } from "../packages/domain/src/hrd/tarif-gaji";
import type { DataGaji, SimpanTarif } from "../apps/web/app/head-office/pengaturan-gaji/data";
import { storagePeran } from "./local-auth.mjs";
import { contohPagination } from "./p21f-fixture-pagination";
import { sqlP40 } from "./p40-wallet-db";

const alamat = "/head-office/komponen-gaji/?tab=tarif-gaji";
const periode = "2026-12-01";
const namaCK = "Staf CK Uji";
const namaSPV = "SPV Outlet Uji";
const umum: NonNullable<TarifGajiPeriode["umum"]> = {
  berlaku_mulai: periode, revisi: 1,
  outlet: { tarif_jam: 4100, transport_harian: 4200, uang_makan_harian: 10200, lembur_harian: 10400,
    tunjangan_spv: 252000, tunjangan_wakil_spv: 152000, denda_atribut: 5200 },
  ck: { tarif_jam: 5100, transport_harian: 7600, lembur_jam: 6502 },
};
const tabel = (page: Page) => page.getByRole("main").getByRole("table");
const pagination = (page: Page) => page.getByRole("navigation", { name: "Pagination tabel" });
const simpan = (page: Page) => page.getByRole("button", { name: "Simpan", exact: true });
const perKaryawan = (page: Page) => page.getByRole("tab", { name: "Per karyawan", exact: true });
const isian = (page: Page, nama: string) => page.getByRole("textbox", { name: nama, exact: true });

test.describe("P52 · Owner", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

  test("dua tab, filter, kolom beku, revisi dan pengosongan tarif", async ({ page, context }, info) => {
    await page.emulateMedia({ colorScheme: "light" });
    let revisi = 1;
    const data: DataGaji = {
      periode, umum, boleh_ubah: true,
      per_karyawan: {
        spv: { ...tarifKaryawanKosong, loyalitas: 48000, berlaku_mulai: periode, revisi: 1 },
      },
      karyawan: [
        { id: "ck", nama: namaCK, outlet_id: "00", outlet: "Central Kitchen", jabatan: "Staff" },
        { id: "spv", nama: namaSPV, outlet_id: "01", outlet: "Outlet Uji", jabatan: "SPV" },
        ...Array.from({ length: 26 }, (_, i) => ({
          id: "orang-" + (i + 1), nama: "Karyawan Outlet Uji " + String(i + 1).padStart(2, "0"),
          outlet_id: "01", outlet: "Outlet Uji", jabatan: "Staff",
        })),
      ],
    };
    const permintaan: SimpanTarif[] = [];
    await page.route("**/rest/v1/rpc/hrd_baca_tarif_gaji", (route) => route.fulfill({ json: data }));
    await page.route("**/rest/v1/rpc/hrd_simpan_tarif_gaji", (route) => {
      const isi = route.request().postDataJSON().data as SimpanTarif;
      permintaan.push(isi);
      if (isi.tab === "umum") data.umum = { ck: isi.ck, outlet: isi.outlet, berlaku_mulai: periode, revisi: ++revisi };
      else for (const [id, perubahan] of Object.entries(isi.perubahan)) {
        data.per_karyawan[id] = { ...perubahan, berlaku_mulai: periode, revisi: ++revisi };
      }
      return route.fulfill({ status: 204 });
    });

    async function gambar(nama: string) {
      if (!process.env.P52_GAMBAR || !info.project.name.startsWith("chromium")) return;
      await page.screenshot({ path: process.env.P52_GAMBAR + "/" + nama + "-" + page.viewportSize()?.width + ".png" });
    }

    await page.goto(alamat);
    await expect(tabel(page)).toHaveCount(1);
    await expect(tabel(page)).toHaveAccessibleName("Tarif umum");
    await expect(page.getByText("Berlaku mulai bulan Desember", { exact: true })).toBeVisible();
    await expect(tabel(page).getByText("Tidak berlaku", { exact: true })).toHaveCount(3);
    await expect(tabel(page).getByText("Denda atribut", { exact: true })).toHaveCount(0);
    await expect(page.getByRole("toolbar", { name: "Pencarian dan filter Tarif umum" })).toBeHidden();
    await expect(pagination(page)).toBeHidden();
    const tarifCK = isian(page, "Tarif per jam Crew CK");
    await expect(tarifCK).toHaveValue("Rp5.100");
    const lemburCK = isian(page, "Lembur Crew CK");
    const tarifOutlet = isian(page, "Tarif per jam Crew Outlet");
    const lemburOutlet = isian(page, "Lembur Crew Outlet");
    for (const [tarif, lembur] of [[tarifCK, lemburCK], [tarifOutlet, lemburOutlet]]) {
      const posisiTarif = await tarif.evaluate((el) => el.getBoundingClientRect().left);
      const posisiLembur = await lembur.evaluate((el) => el.getBoundingClientRect().left);
      expect(Math.abs(posisiTarif - posisiLembur)).toBeLessThanOrEqual(1);
    }
    await expect(tabel(page).getByText("Crew CK: per menit, ditambah nominal harian bila lembur disetujui")).toBeAttached();
    await gambar("gaji-atur");
    await tarifCK.fill("5300");
    await simpan(page).click();
    await expect(page.getByText("Pengaturan gaji tersimpan.", { exact: true })).toHaveCount(1);
    await expect(tarifCK).toHaveValue("Rp5.300");
    await page.reload();
    await expect(tarifCK).toHaveValue("Rp5.300");

    await perKaryawan(page).click();
    await expect(tabel(page)).toHaveAccessibleName("Per karyawan");
    await expect(pagination(page)).toBeInViewport({ ratio: 1 });
    const kaki = (await pagination(page).boundingBox())!;
    const bilah = (await page.locator("[data-bilah-aksi]").boundingBox())!;
    expect(kaki.y + kaki.height).toBeLessThanOrEqual(bilah.y);
    const cari = page.getByRole("searchbox", { name: "Cari nama" });
    const tab = perKaryawan(page);
    expect((await cari.boundingBox())!.y).toBeLessThan((await tab.boundingBox())!.y);
    await gambar("gaji-atur-orang");
    if (info.project.name.startsWith("chromium")) {
      const supplier = await context.newPage();
      const lepas = await contohPagination(supplier, "supplier");
      try {
        await supplier.goto("/central-kitchen/supplier/");
        await expect(pagination(supplier)).toBeVisible();
        const posisi = async (layar: Page, pencarian: string) => {
          const elemen = [
            layar.getByRole("heading", { level: 1 }),
            layar.getByRole("searchbox", { name: pencarian }),
            tabel(layar).locator(".."),
            pagination(layar),
          ];
          return Promise.all(elemen.map((item) => item.boundingBox()));
        };
        const [p52, acuan] = await Promise.all([posisi(page, "Cari nama"), posisi(supplier, "Cari")]);
        await info.attach("Posisi Pengaturan gaji dan Supplier", {
          body: JSON.stringify({ pengaturanGaji: p52, supplier: acuan }), contentType: "application/json",
        });
        expect(Math.abs(p52[0]!.x - acuan[0]!.x)).toBeLessThanOrEqual(2);
        expect(Math.abs(p52[0]!.y - acuan[0]!.y)).toBeLessThanOrEqual(4);
        expect(Math.abs(p52[1]!.width - acuan[1]!.width)).toBeLessThanOrEqual(2);
        expect(Math.abs(p52[2]!.x - acuan[2]!.x)).toBeLessThanOrEqual(2);
        for (const ukuran of [p52, acuan]) expect(ukuran[3]!.y).toBeGreaterThan(ukuran[2]!.y + ukuran[2]!.height - 1);
      } finally {
        await lepas();
        await supplier.close();
      }
    }
    await pagination(page).getByRole("button", { name: "Halaman berikutnya" }).click();
    await expect(pagination(page).getByText("2 dari 2")).toBeVisible();
    await pagination(page).getByRole("button", { name: "Halaman sebelumnya" }).click();
    await expect(pagination(page).getByText("1 dari 2")).toBeVisible();
    if (page.viewportSize()!.width === 360) {
      const wadah = tabel(page).locator("..");
      const nama = tabel(page).getByRole("columnheader", { name: "Nama" });
      const posisi = (await nama.boundingBox())!.x;
      expect(await wadah.evaluate((el) => el.scrollWidth)).toBeGreaterThan(await wadah.evaluate((el) => el.clientWidth));
      await wadah.evaluate((el) => { el.scrollLeft = el.scrollWidth; });
      await expect.poll(() => wadah.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
      expect(Math.abs((await nama.boundingBox())!.x - posisi)).toBeLessThan(2);
    }
    await page.getByRole("button", { name: /^Filter Outlet/ }).click();
    await page.getByRole("option", { name: "00-Central Kitchen", exact: true }).click();
    await page.keyboard.press("Escape");
    await expect(tabel(page).getByRole("row")).toHaveCount(2);
    await expect(pagination(page)).toBeHidden();
    await page.getByRole("button", { name: /^Filter Jabatan/ }).click();
    await page.getByRole("option", { name: "SPV", exact: true }).click();
    await page.keyboard.press("Escape");
    await expect(tabel(page).getByText("Tidak ada hasil yang cocok")).toBeVisible();

    await page.getByRole("tab", { name: "Tarif umum" }).click();
    await expect(tabel(page)).toHaveAccessibleName("Tarif umum");
    await perKaryawan(page).click();
    await cari.fill(namaSPV);
    await expect(isian(page, "Tunjangan jabatan khusus " + namaSPV)).toHaveAttribute("placeholder", "Rp252.000 umum");
    await isian(page, "Setor tunai " + namaSPV).fill("27500");
    await cari.fill(namaCK);
    const override = isian(page, "Tarif khusus " + namaCK);
    const label = isian(page, "Label tunjangan " + namaCK);
    await expect(override).toHaveAttribute("placeholder", "Rp5.300 umum");
    await isian(page, "Tunjangan jabatan khusus " + namaCK).fill("145000");
    await label.fill("Koordinator uji");
    await override.fill("0");
    await simpan(page).click();
    await expect(page.getByText("Pengaturan gaji tersimpan.", { exact: true })).toHaveCount(1);
    await page.reload();
    await perKaryawan(page).click();
    await cari.fill(namaCK);
    await expect(label).toHaveValue("Koordinator uji");
    await expect(override).toHaveValue("Rp0");
    await override.clear();
    await page.getByRole("button", { name: "Batal", exact: true }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Buang", exact: true }).click();
    await expect(override).toHaveValue("Rp0");
    await override.clear();
    await simpan(page).click();
    await expect(override).toHaveValue("");
    await expect(override).toHaveAttribute("placeholder", "Rp5.300 umum");
    expect(permintaan).toHaveLength(3);
    const [, tambah, kosongkan] = permintaan;
    expect(tambah).toMatchObject({ tab: "karyawan", perubahan: {
      ck: { tarif_jam_khusus: 0, tunjangan_khusus: 145000, label_tunjangan: "Koordinator uji" },
      spv: { setor_tunai_tetap: 27500, loyalitas: 48000 },
    } });
    expect(kosongkan).toMatchObject({ tab: "karyawan", perubahan: { ck: { tarif_jam_khusus: null } } });
  });

  for (const skenario of [
    { nama: "revisi usang", baru: periode, bulan: "Desember", pesan: "Tarif umum sudah diubah. Muat ulang sebelum menyimpan." },
    { nama: "bulan berganti", baru: "2027-01-01", bulan: "Januari", pesan: "Bulan gaji sudah berganti. Muat ulang sebelum menyimpan." },
  ]) {
    test("Batal memulihkan editor setelah " + skenario.nama, async ({ page }) => {
      let data: DataGaji = { periode, umum, boleh_ubah: true, karyawan: [], per_karyawan: {} };
      const permintaan: SimpanTarif[] = [];
      await page.route("**/rest/v1/rpc/hrd_baca_tarif_gaji", (route) => route.fulfill({ json: data }));
      await page.route("**/rest/v1/rpc/hrd_simpan_tarif_gaji", (route) => {
        permintaan.push(route.request().postDataJSON().data as SimpanTarif);
        if (permintaan.length > 1) return route.fulfill({ status: 204 });
        data = { ...data, periode: skenario.baru, umum: {
          ...umum, berlaku_mulai: skenario.baru, revisi: 2, ck: { ...umum.ck, tarif_jam: 5500 },
        } };
        return route.fulfill({ status: 400, json: { code: "P0001", message: skenario.pesan } });
      });

      await page.goto(alamat);
      const tarif = isian(page, "Tarif per jam Crew CK");
      await tarif.fill("5300");
      await simpan(page).click();
      const galat = page.getByRole("alert").filter({ hasText: skenario.pesan });
      await expect(galat).toBeVisible();
      await expect(tarif).toHaveValue("Rp5.300");
      await page.getByRole("button", { name: "Batal", exact: true }).click();
      await page.getByRole("alertdialog").getByRole("button", { name: "Buang", exact: true }).click();
      await expect(galat).toHaveCount(0);
      await expect(tarif).toHaveValue("Rp5.500");
      await expect(page.getByText("Berlaku mulai bulan " + skenario.bulan, { exact: true })).toBeVisible();
      await tarif.fill("5600");
      await simpan(page).click();
      await expect(page.getByText("Pengaturan gaji tersimpan.", { exact: true })).toBeVisible();
      expect(permintaan[1]).toMatchObject({ periode: skenario.baru, revisi: 2, ck: { tarif_jam: 5600 } });
    });
  }

  test("RPC lokal menyimpan label dan Rp0 lalu menerima pengosongan", async ({ page }) => {
    const kode = randomUUID().slice(0, 8);
    const id = "p52-uji-" + kode;
    const nama = "Staf CK Uji " + kode;
    sqlP40(`insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan) values ('${id}','00','${nama}','Staff');`);
    try {
      await page.goto(alamat);
      await perKaryawan(page).click();
      await page.getByRole("searchbox", { name: "Cari nama" }).fill(nama);
      await isian(page, "Tunjangan jabatan khusus " + nama).fill("145000");
      await isian(page, "Label tunjangan " + nama).fill("Koordinator lokal uji");
      await isian(page, "Tarif khusus " + nama).fill("0");
      await simpan(page).click();
      await expect(page.getByText("Pengaturan gaji tersimpan.", { exact: true })).toBeVisible();
      await page.reload();
      await perKaryawan(page).click();
      await page.getByRole("searchbox", { name: "Cari nama" }).fill(nama);
      const tarif = isian(page, "Tarif khusus " + nama);
      await expect(isian(page, "Label tunjangan " + nama)).toHaveValue("Koordinator lokal uji");
      await expect(tarif).toHaveValue("Rp0");
      await tarif.clear();
      await simpan(page).click();
      await expect(page.getByText("Pengaturan gaji tersimpan.", { exact: true })).toBeVisible();
      await page.reload();
      await perKaryawan(page).click();
      await page.getByRole("searchbox", { name: "Cari nama" }).fill(nama);
      await expect(tarif).toHaveValue("");
    } finally {
      sqlP40(`begin; delete from hrd.gaji_tarif_karyawan where karyawan_id='${id}';
        delete from hrd.karyawan where id='${id}'; commit;`);
    }
  });
});

test.describe("P52 · Manager", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("manager")) });

  test("kedua tab bisa dibaca tanpa isian atau aksi simpan", async ({ page }) => {
    await page.goto(alamat);
    await expect(tabel(page)).toHaveAccessibleName("Tarif umum");
    await expect(isian(page, "Tarif per jam Crew CK")).toHaveCount(0);
    await expect(simpan(page)).toHaveCount(0);
    await perKaryawan(page).click();
    await expect(page.getByRole("searchbox", { name: "Cari nama" })).toBeVisible();
    await expect(tabel(page).getByRole("textbox")).toHaveCount(0);
    await expect(simpan(page)).toHaveCount(0);
  });
});
