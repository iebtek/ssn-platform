import { expect, test, type Locator, type Page } from "@playwright/test";
import type { DataProdukMuat } from "../apps/web/app/outlet/_bersama/data-produk";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

const dataProduk: DataProdukMuat = {
  terhubung_bahan: true,
  sekarang_wib: "2026-12-27T09:00",
  outlets: [{ id: "01", nama: "Outlet Uji", status: "Buka" }],
  bahan: [{
    id: "bahan-p170", sku: "P170-01", nama: "Bahan Uji P170", status: "aktif",
    satuan: [{ id: "satuan-p170", urutan: 1, satuan: "kg", konversi_ke_dasar: 1, status: "aktif" }],
    outlet_ids: ["01"], harga_modal: { "01": 1000 },
  }],
  kategori: [{ id: "kategori-p170", nama: "Kategori Uji", dipakai: 0 }],
  satuan: [{ id: "satuan-produk-p170", nama: "Porsi", dipakai: 0 }],
  master_resep: [{
    id: "master-p170", status: "aktif",
    berlaku: {
      kode: "MR-P170", nama: "Master Resep Uji", hasil_jumlah: 1,
      satuan_id: "satuan-produk-p170", satuan_nama: "Porsi",
      resep: { master: [], bahan: [] },
    },
    draf: null, jadwal: null, riwayat: [],
  }],
  ekstra: [],
  utama: [],
  paket: [],
};

async function siapkanProduk(page: Page) {
  await page.route("**/rest/v1/rpc/peran_saya", (route) => route.fulfill({ json: "owner" }));
  await page.route("**/rest/v1/rpc/outlet_pilihan", (route) => route.fulfill({ json: {
    mode: "semua", outlet_id: null, pilihan: dataProduk.outlets,
  } }));
  await page.route("**/rest/v1/rpc/outlet_produk_muat", (route) => route.fulfill({ json: dataProduk }));
  await page.route("**/rest/v1/rpc/hrd_pengumuman", (route) => route.fulfill({ json: [] }));
  await page.route("**/rest/v1/rpc/hrd_pemberitahuan", (route) => route.fulfill({ json: { pesan: [], belum: 0 } }));
  await page.addInitScript(() => localStorage.setItem("ssn-sidebar-aplikasi", "terbuka"));
}

async function ambilTengah(wadah: Locator, pemicu: Locator, ukuran: Record<string, [string, "width" | "height"]>) {
  // Bekukan waktu CSS agar kecepatan runner tidak menentukan nilai tengah.
  await wadah.evaluate((el) => { el.setAttribute("data-p170-uji", ""); });
  await pemicu.evaluate((el: HTMLElement) => el.click());
  return wadah.evaluate((el, daftar) => {
    const transisi = el.getAnimations({ subtree: true }).filter((a) => a instanceof CSSTransition);
    const baca = () => Object.fromEntries(Object.entries(daftar).map(([nama, [selector, sisi]]) => {
      const target = el.querySelector(selector);
      if (!target) throw new Error("Elemen pengukuran tidak ada: " + selector);
      return [nama, target.getBoundingClientRect()[sisi]];
    }));
    for (const a of transisi) {
      a.pause();
      a.currentTime = 140;
    }
    const tengah = baca();
    for (const a of transisi) a.finish();
    return { tengah, akhir: baca(), transisi: transisi.length };
  }, ukuran);
}

test("P170 satu pohon menu bergerak pada setiap bagian dan menghormati reduced motion", async ({ page }, info) => {
  test.skip(page.viewportSize()!.width < 768, "Animasi menu desktop hanya ada di laptop.");
  await siapkanProduk(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/outlet/produk-utama/");
  const pemicu = page.locator('header [data-sidebar="trigger"]');
  await expect(pemicu).toHaveAttribute("aria-expanded", "true");
  const panel = page.locator('[data-sidebar="sidebar"]').locator("..");
  const nav = panel.getByRole("navigation", { name: "Menu Outlet" });
  const tautan = nav.getByRole("link", { name: "Daftar Outlet" });
  await tautan.evaluate((el) => el.setAttribute("data-baris-uji", ""));
  const ukuran = {
    panel: ['[data-sidebar="sidebar"]', "width"],
    tinggiLogo: ['a[aria-label^="Logo"]', "height"],
    lebarLogo: ['a[aria-label^="Logo"]', "width"],
    kartu: [".workspace-trigger", "height"],
    baris: ["[data-baris-uji]", "height"],
    judul: ['[data-sidebar="group-label"]', "height"],
    kaki: ['[data-sidebar="footer"] [data-sidebar="menu-button"]', "height"],
  } satisfies Record<string, [string, "width" | "height"]>;
  const awal = await panel.evaluate((el, daftar) => Object.fromEntries(Object.entries(daftar).map(([nama, [selector, sisi]]) =>
    [nama, el.querySelector(selector)!.getBoundingClientRect()[sisi]]
  )), ukuran);
  const { tengah, akhir, transisi } = await ambilTengah(panel, pemicu, ukuran);
  expect(transisi).toBeGreaterThan(0);
  for (const nama of Object.keys(ukuran)) {
    expect(tengah[nama], nama).toBeLessThan(awal[nama]);
    expect(tengah[nama], nama).toBeGreaterThan(akhir[nama]);
  }
  await expect(nav).toHaveCount(1);
  await expect(tautan).toHaveAttribute("data-baris-uji", "");
  await expect(panel).toHaveCSS("transition-duration", "0.28s");
  await expect(panel).toHaveCSS("transition-timing-function", "cubic-bezier(0.4, 0, 0.2, 1)");
  const sisaBawah = await nav.evaluate((el) => {
    const tombolAkhir = [...el.querySelectorAll('[data-sidebar="menu-button"]')].at(-1)!;
    return el.getBoundingClientRect().bottom - tombolAkhir.getBoundingClientRect().bottom;
  });
  expect(sisaBawah).toBeLessThanOrEqual(8);
  await info.attach("ukuran-menu", { body: JSON.stringify({ awal, tengah, akhir }), contentType: "application/json" });
  if (process.env.P170_GAMBAR === "1") {
    await page.screenshot({ path: "docs/modul/ui/qa-screenshot/p170/menu-ciut-1280.png" });
  }

  await page.emulateMedia({ reducedMotion: "reduce" });
  const tanpaGerak = await ambilTengah(panel, pemicu, ukuran);
  expect(tanpaGerak.transisi).toBe(0);
  expect(tanpaGerak.tengah).toEqual(tanpaGerak.akhir);
  expect(tanpaGerak.akhir).toEqual(awal);
});

async function siapkanStok(page: Page, ruang: "central-kitchen" | "outlet") {
  if (ruang === "central-kitchen") {
    const data: Record<string, unknown> = {
      ck_bahan: [{ id: "bahan-p170", sku: "P170-01", nama: "Bahan Uji P170", status: "aktif", monitor: true, min_stok: 1 }],
      ck_bahan_satuan: [{ bahan_id: "bahan-p170", urutan: 1, satuan: "kg", konversi_ke_dasar: 1, status: "aktif" }],
      ck_produk: [], ck_kategori: [],
      ck_daftar_stok: [{ item_id: "bahan-p170", saldo: 2 }],
      ck_rekap_stok: [{ item_id: "bahan-p170", jenis_item: "bahan", awal: 1, masuk: 2, faktur: 2, keluar: 1, saldo_akhir: 2 }],
    };
    await page.route(/\/rest\/v1\/(?:rpc\/)?ck_(bahan|bahan_satuan|produk|kategori|daftar_stok|rekap_stok)\b/, (route) =>
      route.fulfill({ json: data[new URL(route.request().url()).pathname.split("/").at(-1)!] }));
    return;
  }
  await page.route("**/rpc/outlet_pilihan", (route) => route.fulfill({ json: { mode: "semua", outlet_id: null, pilihan: [{ id: "01", nama: "Outlet Uji" }] } }));
  await page.route("**/rpc/outlet_rekap_stok", (route) => route.fulfill({ json: [{
    id: "stok-p170", outlet_id: "01", outlet_nama: "Outlet Uji", bahan_id: "bahan-p170",
    nama: "Bahan Uji P170", sku: "P170-01", satuan_dasar: "kg", min_stok: 1,
    awal: 1, masuk: 2, faktur: 2, terima_mutasi: 0, keluar: 1, terbuang: 0, kirim_mutasi: 0,
    selisih_opname: 0, selisih_hitung: 0, telat_input: 0, saldo_akhir: 2, status_stok: "Normal",
  }] }));
  await page.route("**/rpc/outlet_daftar_bahan", (route) => route.fulfill({ json: [{
    id: "bahan-p170", sku: "P170-01", nama: "Bahan Uji P170", status: "aktif", monitor: true,
    min_stok: 1, frekuensi_opname: null, sumber: "Supplier luar", tautan_ck: null,
    satuan: [{ satuan: "kg", konversi_ke_dasar: 1, status: "aktif" }], outlet: [],
  }] }));
}

for (const ruang of ["central-kitchen", "outlet"] as const) {
  test("P170 lebar rincian stok bergerak saat buka dan tutup · " + ruang, async ({ page }, info) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await siapkanStok(page, ruang);
    await page.goto("/" + ruang + "/inventori-stok/");
    const tabel = page.getByRole("table", { name: "Inventori Stok", exact: true });
    const rincian = tabel.getByRole("columnheader", { name: "Faktur", exact: true });
    await expect(tabel.getByText("Bahan Uji P170", { exact: true })).toBeVisible();
    await expect(rincian).toHaveCount(0);
    const lebarTetap = () => tabel.evaluate((el) => {
      const th = (nama: string) => [...el.querySelectorAll("thead th")]
        .find((node) => node.textContent?.trim() === nama);
      return {
        min: th("Min")?.getBoundingClientRect().width,
        awal: th("Awal")?.getBoundingClientRect().width,
        akhir: th("Akhir")?.getBoundingClientRect().width,
        totalMasuk: th("Total")?.getBoundingClientRect().width,
      };
    });
    const sebelumLebar = await lebarTetap();
    expect(sebelumLebar.min).toBe(80);
    expect(sebelumLebar.awal).toBe(80);
    expect(sebelumLebar.akhir).toBe(80);
    expect(sebelumLebar.totalMasuk).toBe(96);
    const tombol = page.getByRole("button", { name: "Rincian Masuk", exact: true });
    const ukuran = { faktur: ["thead tr:nth-child(2) > th:nth-child(2)", "width"] } satisfies Record<string, [string, "width" | "height"]>;
    const buka = await ambilTengah(tabel, tombol, ukuran);
    expect(buka.tengah.faktur).toBeGreaterThan(0);
    expect(buka.tengah.faktur).toBeLessThan(buka.akhir.faktur);
    await expect(rincian).toHaveCount(1);
    expect(await lebarTetap()).toEqual(sebelumLebar);
    await page.evaluate(() => {
      document.addEventListener("transitionrun", (event) => {
        if (event.target instanceof Element && event.target.closest(".p170-rincian")) {
          document.body.setAttribute("data-p170-rincian-bergerak", "");
        }
      });
    });
    const cari = page.getByRole("textbox", { name: "Cari barang" });
    await cari.pressSequentially("Bah");
    await expect(cari).toHaveValue("Bah");
    await expect(tombol).toHaveAttribute("aria-expanded", "true");
    const lebarSaatCari = await rincian.evaluate(async (el) => {
      await new Promise((selesai) => requestAnimationFrame(() => requestAnimationFrame(selesai)));
      return el.getBoundingClientRect().width;
    });
    expect(lebarSaatCari).toBe(buka.akhir.faktur);
    await expect(page.locator("body")).not.toHaveAttribute("data-p170-rincian-bergerak");
    if (process.env.P170_GAMBAR === "1") {
      await page.screenshot({ path: `docs/modul/ui/qa-screenshot/p170/inventori-${ruang}-${page.viewportSize()!.width}.png` });
    }
    const tutup = await ambilTengah(tabel, tombol, ukuran);
    expect(tutup.tengah.faktur).toBeGreaterThan(tutup.akhir.faktur);
    expect(tutup.tengah.faktur).toBeLessThan(buka.akhir.faktur);
    await expect(rincian).toHaveCount(0);
    await expect(tabel.locator("thead tr").nth(1).locator("th")).toHaveText(["Total", "Total", "Total"]);
    await info.attach("lebar-stok", { body: JSON.stringify({ buka, tutup }), contentType: "application/json" });
  });
}

for (const sempit of [false, true]) {
test(`P170 dropdown resep berisi terbuka di Produk Utama dan Master Resep ${sempit ? "1000 px" : "lebar proyek"}`, async ({ page }, info) => {
  test.skip(sempit && page.viewportSize()!.width < 768, "Lebar browser samping memakai profil desktop.");
  if (sempit) await page.setViewportSize({ width: 1000, height: 900 });
  await siapkanProduk(page);
  await page.goto("/outlet/produk-utama/");
  await page.getByRole("button", { name: "Buat produk utama", exact: true }).click();
  await page.getByRole("button", { name: "Lanjut", exact: true }).click();
  async function periksa(name: string, opsi: string, layar: string) {
    const trigger = page.getByRole("combobox", { name, exact: true });
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await trigger.click();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    const popup = page.locator('[data-slot="select-content"]:visible').last();
    await expect(popup).toBeVisible();
    await expect(popup.getByRole("option", { name: new RegExp(opsi) })).toBeVisible();
    const detail = await popup.evaluate((el) => {
      const box = el.getBoundingClientRect();
      const tengah = document.elementFromPoint(box.left + box.width / 2, box.top + Math.min(box.height / 2, 20));
      return { lebar: box.width, tinggi: box.height, z: getComputedStyle(el).zIndex,
        zWadah: getComputedStyle(el.parentElement!).zIndex, tertutup: !el.contains(tengah) };
    });
    expect(detail.lebar).toBeGreaterThan(0);
    expect(detail.tinggi).toBeGreaterThan(0);
    expect(Number(detail.z)).toBeGreaterThanOrEqual(50);
    expect(detail.tertutup).toBe(false);
    await info.attach(layar + "-" + name, { body: JSON.stringify(detail), contentType: "application/json" });
    if (process.env.P170_GAMBAR === "1") {
      await page.screenshot({ path: `docs/modul/ui/qa-screenshot/p170/${layar}-${name.replaceAll(" ", "-").toLowerCase()}-${page.viewportSize()!.width}.png` });
    }
    await page.keyboard.press("Escape");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
  }

  await periksa("Tambah Bahan", "Bahan Uji P170", "produk-utama");
  await periksa("Tambah Master Resep", "Master Resep Uji", "produk-utama");
  await page.goto("/outlet/master-resep/");
  await page.getByRole("button", { name: "Buat master resep", exact: true }).click();
  await periksa("Tambah Bahan", "Bahan Uji P170", "master-resep");
});
}

test("P170 dropdown resep kosong menampilkan pesan", async ({ page }) => {
  await siapkanProduk(page);
  await page.route("**/rest/v1/rpc/outlet_produk_muat", (route) =>
    route.fulfill({ json: { ...dataProduk, bahan: [], master_resep: [] } }));
  await page.goto("/outlet/produk-utama/");
  await page.getByRole("button", { name: "Buat produk utama", exact: true }).click();
  await page.getByRole("button", { name: "Lanjut", exact: true }).click();
  for (const [nama, pesan] of [
    ["Tambah Bahan", "Belum ada bahan baku. Tambah di menu Bahan Baku."],
    ["Tambah Master Resep", "Belum ada Master Resep."],
  ]) {
    const trigger = page.getByRole("combobox", { name: nama, exact: true });
    await trigger.click();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("option", { name: pesan, exact: true })).toBeDisabled();
    await page.keyboard.press("Escape");
  }
});

test("P170 dropdown resep memberi pesan semua sudah ditambahkan", async ({ page }) => {
  await siapkanProduk(page);
  await page.goto("/outlet/produk-utama/");
  await page.getByRole("button", { name: "Buat produk utama", exact: true }).click();
  await page.getByRole("button", { name: "Lanjut", exact: true }).click();

  const bahan = page.getByRole("combobox", { name: "Tambah Bahan", exact: true });
  await bahan.click();
  await page.getByRole("option", { name: /Bahan Uji P170/ }).click();
  await page.getByRole("button", { name: "Tambah bahan", exact: true }).click();
  await bahan.click();
  await expect(page.getByRole("option", { name: "Semua bahan baku sudah ditambahkan", exact: true })).toBeDisabled();
  await page.keyboard.press("Escape");

  const master = page.getByRole("combobox", { name: "Tambah Master Resep", exact: true });
  await master.click();
  await page.getByRole("option", { name: /Master Resep Uji/ }).click();
  await page.getByRole("button", { name: "Tambah", exact: true }).click();
  await master.click();
  await expect(page.getByRole("option", { name: "Semua Master Resep sudah ditambahkan", exact: true })).toBeDisabled();
});

test("P170 subkelompok bergerak saat menu ciut dan melebar", async ({ page }) => {
  test.skip(page.viewportSize()!.width < 768, "Subkelompok inline hanya ada di menu desktop.");
  await siapkanProduk(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/head-office/periode-gaji/");
  const pemicu = page.locator('header [data-sidebar="trigger"]');
  const panel = page.locator('[data-sidebar="sidebar"]').locator("..");
  if (await pemicu.getAttribute("aria-expanded") !== "true") await pemicu.click();
  await expect(pemicu).toHaveAttribute("aria-expanded", "true");
  const daftar = page.locator('[data-subgrup="Gaji"]');
  const tombolGaji = page.getByRole("navigation", { name: "Menu Head Office" }).getByRole("button", { name: "Gaji", exact: true });
  if (await tombolGaji.getAttribute("aria-expanded") !== "true") await tombolGaji.click();
  await expect(daftar).toHaveAttribute("data-open", "true");
  await page.waitForTimeout(350);
  const awal = await daftar.evaluate((el) => el.getBoundingClientRect().height);
  const tutup = await ambilTengah(panel, pemicu, { subgrup: ['[data-subgrup="Gaji"]', "height"] });
  expect(tutup.tengah.subgrup).toBeGreaterThan(tutup.akhir.subgrup);
  expect(tutup.tengah.subgrup).toBeLessThan(awal);
  await expect.poll(() => daftar.count()).toBe(0);

  await page.waitForTimeout(350);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const buka = await ambilTengah(panel, pemicu, { subgrup: ['[data-subgrup="Gaji"]', "height"] });
  expect(buka.tengah.subgrup).toBeGreaterThan(0);
  expect(buka.tengah.subgrup).toBeLessThan(buka.akhir.subgrup);

  await page.emulateMedia({ reducedMotion: "reduce" });
  const tutupTanpaGerak = await ambilTengah(panel, pemicu, { subgrup: ['[data-subgrup="Gaji"]', "height"] });
  expect(tutupTanpaGerak.transisi).toBe(0);
  expect(tutupTanpaGerak.tengah.subgrup).toEqual(tutupTanpaGerak.akhir.subgrup);
});

test("P170 subkelompok tertutup tidak menyisakan celah di desktop dan laci HP", async ({ page }) => {
  await siapkanProduk(page);
  for (const lebar of [1280, 360]) {
    await page.setViewportSize({ width: lebar, height: 900 });
    await page.goto("/head-office/periode-gaji/");
    if (lebar === 360) {
      const pemicu = page.locator('header [data-sidebar="trigger"]');
      if (await pemicu.getAttribute("aria-expanded") !== "true") await pemicu.click();
      await expect(pemicu).toHaveAttribute("aria-expanded", "true");
    }
    const tertutup = page.locator('[data-subgrup="Absensi"]');
    await expect(tertutup).toHaveAttribute("aria-hidden", "true");
    expect((await tertutup.boundingBox())!.height).toBe(0);
  }
});

test("P170 SidebarInset tidak meloncat pada saat tombol diklik", async ({ page }) => {
  test.skip(page.viewportSize()!.width < 768, "SidebarInset laptop diukur pada desktop.");
  await siapkanProduk(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/outlet/produk-utama/");
  const pemicu = page.locator('header [data-sidebar="trigger"]');
  await expect(pemicu).toHaveAttribute("aria-expanded", "true");
  const inset = page.locator("main").first();
  const kiriAwal = (await inset.boundingBox())!.x;
  const kiriNol = await page.evaluate(async (selector) => {
    const pemicu = document.querySelector<HTMLElement>(selector);
    const inset = document.querySelector<HTMLElement>("main");
    if (!pemicu || !inset) throw new Error("Pemicu atau SidebarInset tidak ditemukan");
    pemicu.click();
    void document.documentElement.offsetHeight;
    await new Promise<void>((selesai) => requestAnimationFrame(() => selesai()));
    void document.documentElement.offsetHeight;
    const transisi = document.getAnimations().filter((gerak) => gerak instanceof CSSTransition);
    for (const gerak of transisi) {
      gerak.pause();
      gerak.currentTime = 0;
    }
    const kiri = inset.getBoundingClientRect().x;
    for (const gerak of transisi) gerak.finish();
    return { kiri, jumlahTransisi: transisi.length };
  }, 'header [data-sidebar="trigger"]');
  expect(kiriNol.jumlahTransisi).toBeGreaterThan(0);
  expect(kiriNol.kiri).toBe(kiriAwal);
  await expect(inset).toHaveCSS("transition-duration", "0.28s");

  await page.waitForTimeout(350);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const kiriSebelumBuka = (await inset.boundingBox())!.x;
  await pemicu.evaluate((el: HTMLElement) => el.click());
  expect((await inset.boundingBox())!.x).not.toBe(kiriSebelumBuka);
  expect((await inset.boundingBox())!.x).toBe(kiriAwal);
});
