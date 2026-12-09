import { expect, test, type Page } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { sesiUji, storageUji } from "./local-auth.mjs";

const rpc = (page: Page, fungsi: string, json: unknown) =>
  page.route("**/rest/v1/rpc/" + fungsi, (r) => r.fulfill({ json }));

async function bukti(page: Page, nama: string) {
  const folder = process.env.P29_BUKTI;
  if (!folder) return;
  await mkdir(folder, { recursive: true });
  await page.screenshot({ path: `${folder}/${nama}-${page.viewportSize()?.width}.png`, animations: "disabled" });
}

test("P29 · Uji link gagal di tempat dan respons proteksi membuka dialog tersendiri", async ({ browser }, info) => {
  const sesi = await sesiUji("qa-p29-sumber", "owner", true);
  const context = await browser.newContext({ ...info.project.use, storageState: storageUji(sesi) });
  try {
    const page = await context.newPage();
    const kategori = { id: "kategori-uji", nama: "Prosedur Gudang", target: "semua", wajib: false, langkah: null,
      template_spk: false, aktif: true, drive_id: "folder-contoh", jumlah_dokumen: 5 };
    const template = { ...kategori, id: "template-uji", nama: "Template SPK", template_spk: true, target: null, drive_id: "dokumen-contoh" };
    await rpc(page, "hrd_sumber_dokumen", [kategori, template]);
    await page.route("**/functions/v1/dokumen-sinkron", async (r) => {
      const headers = { "access-control-allow-origin": "*",
        "access-control-allow-headers": "authorization, apikey, x-client-info, content-type" };
      if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers });
      const data = r.request().postDataJSON();
      if (data.aksi === "uji") {
        expect(data).toMatchObject({ template_spk: false, target: "central_kitchen", wajib: true, langkah: 2 });
        return r.fulfill({ status: 400, headers, json: { galat: "Folder belum dibagikan ke akun robot." } });
      }
      expect(data).toMatchObject({ id: kategori.id, aktif: false });
      return r.fulfill({ status: 400, headers, json: { galat: "Sumber Template SPK masih dipakai dan tidak bisa dinonaktifkan." } });
    });
    await page.goto("/head-office/sumber-dokumen/");
    await expect(page.getByRole("button", { name: "Sinkron sekarang" })).toHaveCount(1);
    await expect(page.getByRole("button", { name: "Nonaktifkan Template SPK" })).toBeDisabled();
    await page.getByRole("button", { name: "Ubah Template SPK" }).click();
    const pengaturanSPK = page.getByRole("dialog", { name: /Ubah kategori.*Template SPK/ });
    await expect(pengaturanSPK.getByRole("switch", { name: "Sumber Template SPK" })).toBeChecked();
    await expect(pengaturanSPK.getByRole("button", { name: "Nonaktifkan" })).toBeDisabled();
    await pengaturanSPK.getByRole("button", { name: "Batal" }).click();
    await page.getByRole("button", { name: "Ubah Prosedur Gudang" }).click();
    const editor = page.getByRole("dialog", { name: /Ubah kategori.*Prosedur Gudang/ });
    const ck = editor.getByRole("radio", { name: "Central Kitchen" });
    await ck.click();
    await expect(ck).toBeChecked();
    await expect(editor.getByRole("radio", { name: "Semua", exact: true })).not.toBeChecked();
    await editor.getByRole("switch", { name: "Wajib dibaca" }).click();
    await editor.getByRole("switch", { name: "Ikut onboarding" }).click();
    await editor.getByRole("button", { name: "Uji link" }).click();
    await expect(editor.getByRole("alert")).toHaveText("Folder belum dibagikan ke akun robot.");
    await expect(editor.getByRole("alert")).toHaveClass(/text-destructive/);
    expect(await editor.evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(await editor.evaluate((el) => el.clientWidth));
    await bukti(page, "sumber-uji-gagal");
    await editor.getByRole("button", { name: "Nonaktifkan" }).click();
    const konfirmasi = page.getByRole("dialog", { name: /Nonaktifkan.*Prosedur Gudang/ });
    await expect(konfirmasi.getByText("5 dokumen", { exact: true })).toBeVisible();
    await konfirmasi.getByRole("button", { name: "Nonaktifkan" }).click();
    const ditolak = page.getByRole("dialog", { name: "Tidak bisa dinonaktifkan" });
    await expect(ditolak).toContainText("Tandai kategori lain");
    await ditolak.getByRole("button", { name: "Mengerti" }).click();
    await expect(ditolak).toHaveCount(0);
  } finally {
    await context.close();
  }
});

test("P29 · Kop Seblak Ngambek muncul pada pratinjau dan lembar cetak SPK", async ({ browser }, info) => {
  const sesi = await sesiUji("qa-p29-spk", "manager", true);
  const context = await browser.newContext({ ...info.project.use, storageState: storageUji(sesi) });
  try {
    const page = await context.newPage();
    await rpc(page, "peran_saya", "crew");
    await rpc(page, "hrd_team_outlet", true);
    await rpc(page, "hrd_status_pengajuan", null);
    await rpc(page, "hrd_data_diri", { id: "UJI-P29", nama_lengkap: "Karyawan Contoh", jabatan: "Staff",
      outlet_id: "03", outlet: "Outlet Contoh" });
    await rpc(page, "hrd_spk_saya", { id: "spk-uji", versi: 1, isi: [{ jenis: "paragraf", teks: "Isi SPK contoh." }],
      ditandatangani: "2026-12-09T06:00:00+07:00", png: "", sidik: "uji" });
    await page.goto("/outlet/data-diri/");
    await expect(page.getByText(/^Versi 1 · Ditandatangani/)).toBeVisible();
    await page.getByRole("button", { name: "Lihat salinan SPK" }).click();
    const pratinjau = page.getByRole("article", { name: "Pratinjau cetak SPK" });
    await expect(pratinjau.getByRole("img", { name: "Logo Seblak Ngambek" })).toHaveAttribute("src", "/brand/logo.png");
    await expect.poll(() => pratinjau.getByRole("img", { name: "Logo Seblak Ngambek" }).evaluate(
      (img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    await expect(pratinjau.getByText("HRD", { exact: true })).toBeVisible();
    await expect(pratinjau.getByRole("heading", { name: "Surat Perjanjian Kerja" })).toBeVisible();
    await pratinjau.locator("header").evaluate((el) => el.scrollIntoView({ block: "center" }));
    await expect(pratinjau.locator("header")).toBeInViewport({ ratio: 1 });
    const warna = await pratinjau.getByText("Seblak Ngambek", { exact: true }).evaluate((el) => getComputedStyle(el).color);
    await expect(pratinjau.locator("header")).toHaveCSS("border-bottom-color", warna);
    const folder = process.env.P29_BUKTI;
    if (folder) {
      await mkdir(folder, { recursive: true });
      await pratinjau.locator("header").screenshot({ path: `${folder}/kop-spk-${page.viewportSize()?.width}.png` });
    }
    await page.emulateMedia({ media: "print" });
    const cetak = page.getByRole("article", { name: "Lembar cetak SPK" });
    await expect(cetak.getByRole("img", { name: "Logo Seblak Ngambek" })).toBeVisible();
    await expect(cetak.getByText("Seblak Ngambek", { exact: true })).toBeVisible();
  } finally {
    await context.close();
  }
});
