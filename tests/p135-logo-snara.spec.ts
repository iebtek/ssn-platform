import { mkdir, readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

const folderQA = "docs/modul/ui/qa-screenshot/p135";
const referensi = "docs/modul/ui/referensi-logo-snara";

type Lokasi = "00" | "03" | "kosong" | "gagal";

async function siapkanCrew(page: Page, lokasi: Lokasi, tahan?: Promise<void>, tim = true) {
  const panggilan = { jumlah: 0 };
  for (const [nama, json] of Object.entries({
    peran_saya: "crew", hrd_team_outlet: tim, hrd_boleh_ajukan_kompensasi: false, hrd_pengumuman: [],
  })) await page.route("**/rpc/" + nama, (rute) => rute.fulfill({ json }));
  await page.route("**/rpc/hrd_data_diri", async (rute) => {
    panggilan.jumlah += 1;
    await tahan;
    if (lokasi === "gagal") return rute.fulfill({ status: 500, json: { code: "XX000", message: "GALAT_UJI" } });
    await rute.fulfill({ json: lokasi === "kosong" ? null
      : { id: "p135-crew", nama_lengkap: "Karyawan Uji", outlet_id: lokasi, outlet: "Lokasi Uji" } });
  });
  return panggilan;
}

async function pakaiTema(page: Page, tema: "light" | "dark") {
  await page.addInitScript((pilihan) => {
    localStorage.setItem("ssn-theme", pilihan);
    if (!localStorage.getItem("ssn-sidebar-aplikasi")) localStorage.setItem("ssn-sidebar-aplikasi", "terbuka");
  }, tema);
}

async function bukaMenu(page: Page) {
  const toggle = page.locator('[data-sidebar="trigger"]');
  await expect(toggle).toBeVisible();
  if (await toggle.getAttribute("aria-expanded") !== "true") await toggle.click();
}

async function foto(page: Page, nama: string) {
  if (process.env.P135_GAMBAR !== "1" || !test.info().project.name.startsWith("chromium")) return;
  await mkdir(folderQA, { recursive: true });
  await page.screenshot({
    path: folderQA + "/" + nama + "-" + page.viewportSize()!.width + ".png", animations: "disabled", scale: "css",
    mask: [page.getByRole("button", { name: /Menu akun/ })], maskColor: "#888888",
  });
}

async function periksaLogo(page: Page, snara: boolean, keadaan: string) {
  await bukaMenu(page);
  const logo = page.getByRole("img", { name: snara ? "Snara Food" : "Seblak Ngambek", exact: true });
  const lain = page.getByRole("img", { name: snara ? /Seblak Ngambek/ : "Snara Food" });
  await expect(logo).toBeVisible();
  await expect(logo).toHaveJSProperty("naturalWidth", snara ? 620 : 920);
  await expect(lain).toHaveCount(0);
  const tautan = page.getByRole("link", { name: new RegExp("^Logo " + (snara ? "Snara Food" : "Seblak Ngambek")) });
  expect((await tautan.boundingBox())!.height).toBe(64);
  if (snara) {
    await expect(logo).toHaveCSS("width", "125px");
    await expect(logo).toHaveCSS("height", "42px");
    await expect(logo).toHaveCSS("border-radius", "0px");
  }
  await foto(page, keadaan + "-terbuka");
  if (page.viewportSize()!.width < 768) return;
  await page.locator('[data-sidebar="trigger"]').click();
  const simbol = page.getByRole("img", { name: snara ? "Snara Food" : "Kepala maskot Seblak Ngambek", exact: true });
  await expect(simbol).toHaveCSS("width", "32px");
  await expect(simbol).toHaveCSS("height", "32px");
  await expect(simbol).toHaveJSProperty("naturalWidth", snara ? 158 : 192);
  await foto(page, keadaan + "-ciut");
}

test.describe("P135 · Logo menu samping", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

  test("berkas logo sama persis dengan yang disetujui", async ({ request }) => {
    for (const nama of ["logo-snara-food-panjang.png", "logo-snara-food-simbol.png"]) {
      const respons = await request.get("/brand/" + nama);
      expect((await respons.body()).equals(await readFile(referensi + "/" + nama))).toBe(true);
    }
  });

  for (const tema of ["light", "dark"] as const) {
    const warna = tema === "light" ? "terang" : "gelap";

    for (const [nama, alamat, snara] of [
      ["central-kitchen", "/central-kitchen/", true],
      ["head-office", "/head-office/", false],
    ] as const) {
      test(nama + " · " + warna, async ({ page }) => {
        await pakaiTema(page, tema);
        await page.goto(alamat);
        await periksaLogo(page, snara, nama + "-" + warna);
      });
    }

    for (const [nama, lokasi, snara] of [
      ["crew-ck", "00", true],
      ["crew-outlet", "03", false],
      ["crew-tanpa-data", "kosong", false],
      ["crew-gagal-baca", "gagal", false],
    ] as const) {
      test(nama + " · " + warna, async ({ page }) => {
        await pakaiTema(page, tema);
        await siapkanCrew(page, lokasi);
        await page.goto("/outlet/");
        await periksaLogo(page, snara, nama + "-" + warna);
      });
    }

    test("masuk tetap Seblak Ngambek · " + warna, async ({ browser }, info) => {
      const page = await browser.newPage({ ...info.project.use, storageState: { cookies: [], origins: [] } });
      try {
        await pakaiTema(page, tema);
        await page.goto("/masuk/");
        await expect(page.getByRole("img", { name: "Seblak Ngambek" })).toBeVisible();
        await expect(page.getByRole("img", { name: "Snara Food" })).toHaveCount(0);
        await foto(page, "masuk-" + warna);
      } finally {
        await page.close();
      }
    });
  }

  for (const [lokasi, snara] of [["00", true], ["03", false]] as const) {
    test("data lambat tidak memunculkan logo salah · lokasi " + lokasi, async ({ page }) => {
      let lepas = () => {};
      const tahan = new Promise<void>((selesai) => { lepas = selesai; });
      await pakaiTema(page, "light");
      await siapkanCrew(page, lokasi, tahan);
      await page.goto("/outlet/");
      await bukaMenu(page);
      const ruang = page.locator('[data-logo="menunggu"]');
      await expect(ruang).toBeVisible();
      expect((await ruang.boundingBox())!.height).toBe(64);
      await expect(page.getByRole("img", { name: /Seblak Ngambek|Snara Food/ })).toHaveCount(0);
      const pemilih = page.getByRole("button", { name: /^Pilih workspace/ });
      const sebelum = (await pemilih.boundingBox())!.y;
      await foto(page, "crew-menunggu-lokasi-" + lokasi);
      lepas();
      await expect(page.getByRole("img", { name: snara ? "Snara Food" : "Seblak Ngambek", exact: true })).toBeVisible();
      expect((await pemilih.boundingBox())!.y).toBe(sebelum);
    });
  }

  for (const [lokasi, snara] of [["00", true], ["03", false]] as const) {
    test("kerangka Crew di alamat Central Kitchen · lokasi " + lokasi, async ({ page }) => {
      await pakaiTema(page, "light");
      await siapkanCrew(page, lokasi);
      await page.goto("/central-kitchen/");
      await expect(page.getByRole("heading", { name: "Halaman ini bukan untuk peranmu" })).toBeVisible();
      await periksaLogo(page, snara, "crew-alamat-ck-" + lokasi);
    });
  }

  test("akun di luar team outlet tidak meminta lokasi", async ({ page }) => {
    await pakaiTema(page, "light");
    const panggilan = await siapkanCrew(page, "00", undefined, false);
    await page.goto("/outlet/");
    await periksaLogo(page, false, "bukan-team-outlet");
    expect(panggilan.jumlah).toBe(0);
  });

  test("lokasi tidak diminta ulang saat pindah halaman", async ({ page }) => {
    await pakaiTema(page, "light");
    const panggilan = await siapkanCrew(page, "00");
    await page.route("**/rpc/peran_saya", (rute) => rute.fulfill({ json: "owner" }));
    const logo = page.getByRole("img", { name: "Snara Food" });
    await page.goto("/outlet/pengumuman/");
    await bukaMenu(page);
    await expect(logo).toBeVisible();
    expect(panggilan.jumlah).toBe(1);

    for (let putaran = 0; putaran < 2; putaran += 1) {
      await bukaMenu(page);
      await page.getByRole("button", { name: /^Pilih workspace/ }).click();
      await page.getByRole("menuitem", { name: /^Head Office / }).click();
      await expect(page.getByRole("navigation", { name: "Jejak halaman" })).toContainText("Head Office");
      await page.goBack();
      await expect(page).toHaveURL(/\/outlet\/pengumuman\/$/);
      await bukaMenu(page);
      await expect(logo).toBeVisible();
    }
    expect(panggilan.jumlah).toBe(1);
  });
});
