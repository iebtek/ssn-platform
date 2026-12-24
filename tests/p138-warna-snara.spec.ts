import { mkdir } from "node:fs/promises";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { auditAksesibilitas } from "./audit-aksesibilitas";
import { penjualanContohUntukTes } from "./p11e-contoh-fixture";
import { contohPagination } from "./p21f-fixture-pagination";
import { storagePeran } from "./local-auth.mjs";

const folderQA = "docs/modul/ui/qa-screenshot/p138";
const oranye = "#fd5720";
const merah = { light: "#c8102e", dark: "#e01010" };
const merahRgb = { light: "rgb(200, 16, 46)", dark: "rgb(224, 16, 16)" };
const menuCK = [
  "", "bahan-baku", "supplier", "data-pembeli", "inventori-stok", "stok-opname", "stok-terbuang",
  "purchase-order", "faktur-pembelian", "acuan-produksi", "acuan-packing", "rencana-produksi",
  "log-produksi", "harga-produk", "penjualan-ke-outlet",
];
const halamanCrew = [
  "", "riwayat-absen", "jadwal", "panduan", "pengajuan-saya", "perizinan", "banding", "kompensasi",
  "lapor-kerusakan", "data-diri", "pengumuman", "absen",
];

type Tema = "light" | "dark";

async function pakaiTema(page: Page, tema: Tema) {
  await page.addInitScript((pilihan) => {
    localStorage.setItem("ssn-theme", pilihan);
    if (!localStorage.getItem("ssn-sidebar-aplikasi")) localStorage.setItem("ssn-sidebar-aplikasi", "terbuka");
  }, tema);
}

async function siapkanCrew(page: Page, lokasi: "00" | "03", tahan?: Promise<void>) {
  for (const [nama, json] of Object.entries({
    peran_saya: "crew", hrd_team_outlet: true, hrd_boleh_ajukan_kompensasi: false, hrd_pengumuman: [],
  })) await page.route("**/rpc/" + nama, (rute) => rute.fulfill({ json }));
  await page.route("**/rpc/hrd_data_diri", async (rute) => {
    await tahan;
    await rute.fulfill({ json: { id: "p138-crew", nama_lengkap: "Karyawan Uji", outlet_id: lokasi, outlet: "Lokasi Uji" } });
  });
}

async function tunggu(page: Page) {
  await expect(page.getByRole("main").first()).toBeVisible();
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0, { timeout: 30_000 });
}

function token(sasaran: Locator, nama = "--primary") {
  return sasaran.evaluate((el, kunci) => getComputedStyle(el).getPropertyValue(kunci).trim().toLowerCase(), nama);
}

async function sisaMerah(page: Page) {
  const gaya = await page.addStyleTag({ content: `
    *, *::before, *::after { transition: none !important; animation: none !important; }
    :root { --bahaya: #00f !important; --action-bahaya: #00f !important; --bahaya-penanda: #00f !important;
      --destructive: #00f !important; }
  ` });
  const temuan = await page.evaluate(() => {
    const kanvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
    const merahkah = (warna: string) => {
      if (/(,\s*0\)|\/\s*0\))$/.test(warna) && /^(rgba|color|oklab|oklch)|\//.test(warna)) return false;
      const pekat = warna.startsWith("rgba")
        ? "rgb(" + warna.slice(5).split(",").slice(0, 3).join(",") + ")"
        : warna.replace(/\s*\/\s*[\d.]+%?\)$/, ")");
      kanvas.clearRect(0, 0, 1, 1);
      kanvas.fillStyle = pekat;
      kanvas.fillRect(0, 0, 1, 1);
      const [r, g, b] = kanvas.getImageData(0, 0, 1, 1).data;
      const atas = Math.max(r!, g!, b!);
      const rentang = atas - Math.min(r!, g!, b!);
      if (rentang < 12 || atas !== r) return false;
      const rona = ((60 * ((g! - b!) / rentang)) + 360) % 360;
      return rona >= 330 || rona < 9;
    };
    const hasil = new Set<string>();
    for (const el of document.body.querySelectorAll("*")) {
      if (el.closest('[data-merek="seblak"], nextjs-portal') || !el.getClientRects().length) continue;
      for (const semu of [undefined, "::before", "::after"]) {
        const css = getComputedStyle(el, semu);
        if (css.visibility === "hidden" || (semu && ["none", "normal"].includes(css.content))) continue;
        const nilai: [string, string][] = [["latar", css.backgroundColor], ["gambar latar", css.backgroundImage]];
        if (el instanceof SVGElement) nilai.push(["garis ikon", css.stroke], ["isi ikon", css.fill]);
        if (semu || [...el.childNodes].some((anak) => anak.nodeType === 3 && anak.textContent!.trim()))
          nilai.push(["teks", css.color]);
        for (const sisi of ["Top", "Right", "Bottom", "Left"] as const)
          if (parseFloat(css[`border${sisi}Width`])) nilai.push(["garis " + sisi, css[`border${sisi}Color`]]);
        if (css.outlineStyle !== "none" && parseFloat(css.outlineWidth)) nilai.push(["outline", css.outlineColor]);
        if (css.boxShadow !== "none") nilai.push(["bayangan", css.boxShadow]);
        if (el instanceof HTMLInputElement && ["checkbox", "radio"].includes(el.type)) nilai.push(["accent", css.accentColor]);
        for (const [bagian, isi] of nilai)
          for (const warna of isi.match(/(?:rgba?|color|oklab|oklch|hsla?)\([^()]*\)/g) ?? [])
            if (merahkah(warna))
              hasil.add(el.tagName.toLowerCase() + "." + (el.getAttribute("class") ?? "").slice(0, 90) + " · " + bagian + " " + warna);
      }
    }
    return [...hasil];
  });
  await gaya.evaluate((el) => (el as Element).remove());
  return temuan;
}

async function kontrasKurang(page: Page) {
  const hasil = await auditAksesibilitas(page);
  return hasil.violations.filter(({ id }) => id === "color-contrast").flatMap(({ nodes }) => nodes)
    .map((simpul) => [simpul.target.join(" "), simpul.failureSummary]);
}

async function foto(page: Page, nama: string) {
  if (process.env.P138_GAMBAR !== "1" || !test.info().project.name.startsWith("chromium")) return;
  await mkdir(folderQA, { recursive: true });
  await page.screenshot({
    path: folderQA + "/" + nama + "-" + page.viewportSize()!.width + ".png", animations: "disabled", scale: "css",
    mask: [page.getByRole("button", { name: /Menu akun/ })], maskColor: "#888888",
  });
}

async function periksaSnara(page: Page, nama: string) {
  expect(await token(page.locator("html")), nama).toBe(oranye);
  expect.soft(await sisaMerah(page), "warna merah tertinggal di " + nama).toEqual([]);
  expect.soft(await kontrasKurang(page), "kontras di " + nama).toEqual([]);
}

async function bukaMenu(page: Page) {
  const toggle = page.locator('[data-sidebar="trigger"]');
  await expect(toggle).toBeVisible();
  if (await toggle.getAttribute("aria-expanded") !== "true") await toggle.click();
}

async function rekamWarna(page: Page) {
  await page.addInitScript(() => {
    const catatan = new Set<string>();
    Object.assign(window, { warnaUtama: catatan });
    const rekam = () => {
      for (const el of document.querySelectorAll('[class~="bg-primary"], [class~="text-primary"], [data-merek]'))
        catatan.add(getComputedStyle(el).getPropertyValue("--primary").trim().toLowerCase());
      requestAnimationFrame(rekam);
    };
    requestAnimationFrame(rekam);
  });
  return () => page.evaluate(() => [...(window as unknown as { warnaUtama: Set<string> }).warnaUtama]);
}

test.describe("P138 · Warna Snara", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });
  test.afterEach(async ({ page }) => {
    await page.unrouteAll({ behavior: "ignoreErrors" });
  });

  for (const tema of ["light", "dark"] as const) {
    const warna = tema === "light" ? "terang" : "gelap";

    test("semua menu dan form Central Kitchen · " + warna, async ({ page }) => {
      test.setTimeout(600_000);
      await pakaiTema(page, tema);
      let jumlahForm = 0;
      for (const menu of menuCK) {
        const nama = menu || "beranda";
        await test.step(nama, async () => {
          const lepas = await contohPagination(page, menu, 3);
          await page.goto("/central-kitchen/" + (menu ? menu + "/" : ""));
          await tunggu(page);
          await periksaSnara(page, nama);
          if (tema === "light" || ["beranda", "supplier"].includes(nama)) await foto(page, "ck-" + nama + "-" + warna);
          const nama_tombol = /^(Buat|Tambah|Catat|Acuan Baru|Di luar rencana)\b/;
          const utama = page.getByRole("main");
          const buat = utama.getByRole("button", { name: nama_tombol }).or(utama.getByRole("link", { name: nama_tombol })).first();
          if (await buat.isVisible() && await buat.isEnabled()) {
            await buat.click();
            await expect(page.getByRole("link", { name: /^Kembali/ })
              .or(page.getByRole("button", { name: "Batal", exact: true })).first()).toBeVisible({ timeout: 30_000 });
            await tunggu(page);
            await periksaSnara(page, "form " + nama);
            if (tema === "light" || nama === "supplier") await foto(page, "ck-" + nama + "-form-" + warna);
            jumlahForm += 1;
          }
          await lepas();
        });
      }
      expect(jumlahForm).toBe(12);
    });

    test("monitor Log Produksi · " + warna, async ({ page }) => {
      await pakaiTema(page, tema);
      await page.goto("/central-kitchen/log-produksi/layar/");
      await tunggu(page);
      await periksaSnara(page, "monitor");
      await foto(page, "ck-monitor-" + warna);
    });

    test("popup Hapus merah sama persis di Central Kitchen dan Head Office · " + warna, async ({ page }) => {
      await pakaiTema(page, tema);
      await contohPagination(page, "supplier", 3);
      await page.goto("/central-kitchen/supplier/");
      await tunggu(page);
      await page.getByRole("button", { name: "Hapus Z Contoh PAGE-01", exact: true }).click();
      const popup = page.getByRole("alertdialog");
      const hapus = popup.getByRole("button", { name: "Ya, hapus", exact: true });
      await expect(hapus).toHaveCSS("background-color", merahRgb[tema]);
      await periksaSnara(page, "popup Hapus");
      await foto(page, "ck-popup-hapus-" + warna);
      const diCK = await hapus.evaluate((el) => [getComputedStyle(el).backgroundColor, getComputedStyle(el).color]);

      await page.route("**/rpc/hrd_daftar_karyawan", (rute) => rute.fulfill({ json: {
        karyawan: [], pengajuan: [], sudah_impor: true,
        pengelola: [{ id: "akun-uji", alamat: "Akun Contoh", aktif: true, peran: "manager" }],
      } }));
      await page.route("**/rpc/hrd_terakhir_masuk", (rute) => rute.fulfill({ json: [
        { undangan_id: "akun-uji", karyawan_id: null, alamat_samar: "Aku•••", terakhir_masuk: null, peran: "manager" },
      ] }));
      await page.goto("/head-office/data-karyawan/");
      await page.getByRole("button", { name: "Aksi Akun Contoh", exact: true }).click();
      await page.getByRole("menuitem", { name: "Akses akun", exact: true }).click();
      await page.getByRole("button", { name: "Cabut akses", exact: true }).click();
      const cabut = popup.getByRole("button", { name: "Cabut akses", exact: true });
      await expect(cabut).toHaveCSS("background-color", merahRgb[tema]);
      expect(await cabut.evaluate((el) => [getComputedStyle(el).backgroundColor, getComputedStyle(el).color])).toEqual(diCK);
      expect(await token(page.locator("html"))).toBe(merah[tema]);
      await foto(page, "ho-popup-cabut-" + warna);
    });

    test("menu aksi dan popup Void tetap merah · " + warna, async ({ page }) => {
      await pakaiTema(page, tema);
      await penjualanContohUntukTes(page);
      await page.goto("/central-kitchen/penjualan-ke-outlet/");
      await tunggu(page);
      await page.getByRole("row").filter({ hasText: "Final" }).first().getByRole("button", { name: /^Aksi / }).click();
      const menuVoid = page.getByRole("menuitem", { name: "Void", exact: true });
      await expect(menuVoid).toBeVisible();
      expect(await sisaMerah(page)).toEqual([]);
      await foto(page, "ck-menu-aksi-" + warna);
      await menuVoid.click();
      const popup = page.getByRole("alertdialog");
      await popup.getByRole("textbox").fill("Alasan contoh");
      await expect(popup.getByRole("button", { name: "Void dokumen", exact: true })).toHaveCSS("background-color", merahRgb[tema]);
      await periksaSnara(page, "popup Void");
      await foto(page, "ck-popup-void-" + warna);
    });

    test("Crew Central Kitchen memakai oranye, SPK dan payslip tetap merah · " + warna, async ({ page }) => {
      test.setTimeout(480_000);
      await pakaiTema(page, tema);
      await siapkanCrew(page, "00");
      for (const halaman of halamanCrew) {
        const nama = halaman || "beranda";
        await test.step(nama, async () => {
          await page.goto("/outlet/" + (halaman ? halaman + "/" : ""));
          await expect(page.getByRole("img", { name: "Snara Food" }).or(page.locator('[data-merek="snara"]')).first()).toBeAttached();
          await tunggu(page);
          await periksaSnara(page, "crew " + nama);
          if (nama === "beranda" || (tema === "light" && ["panduan", "pengajuan-saya", "lapor-kerusakan"].includes(nama)))
            await foto(page, "crew-ck-" + nama + "-" + warna);
        });
      }
      for (const halaman of ["spk", "payslip-saya"]) {
        await test.step(halaman, async () => {
          await page.goto("/outlet/" + halaman + "/");
          const dokumen = page.locator('section[data-merek="seblak"]');
          await expect(dokumen).toBeVisible();
          await tunggu(page);
          expect(await token(dokumen)).toBe(merah[tema]);
          expect(await token(page.locator("html"))).toBe(oranye);
          expect.soft(await sisaMerah(page), "warna merah di luar dokumen " + halaman).toEqual([]);
          await foto(page, "crew-ck-" + halaman + "-" + warna);
        });
      }
    });

    test("Crew outlet, Head Office, dan Masuk tetap merah · " + warna, async ({ page, browser }, info) => {
      await pakaiTema(page, tema);
      await page.goto("/head-office/");
      await tunggu(page);
      expect(await token(page.locator("html"))).toBe(merah[tema]);
      await expect(page.locator('[data-merek="snara"]')).toHaveCount(0);
      await foto(page, "ho-beranda-" + warna);
      await siapkanCrew(page, "03");
      await page.goto("/outlet/");
      await tunggu(page);
      await expect.poll(() => token(page.locator("html"))).toBe(merah[tema]);
      await expect(page.locator("[data-merek]")).toHaveCount(0);
      await foto(page, "crew-outlet-" + warna);
      const tamu = await browser.newPage({ ...info.project.use, storageState: { cookies: [], origins: [] } });
      try {
        await pakaiTema(tamu, tema);
        await tamu.goto("/masuk/");
        await tunggu(tamu);
        expect(await token(tamu.locator("html"))).toBe(merah[tema]);
        await foto(tamu, "masuk-" + warna);
      } finally {
        await tamu.close();
      }
    });
  }

  for (const tema of ["light", "dark"] as const) {
    test("ikon Hapus baris Penjualan tetap merah · " + tema, async ({ page }) => {
      await pakaiTema(page, tema);
      await penjualanContohUntukTes(page);
      await page.goto("/central-kitchen/penjualan-ke-outlet/");
      await tunggu(page);
      await page.getByRole("row").filter({ hasText: "Draf" }).first().getByRole("button", { name: /^Aksi / }).click();
      await page.getByRole("menuitem", { name: "Ubah", exact: true }).click();
      const ikon = page.getByRole("table", { name: "Barang Dijual" })
        .getByRole("button", { name: /^Hapus / }).first().locator("svg");
      await expect(ikon).toBeVisible();
      expect(await token(page.locator("html"))).toBe(oranye);
      const bahaya = await page.evaluate(() => {
        const contoh = document.body.appendChild(document.createElement("span"));
        contoh.style.color = "var(--action-bahaya)";
        const warna = getComputedStyle(contoh).color;
        contoh.remove();
        return warna;
      });
      await expect(ikon).toHaveCSS("color", bahaya);
    });
  }

  test("pengecualian kontras hanya berlaku di halaman bermerek Snara", async ({ page }) => {
    const isi = (atribut: string) => '<html lang="id"><head><title>Contoh</title></head><body><main ' + atribut +
      '><h1>Contoh</h1><p style="color:#fff;background:#fd5720">Tulisan contoh</p></main></body></html>';
    await page.setContent(isi(""));
    expect(await kontrasKurang(page)).toHaveLength(1);
    await page.setContent(isi('data-merek="snara"'));
    expect(await kontrasKurang(page)).toEqual([]);
  });

  for (const tema of ["light", "dark"] as const) {
    test("hover tombol utama Central Kitchen memakai oranye tua · " + tema, async ({ page }) => {
      await pakaiTema(page, tema);
      await contohPagination(page, "supplier", 3);
      await page.goto("/central-kitchen/supplier/");
      await tunggu(page);
      test.skip(!await page.evaluate(() => matchMedia("(hover: hover)").matches), "Perangkat tanpa hover");
      const buat = page.getByRole("button", { name: "Buat supplier", exact: true });
      await buat.hover();
      await expect(buat).toHaveCSS("background-color", "rgb(185, 60, 11)");
      expect(await kontrasKurang(page)).toEqual([]);
    });
  }

  test("pindah Central Kitchen dan Head Office mengganti warna", async ({ page }) => {
    await pakaiTema(page, "light");
    await page.goto("/central-kitchen/");
    await tunggu(page);
    for (const [ruang, warna] of [["Head Office", merah.light], ["Central Kitchen", oranye], ["Head Office", merah.light]] as const) {
      await bukaMenu(page);
      await page.getByRole("button", { name: /^Pilih workspace/ }).click();
      await page.getByRole("menuitem", { name: new RegExp("^" + ruang + " ") }).click();
      await expect(page.getByRole("navigation", { name: "Jejak halaman" })).toContainText(ruang);
      await expect.poll(() => token(page.locator("html"))).toBe(warna);
    }
    await page.goBack();
    await expect.poll(() => token(page.locator("html"))).toBe(oranye);
  });

  test("muat ulang langsung di Central Kitchen tidak berkilat merah", async ({ page }) => {
    await pakaiTema(page, "light");
    const warna = await rekamWarna(page);
    await page.goto("/central-kitchen/supplier/");
    await tunggu(page);
    expect(await warna()).toEqual([oranye]);
    await page.reload();
    await tunggu(page);
    expect(await warna()).toEqual([oranye]);
  });

  test("Crew Central Kitchen dengan data lambat: netral lalu oranye, tanpa merah", async ({ page }) => {
    await pakaiTema(page, "light");
    let lepas = () => {};
    const tahan = new Promise<void>((selesai) => { lepas = selesai; });
    const warna = await rekamWarna(page);
    await siapkanCrew(page, "00", tahan);
    await page.goto("/outlet/");
    await expect(page.locator('[data-merek="menunggu"]')).toBeAttached();
    expect(await sisaMerah(page)).toEqual([]);
    lepas();
    await expect(page.locator('[data-merek="snara"]')).toBeAttached();
    await expect.poll(() => token(page.locator("html"))).toBe(oranye);
    expect(await warna()).not.toContain(merah.light);
  });
});
