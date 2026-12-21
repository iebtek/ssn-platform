import { mkdir } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

const utama = "/head-office/pembayaran-supplier/";
const lama = "/head-office/laporan-pembayaran/";
const wallet = "/head-office/pengaturan-wallet/";
const kueri = new URLSearchParams([
  ["nomor", "P120"], ["mulai", "2026-12-01"], ["sampai", "2026-12-18"], ["halaman", "2"],
  ["supplier", "Supplier A"], ["supplier", "Supplier B"],
  ["metode", "Transfer"], ["metode", "Tunai"],
  ["wallet", "Tercatat"], ["wallet", "Gagal"], ["tujuan", "/outlet/"],
]);
const tanggal = "2026-12-14";
const laporan = Array.from({ length: 26 }, (_, i) => ({
  id: "bayar-" + i, nomor: "P120-" + (i + 1), tanggal, supplier: i % 2 ? "Supplier A" : "Supplier B",
  faktur: ["FP-P120"], metode: i % 2 ? "transfer" : "tunai", akun: "Akun contoh",
  total: 30000, biaya_admin: 1000, status_wallet: i % 2 ? "tercatat" : "gagal", bukti: "bukti-contoh.pdf",
}));

async function bukti(page: Page, keadaan: string) {
  const lebar = page.viewportSize()!.width;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
  if (!process.env.P120_GAMBAR) return;
  const folder = "docs/modul/finance/qa-screenshot/p120";
  await mkdir(folder, { recursive: true });
  for (const gelap of [false, true]) {
    await page.locator("html").evaluate((el, nilai) => el.classList.toggle("dark", nilai), gelap);
    await page.screenshot({ path: folder + "/" + keadaan + "-" + lebar + (gelap ? "-gelap.png" : "-terang.png"),
      animations: "disabled", scale: "css" });
  }
  await page.locator("html").evaluate((el) => el.classList.remove("dark"));
}

for (const peran of ["owner", "manager", "finance", "purchasing", "inventory"] as const) {
  test.describe(peran, () => {
    test.use({ storageState: async ({}, pakai) => pakai(await storagePeran(peran)) });
    test("alias, parameter berulang dan batas akses", async ({ page }) => {
      const lebar = page.viewportSize()!.width;
      await page.setViewportSize({ width: lebar, height: lebar === 360 ? 800 : 720 });
      let siap = 0;
      let bacaan = 0;
      await page.route("**/rest/v1/ck_supplier?*", (r) => r.fulfill({ json: [
        { id: "p120-supplier", nama: "Supplier P120 contoh dengan nama yang panjang" },
      ] }));
      await page.route("**/rest/v1/ck_faktur?*", (r) => {
        siap++;
        return r.fulfill({ json: Array.from({ length: 3 }, (_, i) => ({
          id: "p120-faktur-" + i, nomor: "FP-P120-" + (i + 1), tanggal,
          dibuat_pada: tanggal + "T00:00:00Z", supplier_id: "p120-supplier",
          status: "Diterima", status_bayar: "siap_bayar", jatuh_tempo: tanggal, total: 10000 * (i + 1),
        })) });
      });
      await page.route("**/rpc/fin_laporan_pembayaran", (r) => { bacaan++; return r.fulfill({ json: laporan }); });
      await page.route("**/rpc/fin_ringkasan_wallet", (r) => r.fulfill({ json: { tersambung: false, menunggu: 2 } }));
      await page.goto(lama + "?" + kueri);

      if (peran === "inventory") {
        await expect(page.getByRole("heading", { name: "Halaman ini bukan untuk peranmu" })).toBeVisible();
        await page.goto(utama + "?tab=laporan");
        await expect(page.getByRole("heading", { name: "Halaman ini bukan untuk peranmu" })).toBeVisible();
        expect([siap, bacaan]).toEqual([0, 0]);
        await bukti(page, "akses-inventory");
        return;
      }

      await expect(page).toHaveURL((url) => url.pathname === utama && url.searchParams.get("tab") === "laporan");
      const aktual = new URL(page.url()).searchParams;
      for (const nama of ["nomor", "mulai", "sampai", "halaman", "supplier", "metode", "wallet"]) {
        expect(aktual.getAll(nama)).toEqual(kueri.getAll(nama));
      }
      expect(aktual.has("tujuan")).toBe(false);
      const tabel = page.getByRole("table", { name: "Laporan Pembayaran" });
      await expect(tabel.getByText("P120-26", { exact: true })).toBeVisible();
      await page.reload();
      await expect(tabel.getByText("P120-26", { exact: true })).toBeVisible();
      expect(siap).toBe(0);
      await bukti(page, "laporan-" + peran);

      if (peran === "purchasing") {
        await expect(page.getByRole("tab")).toHaveCount(0);
        await expect(page.getByRole("button", { name: /Coba lagi|Batalkan pembayaran/ })).toHaveCount(0);
        await page.goto(utama);
        await expect(page).toHaveURL((url) => url.searchParams.get("tab") === "laporan");
        expect(siap).toBe(0);
      } else {
        const siapDibayar = page.getByRole("tab", { name: "Siap dibayar", exact: true });
        const tabLaporan = page.getByRole("tab", { name: "Laporan", exact: true });
        await expect(tabLaporan).toHaveAttribute("aria-selected", "true");
        await siapDibayar.click();
        await expect(page.getByRole("region", { name: "Jatuh tempo", exact: true })).toBeVisible();
        await expect(page.getByRole("button", { name: /^Filter (Metode|Wallet)/ })).toHaveCount(0);
        await expect(page.getByRole("link", { name: "Lihat FP-P120-1", exact: true })).toBeVisible();
        await bukti(page, "siap-" + peran);
        await page.goBack();
        await expect(tabel.getByText("P120-26", { exact: true })).toBeVisible();
        await page.goForward();
        await expect(siapDibayar).toHaveAttribute("aria-selected", "true");
        const bantuan = page.getByRole("button", { name: "Cara menyambungkan", exact: true });
        if (peran === "owner") {
          await expect(bantuan).toHaveCount(1);
          await bantuan.focus();
          await bantuan.press("Enter");
          await expect(page.getByRole("link", { name: "Buka Pengaturan Wallet" })).toBeFocused();
          await bukti(page, "bantuan-terbuka");
          await page.keyboard.press("Escape");
          await expect(bantuan).toBeFocused();
          await expect(page.getByRole("dialog", { name: "Cara menyambungkan" })).toBeHidden();
        } else await expect(bantuan).toHaveCount(0);
      }

      if (peran !== "owner") {
        await page.goto(wallet);
        await expect(page.getByRole("heading", { name: "Halaman ini bukan untuk peranmu" })).toBeVisible();
        await bukti(page, "wallet-ditolak-" + peran);
      }
    });
  });
}

test.describe("pengaturan Owner", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });
  test("tab bertingkat dan Putuskan sesuai status serta viewport", async ({ page }) => {
    const lebar = page.viewportSize()!.width;
    await page.setViewportSize({ width: lebar, height: lebar === 360 ? 800 : 720 });
    let keadaan = "belum";
    let jumlahPutuskan = 0;
    let lanjutPutuskan!: () => void;
    const tungguPutuskan = new Promise<void>((selesai) => { lanjutPutuskan = selesai; });
    await page.route("**/rpc/hrd_m2_wallet_simpan", async (r) => {
      expect(r.request().postDataJSON().data).toEqual({ aksi: "putuskan" });
      jumlahPutuskan++;
      await tungguPutuskan;
      keadaan = "terputus";
      return r.fulfill({ status: 204 });
    });
    await page.route("**/rpc/fin_pengaturan_wallet", (r) => r.fulfill({ json: {
      status: keadaan, ada_token: keadaan !== "belum", terputus_pada: keadaan === "terputus" ? tanggal : null,
      akun: [{ id: "supplier", nama: "Akun contoh", diizinkan: true }],
    } }));
    await page.route("**/rpc/hrd_m2_wallet_pengaturan", (r) => r.fulfill({ json: [{ outlet: "00", nama: "CK", akun: null }] }));
    await page.route("**/rpc/fin_kategori_wallet_pengaturan", (r) => r.fulfill({ json: {
      pilihan: [{ id: "kategori", nama: "Contoh" }],
      supplier: [{ id: "supplier", nama: "Supplier contoh", kategori_id: "kategori", kategori_nama: "Contoh" }],
      transfer: [{ jenis: "kompensasi", kategori_id: "kategori", kategori_nama: "Contoh" }],
    } }));
    await page.route("**/rpc/fin_ringkasan_wallet", (r) => r.fulfill({ json: { menunggu: 2 } }));
    const putuskan = page.getByRole("button", { name: "Putuskan", exact: true });
    const lainnya = page.getByRole("button", { name: "Lainnya", exact: true });
    for (const [status, label] of [["belum", "Belum tersambung"], ["tersambung", "Tersambung"], ["terputus", "Terputus"]]) {
      keadaan = status;
      await page.goto(wallet + "#sambungan");
      if (status !== "belum") await page.reload();
      await expect(page.getByRole("tab", { name: "Sambungan" })).toHaveAttribute("aria-selected", "true");
      await expect(page.getByText(label, { exact: true }).locator("svg")).toHaveCount(1);
      await expect(page.locator("input[name=token]")).toHaveAttribute("type", "password");
      await bukti(page, "sambungan-" + status);
      if (status !== "tersambung") {
        await expect(putuskan).toHaveCount(0);
        continue;
      }
      if (lebar === 360) {
        await expect(putuskan).toBeHidden();
        await lainnya.click();
        await page.getByRole("menuitem", { name: "Putuskan" }).click();
      } else {
        const simpan = page.getByRole("button", { name: "Simpan", exact: true });
        expect((await putuskan.boundingBox())!.x).toBeLessThan((await simpan.boundingBox())!.x);
        await putuskan.click();
      }
      if (lebar === 360) await page.setViewportSize({ width: lebar, height: 520 });
      const dialog = page.getByRole("alertdialog", { name: "Putuskan sambungan Wallet?" });
      await expect(dialog).toBeVisible();
      await bukti(page, "konfirmasi-putuskan");
      await dialog.getByRole("button", { name: "Batal" }).click();
      await expect(page.getByText("Tersambung", { exact: true })).toBeVisible();
      if (lebar === 360) {
        await page.setViewportSize({ width: lebar, height: 800 });
        await lainnya.click();
        await page.getByRole("menuitem", { name: "Putuskan" }).click();
      } else await putuskan.click();
      await dialog.getByRole("button", { name: "Putuskan", exact: true }).click();
      try {
        await expect(dialog.getByRole("button", { name: "Batal", exact: true })).toBeDisabled();
        await expect(dialog.getByRole("button", { name: "Tutup", exact: true })).toHaveCount(0);
      } finally {
        lanjutPutuskan();
      }
      await expect(page.getByText(/Sambungan Wallet terputus sejak/)).toHaveCount(1);
    }
    expect(jumlahPutuskan).toBe(1);
    await page.getByRole("tab", { name: "Akun", exact: true }).click();
    await expect(page.getByRole("tab", { name: "Pembayaran Supplier", exact: true })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("switch", { name: "Akun contoh" })).toBeChecked();
    await bukti(page, "akun-awal");
    await page.getByRole("tab", { name: "Pembayaran Supplier", exact: true }).click();
    const akun = page.getByRole("switch", { name: "Akun contoh" });
    await expect(akun).toBeChecked();
    await bukti(page, "akun-supplier");
    await akun.click();
    await page.getByRole("tab", { name: "Pembayaran Karyawan", exact: true }).click();
    await expect(page.getByRole("combobox", { name: "Wallet outlet 00" })).toBeVisible();
    await bukti(page, "akun-karyawan");
    await page.getByRole("tab", { name: "Kategori", exact: true }).click();
    await expect(page.getByRole("combobox", { name: "Kategori Wallet Supplier contoh" })).toBeVisible();
    await bukti(page, "kategori-supplier");
    await page.getByRole("tab", { name: "Karyawan", exact: true }).click();
    await expect(page.getByText("Sama dengan transaksinya", { exact: true })).toBeVisible();
    await bukti(page, "kategori-karyawan");
    await expect(page.getByText(/Sambungan Wallet terputus sejak/)).toBeVisible();
    await page.getByRole("tab", { name: "Akun", exact: true }).click();
    await page.getByRole("tab", { name: "Pembayaran Supplier", exact: true }).click();
    await expect(akun).not.toBeChecked();
  });
});

for (const peran of ["owner", "purchasing", "manager"] as const) {
  test.describe("metode Supplier " + peran, () => {
    test.use({ storageState: async ({}, pakai) => pakai(await storagePeran(peran)) });
    test("mempertahankan pilihan lama dan menghapus metode ganda secara manual", async ({ page }) => {
      const lebar = page.viewportSize()!.width;
      await page.setViewportSize({ width: lebar, height: lebar === 360 ? 800 : 720 });
      const supplier = "1cc4f0c5-9ced-4c82-81b4-520800000001";
      const nama = "Supplier P120 contoh";
      const metode = [
        { id: "qris-1", jenis: "qris", foto_qris: "gambar-contoh.jpg" },
        { id: "transfer-1", jenis: "transfer", penyedia: "Penyedia contoh", nomor: "Contoh", atas_nama: "Supplier contoh" },
        { id: "tunai-1", jenis: "tunai" }, { id: "tunai-2", jenis: "tunai" },
      ];
      await page.route("**/rest/v1/ck_supplier?*", (r) => r.fulfill({ json: [{
        id: supplier, nama, telepon: "uji", kota: "Contoh", status: "aktif", termin_hari: 1,
      }] }));
      await page.route("**/rpc/ck_rincian_metode_supplier", (r) => r.fulfill({ json: { metode, riwayat: [], revisi: 7 } }));
      await page.route("**/rpc/ck_simpan_supplier", (r) => {
        expect(r.request().postDataJSON().data.revisi_metode_bayar).toBe(7);
        expect(r.request().postDataJSON().data.metode_bayar.map((m: { id: string }) => m.id)).toEqual(["qris-1", "transfer-1", "tunai-2"]);
        return r.fulfill({ json: supplier });
      });
      await page.goto("/central-kitchen/supplier/");
      await page.getByRole("row").filter({ hasText: nama }).getByRole("button", { name: /Ubah/ }).click();
      const ganda = page.getByText("Ganda, hapus salah satu", { exact: true });
      await expect(ganda).toHaveCount(2);
      if (peran === "owner") await bukti(page, "supplier-ganda");
      await page.getByRole("button", { name: "Tambah metode", exact: true }).click();
      const dialog = page.getByRole("dialog", { name: "Tambah metode" });
      await expect(dialog.getByRole("button", { name: "Terapkan", exact: true })).toBeDisabled();
      await dialog.getByRole("combobox", { name: "Metode bayar" }).click();
      for (const jenis of ["QRIS", "Transfer", "Tunai"]) {
        await expect(page.getByRole("option", { name: jenis + " · Sudah ada" })).toHaveAttribute("aria-disabled", "true");
      }
      await page.keyboard.press("Escape");
      if (peran === "owner") {
        if (lebar === 360) await page.setViewportSize({ width: lebar, height: 520 });
        await bukti(page, "tambah-metode");
        if (lebar === 360) await page.setViewportSize({ width: lebar, height: 800 });
      }
      await dialog.getByRole("button", { name: "Batal", exact: true }).click();
      await page.getByRole("button", { name: "Hapus Tunai", exact: true }).first().click();
      await expect(ganda).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Hapus Tunai", exact: true })).toHaveCount(1);
      if (peran === "owner") await bukti(page, "supplier-setelah-hapus");
      await page.getByRole("button", { name: "Simpan", exact: true }).click();
      await expect(page.getByText("Supplier tersimpan.", { exact: true })).toBeVisible();
    });
  });
}

test.describe("tautan laporan sebelum login", () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test("setelah login Purchasing kembali ke alias dan filter asal", async ({ page }) => {
    await page.goto(lama + "?" + kueri);
    await expect(page).toHaveURL(/\/masuk\/$/);
    await expect.poll(() => page.evaluate(() => sessionStorage.getItem("ssn-kembali")?.startsWith("/head-office/laporan-pembayaran/?"))).toBe(true);
    const sesi = await storagePeran("purchasing");
    const penyimpanan = sesi.origins.find(({ origin }: { origin: string }) => origin === new URL(page.url()).origin)?.localStorage
      ?? sesi.origins[0].localStorage;
    await page.evaluate((data: { name: string; value: string }[]) => {
      for (const { name, value } of data) localStorage.setItem(name, value);
    }, penyimpanan);
    await page.reload();
    await expect(page).toHaveURL((url) => url.pathname === utama && url.searchParams.get("tab") === "laporan");
    expect(new URL(page.url()).searchParams.getAll("supplier")).toEqual(["Supplier A", "Supplier B"]);
    await expect(page.getByRole("tab")).toHaveCount(0);
  });
});
