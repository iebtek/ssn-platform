import { mkdir } from "node:fs/promises";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";
import type { DataJadwal, KirimanJadwal } from "../apps/web/app/head-office/jadwal/data";

const hariIni = "2026-12-21";
const alamat = "/head-office/jadwal/";
const outlet = [
  { id: "00", nama: "Central Kitchen" }, { id: "01", nama: "Outlet Uji A" }, { id: "02", nama: "Outlet Uji B" },
];
const calon = Array.from({ length: 32 }, (_, i) => ({
  id: "UJI-" + (i + 1), nama: "Crew Contoh " + (i + 1), jabatan: "Staff",
  outlet_asal: i === 0 ? "00" : "01", jenis_kelamin: null, tampil: true,
}));

const rpc = (page: Page, nama: string, hasil: unknown) =>
  page.route("**/rest/v1/rpc/" + nama, (route) => route.fulfill({ json: hasil }));

async function jadwal(page: Page, dataPada?: (tanggal: string) => Partial<DataJadwal>) {
  await page.route("**/rest/v1/rpc/hrd_jadwal_pengelola", (route) => route.fulfill({ json: {
    hari_ini: hariIni, paling_cepat: hariIni, boleh_ubah: true, outlet_id: route.request().postDataJSON()?.p_outlet ?? "01",
    outlet, versi: null, versi_berikutnya: null, versi_berikutnya_id: null, revisi: null, anggota: [], calon, jam: null,
    ...dataPada?.(route.request().postDataJSON()?.p_tanggal ?? hariIni),
  } satisfies DataJadwal }));
  await rpc(page, "hrd_baca_pengaturan_jadwal", {
    hari_ini: hariIni, boleh_ubah: true, outlet, bulan_omzet: [],
    kebutuhan: { revisi: 1, aturan: { tangga: [{ omzet: 0, orang: 3 }], pengali_merah: 1, libur_berurutan: false, cek_kasir: false } },
  });
  await rpc(page, "hrd_baca_jam_kerja_jadwal", { hari_ini: hariIni, outlet: [], boleh_ubah: true });
  await rpc(page, "hrd_baca_bulan_jadwal", { bulan: "2026-12-01", omzet: [], abaikan: [], tanggal_merah: [] });
  await rpc(page, "hrd_jadwal_lintas", []);
  await page.goto(alamat);
}

async function ubahUkuranDialog(page: Page, dialog: Locator, tabel: Locator) {
  const baris = tabel.locator("tbody tr");
  const ukuran = dialog.getByRole("combobox", { name: "Baris per halaman" });
  await expect(baris).toHaveCount(25);
  await expect(dialog.getByText("1 dari 2")).toBeVisible();
  await ukuran.click();
  await page.getByRole("option", { name: "50", exact: true }).click({ timeout: 4000 });
  await expect(ukuran.locator("[data-slot=select-value]")).toHaveText("50");
  await expect(baris).toHaveCount(32);
  await expect(dialog.getByText("1 dari 1")).toBeVisible();
}

test.describe("P76 Jadwal Head Office", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("hrd")) });

  test("butir 2 · pilihan baris per halaman berlaku di dalam dialog Tambah orang", async ({ page }) => {
    await jadwal(page);
    await page.getByRole("button", { name: "Tambah orang", exact: true }).first().click();
    const dialog = page.getByRole("dialog", { name: "Tambah orang", exact: true });
    const tabel = dialog.getByRole("table", { name: "Karyawan aktif" });
    await ubahUkuranDialog(page, dialog, tabel);
  });

  test("butir 4 · dasar tombol dan isian sejajar di laptop", async ({ page }) => {
    await jadwal(page);
    const bilah = page.getByRole("region", { name: "Simpan jadwal" });
    const elemen = [
      bilah.getByLabel("Berlaku mulai"), bilah.getByRole("textbox", { name: "Alasan" }),
      bilah.getByRole("button", { name: "Batal", exact: true }), bilah.getByRole("button", { name: "Simpan versi" }),
    ];
    const kotak = await Promise.all(elemen.map(async (item) => {
      await expect(item).toBeVisible();
      return (await item.boundingBox())!;
    }));
    const lebar = page.viewportSize()!.width;
    const [tanggal, alasan, batal, simpan] = kotak;
    if (lebar >= 1024) {
      const dasar = kotak.map(({ y, height }) => y + height);
      expect(Math.max(...dasar) - Math.min(...dasar)).toBeLessThanOrEqual(1);
    } else {
      expect(batal.y).toBeGreaterThanOrEqual(Math.max(tanggal.y + tanggal.height, alasan.y + alasan.height));
      expect(simpan.y).toBe(batal.y);
      expect(Math.min(batal.x, simpan.x)).toBeGreaterThanOrEqual(0);
      expect(Math.max(batal.x + batal.width, simpan.x + simpan.width)).toBeLessThanOrEqual(lebar);
    }
  });

  test("butir 5 · kalender menonaktifkan tanggal sebelum hari ini WIB", async ({ page }) => {
    await jadwal(page);
    const berlaku = page.getByLabel("Berlaku mulai");
    await berlaku.click();
    await expect(page.getByRole("button", { name: "20 Desember 2026", exact: true })).toBeDisabled();
    await expect(page.getByRole("button", { name: "21 Desember 2026", exact: true })).toBeEnabled();
    await page.getByRole("button", { name: "22 Desember 2026", exact: true }).click();
    await expect(berlaku).toHaveText("22 Des 2026");
  });

  test("butir 6 · pindah tanggal mempertahankan draf, pindah Outlet dan Batal tetap meminta konfirmasi", async ({ page }) => {
    await jadwal(page);
    await page.getByRole("button", { name: "Tambah orang", exact: true }).first().click();
    await page.getByRole("button", { name: "Tambah Crew Contoh 2", exact: true }).click();
    const seninMasuk = page.getByRole("button", { name: "Crew Contoh 2, Sen, Masuk" });
    await page.getByRole("button", { name: "Crew Contoh 2, Sen, Libur" }).click();
    const alasan = page.getByRole("textbox", { name: "Alasan" });
    await alasan.fill("Rotasi contoh");
    const berlaku = page.getByLabel("Berlaku mulai");
    await berlaku.click();
    await page.getByRole("button", { name: "22 Desember 2026", exact: true }).click();
    await expect(berlaku).toHaveText("22 Des 2026");
    await expect(alasan).toHaveValue("Rotasi contoh");
    await expect(seninMasuk).toBeVisible();
    const dialog = page.getByRole("alertdialog", { name: "Buang perubahan?" });
    await expect(dialog).toHaveCount(0);
    await page.getByRole("tab", { name: /02 · Outlet Uji B/ }).click();
    await dialog.getByRole("button", { name: "Lanjut mengubah" }).click();
    await expect(seninMasuk).toBeVisible();
    await page.getByRole("region", { name: "Simpan jadwal" }).getByRole("button", { name: "Batal", exact: true }).click();
    await dialog.getByRole("button", { name: "Buang", exact: true }).click();
    await expect(seninMasuk).toHaveCount(0);
    await expect(alasan).toHaveValue("");
  });

  for (const { hariTujuan, skenario, adaDialog } of [
    { hariTujuan: "23", skenario: "awal versi lain", adaDialog: true },
    { hariTujuan: "24", skenario: "sehari sesudah awal versi lain", adaDialog: true },
    { hariTujuan: "22", skenario: "tanggal dalam versi asal", adaDialog: false },
  ]) {
    test(`butir 6 · simpan draf pada ${skenario}`, async ({ page }, info) => {
      const mulaiVersiLain = "2026-12-23";
      const tujuan = "2026-12-" + hariTujuan;
      const labelTanggal = hariTujuan + " Des 2026";
      const anggotaAwal = { ...calon[1], pola: "0000000" };
      const anggotaVersiLain = [anggotaAwal, { ...calon[2], pola: "1111111" }, { ...calon[3], pola: "1111100" }];
      const kiriman: KirimanJadwal[] = [];
      await page.route("**/rest/v1/rpc/hrd_jadwal_simpan", (route) => {
        kiriman.push(route.request().postDataJSON().data);
        return route.fulfill({ json: 3 });
      });
      await page.emulateMedia({ colorScheme: "light" });
      await jadwal(page, (tanggal) => {
        if (kiriman.at(-1)?.berlaku_mulai === tanggal) {
          return { versi: { id: 3, berlaku_mulai: tanggal }, revisi: 3, anggota: [{ ...anggotaAwal, pola: "1000000" }] };
        }
        return tanggal >= mulaiVersiLain ? {
          versi: { id: 2, berlaku_mulai: mulaiVersiLain }, revisi: 2, anggota: anggotaVersiLain,
        } : {
          versi: { id: 1, berlaku_mulai: hariIni }, versi_berikutnya: mulaiVersiLain, versi_berikutnya_id: 2, revisi: 2, anggota: [anggotaAwal],
        };
      });

      const seninMasuk = page.getByRole("button", { name: "Crew Contoh 2, Sen, Masuk" });
      await page.getByRole("button", { name: "Crew Contoh 2, Sen, Libur" }).click();
      const alasan = page.getByRole("textbox", { name: "Alasan" });
      await alasan.fill("Rotasi contoh");
      const berlaku = page.getByLabel("Berlaku mulai");
      for (const hari of hariTujuan === "22" ? ["22"] : ["22", hariTujuan]) {
        await berlaku.click();
        await page.getByRole("button", { name: hari + " Desember 2026", exact: true }).click();
        await expect(berlaku).toHaveText(hari + " Des 2026");
        await expect(page.getByRole("alertdialog")).toHaveCount(0);
        await expect(seninMasuk).toBeVisible();
        await expect(alasan).toHaveValue("Rotasi contoh");
      }

      const simpan = page.getByRole("button", { name: "Simpan versi" });
      const dialog = page.getByRole("alertdialog");
      await simpan.click();
      if (adaDialog) {
        await expect(dialog).toBeVisible();
        await expect(dialog).toHaveAccessibleName(`Ganti jadwal mulai ${labelTanggal}?`);
        await expect(dialog).toHaveAccessibleDescription(
          `Draf ini akan menjadi jadwal yang berlaku mulai ${labelTanggal}. Orang berikut akan keluar dari jadwal mulai tanggal itu.`,
        );
        await expect(dialog.getByRole("listitem")).toHaveText(["Crew Contoh 3", "Crew Contoh 4"]);
        const batal = dialog.getByRole("button", { name: "Batal", exact: true });
        await expect(batal).toBeFocused();
        expect(kiriman).toHaveLength(0);

        const kotak = (await dialog.boundingBox())!;
        const lebar = page.viewportSize()!.width;
        expect(kotak.x).toBeGreaterThanOrEqual(0);
        expect(kotak.x + kotak.width).toBeLessThanOrEqual(lebar);
        const folder = process.env.P76_GAMBAR;
        if (folder && hariTujuan === "24" && info.project.name.startsWith("chromium-")) {
          await mkdir(folder, { recursive: true });
          await page.screenshot({ path: folder + "/timpa-jadwal-" + lebar + "-terang.png", animations: "disabled" });
        }

        await batal.click();
        await expect(dialog).toHaveCount(0);
        await expect(simpan).toBeFocused();
        await expect(berlaku).toHaveText(labelTanggal);
        await expect(alasan).toHaveValue("Rotasi contoh");
        await expect(seninMasuk).toBeVisible();
        expect(kiriman).toHaveLength(0);

        await simpan.click();
        await dialog.getByRole("button", { name: "Ganti jadwal" }).click();
      }
      await expect(page.getByText(`Versi jadwal disimpan. Berlaku mulai ${labelTanggal}.`)).toBeVisible();
      await expect(dialog).toHaveCount(0);
      expect(kiriman).toEqual([{
        outlet_id: "01", berlaku_mulai: tujuan, alasan: "Rotasi contoh", revisi: 2,
        anggota: [{ id: anggotaAwal.id, pola: "1000000" }],
      }]);
    });
  }

  test("butir 13 · pesan Analisa dan Omzet Majoo terbaca utuh", async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: "light" });
    await jadwal(page);
    const folder = process.env.P76_GAMBAR;
    async function periksaUtuh(teks: Locator, nama: string) {
      await expect(teks).toBeVisible();
      expect(await teks.evaluate((el) => {
        const rentang = document.createRange();
        rentang.selectNodeContents(el);
        return [...rentang.getClientRects()].every((kotak) => kotak.left >= 0 && kotak.right <= window.innerWidth + 1);
      })).toBe(true);
      if (folder && info.project.name.startsWith("chromium-")) {
        await mkdir(folder, { recursive: true });
        await page.screenshot({ path: folder + "/" + nama + "-" + page.viewportSize()!.width + "-terang.png",
          animations: "disabled", fullPage: true });
      }
    }
    const analisa = page.getByRole("region", { name: "Analisa kebutuhan tim" });
    await periksaUtuh(analisa.getByText("Belum ada data omzet pada periode ini.", { exact: true }), "analisa");
    await analisa.getByRole("link", { name: "Buka Omzet Majoo" }).click();
    const omzet = page.getByRole("table", { name: "Omzet harian" });
    await periksaUtuh(omzet.getByText("Belum ada data omzet pada periode ini", { exact: true }), "tab-omzet-majoo");
  });

  test("butir 11 · tangga mengikuti isi dan posisi saklar sesuai lebar layar", async ({ page }) => {
    await jadwal(page);
    await page.goto("/head-office/pengaturan-jadwal/");
    await page.getByRole("tab", { name: "Kebutuhan orang", exact: true }).click();
    const tabel = page.getByRole("table", { name: "Tangga kebutuhan orang" });
    const pengali = page.getByText("Pengali tanggal merah", { exact: true });
    await expect(pengali).toBeVisible();
    const pertama = page.getByRole("switch", { name: "Libur berurutan untuk 5 hari kerja" });
    const kedua = page.getByRole("switch", { name: "Hari tanpa Kasir" });
    const [isi, pengaliKotak, a, b] = await Promise.all([tabel, pengali, pertama, kedua].map((el) => el.boundingBox()));
    expect(pengaliKotak!.y - isi!.y - isi!.height).toBeLessThanOrEqual(32);
    const lebar = page.viewportSize()!.width;
    expect(b!.x + b!.width).toBeLessThanOrEqual(lebar);
    if (lebar >= 768) expect(Math.abs(a!.y - b!.y)).toBeLessThanOrEqual(1);
    else expect(b!.y).toBeGreaterThanOrEqual(a!.y);
  });

  test("butir 1 dan 10 · pencarian menuju Jadwal dan pengaturan dibuka dari tombol", async ({ page }) => {
    const alamatAtur = "/head-office/pengaturan-jadwal/";
    await jadwal(page);
    const sidebar = page.getByRole("navigation", { name: "Menu Head Office" });
    await expect(sidebar.getByRole("link", { name: "Pengaturan jadwal", exact: true })).toHaveCount(0);
    await page.getByRole("button", { name: /Cari menu/ }).click();
    const pencarian = page.getByRole("dialog", { name: "Cari menu" });
    await pencarian.getByRole("combobox").fill("Jadwal");
    await expect(pencarian.getByRole("option", { name: "Pengaturan jadwal", exact: true })).toHaveCount(0);
    await pencarian.getByRole("option", { name: "Jadwal", exact: true }).click();
    await expect(page).toHaveURL(/head-office\/jadwal\/$/);
    await page.getByRole("main").getByRole("link", { name: "Pengaturan jadwal", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(alamatAtur + "$"));
    const jejak = page.getByRole("navigation", { name: "Jejak halaman" });
    await expect(jejak.getByRole("link", { name: "HRD" })).toHaveAttribute("href", "/head-office/dashboard-hrd/");
    await expect(jejak.getByText("Pengaturan jadwal", { exact: true })).toBeVisible();
    await page.getByRole("link", { name: "Kembali ke Jadwal" }).click();
    await page.getByRole("link", { name: "Buka Omzet Majoo" }).click();
    await expect(page.getByRole("tab", { name: "Omzet Majoo" })).toHaveAttribute("aria-selected", "true");
    await page.reload();
    await expect(page.getByRole("tab", { name: "Omzet Majoo" })).toHaveAttribute("aria-selected", "true");
  });

  test("butir 2 · Snapshot versi memakai pagination yang sama", async ({ page }) => {
    const versi = { id: 1, berlaku_mulai: hariIni, peran_penyimpan: "hrd", alasan: "Pola uji",
      disimpan_pada: hariIni + "T00:00:00Z", perubahan: [], status: "Aktif" };
    await page.route("**/rest/v1/rpc/hrd_jadwal_riwayat", (route) => route.fulfill({ json:
      route.request().postDataJSON()?.p_versi ? { ...versi, anggota: calon.map((orang) => ({ ...orang, pola: "1111100" })) } : [versi],
    }));
    await jadwal(page);
    await page.getByRole("button", { name: "Riwayat versi" }).click();
    await page.getByRole("button", { name: /Lihat versi/ }).click();
    const dialog = page.getByRole("dialog", { name: /Versi #1 · 21 Des/ });
    await ubahUkuranDialog(page, dialog, dialog.getByRole("table", { name: "Snapshot versi jadwal" }));
  });
});

test.describe("P76 akses pengaturan", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("inventory")) });
  test("butir 10 · tautan langsung menolak peran di luar HRD", async ({ page }) => {
    await page.goto("/head-office/pengaturan-jadwal/?tab=omzet");
    await expect(page.getByRole("heading", { name: "Halaman ini bukan untuk peranmu" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Omzet Majoo" })).toHaveCount(0);
  });
});
