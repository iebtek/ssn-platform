import { mkdir } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { sesiUji, storageUji } from "./local-auth.mjs";

const sumber = ["hrd_m2_daftar", "hrd_daftar_maintenance", "hrd_checkpoint_hari", "hrd_p57_kompensasi"] as const;
const kartu = [
  ["HRD", "Verifikasi", "/head-office/verifikasi-pengajuan/?status=menunggu", "6 pengajuan"],
  ["Maintenance", "Buka laporan", "/head-office/maintenance/", "0 laporan"],
  ["Logistik", "Pantau rute", "/head-office/checkpoint/?tab=pantau", "3 / 5 outlet"],
  ["Finance", "Buka pembayaran", "/head-office/transfer-karyawan/?tab=kompensasi", "2 kompensasi"],
] as const;
const pintasan = [
  ["Beranda HRD", "/head-office/dashboard-hrd/"],
  ["Data Karyawan", "/head-office/data-karyawan/"],
  ["Periode gaji", "/head-office/periode-gaji/"],
  ["Pembayaran Supplier", "/head-office/pembayaran-supplier/"],
  ["Pembayaran karyawan", "/head-office/transfer-karyawan/"],
  ["Pengaturan Wallet", "/head-office/pengaturan-wallet/"],
] as const;
const semuaKartu = [0, 1, 2, 3];
const matriks = [
  { peran: "owner", kartuAktif: semuaKartu, pintasanAktif: [0, 1, 2, 3, 4, 5] },
  { peran: "manager", kartuAktif: semuaKartu, pintasanAktif: [0, 1, 2, 3, 4] },
  { peran: "hrd", kartuAktif: [0], pintasanAktif: [0, 1, 2] },
  { peran: "finance", kartuAktif: [3], pintasanAktif: [2, 3, 4] },
  { peran: "logistik", kartuAktif: [2], pintasanAktif: [] },
  { peran: "inventory", kartuAktif: [], pintasanAktif: [] },
  { peran: "purchasing", kartuAktif: [], pintasanAktif: [3] },
];

const dataUji = [
  [...Array.from({ length: 6 }, () => ({ status: "Menunggu HRD" })), { status: "Disetujui" }],
  { laporan: [{ status: "Perlu verifikasi" }, { status: "Terverifikasi" }] },
  { tanggal: "2026-12-17", rute: { outlet: ["01", "02", "03", "04", "05"] },
    catatan: ["01", "01", "02", "03", "06"].map((outlet_id) => ({ jenis: "Tiba", outlet_id }))
      .concat([{ jenis: "Berangkat", outlet_id: "04" }]) },
  [{ dibayar_pada: null }, { dibayar_pada: "2026-12-17T03:00:00Z" }, { dibayar_pada: null }],
];

function wilayah(page: Page, nama: string) {
  return page.getByRole("region", { name: nama, exact: true });
}

function pantau(page: Page) {
  const diminta = new Set<string>();
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.pathname.includes("/rest/v1/rpc/")) diminta.add(url.pathname.split("/").pop()!);
  });
  return diminta;
}

async function sintetis(page: Page, ujiFungsi = false, gagal = -1) {
  const postData: Partial<Record<(typeof sumber)[number], string | undefined>> = {};
  for (const [index, nama] of sumber.entries()) {
    await page.route("**/rest/v1/rpc/" + nama, async (route) => {
      if (index === gagal) return route.fulfill({ status: 503, json: {} });
      if (ujiFungsi) {
        const respons = await route.fetch();
        expect(respons.status()).toBe(200);
      }
      postData[nama] = route.request().postData();
      await route.fulfill({ json: dataUji[index] });
    });
  }
  return postData;
}

for (const { peran, kartuAktif, pintasanAktif } of matriks) {
  test.describe(peran, () => {
    test.use({ storageState: async ({}, pakai) => pakai(storageUji(await sesiUji("qa-p124-" + peran, peran, true))) });

    test("ringkasan, izin tujuan dan permintaan " + peran, async ({ page, browserName }, info) => {
      const diminta = pantau(page);
      const postData = await sintetis(page, true);
      const lebar = page.viewportSize()!.width;
      await page.setViewportSize({ width: lebar, height: lebar === 1280 ? 720 : 800 });
      await page.emulateMedia({ colorScheme: "light" });
      const bacaHRD = peran === "hrd" ? page.waitForRequest("**/rest/v1/rpc/hrd_m2_daftar") : undefined;
      await page.goto("/head-office/");
      const main = page.getByRole("main");
      await expect(main.getByRole("heading", { name: "Beranda Head Office" })).toBeVisible();
      await expect(main.getByRole("heading", { level: 3 })).toHaveText(kartu.map(([nama]) => nama));

      for (const [i, [nama, aksi, href, angka]] of kartu.entries()) {
        const region = wilayah(page, nama);
        if (kartuAktif.includes(i)) {
          await expect(region.getByRole("link", { name: aksi })).toHaveAttribute("href", href);
          await expect(region.locator(".tabular-nums")).toHaveText(angka, { useInnerText: true });
        } else {
          await expect(region.locator(".tabular-nums")).toHaveText("—");
          await expect(region.getByRole("link")).toHaveCount(0);
          const terkunci = region.getByRole("button", { name: aksi + " · " + nama });
          await expect(terkunci).toBeDisabled();
          await expect(terkunci).toHaveAttribute("aria-disabled", "true");
          await expect(terkunci).toHaveAccessibleDescription("Tidak ada akses");
        }
      }

      const nav = main.getByRole("navigation", { name: "Akses lainnya" });
      for (const [i, [label, href]] of pintasan.entries()) {
        if (pintasanAktif.includes(i)) {
          const link = nav.getByRole("link", { name: label });
          await expect(link).toHaveAttribute("href", i === 3 && peran === "purchasing" ? href + "?tab=laporan" : href);
        }
        else {
          await expect(nav.getByRole("link", { name: label })).toHaveCount(0);
          const terkunci = nav.getByRole("button", { name: label });
          await expect(terkunci).toBeDisabled();
          await expect(terkunci).toHaveAccessibleDescription("Tidak ada akses");
        }
      }
      const sumberDiminta = [...diminta].filter((nama) => sumber.includes(nama as (typeof sumber)[number])).sort();
      expect(sumberDiminta).toEqual(kartuAktif.map((i) => sumber[i]).sort());
      expect([...diminta]).not.toContain("hrd_p57_baca");
      const wib = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date());
      if (kartuAktif.includes(3)) expect(JSON.parse(postData.hrd_p57_kompensasi!)).toEqual({ data: { bulan: wib.slice(0, 7) + "-01" } });

      if (peran === "hrd") {
        const awal = wilayah(page, "HRD").getByRole("link", { name: "Verifikasi" });
        const lanjut = nav.getByRole("link", { name: "Beranda HRD" });
        const tab = browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab";
        await awal.focus();
        await page.keyboard.press(tab);
        await expect(lanjut).toBeFocused();
        await page.keyboard.press("Shift+" + tab);
        await expect(awal).toBeFocused();
        const mati = wilayah(page, "Maintenance").getByRole("button");
        if (lebar === 360) await mati.tap({ force: true });
        else await mati.click({ force: true });
        await mati.evaluate((el) => (el as HTMLElement).focus());
        await expect(mati).not.toBeFocused();
        await page.locator("body").evaluate((el) => { el.tabIndex = -1; el.focus(); });
        await page.keyboard.press("Enter");
        await page.keyboard.press("Space");
        await expect(page).toHaveURL(/\/head-office\/$/);
      }

      if (peran === "owner" || peran === "hrd") {
        if (lebar === 1280) {
          const menu = page.getByRole("button", { name: "Buka atau tutup menu" });
          if (await menu.getAttribute("aria-expanded") === "false") await menu.click();
          await expect(menu).toHaveAttribute("aria-expanded", "true");
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
        const posisi = await Promise.all(kartu.map(([nama]) => wilayah(page, nama).boundingBox()));
        expect(new Set(posisi.map((kotak) => kotak?.x)).size).toBe(lebar === 1280 ? 4 : 2);
        const cekTema = async (tema: string) => {
          await expect.poll(async () => {
            const { violations } = await new AxeBuilder({ page }).include("#judul-beranda-ho")
              .include("main [data-slot=card]").analyze();
            return violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)]);
          }).toEqual([]);
          if (process.env.P124_GAMBAR && info.project.name.startsWith("chromium")) {
            const folder = "docs/modul/ui/qa-screenshot/p124";
            await mkdir(folder, { recursive: true });
            await page.screenshot({ path: `${folder}/${peran}-${lebar}-${tema}.png`, animations: "disabled" });
          }
        };
        await cekTema("terang");
        await page.getByRole("button", { name: "Ganti tema terang atau gelap" }).click();
        await expect(page.locator("html")).toHaveClass(/\bdark\b/);
        await cekTema("gelap");
      }

      if (bacaHRD) {
        // Verifikasi penjaga DB lewat sesi pengguna yang sama setelah pengamatan render selesai.
        const requestHRD = await bacaHRD;
        const headers = await requestHRD.allHeaders();
        const respons = await page.request.post(new URL("hrd_p57_kompensasi", requestHRD.url()).href, {
          headers: { authorization: headers.authorization, apikey: headers.apikey },
          data: { data: {} },
        });
        expect(respons.status()).toBe(403);
      }

      if (peran === "logistik" || peran === "purchasing") {
        await page.getByRole("button", { name: "Cari menu" }).click();
        const cari = page.getByRole("dialog", { name: "Cari menu" });
        const menuAsli = peran === "logistik" ? "Tugas maintenance" : "Pembayaran Supplier";
        await cari.getByRole("combobox").fill(menuAsli);
        await expect(cari.getByRole("option", { name: menuAsli, exact: true })).toBeVisible();
        await cari.getByRole("combobox").fill("Dashboard Head Office");
        await expect(cari.getByRole("option", { name: "Dashboard Head Office", exact: true })).toBeVisible();
        await page.keyboard.press("Escape");
      }
      const terlarang = peran === "manager" ? pintasan[5][1] : peran === "finance" ? kartu[0][2]
        : peran === "logistik" ? kartu[1][2] : undefined;
      if (terlarang) {
        await page.goto(terlarang);
        await expect(page.getByRole("heading", { name: "Halaman ini bukan untuk peranmu" })).toBeVisible();
      }
    });
  });
}

test("galat satu sumber tetap menampilkan hasil lain dan tautan yang sah", async ({ page }) => {
  await sintetis(page, false, 1);
  await page.goto("/head-office/");
  await expect(wilayah(page, "Maintenance").getByText("Data belum bisa dimuat")).toBeVisible();
  await expect(wilayah(page, "Maintenance").getByRole("link")).toHaveAttribute("href", kartu[1][2]);
  await expect(wilayah(page, "Maintenance").getByText("Tidak ada akses")).toHaveCount(0);
  await expect(wilayah(page, "HRD").locator(".tabular-nums")).toHaveText("6 pengajuan", { useInnerText: true });
  await expect(page.getByText(/diperbarui .* WIB/)).toBeVisible();
});

test("pergantian Owner ke Inventory mengosongkan angka dan mengabaikan respons lama", async ({ browser, baseURL }, info) => {
  const owner = await sesiUji("qa-p124-ganti-owner", "owner", true);
  const inventory = await sesiUji("qa-p124-ganti-inventory", "inventory", true);
  const context = await browser.newContext({ ...info.project.use, baseURL, storageState: storageUji(owner) });
  try {
    const page = await context.newPage();
    const diminta = pantau(page);
    await sintetis(page);
    let kirim!: () => void;
    const tahan = new Promise<void>((selesai) => { kirim = selesai; });
    await page.route("**/rest/v1/rpc/" + sumber[3], async (route) => {
      await tahan;
      await route.fulfill({ json: dataUji[3] }).catch(() => undefined);
    });
    const mulai = page.waitForRequest("**/rest/v1/rpc/" + sumber[3]);
    await page.goto("/head-office/");
    await mulai;
    await expect(wilayah(page, "Finance").getByText("Memuat data…")).toBeVisible();
    await expect(wilayah(page, "HRD").locator(".tabular-nums")).toHaveText("6 pengajuan", { useInnerText: true });
    diminta.clear();

    await page.evaluate((sesi) => {
      const kunci = "sb-127-auth-token";
      localStorage.setItem(kunci, JSON.stringify(sesi));
      const kanal = new BroadcastChannel(kunci);
      kanal.postMessage({ event: "SIGNED_IN", session: sesi });
      kanal.close();
    }, inventory);
    try {
      await expect(page.getByRole("main").locator(".tabular-nums")).toHaveText(["—", "—", "—", "—"]);
      await expect(wilayah(page, "HRD").getByText("Tidak ada akses")).toBeVisible();
    } finally {
      kirim();
    }
    await expect(wilayah(page, "Finance").getByText("Tidak ada akses")).toBeVisible();
    await expect(page.getByText(/diperbarui .* WIB/)).toHaveCount(0);
    expect([...diminta].filter((nama) => sumber.includes(nama as (typeof sumber)[number]))).toEqual([]);
  } finally {
    await context.close();
  }
});

test.describe("navigasi Owner", () => {
  test.use({ storageState: async ({}, pakai) => pakai(storageUji(await sesiUji("qa-p124-owner-tujuan", "owner", true))) });

  test("keempat tombol membuka filter atau tab yang tepat dan keenam pintasan bisa dibuka", async ({ page }) => {
    const judulTujuan = ["Verifikasi pengajuan", "Maintenance", "Checkpoint Logistik", "Pembayaran karyawan"];
    for (const [i, [nama, aksi, href]] of kartu.entries()) {
      await page.goto("/head-office/");
      await wilayah(page, nama).getByRole("link", { name: aksi }).click();
      await expect(page).toHaveURL((url) => url.pathname + url.search === href);
      await expect(page.getByRole("main").getByRole("heading", { name: judulTujuan[i], exact: true })).toBeVisible();
      if (i === 0) {
        await page.getByRole("button", { name: "Filter Status 1 dipilih" }).click();
        await expect(page.getByRole("option", { name: "Menunggu HRD", exact: true })).toHaveAttribute("data-checked", "true");
      }
      if (i === 2) await expect(page.getByRole("tab", { name: "Pantau", exact: true })).toHaveAttribute("aria-selected", "true");
      if (i === 3) await expect(page.getByRole("tab", { name: /^Kompensasi/ })).toHaveAttribute("aria-selected", "true");
    }
    const judulPintasan = ["Beranda HRD", "Data Karyawan", "Periode gaji", "Pembayaran Supplier", "Pembayaran karyawan", "Pengaturan Wallet"];
    for (const [i, [label, href]] of pintasan.entries()) {
      await page.goto("/head-office/");
      await page.getByRole("navigation", { name: "Akses lainnya" }).getByRole("link", { name: label }).click();
      await expect(page).toHaveURL((url) => url.pathname === href);
      await expect(page.getByRole("main").getByRole("heading", { name: judulPintasan[i], exact: true })).toBeVisible();
    }
  });
});
