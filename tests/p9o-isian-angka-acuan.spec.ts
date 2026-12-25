import { acuanContohUntukTes } from "./p11c-contoh-fixture";
import { expect, test, type Locator, type Page } from "@playwright/test";

async function posisiKursor(isian: Locator, posisi?: number) {
  await isian.focus();
  await isian.evaluate((el: HTMLInputElement, posisi) => {
    const kursor = posisi ?? el.value.length;
    el.setSelectionRange(kursor, kursor);
  }, posisi);
}

async function hapusNol(isian: Locator) {
  await expect(isian).toHaveValue("25.000");
  await posisiKursor(isian);
  await isian.press("Backspace");
  await expect(isian).toHaveValue("2.500");
  expect(await isian.evaluate((el: HTMLInputElement) => el.selectionStart)).toBe(5);
}

async function cekKetikan(page: Page, isian: Locator, browserName: string) {
  await isian.clear();
  await expect(isian).toHaveAttribute("aria-invalid", "true");
  await expect(isian).toHaveAccessibleDescription("Isi angka.");
  expect(await isian.evaluate((el: HTMLInputElement) => el.validationMessage)).toBe("Isi angka.");
  await isian.pressSequentially("25000");
  await expect(isian).toHaveValue("25.000");
  await expect(isian).toHaveAttribute("aria-invalid", "false");

  await posisiKursor(isian, 1);
  await isian.pressSequentially("abc- ");
  await expect(isian).toHaveValue("25.000");
  await posisiKursor(isian);
  await isian.press("Space");
  await expect(isian).toHaveValue("25.000");

  if (browserName === "chromium") {
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    for (const teks of ["12a", " 12", "-12"]) {
      await page.evaluate((v) => navigator.clipboard.writeText(v), teks);
      await isian.evaluate((el) => {
        delete el.dataset.tempelanUji;
        el.addEventListener("paste", (event) => {
          el.dataset.tempelanUji = event.clipboardData?.getData("text/plain");
        }, { once: true });
      });
      await isian.press("ControlOrMeta+V");
      await expect(isian).toHaveAttribute("data-tempelan-uji", teks);
      await expect(isian).toHaveValue("25.000");
    }
  }

  await isian.clear();
  await isian.pressSequentially("12,5");
  await expect(isian).toHaveValue("12,5");
}

const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const modal = (page: Page, label: string) => page.locator("[data-kotak-ringkasan] > div")
  .filter({ has: page.getByText(label, { exact: true }) }).locator("dd");

test("Acuan Produksi mengelompokkan ulang takaran dan hasil serta menghitung modal", async ({ page, browserName }) => {
  await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
  await acuanContohUntukTes(page);
  await page.goto("/central-kitchen/acuan-produksi/");
  await tombol(page, "Ubah [Contoh] Bumbu Kencur").click();
  const hasil = page.getByRole("textbox", { name: "Hasil standar per batch", exact: true });
  const takaran = page.getByRole("textbox", { name: "Takaran [Contoh] Minyak Goreng", exact: true });
  const modalResep = modal(page, "Modal per 100 g");
  const modalAwal = await modalResep.innerText();
  await hapusNol(hasil);
  await expect(modalResep).toHaveText(/^Rp[\d.]+$/);
  await expect(modalResep).not.toHaveText(modalAwal);

  await takaran.fill("25000");
  const modalSebelumHapus = await modalResep.innerText();
  await hapusNol(takaran);
  await expect(modalResep).toHaveText(/^Rp[\d.]+$/);
  await expect(modalResep).not.toHaveText(modalSebelumHapus);
  const lebar = page.viewportSize()!.width;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
  if (process.env.P9O_GAMBAR && browserName === "chromium") {
    await takaran.blur();
    const sidebar = tombol(page, "Buka atau tutup menu");
    if (lebar === 1280 && await sidebar.getAttribute("aria-expanded") === "true") await sidebar.click();
    const simpanGambar = (nama: string) => page.screenshot({
      path: "docs/modul/produksi-ck/qa-screenshot/p9o/" + lebar + "-" + nama + ".png",
      animations: "disabled",
    });
    await hasil.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await simpanGambar("acuan-produksi");
    if (lebar === 360) {
      await modalResep.evaluate((el) => el.scrollIntoView({ block: "center" }));
      await simpanGambar("modal-resep");
    }
  }
  await cekKetikan(page, hasil, browserName);
  await cekKetikan(page, takaran, browserName);
});

test("Acuan Packing mengelompokkan ulang jumlah dan menghitung modal", async ({ page, browserName }) => {
  await acuanContohUntukTes(page);
  await page.goto("/central-kitchen/acuan-packing/");
  await tombol(page, "Lihat [Contoh] Botol 150 ml").click();
  await tombol(page, "Ubah").click();
  const jumlah = page.getByRole("textbox", { name: "Jumlah [Contoh] Botol 150 ml", exact: true });
  const modalPacking = modal(page, "Modal per botol");
  await jumlah.fill("25000");
  const modalAwal = await modalPacking.innerText();
  await hapusNol(jumlah);
  await expect(modalPacking).toHaveText(/^Rp[\d.]+$/);
  await expect(modalPacking).not.toHaveText(modalAwal);
  await cekKetikan(page, jumlah, browserName);
});

test("Frekuensi opname memvalidasi tanggal bulanan 1–31", async ({ page }) => {
  await page.goto("/central-kitchen/bahan-baku/");
  await tombol(page, "Buat bahan baku").click();
  await page.getByRole("switch", { name: "Monitor", exact: true }).click();
  await tombol(page, "Atur frekuensi").click();
  const dialog = page.getByRole("dialog", { name: "Frekuensi opname" });
  await dialog.getByRole("combobox").first().click();
  await page.getByRole("option", { name: "bulan", exact: true }).click();
  await dialog.getByRole("combobox").nth(1).click();
  await page.getByRole("option", { name: "Tanggal", exact: true }).click();
  const tanggal = dialog.getByRole("textbox", { name: "Tanggal", exact: true });
  const terapkan = dialog.getByRole("button", { name: "Terapkan" });
  await tanggal.fill("32");
  await expect(terapkan).toBeDisabled();
  await tanggal.fill("31");
  await expect(tanggal).toHaveValue("31");
  await tanggal.pressSequentially("a, -");
  await expect(tanggal).toHaveValue("31");
  await expect(terapkan).toBeEnabled();
  await terapkan.click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("main").getByText("Setiap 1 bulan pada tanggal 31.", { exact: true })).toBeVisible();
});
