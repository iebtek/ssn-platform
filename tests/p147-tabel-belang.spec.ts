import { mkdirSync } from "node:fs";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { fixtureProduksi } from "./fixture-produksi-db";
import { storagePeran } from "./local-auth.mjs";

const gambar = process.env.P147_GAMBAR;
const folder = "docs/modul/ui/qa-screenshot/p147/";

async function periksaTidakBelang(page: Page, tabel: Locator, nama: string) {
  await expect(tabel).toBeVisible({ timeout: 20_000 });
  await expect(tabel.locator("tbody td").first()).toBeVisible();
  await tabel.evaluate((el) => {
    const wadah = el.closest<HTMLElement>("[data-slot=table-container]")!;
    wadah.scrollIntoView({ block: "center" });
    wadah.scrollLeft = 120;
  });
  await page.mouse.move(0, 0);
  if (gambar) {
    mkdirSync(folder, { recursive: true });
    await page.screenshot({ path: folder + gambar + "-" + nama + "-" + page.viewportSize()!.width + ".png",
      animations: "disabled", scale: "css" });
  }
  // Latar yang terlihat: latar tembus diambil dari induknya.
  const belang = await tabel.evaluate((el) => {
    const latar = (simpul: Element): string => {
      const warna = getComputedStyle(simpul).backgroundColor;
      return warna === "rgba(0, 0, 0, 0)" ? latar(simpul.parentElement!) : warna;
    };
    const wadah = latar(el.closest("[data-slot=table-container]")!);
    return [...el.querySelectorAll("tbody tr:not(.bg-muted, [class*=bg-warning], [data-state=selected]) > td")]
      .filter((sel) => latar(sel) !== wadah)
      .map((sel) => sel.textContent + " " + latar(sel) + " != " + wadah);
  });
  expect(belang).toEqual([]);
}

test.describe("P147 tabel mode gelap", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("ssn-theme", "dark"));
  });

  for (const [jalur, judul] of [["inventori-stok", "Inventori Stok"], ["bahan-baku", "Bahan Baku"]]) {
    test(judul, async ({ page }) => {
      await fixtureProduksi();
      await page.goto("/central-kitchen/" + jalur + "/");
      await periksaTidakBelang(page, page.getByRole("main").getByRole("table", { name: judul }), jalur);
    });
  }

  test("popup pemilih barang", async ({ page }) => {
    await fixtureProduksi();
    await page.goto("/central-kitchen/purchase-order/");
    await page.getByRole("button", { name: /^Buat dokumen$/i }).click();
    await page.getByRole("button", { name: "Atur Barang", exact: true }).click();
    await periksaTidakBelang(page, page.getByRole("dialog").getByRole("table", { name: "Pilih barang" }), "popup-pilih-barang");
  });

  test("Pengantaran barang", async ({ page }) => {
    const tugas = {
      id: "p147", nomor: "PO-UJI-0147", jenis: "PO", tanggal: "2026-12-25", status: "Menunggu",
      status_sistem: "Menunggu", supplier: "Pemasok Uji", tujuan: "Gudang Uji", antar_ke: "Gudang Uji",
      mode: "antar", catatan: "", barang: [], riwayat: [], tanpa_bukti_serah: false, perlu_dicek: false,
    };
    await page.route("**/rest/v1/rpc/hrd_daftar_ambil", (route) => route.fulfill({ json: {
      hari_ini: "2026-12-25", peran: "owner", akun_id: "p147", koreksi: false, lapor: false, konfirmasi: false,
      daftar: [tugas],
    } }));
    await page.goto("/head-office/pengantaran-barang/");
    await periksaTidakBelang(page, page.getByRole("main").getByRole("table").last(), "pengantaran-barang");
  });
});

// Warna yang terlihat: semua latar dari akar sampai sel ditumpuk, karena sorot baris memakai warna tembus.
const latarTampak = (sel: Locator) => sel.evaluate((el) => {
  const lapisan: string[] = [];
  for (let simpul: Element | null = el; simpul; simpul = simpul.parentElement) {
    lapisan.unshift(getComputedStyle(simpul).backgroundColor);
  }
  const kanvas = document.createElement("canvas").getContext("2d")!;
  for (const warna of lapisan) {
    kanvas.fillStyle = warna;
    kanvas.fillRect(0, 0, 1, 1);
  }
  return [...kanvas.getImageData(0, 0, 1, 1).data.slice(0, 3)];
});

// Terang: sel beku persis seperti sebelum P147. Gelap: seluruh baris satu warna.
async function periksaSorot(baris: Locator, gelap: boolean, bekuTerang: number[]) {
  const sel = baris.locator("td");
  const beku = sel.first();
  expect(await sel.count()).toBeGreaterThan(1);
  if (!gelap) return expect.poll(() => latarTampak(beku)).toEqual(bekuTerang);
  await expect.poll(async () => {
    const warna = await Promise.all((await sel.all()).map(latarTampak));
    return Math.max(...[0, 1, 2].map((i) => Math.max(...warna.map((w) => w[i])) - Math.min(...warna.map((w) => w[i]))));
  }).toBeLessThanOrEqual(1);
}

const rpc = (page: Page, nama: string, json: unknown) =>
  page.route("**/rest/v1/rpc/" + nama, (route) => route.fulfill({ json }));

for (const tema of ["light", "dark"]) {
  test.describe("P147 sorot baris " + tema, () => {
    // Profil 360 meniru layar sentuh yang tidak punya hover; sorot diuji dengan penunjuk tetikus.
    test.use({ hasTouch: false, isMobile: false, storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((nilai) => localStorage.setItem("ssn-theme", nilai), tema);
    });
    const gelap = tema === "dark";

    test("kartu ringkasan", async ({ page }) => {
      test.skip(page.viewportSize()!.width >= 768, "Kartu ringkasan laptop tidak punya sel beku.");
      await rpc(page, "hrd_laporan_checkpoint", { bulan: "2026-12", bulan_ini: "2026-12-01", bulan_tersedia: ["2026-12"],
        boleh_sampling: false, baris: [{ id: "a", tanggal: "2026-12-20", jenis: "Tiba", outlet_id: "01",
          outlet: "Outlet Uji", waktu: "2026-12-20T09:00:00+07:00", jam_server: "2026-12-20T09:00:00+07:00",
          batas: "08:00:00", status: "Perlu dicek", status_waktu: "Telat", jarak_meter: 500, radius_meter: 100 }] });
      await page.goto("/head-office/laporan-checkpoint/");
      await page.getByRole("button", { name: "Buka atau tutup Perlu dicek", exact: true }).click();
      const baris = page.getByRole("table", { name: "Kejadian perlu dicek" }).locator("tbody tr").first();
      await baris.locator("td").nth(1).hover();
      await periksaSorot(baris, gelap, [245, 245, 245]);
    });

    test("pola jadwal", async ({ page }) => {
      const outlet = [{ id: "01", nama: "Outlet Uji" }];
      await rpc(page, "hrd_jadwal_pengelola", { hari_ini: "2026-12-21", paling_cepat: "2026-12-21", boleh_ubah: true,
        outlet_id: "01", outlet, versi: null, versi_berikutnya: null, versi_berikutnya_id: null, revisi: null,
        anggota: [{ id: "UJI-1", nama: "Crew Contoh", jabatan: "Staff", pola: "1111100" }], calon: [], jam: null });
      await rpc(page, "hrd_baca_pengaturan_jadwal", { hari_ini: "2026-12-21", boleh_ubah: true, outlet, bulan_omzet: [],
        kebutuhan: { revisi: 1, aturan: { tangga: [{ omzet: 0, orang: 3 }], pengali_merah: 1, libur_berurutan: false, cek_kasir: false } } });
      await rpc(page, "hrd_baca_jam_kerja_jadwal", { hari_ini: "2026-12-21", outlet: [], boleh_ubah: true });
      await rpc(page, "hrd_baca_bulan_jadwal", { bulan: "2026-12-01", omzet: [], abaikan: [], tanggal_merah: [] });
      await rpc(page, "hrd_jadwal_lintas", []);
      await rpc(page, "hrd_jadwal_riwayat", []);
      await page.goto("/head-office/jadwal/");
      const baris = page.getByRole("row").filter({ hasText: "Crew Contoh" }).first();
      await baris.locator("td").nth(2).hover();
      await periksaSorot(baris, gelap, [245, 245, 245]);
    });

    test("menu baris terbuka", async ({ page }) => {
      await rpc(page, "hrd_daftar_ambil", { hari_ini: "2026-12-25", peran: "owner", akun_id: "p147", koreksi: true,
        lapor: true, konfirmasi: true, daftar: [{ id: "p147", po_id: "p147", nomor: "PO-UJI-0147", jenis: "PO",
          tanggal: "2026-12-25", status: "Menunggu konfirmasi", supplier: "Pemasok Uji", antar_ke: "Gudang Uji",
          barang: [], riwayat: [], boleh_jadwal_ulang: true, boleh_koreksi: true }] });
      await page.goto("/head-office/pengantaran-barang/");
      await page.getByRole("tab", { name: "Pantau", exact: true }).click();
      // Menu terbuka menyembunyikan tabel dari pohon aksesibilitas, jadi barisnya dicari lewat CSS.
      const baris = page.locator("tbody tr").filter({ hasText: "PO-UJI-0147" });
      await baris.getByRole("button", { name: "Aksi PO-UJI-0147", exact: true }).click();
      await expect(page.getByRole("menuitem", { name: "Koreksi", exact: true })).toBeVisible();
      await page.mouse.move(0, 0);
      // Sebelum P147 sel beku daftar tetap putih di mode terang saat menunya terbuka.
      await periksaSorot(baris, gelap, [255, 255, 255]);
    });
  });
}
