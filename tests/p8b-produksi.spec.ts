import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

const bumbu = "[Contoh] Bumbu Kencur";
const adonan = "[Contoh] Adonan Wonton";
const wonton = "[Contoh] Wonton";
const ruta = "/central-kitchen/";
const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("inventory")) });

async function menuProduksi(page: Page, menu: string) {
  const sidebar = tombol(page, "Buka atau tutup menu");
  if (await sidebar.getAttribute("aria-expanded") !== "true") await sidebar.click();
  const nav = page.getByRole("navigation", { name: "Menu Central Kitchen", exact: true });
  const grup = nav.getByRole("button", { name: "Produksi", exact: true });
  if (await grup.getAttribute("aria-expanded") !== "true") await grup.click();
  await nav.getByRole("link", { name: menu, exact: true }).click();
  await expect(page.getByRole("heading", { name: menu, exact: true, level: 1 })).toBeVisible();
}

async function pilih(page: Page, label: string, nilai: string) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("option", { name: nilai, exact: true }).click();
}

async function tanggal(page: Page, label: string, iso: string) {
  const tombolTanggal = page.getByLabel(label, { exact: true });
  await tombolTanggal.click();
  const dialog = page.getByRole("dialog", { name: "Pilih tanggal", exact: true });
  const [tahun, bulan, hari] = iso.split("-").map(Number);
  const fmt = new Intl.DateTimeFormat("id-ID", { month: "long", timeZone: "UTC" });
  const bulanTarget = fmt.format(new Date(iso + "T00:00:00Z"));
  const judul = (await dialog.getByRole("region").getAttribute("aria-label"))!.split(" ");
  const bulanKini = Array.from({ length: 12 }, (_, i) => fmt.format(new Date(Date.UTC(tahun, i, 1)))).indexOf(judul[0]);
  const selisih = (tahun - Number(judul[1])) * 12 + bulan - 1 - bulanKini;
  for (let i = 0; i < Math.abs(selisih); i++) await dialog.getByRole("button", { name: selisih < 0 ? "Bulan sebelumnya" : "Bulan berikutnya" }).click();
  await dialog.getByRole("button", { name: hari + " " + bulanTarget + " " + tahun, exact: true }).click();
}

for (const tema of ["terang", "gelap"]) {
  test("P8b · rencana, log dan packing · " + tema, async ({ page, viewport }) => {
    const aksi = (nama: string) => tombol(page, nama);
    const permintaanCK: string[] = [];
    page.on("request", (r) => {
      const path = new URL(r.url()).pathname;
      if (/^\/rest\/v1\/(rpc\/)?ck_/.test(path)) permintaanCK.push(path);
    });
    const tangkap = async (nama: string) => {
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport!.width);
      await expect(page.locator("main")).not.toContainText(/\bHPP\b|margin|PPIC/i);
      if (tema === "terang" && process.env.P8B_SCREENSHOTS &&
        (process.env.P8B_SCREENSHOTS !== "rencana" || nama.startsWith("rencana-"))) {
        const folder = "docs/modul/produksi-ck/qa-screenshot/p8b/";
        if (nama === "log-form" || nama === "log-packing")
          await page.screenshot({ path: folder + nama + "-rincian-" + viewport!.width + ".png", animations: "disabled" });
        await page.evaluate(() => {
          (document.activeElement as HTMLElement | null)?.blur();
          document.querySelector("main > .overflow-y-auto")?.scrollTo({ top: 0, behavior: "instant" });
        });
        if (nama === "rencana-form" && viewport!.width === 360) {
          await page.getByRole("table", { name: "Produk Dipilih" }).evaluate((tabel) => {
            const [produk, , pic] = tabel.querySelectorAll("thead th");
            tabel.parentElement!.scrollLeft = (pic as HTMLElement).offsetLeft - (produk as HTMLElement).offsetWidth;
          });
        }
        await page.screenshot({ path: folder + nama + "-" + viewport!.width + ".png", animations: "disabled" });
      }
    };
    const tanpaPelanggaran = async () => {
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([]);
    };
    const kemarin = new Date();
    kemarin.setDate(kemarin.getDate() - 1);
    const hari = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" });
    await page.goto(ruta + "rencana-produksi/");
    await expect(page.getByText("Prototipe · data contoh, belum tersimpan")).toBeVisible();
    if (tema === "gelap") await page.getByRole("button", { name: "Ganti tema terang atau gelap" }).click();
    if (tema === "gelap") await expect(page.locator("html")).toHaveClass(/dark/);
    else await expect(page.locator("html")).not.toHaveClass(/dark/);
    await tangkap("rencana-daftar");
    await tanggal(page, "Tanggal Produksi", hari.format(kemarin));
    await expect(page.locator("main").getByRole("alert")).toContainText("sebelum hari ini");
    await tanggal(page, "Tanggal Produksi", hari.format(new Date()));

    await aksi("Atur Rencana").click();
    await aksi("Atur Barang").click();
    const picker = page.getByRole("dialog", { name: "Atur Barang" });
    await expect(picker.getByRole("checkbox")).toHaveCount(3);
    await picker.getByRole("checkbox", { name: adonan, exact: true }).check();
    await aksi("Terapkan").click();
    await page.getByRole("textbox", { name: "Batch " + adonan, exact: true }).fill("0");
    await aksi("Simpan Rencana").click();
    await expect(page.locator("main").getByRole("alert")).toContainText("batch minimal 1");
    await page.getByRole("textbox", { name: "Batch " + adonan, exact: true }).fill("1");
    await page.getByRole("textbox", { name: "Batch " + wonton, exact: true }).fill("6");
    const pic = page.getByRole("textbox", { name: "PIC " + adonan, exact: true });
    await expect(pic).toHaveValue("");
    await expect(pic).toHaveAccessibleDescription("0/40");
    await aksi("Simpan Rencana").click();
    await expect(page.locator("main").getByRole("alert")).toContainText("PIC");
    await aksi("Simpan Draf").click();
    await expect(page.getByRole("status")).toContainText("Draf rencana tersimpan.");
    await aksi("Atur Rencana").click();
    await expect(pic).toHaveValue("");
    await pic.fill("U".repeat(41));
    await expect(pic).toHaveValue("U".repeat(40));
    await expect(pic).toHaveAccessibleDescription("40/40");
    await pic.fill("[Contoh] Tim Olah");
    await expect(pic).toHaveAccessibleDescription("17/40");
    await tangkap("rencana-form");
    await tanpaPelanggaran();
    await aksi("Simpan Rencana").click();
    await expect(page.getByRole("status")).toContainText("Rencana produksi tersimpan.");
    await expect(page.getByRole("cell", { name: "[Contoh] Tim Olah", exact: true })).toBeVisible();
    await tangkap("rencana-daftar");
    await aksi("Void " + adonan).click();
    await page.getByLabel("Alasan Void").fill("Rencana contoh dibatalkan");
    await aksi("Void Rencana").click();
    await expect(page.getByRole("status")).toContainText("di-Void");

    await menuProduksi(page, "Log Produksi");
    const kartu = page.locator("[data-slot=card]").filter({ has: page.getByRole("heading", { name: wonton, exact: true }) });
    const kartuBumbu = page.locator("[data-slot=card]").filter({ has: page.getByRole("heading", { name: bumbu, exact: true }) });
    await expect(kartuBumbu.getByRole("button", { name: "Lanjutkan", exact: true })).toBeVisible();
    await tangkap("log-hari-ini");
    await kartu.getByRole("button", { name: "Catat Hasil" }).click();
    await aksi("Simpan Draf").click();
    await expect(page.getByRole("status")).toContainText("tersimpan sebagai draf");
    const id = (await kartu.getByText(/^LP-/).textContent())!.trim();
    await kartu.getByRole("button", { name: "Lanjutkan", exact: true }).click();
    await page.getByRole("textbox", { name: "Hasil Real", exact: true }).fill("2400");
    await pilih(page, "Status Produksi", "Olah");
    await pilih(page, "QC Olah", "Tidak Lolos");
    await aksi("Simpan Final").click();
    await expect(page.locator("main").getByRole("alert")).toContainText("Isi Catatan");
    await page.getByLabel("Catatan", { exact: true }).fill("Contoh pemeriksaan produksi");
    await tangkap("log-form");
    await tanpaPelanggaran();
    await aksi("Simpan Final").click();
    await aksi("Ya, Simpan").click();
    await expect(page.getByRole("heading", { name: "Bahan Berkurang" })).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: "Stok tidak cukup" })).toContainText(adonan);
    await expect(page.getByRole("status").filter({ hasText: "Stok tidak cukup" })).toContainText("36.000 g");
    await expect(page.getByText(id, { exact: true })).toBeVisible();
    await kartu.getByRole("button", { name: "Ubah Log" }).click();
    await expect(page.locator("[data-kepala-detail]")).toContainText(id);
    await expect(aksi("Simpan Draf")).toHaveCount(0);
    await page.getByRole("link", { name: "Kembali ke Log Produksi" }).click();

    await menuProduksi(page, "Rencana Produksi");
    await aksi("Atur Rencana").click();
    await expect(page.getByRole("textbox", { name: "Batch " + wonton, exact: true })).toBeDisabled();
    await expect(page.getByRole("textbox", { name: "Batch " + bumbu, exact: true })).toBeEnabled();

    await menuProduksi(page, "Log Produksi");
    await page.getByRole("button", { name: /^Lanjutan \(1\)$/ }).click();
    await aksi("Lanjutkan Packing").click();
    await expect(page.getByRole("combobox", { name: "Sesuai Resep" })).toHaveCount(0);
    await aksi("Simpan Draf").click();
    await aksi("Lanjutkan Draf Packing").click();
    await page.getByRole("textbox", { name: "Hasil Packing", exact: true }).fill("100");
    await pilih(page, "Status Produksi", "Selesai");
    await pilih(page, "QC Packing", "Tidak Lolos");
    await page.getByRole("textbox", { name: "Jumlah Tidak Lolos", exact: true }).fill("101");
    await aksi("Simpan Final").click();
    await expect(page.locator("main").getByRole("alert")).toContainText("tidak melebihi hasil packing");
    await page.getByRole("textbox", { name: "Jumlah Tidak Lolos", exact: true }).fill("20");
    await page.getByLabel("Catatan", { exact: true }).fill("Contoh gagal sebagian");
    await tangkap("log-packing");
    await aksi("Simpan Final").click();
    await aksi("Ya, Simpan").click();
    await expect(page.getByRole("status").filter({ hasText: "Pratinjau Stok Terbuang Gagal QC" })).toContainText("20 g");
    await expect(page.getByRole("button", { name: /^Lanjutan \(0\)$/ })).toBeVisible();

    await aksi("Produk di Luar Rencana").click();
    await pilih(page, "Produk", adonan);
    await expect(page.getByRole("combobox", { name: "Prioritas" })).toContainText("Urgent");
    await tangkap("log-urgent");
    await aksi("Simpan Draf").click();
    await expect(page.getByRole("status").filter({ hasText: "tersimpan sebagai draf" })).toBeVisible();
    const produkUrgent = page.locator("[data-slot=card]").filter({ has: page.getByRole("heading", { name: adonan, exact: true }) });
    await page.getByRole("button", { name: /^Hari Ini/ }).click();
    await expect(produkUrgent.getByRole("button", { name: "Lanjutkan" })).toBeVisible();
    expect(permintaanCK).toEqual([]);
  });
}

test("P8b · peran di luar CK tidak dapat membuka rute", async ({ browser, baseURL, viewport }) => {
  const context = await browser.newContext({ baseURL, viewport, storageState: await storagePeran("hrd") });
  try {
    const page = await context.newPage();
    for (const slug of ["rencana-produksi", "log-produksi"]) {
      await page.goto(ruta + slug + "/");
      await expect(page.getByRole("heading", { name: "Halaman ini bukan untuk peranmu" })).toBeVisible();
    }
  } finally { await context.close(); }
});
