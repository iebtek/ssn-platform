import { mkdir } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const evidence = "docs/modul/produksi-ck/qa-screenshot/p0d";
const columns = [
  "Nama Barang",
  "Jenis",
  "Kategori",
  "Satuan",
  "Min",
  "Awal",
  "Masuk",
  "Keluar",
  "Selisih Opname",
  "Akhir",
  "Status",
  "Aksi",
];

async function checkWidth(page: Page) {
  const width = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(width[0]).toBe(width[1]);
  expect(width[1]).toBe(page.viewportSize()?.width);
}
async function checkAccessibility(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(
    violations.map((v) => ({ rule: v.id, nodes: v.nodes.map((n) => [n.target, n.failureSummary]) })),
  ).toEqual([]);
}

for (const mode of ["terang", "gelap"]) {
  test(mode + " · tiga workspace, navigasi, stok dan faktur", async ({ page }, info) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const width = page.viewportSize()!.width;
    const mobile = width === 360;
    const menu = page.locator("header").getByRole("button", { name: "Buka atau tutup menu" });
    const chooser = page.getByRole("button", { name: /^Pilih workspace/ });
    async function inspect(screen?: string) {
      await page.evaluate(() => document.fonts.ready.then(() => true));
      await checkWidth(page);
      await checkAccessibility(page);
      if (screen && process.env.P0D_SCREENSHOTS && info.project.name.startsWith("chromium")) {
        await mkdir(evidence, { recursive: true });
        await page.screenshot({
          path: evidence + "/" + mode + "-" + width + "-" + screen + ".png",
          animations: "disabled",
        });
      }
    }
    async function switchWorkspace(name: string) {
      if (mobile) await menu.click();
      await chooser.click();
      await page.getByRole("menuitem", { name: new RegExp("^" + name + " ") }).click();
      await expect(page.getByRole("navigation", { name: "Jejak halaman" })).toContainText(name);
    }
    async function searchMenu(term: string) {
      await page.getByRole("button", { name: "Cari menu" }).click();
      const dialog = page.getByRole("dialog", { name: "Cari menu" });
      await dialog.getByRole("combobox").fill(term);
      return dialog;
    }
    expect((await page.goto("/"))?.status()).toBe(200);
    await expect(page.getByRole("heading", { name: "Beranda Central Kitchen" })).toBeVisible();
    await expect(page.locator("html")).not.toHaveClass(/dark/);
    const toggle = page.getByRole("button", { name: "Ganti tema terang atau gelap" });
    await toggle.click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    if (mode === "terang") await toggle.click();
    await page.reload();
    await expect
      .poll(() => page.locator("html").evaluate((el) => el.classList.contains("dark")))
      .toBe(mode === "gelap");
    const palette = await page.locator("html").evaluate((el) => {
      const style = getComputedStyle(el);
      return [
        "background",
        "card",
        "foreground",
        "muted-foreground",
        "muted",
        "border",
        "primary",
        "sidebar",
        "sidebar-accent",
        "sidebar-accent-foreground",
        "chart-1",
        "chart-2",
        "warning",
        "warning-foreground",
      ].map((name) => {
        const hex = style
          .getPropertyValue("--" + name)
          .trim()
          .toUpperCase();
        return hex.length === 4 ? "#" + [...hex.slice(1)].map((digit) => digit + digit).join("") : hex;
      });
    });
    expect(palette).toEqual(
      mode === "terang"
        ? [
            "#FFFFFF",
            "#FFFFFF",
            "#0A0A0A",
            "#666666",
            "#F5F5F5",
            "#E5E5E5",
            "#C8102E",
            "#FAFAFA",
            "#FBE4E7",
            "#A00D25",
            "#C8102E",
            "#3A3A3A",
            "#FFF3D6",
            "#8A5300",
          ]
        : [
            "#0A0A0A",
            "#141414",
            "#FAFAFA",
            "#A3A3A3",
            "#1F1F1F",
            "#262626",
            "#E01010",
            "#111111",
            "#2A1212",
            "#FF7B73",
            "#FF4D45",
            "#8A8A8A",
            "#33270F",
            "#FFC966",
          ],
    );
    if (!mobile) {
      await expect(page.getByAltText("Kepala maskot Seblak Ngambek")).toBeVisible();
      const icon = chooser.locator(".workspace-icon");
      await expect(chooser).toHaveCSS("width", "36px");
      expect(await chooser.boundingBox()).toEqual(await icon.boundingBox());
      await inspect("menu-ikon");
      await page.getByRole("button", { name: "Stok", exact: true }).click();
      await expect(page.getByRole("menuitem", { name: "Daftar Stok" })).toBeVisible();
      await page.keyboard.press("Escape");
      await menu.click();
    }
    if (!mobile) {
      for (const [breakpoint, side] of [
        [1199, "bottom"],
        [1200, "right"],
      ] as const) {
        await page.setViewportSize({ width: breakpoint, height: 900 });
        await chooser.click();
        await expect(page.getByRole("menu")).toHaveAttribute("data-side", side);
        await page.keyboard.press("Escape");
      }
      await page.setViewportSize({ width, height: 900 });
    }
    await inspect("beranda-ck");
    if (mobile) await menu.click();
    await expect(page.getByAltText("Seblak Ngambek", { exact: true })).toBeVisible();
    const stokGroup = page.getByRole("button", { name: "Stok", exact: true });
    await stokGroup.click();
    await expect(stokGroup).toHaveAttribute("aria-expanded", "true");
    await inspect();
    await stokGroup.click();
    await expect(stokGroup).toHaveAttribute("aria-expanded", "false");
    const card = await chooser.boundingBox();
    const panel = (await page.locator("aside").count())
      ? await page.locator("aside").locator("..").boundingBox()
      : null;
    await chooser.click();
    const popup = page.getByRole("menu").filter({ hasText: "Area kerja" });
    await expect(popup).toHaveAttribute("data-side", mobile ? "bottom" : "right");
    await expect(popup).toHaveCSS("width", "280px");
    await expect
      .poll(async () => {
        const box = await popup.boundingBox();
        if (!box || !card) return Infinity;
        return mobile
          ? Math.abs(box.y - card.y - card.height - 8)
          : Math.max(Math.abs(box.x - panel!.x - panel!.width - 12), Math.abs(box.y - card.y));
      })
      .toBeLessThan(2);
    await expect(popup.getByRole("menuitem", { name: /Central Kitchen/ })).toHaveAttribute(
      "aria-current",
      "true",
    );
    await inspect("pilih-workspace");
    await popup.getByRole("menuitem", { name: /Tim Outlet/ }).hover();
    await checkAccessibility(page);
    await page.getByRole("menuitem", { name: "Outlet Tim Outlet" }).click();
    await expect(page.getByRole("heading", { name: "Beranda Outlet" })).toBeVisible();
    await inspect();
    const missing = await searchMenu("Faktur Pembelian");
    await expect(missing.getByText("Menu tidak ditemukan.")).toBeVisible();
    await missing.getByRole("combobox").fill("Absen Team Outlet");
    await missing.getByRole("option", { name: "Absen Team Outlet" }).click();
    await expect(page.getByRole("heading", { name: "Absen Team Outlet" })).toBeVisible();
    await expect(page.getByText("Menu ini masih berjalan di SSN Apps Script.")).toBeVisible();
    await inspect();
    if (mobile) await menu.click();
    await expect(page.getByRole("button", { name: /^Absensi/ })).toHaveAttribute("aria-expanded", "true");
    await page.getByRole("link", { name: "Logo Seblak Ngambek · Beranda Outlet" }).click();
    await expect(page.getByRole("heading", { name: "Beranda Outlet" })).toBeVisible();
    await switchWorkspace("Head Office");
    await expect(page.getByRole("heading", { name: "Dashboard Head Office" })).toBeVisible();
    await inspect();
    await page.locator("main").getByRole("link", { name: "Request jemput barang" }).click();
    await expect(page.getByRole("heading", { name: "Request jemput barang" })).toBeVisible();
    const homeOffice = page
      .getByRole("navigation", { name: "Jejak halaman" })
      .getByRole("link", { name: "Head Office" });
    await homeOffice.click();
    await expect(page.getByRole("heading", { name: "Dashboard Head Office" })).toBeVisible();
    await switchWorkspace("Central Kitchen");
    const dialog = await searchMenu("Daftar Stok");
    await dialog.getByRole("option", { name: "Daftar Stok" }).click();
    await expect(page.getByRole("heading", { name: "Daftar Stok" })).toBeVisible();
    const crumbs = page.getByRole("navigation", { name: "Jejak halaman" });
    await expect(crumbs.locator("[data-slot=breadcrumb-item]")).toHaveText([
      "Central Kitchen",
      "Stok",
      "Daftar Stok",
    ]);
    await crumbs.getByRole("link", { name: "Central Kitchen" }).click();
    await expect(page.getByRole("heading", { name: "Beranda Central Kitchen" })).toBeVisible();
    if (mobile) await menu.click();
    if ((await stokGroup.getAttribute("aria-expanded")) === "false") await stokGroup.click();
    const activeStock = page
      .getByRole("navigation", { name: "Menu Central Kitchen" })
      .getByRole("link", { name: "Daftar Stok" });
    await activeStock.click();
    if (mobile) await menu.click();
    await expect(activeStock).toHaveAttribute("aria-current", "page");
    await expect(activeStock).toHaveCSS("font-weight", "600");
    expect(await activeStock.evaluate((el) => getComputedStyle(el, "::before").width)).toBe("3px");
    expect(await activeStock.evaluate((el) => getComputedStyle(el, "::before").height)).toBe("24px");
    await expect(stokGroup).toHaveAttribute("aria-expanded", "true");
    await page.mouse.move(0, 0);
    await inspect("menu-aktif");
    const row = page.getByRole("link", { name: "Stok Opname", exact: true });
    await row.hover();
    await expect(row).toHaveCSS(
      "background-color",
      mode === "terang" ? "rgb(238, 240, 243)" : "rgb(34, 34, 34)",
    );
    await inspect("menu-hover");
    if (mobile) await page.keyboard.press("Escape");
    const table = page.getByRole("table", { name: "Daftar Stok" });
    await expect(table.getByRole("columnheader")).toHaveText(columns);
    const warning = table.getByText("Di bawah minimum", { exact: true }).first();
    await expect(warning).toHaveCSS(
      "background-color",
      mode === "terang" ? "rgb(255, 243, 214)" : "rgb(51, 39, 15)",
    );
    await expect(warning).toHaveCSS("color", mode === "terang" ? "rgb(138, 83, 0)" : "rgb(255, 201, 102)");
    const normal = table.getByText("Normal", { exact: true }).first();
    await expect(normal).toHaveCSS(
      "background-color",
      mode === "terang" ? "rgb(226, 241, 231)" : "rgb(15, 42, 24)",
    );
    await expect(normal).toHaveCSS("color", mode === "terang" ? "rgb(30, 107, 58)" : "rgb(111, 214, 143)");
    await inspect("stok");

    if (width === 360) {
      const wrap = table.locator("..");
      expect(await wrap.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeGreaterThan(0);
      await wrap.evaluate((el) => {
        el.scrollLeft = el.scrollWidth;
      });
      await expect
        .poll(() =>
          table
            .getByRole("columnheader", { name: "Aksi" })
            .evaluate((el) => el.getBoundingClientRect().right),
        )
        .toBeLessThanOrEqual(width + 1);
      await inspect("stok-status");
      await wrap.evaluate((el) => {
        el.scrollLeft = 0;
      });
    }
    await page.getByRole("button", { name: "Kolom", exact: true }).click();
    await page.getByRole("option", { name: "Selisih Hitung" }).click();
    await page.keyboard.press("Escape");
    await expect(table.getByRole("columnheader", { name: "Selisih Hitung" })).toBeAttached();
    await expect(table.getByRole("columnheader", { name: "Selisih Opname" })).toHaveAttribute("colspan", "2");

    await page.getByRole("button", { name: "Halaman berikutnya" }).click();
    await expect(table.getByText("Wortel")).toBeAttached();
    await page.getByRole("button", { name: "Filter Kategori" }).click();
    await page.getByRole("option", { name: "Bumbu" }).click();
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Filter Status" }).click();
    await page.getByRole("option", { name: "Di bawah minimum" }).click();
    await page.keyboard.press("Escape");
    const search = page.getByRole("textbox", { name: "Cari barang" });
    await search.fill("cabai");
    await expect(table.locator("tbody tr")).toHaveCount(1);
    await expect(table.getByText("Cabai Rawit Merah")).toBeAttached();
    await table.getByRole("button", { name: "Aksi Cabai Rawit Merah" }).click();
    await page.getByRole("menuitem", { name: "Lihat stok" }).click();
    await expect(page.getByRole("alertdialog")).toContainText("3,5 kg");
    await page.getByRole("button", { name: "Tutup", exact: true }).click();
    await search.fill("barang kosong");
    await expect(table.getByText("Barang tidak ditemukan.")).toBeVisible();
    await page.getByRole("link", { name: "Buat faktur", exact: true }).last().click();
    await expect(page.getByRole("heading", { name: "Faktur Pembelian" })).toBeVisible();
    const cards = page.locator("form > [data-slot=card]");
    await expect(cards.getByRole("heading", { level: 2 })).toHaveText([
      "Informasi faktur",
      "Barang diterima",
      "Ringkasan",
    ]);
    const titleBox = await page.getByRole("heading", { name: "Faktur Pembelian" }).boundingBox();
    const formBox = await cards.first().boundingBox();
    expect(formBox!.x).toBe(titleBox!.x);
    expect(formBox!.width).toBeLessThanOrEqual(1100);
    await expect(cards.first()).toHaveCSS("padding-left", mobile ? "16px" : "24px");
    for (const label of [crumbs.getByRole("link"), crumbs.locator("[aria-current=page]")]) {
      expect(await label.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    }
    if (!mobile) {
      await menu.click();
      await expect(cards.first()).toHaveCSS("width", "1100px");
      await menu.click();
      await expect(cards.first()).toHaveCSS("width", formBox!.width + "px");
    }
    const rows = page.getByTestId("baris-barang");
    for (const row of await rows.all()) {
      const heading = await row.getByRole("heading", { level: 3 }).boundingBox();
      const remove = await row.getByRole("button", { name: /^Hapus baris/ }).boundingBox();
      expect(remove!.height).toBe(24);
      expect(remove!.width).toBeGreaterThanOrEqual(24);
      expect(remove!.height).toBe(heading!.height);
      expect(remove!.y).toBeCloseTo(heading!.y, 1);
      expect(remove!.x).toBeGreaterThan(heading!.x + heading!.width);
    }
    await inspect("faktur");
    await page.getByRole("heading", { name: "Barang diterima" }).evaluate((title) =>
      title.closest("[data-slot=card]")!.scrollIntoView({ block: "start" }),
    );
    await inspect("faktur-barang");
    await page.getByRole("button", { name: "Simpan final", exact: true }).scrollIntoViewIfNeeded();
    await inspect("faktur-ringkasan");
    const total = page.getByTestId("total");
    await expect(total).toHaveText("Rp1.100.000");
    await page.getByRole("button", { name: "Tambah barang" }).click();
    await expect(rows).toHaveCount(3);
    await rows.last().getByRole("combobox", { name: "Bahan" }).click();
    await page.getByRole("option", { name: "Bawang Putih" }).click();
    await rows.last().getByLabel("Jumlah", { exact: true }).fill("2,5");
    await rows.last().getByLabel("Harga", { exact: true }).fill("12.000");
    await expect(total).toHaveText("Rp1.130.000");
    await page.getByRole("button", { name: "Hapus baris 3" }).click();
    await expect(total).toHaveText("Rp1.100.000");
    await page.getByRole("button", { name: "Simpan draf" }).click();
    await expect(page.getByText("Draf disimpan di pratinjau.")).toBeVisible();
    const quantity = rows.first().getByLabel("Jumlah", { exact: true });
    await quantity.fill("0");
    await page.getByRole("button", { name: "Simpan final", exact: true }).click();
    await expect(page.locator("form").getByRole("alert")).toContainText("Periksa baris 1");
    await expect(page.getByRole("alertdialog")).toHaveCount(0);
    await quantity.fill("12,5");
    await page.getByRole("button", { name: "Simpan final", exact: true }).click();
    await checkWidth(page);
    await checkAccessibility(page);
    await page.getByRole("button", { name: "Batal" }).click();
    await expect(quantity).toBeEnabled();
    await page.getByRole("button", { name: "Simpan final", exact: true }).click();
    await page.getByRole("button", { name: "Ya, simpan final" }).click();
    await expect(page.getByText("Faktur final disimpan di pratinjau.")).toBeVisible();
    await expect(quantity).toBeDisabled();
    expect(errors).toEqual([]);
  });
}
