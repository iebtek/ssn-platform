import { expect, test, type BrowserContext, type Page, type TestInfo } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

const pengaturan = "/head-office/pengaturan-wallet/";
const sejak = "2026-12-11T01:00:00Z";
const folder = "docs/modul/finance/qa-screenshot/p102";

async function gambar(page: Page, info: TestInfo, nama: string) {
  if (!process.env.P102_GAMBAR || !info.project.name.startsWith("chromium")) return;
  const tema = page.getByRole("button", { name: "Ganti tema terang atau gelap" });
  const html = page.locator("html");
  const lebar = page.viewportSize()!.width;
  await page.screenshot({ path: `${folder}/${nama}-${lebar}-terang.png`, animations: "disabled" });
  await tema.click();
  await expect(html).toHaveClass(/\bdark\b/);
  await page.screenshot({ path: `${folder}/${nama}-${lebar}-gelap.png`, animations: "disabled" });
  await tema.click();
  await expect(html).not.toHaveClass(/\bdark\b/);
}

async function fixture(page: Page | BrowserContext, gagalTransferSekali = false) {
  const tersimpan: unknown[] = [];
  const sambungan = { status: "tersambung", ada_token: true, terputus_pada: null as string | null };
  const akun = [
    { id: "supplier", nama: "Akun Supplier Uji", diizinkan: true },
    { id: "supplier-dua", nama: "Akun Supplier Kedua", diizinkan: true },
    { id: "outlet", nama: "Akun Outlet Uji", diizinkan: false },
  ];
  const outlet = [{ outlet: "00", nama: "Central Kitchen", akun: null as string | null }];
  const supplier = { id: "supplier-uji", nama: "Supplier Uji", kategori_id: "kategori-hilang", kategori_nama: "Kategori Lama" };
  const transfer = { jenis: "kompensasi", kategori_id: null as string | null, kategori_nama: "Beban Karyawan" };
  await page.route("**/rpc/fin_pengaturan_wallet", (r) => r.fulfill({ json: { ...sambungan, akun } }));
  await page.route("**/rpc/fin_ringkasan_wallet", (r) => r.fulfill({ json: { menunggu: 3 } }));
  await page.route("**/rpc/hrd_m2_wallet_pengaturan", (r) => r.fulfill({ json: outlet }));
  await page.route("**/rpc/fin_kategori_wallet_pengaturan", (r) => r.fulfill({ json: {
    pilihan: [{ id: "kat-uji", nama: "Kategori Uji" }],
    supplier: [supplier], transfer: [transfer],
  } }));
  await page.route("**/rpc/hrd_m2_wallet_simpan", (r) => {
    const data = r.request().postDataJSON().data;
    tersimpan.push(data);
    if (data.akun) for (const a of akun) a.diizinkan = data.akun.includes(a.id);
    if (data.outlet) outlet[0].akun = data.outlet["00"];
    return r.fulfill({ status: 204 });
  });
  await page.route("**/rpc/fin_simpan_kategori_wallet", (r) => {
    const data = r.request().postDataJSON().data;
    tersimpan.push(data);
    if (data.tab === "transfer" && gagalTransferSekali) {
      gagalTransferSekali = false;
      return r.fulfill({ status: 400, json: { code: "P0001", message: "Pilih kategori yang masih tersedia di Wallet." } });
    }
    if (data.tab === "supplier") supplier.kategori_id = data.perubahan[supplier.id];
    else transfer.kategori_id = data.perubahan[transfer.jenis];
    return r.fulfill({ status: 204 });
  });
  return { sambungan, tersimpan };
}

async function bukaAkun(page: Page, jenis = "Pembayaran Supplier") {
  await page.getByRole("tab", { name: "Akun", exact: true }).click();
  await page.getByRole("tab", { name: jenis, exact: true }).click();
}

async function bukaKategori(page: Page, jenis: "Supplier" | "Karyawan") {
  await page.getByRole("tab", { name: "Kategori", exact: true }).click();
  await page.getByRole("tab", { name: jenis, exact: true }).click();
}

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

test("P102 · polling Wallet tidak mengunci isian token", async ({ page }) => {
  const { sambungan } = await fixture(page);
  let tandaiPolling!: () => void;
  let lepasPolling!: () => void;
  const polling = new Promise<void>((resolve) => { tandaiPolling = resolve; });
  const tahan = new Promise<void>((resolve) => { lepasPolling = resolve; });
  let bacaan = 0;
  await page.route("**/rpc/fin_pengaturan_wallet", async (r) => {
    if (++bacaan > 1) {
      tandaiPolling();
      await tahan;
    }
    await r.fulfill({ json: { ...sambungan, akun: [] } });
  });
  await page.clock.install();
  await page.goto(pengaturan);
  const token = page.getByLabel("Token Wallet", { exact: true });
  try {
    await token.fill("contoh");
    await page.clock.fastForward(15_000);
    await polling;
    await expect(token).toBeEnabled({ timeout: 2_000 });
    await expect(token).toBeFocused();
    await page.keyboard.type("-uji");
    await expect(token).toHaveValue("contoh-uji");
  } finally {
    lepasPolling();
  }
});

test("P102 · pesan simpan mengikuti formulir Wallet yang terakhir dipakai", async ({ page }) => {
  const { tersimpan } = await fixture(page);
  await page.goto(pengaturan);
  const token = page.getByLabel("Token Wallet", { exact: true });
  const simpanToken = page.getByRole("form", { name: "Sambungan" }).getByRole("button", { name: "Simpan", exact: true });
  const pesanToken = page.getByText("Token Wallet tersimpan.", { exact: true });
  const pesanAkun = page.getByText("Pengaturan Wallet tersimpan.", { exact: true });
  const akun = page.getByRole("switch", { name: "Akun Supplier Uji", exact: true });

  await bukaAkun(page);
  await akun.click();
  await page.getByRole("tab", { name: "Sambungan", exact: true }).click();
  await token.fill("contoh-uji");
  await simpanToken.click();
  await expect(pesanToken).toHaveCount(1);
  await expect(pesanAkun).toHaveCount(0);
  expect(tersimpan[0]).toEqual({ aksi: "sambungan", token: "contoh-uji" });
  await bukaAkun(page);
  await expect(akun).not.toBeChecked();

  await page.getByRole("button", { name: "Simpan", exact: true }).last().click();
  await expect(pesanAkun).toHaveCount(1);
  await expect(pesanToken).toHaveCount(0);
  expect(tersimpan[1]).toEqual({ aksi: "simpan", akun: ["supplier-dua"] });

  await page.getByRole("tab", { name: "Sambungan", exact: true }).click();
  await token.fill("contoh-uji");
  await simpanToken.click();
  await expect(pesanToken).toHaveCount(1);
  await expect(pesanAkun).toHaveCount(0);
});

test("P102 · simpan token menunggu data terbaru jika muat ulang akun gagal", async ({ page }) => {
  const { tersimpan } = await fixture(page);
  await page.route("**/rpc/fin_pengaturan_wallet", async (r) => {
    if (tersimpan.length === 1) {
      await r.fulfill({ status: 500, json: { message: "Data Wallet uji belum tersedia." } });
    } else await r.fallback();
  }, { times: 2 });
  await page.goto(pengaturan);
  const akun = page.getByRole("switch", { name: "Akun Supplier Uji", exact: true });
  const token = page.getByLabel("Token Wallet", { exact: true });
  const sambungan = page.getByRole("form", { name: "Sambungan" });
  const simpanToken = sambungan.getByRole("button", { name: "Simpan", exact: true });
  const simpanAkun = page.getByRole("button", { name: "Simpan", exact: true }).last();
  await bukaAkun(page);
  await akun.click();
  await simpanAkun.click();
  const galat = page.getByRole("alert").filter({ hasText: "Pengaturan Wallet belum bisa dimuat." });
  await expect(galat).toBeVisible();
  const tabSambungan = page.getByRole("tab", { name: "Sambungan", exact: true });
  await expect(tabSambungan).toBeDisabled();
  await expect(galat).toContainText("Pengaturan Wallet tersimpan.");
  await expect(page.getByText(/^Pengaturan Wallet tersimpan\.$/)).toHaveCount(0);

  expect(tersimpan).toEqual([{ aksi: "simpan", akun: ["supplier-dua"] }]);

  const coba = galat.getByRole("button", { name: "Coba lagi" });
  await coba.focus();
  await coba.press("Enter");
  await expect(page.getByRole("heading", { name: "Pengaturan Wallet", exact: true })).toBeFocused();
  await expect(tabSambungan).toBeEnabled();
  await expect(galat).toHaveCount(0);
  await expect(akun).not.toBeChecked();
  await tabSambungan.click();
  await token.fill("contoh-uji");
  await simpanToken.click();
  await expect(page.getByText("Token Wallet tersimpan.", { exact: true })).toBeVisible();
  expect(tersimpan).toEqual([
    { aksi: "simpan", akun: ["supplier-dua"] },
    { aksi: "sambungan", token: "contoh-uji" },
  ]);
});

test("P102 · Sambungan dari tampilan lama tidak mengubah akun yang disimpan tampilan lain", async ({ page, context }) => {
  const { tersimpan } = await fixture(context);
  const baru = await context.newPage();
  try {
    await page.clock.install();
    await page.goto(pengaturan);
    await bukaAkun(page);
    const akunLama = page.getByRole("switch", { name: "Akun Supplier Uji", exact: true });
    await expect(akunLama).toBeChecked();
    await baru.goto(pengaturan);
    await bukaAkun(baru);
    const akunBaru = baru.getByRole("switch", { name: "Akun Supplier Uji", exact: true });
    await akunBaru.click();
    await baru.getByRole("button", { name: "Simpan", exact: true }).last().click();
    await expect(baru.getByText("Pengaturan Wallet tersimpan.", { exact: true })).toBeVisible();
    await expect(akunBaru).not.toBeChecked();

    await expect(akunLama).toBeChecked();
    await page.getByRole("tab", { name: "Sambungan", exact: true }).click();
    const token = page.getByLabel("Token Wallet", { exact: true });
    const simpanToken = page.getByRole("form", { name: "Sambungan" }).getByRole("button", { name: "Simpan", exact: true });
    await simpanToken.click();
    expect(tersimpan).toEqual([{ aksi: "simpan", akun: ["supplier-dua"] }]);
    await token.fill("contoh-uji");
    await simpanToken.click();
    await expect(page.getByText("Token Wallet tersimpan.", { exact: true })).toBeVisible();
    await bukaAkun(page);
    await expect(akunLama).not.toBeChecked();
    expect(tersimpan).toEqual([
      { aksi: "simpan", akun: ["supplier-dua"] },
      { aksi: "sambungan", token: "contoh-uji" },
    ]);
    await baru.reload();
    await bukaAkun(baru);
    await expect(akunBaru).not.toBeChecked();
  } finally {
    await baru.close();
  }
});

test("P102 · tab Akun dan Kategori menyimpan melalui fungsi P44", async ({ page }, info) => {
  await page.setViewportSize({ width: page.viewportSize()!.width, height: 720 });
  const { tersimpan } = await fixture(page);
  await page.goto(pengaturan);
  const simpan = page.getByRole("button", { name: "Simpan", exact: true }).last();
  await bukaAkun(page);
  const pertama = page.getByRole("switch", { name: "Akun Supplier Uji", exact: true });
  const kedua = page.getByRole("switch", { name: "Akun Supplier Kedua", exact: true });
  await expect(pertama).toBeChecked();
  await expect(kedua).toBeChecked();
  expect(Math.abs((await pertama.boundingBox())!.y - (await kedua.boundingBox())!.y)).toBeLessThan(2);
  const panelAkun = page.getByRole("tabpanel", { name: "Akun" });
  await panelAkun.scrollIntoViewIfNeeded();
  await gambar(page, info, "akun");
  await pertama.click();
  await bukaAkun(page, "Pembayaran Karyawan");
  await page.getByRole("combobox", { name: "Wallet outlet 00", exact: true }).click();
  await page.getByRole("option", { name: "Akun Outlet Uji", exact: true }).click();
  await simpan.click();
  await expect(page.getByText("Pengaturan Wallet tersimpan.", { exact: true })).toBeVisible();
  expect(tersimpan).toEqual([{ aksi: "simpan", akun: ["supplier-dua"], outlet: { "00": "outlet" } }]);
  await page.reload();
  await bukaAkun(page);
  await expect(pertama).not.toBeChecked();
  await bukaAkun(page, "Pembayaran Karyawan");
  await expect(page.getByRole("combobox", { name: "Wallet outlet 00" })).toContainText("Akun Outlet Uji");

  await bukaKategori(page, "Karyawan");
  const tabel = page.getByRole("table", { name: "Kategori Wallet" });
  await expect(tabel.getByRole("cell", { name: "Biaya admin" })).toBeVisible();
  const cari = page.getByRole("searchbox", { name: "Cari supplier atau jenis pembayaran" });
  await cari.fill("Kompensasi");
  await expect(tabel.getByRole("cell", { name: "Biaya admin" })).toHaveCount(0);
  await cari.clear();
  await bukaKategori(page, "Supplier");
  await expect(tabel.getByText("Tidak ada di Wallet", { exact: true })).toHaveCount(1);
  await page.getByRole("button", { name: /^Filter Kategori/ }).click();
  await page.getByRole("option", { name: "Tidak ada di Wallet", exact: true }).click();
  await page.keyboard.press("Escape");
  await page.getByRole("combobox", { name: "Kategori Wallet Supplier Uji", exact: true }).click();
  await page.getByRole("option", { name: "Kategori Uji", exact: true }).click();
  await simpan.click();
  await expect(page.getByText("Pengaturan Wallet tersimpan.", { exact: true })).toBeVisible();
  expect(tersimpan.slice(1)).toEqual([{ tab: "supplier", perubahan: { "supplier-uji": "kat-uji" } }]);
  await page.reload();
  await bukaKategori(page, "Supplier");
  await expect(tabel.getByText("Tidak ada di Wallet", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Kolom", exact: true }).click();
  await page.getByRole("option", { name: "Kategori Wallet", exact: true }).click();
  await expect(tabel.getByRole("columnheader", { name: "Kategori Wallet", exact: true })).toHaveCount(0);
  await page.getByRole("option", { name: "Kategori Wallet", exact: true }).click();
  await page.keyboard.press("Escape");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  await tabel.scrollIntoViewIfNeeded();
  await gambar(page, info, "kategori");
});

test("P102 · simpan dan baca ulang kategori transfer", async ({ page }) => {
  const { tersimpan } = await fixture(page);
  const cari = page.getByRole("searchbox", { name: "Cari supplier atau jenis pembayaran" });
  const kategori = page.getByRole("combobox", { name: "Kategori Kompensasi", exact: true });
  await page.goto(pengaturan);
  await bukaKategori(page, "Karyawan");
  await cari.fill("Kompensasi");
  await expect(kategori).toContainText("Beban Karyawan");
  await kategori.click();
  const pilihan = page.getByRole("listbox").getByRole("option", { name: "Kategori Uji", exact: true });
  await pilihan.click();
  await expect(kategori).toContainText("Kategori Uji");
  await page.getByRole("button", { name: "Simpan", exact: true }).last().click();
  await expect(page.getByText("Pengaturan Wallet tersimpan.", { exact: true })).toBeVisible();
  expect(tersimpan).toEqual([{ tab: "transfer", perubahan: { kompensasi: "kat-uji" } }]);
  await page.reload();
  await bukaKategori(page, "Karyawan");
  await expect(kategori).toContainText("Kategori Uji");
});

test("P102 · percobaan ulang kategori hanya menyimpan transfer setelah gagal sebagian", async ({ page }) => {
  const { tersimpan } = await fixture(page, true);
  await page.goto(pengaturan);
  await page.getByRole("tab", { name: "Kategori", exact: true }).click();
  const cari = page.getByRole("searchbox", { name: "Cari supplier atau jenis pembayaran" });
  const simpan = page.getByRole("button", { name: "Simpan", exact: true }).last();
  for (const [jenis, kata, nama] of [["Supplier", "Supplier Uji", "Kategori Wallet Supplier Uji"], ["Karyawan", "Kompensasi", "Kategori Kompensasi"]] as const) {
    await bukaKategori(page, jenis);
    await cari.fill(kata);
    const kategori = page.getByRole("combobox", { name: nama, exact: true });
    await expect(page.getByRole("row").filter({ has: kategori }).getByText("Tidak ada di Wallet", { exact: true })).toBeVisible();
    await kategori.click();
    await expect(kategori).toHaveAttribute("aria-controls", /.+/);
    const id = await kategori.getAttribute("aria-controls");
    await page.locator(`[id="${id}"]`).getByRole("option", { name: "Kategori Uji", exact: true }).click();
    await expect(kategori).toContainText("Kategori Uji");
    await expect(page.getByRole("listbox")).toHaveCount(0);
  }
  await simpan.click();
  const galat = page.getByRole("alert").filter({ hasText: "Kategori supplier tersimpan." });
  await expect(galat).toHaveText("Kategori supplier tersimpan. Pilih kategori yang masih tersedia di Wallet.");
  await expect(page.getByRole("combobox", { name: "Kategori Kompensasi" })).toContainText("Kategori Uji");
  await expect(simpan).toBeEnabled();
  await simpan.click();
  await expect(page.getByText("Pengaturan Wallet tersimpan.", { exact: true })).toBeVisible();
  await expect(galat).toHaveCount(0);
  const transfer = { tab: "transfer", perubahan: { kompensasi: "kat-uji" } };
  expect(tersimpan).toEqual([{ tab: "supplier", perubahan: { "supplier-uji": "kat-uji" } }, transfer, transfer]);
  await page.reload();
  for (const jenis of ["Supplier", "Karyawan"] as const) {
    await bukaKategori(page, jenis);
    await expect(page.getByRole("table", { name: "Kategori Wallet" }).getByText("Tidak ada di Wallet", { exact: true })).toHaveCount(0);
  }
});

test("P102 · Sambungan menolak pengiriman kedua saat permintaan pertama ditahan", async ({ page }) => {
  const { tersimpan } = await fixture(page);
  const tahan = Promise.withResolvers<void>();
  const mulai = Promise.withResolvers<void>();
  await page.route("**/rpc/hrd_m2_wallet_simpan", async (r) => {
    mulai.resolve();
    await tahan.promise;
    await r.fallback();
  }, { times: 1 });
  await page.goto(pengaturan);
  const form = page.getByRole("form", { name: "Sambungan" });
  const token = form.getByLabel("Token Wallet", { exact: true });
  const simpan = form.getByRole("button", { name: "Simpan", exact: true });
  await token.fill("nilai-uji-sintetis");
  try {
    await simpan.click();
    await mulai.promise;
    await expect(simpan).toBeDisabled();
    await expect(token).toBeDisabled();
    await form.evaluate((el: HTMLFormElement) => el.requestSubmit());
    expect(tersimpan).toHaveLength(0);
  } finally {
    tahan.resolve();
  }
  await expect(page.getByText("Token Wallet tersimpan.", { exact: true })).toHaveCount(1);
  expect(tersimpan).toEqual([{ aksi: "sambungan", token: "nilai-uji-sintetis" }]);
});

test("P102 · tiga keadaan sambungan dan dialog Putuskan", async ({ page }, info) => {
  const { sambungan } = await fixture(page);
  const form = page.getByRole("form", { name: "Sambungan" });
  await page.setViewportSize({ width: page.viewportSize()!.width, height: 720 });
  for (const [status, teks, warna] of [
    ["belum", "Belum tersambung", /bg-muted/],
    ["tersambung", "Tersambung", /bg-success/],
    ["terputus", "Terputus", /bg-warning/],
  ] as const) {
    sambungan.status = status;
    sambungan.ada_token = status !== "belum";
    sambungan.terputus_pada = status === "terputus" ? sejak : null;
    await page.goto(pengaturan);
    const label = form.getByRole("status").getByText(teks, { exact: true });
    await expect(label).toHaveClass(warna);
    await expect(label.locator("svg")).toHaveCount(1);
    if (status === "terputus") {
      await expect(form.getByText(/^Sejak /)).toBeVisible();
      await expect(page.getByText("3 kiriman tertahan.")).toBeVisible();
      await expect(page.getByRole("link", { name: /Cara menyambungkan/ })).toHaveCount(0);
    }
    await gambar(page, info, "status-" + status);
  }
  await expect(form.getByRole("button", { name: "Putuskan", exact: true })).toHaveCount(0);
  sambungan.status = "tersambung";
  sambungan.terputus_pada = null;
  await page.reload();
  if (page.viewportSize()!.width < 640) {
    await form.getByRole("button", { name: "Lainnya", exact: true }).click();
    await page.getByRole("menuitem", { name: "Putuskan", exact: true }).click();
  } else await form.getByRole("button", { name: "Putuskan", exact: true }).click();
  const dialog = page.getByRole("alertdialog", { name: "Putuskan sambungan Wallet?" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Batal", exact: true }).click();
  await expect(dialog).toHaveCount(0);
});
