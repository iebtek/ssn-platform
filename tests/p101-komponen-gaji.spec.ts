import { mkdir } from "node:fs/promises";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";
import { tarifKaryawanKosong } from "../packages/domain/src/hrd/tarif-gaji";

const komponen = "/head-office/komponen-gaji/";
const bulan = "2026-12-01";
const peranGaji = ["owner", "manager", "hrd"] as const;

async function bukti(page: Page, info: TestInfo, nama: string) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  const folder = process.env.P101_GAMBAR;
  if (!folder || !info.project.name.startsWith("chromium")) return;
  await mkdir(folder, { recursive: true });
  for (const tema of ["terang", "gelap"]) {
    await page.evaluate((gelap) => document.documentElement.classList.toggle("dark", gelap), tema === "gelap");
    await page.screenshot({ path: folder + "/" + nama + "-" + page.viewportSize()!.width + "-" + tema + ".png",
      animations: "disabled", scale: "css", style: "[data-sonner-toaster] { visibility:hidden }" });
  }
  await page.evaluate(() => document.documentElement.classList.remove("dark"));
}

async function contohKomponen(page: Page, jumlah = 1, tarif: () => {
  periode: string; boleh_ubah: boolean; per_karyawan: Record<string, unknown>;
} = () => ({ periode: bulan, boleh_ubah: true, per_karyawan: {} })) {
  const orang = Array.from({ length: jumlah }, (_, i) => ({
    id: "P101-" + i, nama: i === 0 ? "Karyawan Uji P101" : "Karyawan Uji " + (i + 1),
  }));
  await page.route("**/rest/v1/rpc/hrd_baca_tarif_gaji", (r) => r.fulfill({ json: {
    umum: null, ...tarif(),
    karyawan: orang.map((o) => ({ ...o, outlet_id: "01", outlet: "Outlet Uji", jabatan: "Staff" })),
  } }));
  await page.route("**/rest/v1/rpc/hrd_berkah_baca", (r) => r.fulfill({ json: {
    aktif: bulan, hari: bulan, bulan_tersedia: [bulan], outlet_diatur: true, audit: [],
    pengaturan: { bulan, nominal: 20000, jumlah_voucher: 1, revisi: 1 },
    outlet: [{ id: "01", nama: "Outlet Uji", dapat: true, bonus: true, aplikasi: "GoFood" }],
    voucher: [{ voucher: 1, tanggal: "2026-12-11", mulai: bulan, nominal: 20000 }],
    hasil: orang.map((o, i) => ({ id: i + 1, voucher: 1, karyawan_id: o.id, nama: o.nama, outlet_id: "01", status: "layak",
      dibayar_pada: null, dompet: "GoPay", tujuan_lengkap: false, review: null, kejadian: [] })),
  } }));
}

test.beforeEach(async ({ page }) => {
  const width = page.viewportSize()!.width;
  await page.setViewportSize({ width, height: width === 1280 ? 720 : 800 });
});

for (const peran of [...peranGaji, "finance"] as const) {
  test.describe(peran, () => {
    test.use({ storageState: async ({}, pakai) => pakai(await storagePeran(peran)) });

    test("menu dan izin Komponen Gaji", async ({ page }, info) => {
      await page.goto("/head-office/");
      await expect(page.getByRole("heading", { name: "Beranda Head Office" })).toBeVisible();
      const toggle = page.getByRole("button", { name: "Buka atau tutup menu" });
      if (await toggle.getAttribute("aria-expanded") === "false") await toggle.click();
      const menu = page.getByRole("navigation", { name: "Menu Head Office" });
      const label = (judul: string) =>
        menu.locator('[data-sidebar="group-label"]').getByText(judul, { exact: true });
      await expect(label("HRD")).toBeVisible();
      if (peran === "hrd") await expect(label("Finance")).toHaveCount(0);
      else await expect(label("Finance")).toBeVisible();
      const gaji = menu.getByRole("button", { name: "Gaji", exact: true });
      await expect(gaji).toBeVisible();
      if (await gaji.getAttribute("aria-expanded") === "false") await gaji.click();
      await expect(menu.getByRole("link", { name: "Periode gaji", exact: true })).toBeVisible();
      await expect(menu.getByRole("link", { name: "Tunjangan/Penyesuaian", exact: true }))
        .toHaveCount(peran === "owner" || peran === "hrd" ? 1 : 0);
      await expect(menu.getByRole("link", { name: "Seblak Berkah", exact: true })).toHaveCount(0);
      const baru = menu.getByRole("link", { name: "Komponen Gaji", exact: true });
      if (peran === "finance") {
        await expect(baru).toHaveCount(0);
        await expect(menu.getByRole("link", { name: "Pembayaran karyawan", exact: true })).toBeVisible();
      } else {
        await expect(baru).toHaveAttribute("href", komponen);
      }
      const fokus = peran === "finance" ? menu.getByRole("link", { name: "Pembayaran karyawan", exact: true }) : baru;
      await fokus.scrollIntoViewIfNeeded();
      await bukti(page, info, "menu-" + peran);

      if (peran === "finance") {
        for (const alamat of [komponen, "/head-office/pengaturan-gaji/", "/head-office/seblak-berkah/"]) {
          await page.goto(alamat);
          await expect(page.getByRole("heading", { name: "Halaman ini bukan untuk peranmu" })).toBeVisible();
        }
      } else {
        await contohKomponen(page);
        await baru.click();
        await expect(page.getByRole("heading", { name: "Komponen Gaji", level: 1 })).toBeVisible();
      }
    });
  });
}

test.describe("alamat dan tab", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

  test("alamat lama membuka tab yang sesuai, Back dan Forward mengikuti alamat", async ({ page }, info) => {
    await contohKomponen(page);
    await page.goto("/head-office/pengaturan-gaji/");
    await expect(page).toHaveURL(komponen + "?tab=tarif-gaji");
    const tabs = page.getByRole("tablist", { name: "Komponen Gaji" });
    const tarif = tabs.getByRole("tab", { name: "Tarif gaji", exact: true });
    const berkah = tabs.getByRole("tab", { name: "Seblak Berkah", exact: true });
    await expect(tarif).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("tab", { name: "Tarif umum" })).toHaveAttribute("aria-selected", "true");
    await bukti(page, info, "tarif-umum");
    await page.getByRole("tab", { name: "Per karyawan" }).click();
    await expect(page.getByRole("table", { name: "Per karyawan" }).getByText("Karyawan Uji P101")).toBeVisible();
    await bukti(page, info, "per-karyawan");

    await berkah.click();
    await expect(page).toHaveURL(komponen + "?tab=seblak-berkah");
    await expect(page.getByRole("table", { name: "Seblak Berkah" }).getByText("Karyawan Uji P101")).toBeVisible();
    await bukti(page, info, "seblak-berkah");
    await page.goBack();
    await expect(tarif).toHaveAttribute("aria-selected", "true");
    await page.goForward();
    await expect(berkah).toHaveAttribute("aria-selected", "true");

    await page.goto("/head-office/seblak-berkah/");
    await expect(page).toHaveURL(komponen + "?tab=seblak-berkah");
    await page.getByRole("button", { name: "Pengaturan", exact: true }).click();
    await expect(page.getByRole("table", { name: "Pengaturan per Outlet" })).toBeVisible();
    await page.getByRole("link", { name: "Kembali ke Seblak Berkah" }).click();
    await expect(page.getByRole("table", { name: "Seblak Berkah" })).toBeVisible();
    await expect(berkah).toHaveAttribute("aria-selected", "true");
  });
  for (const tab of ["tarif-gaji", "seblak-berkah"]) {
    test("pagination 25, 26 dan 117 baris · " + tab, async ({ page }, info) => {
      for (const jumlah of [25, 26, 117]) {
        await page.unrouteAll();
        await contohKomponen(page, jumlah);
        await page.goto(komponen + "?tab=" + tab);
        if (tab === "tarif-gaji") await page.getByRole("tab", { name: "Per karyawan" }).click();
        const tabel = page.getByRole("table", { name: tab === "tarif-gaji" ? "Per karyawan" : "Seblak Berkah" });
        await expect(tabel.locator("tbody tr")).toHaveCount(25);
        const pagination = page.getByRole("navigation", { name: "Pagination tabel" });
        if (jumlah === 25) {
          await expect(pagination).toHaveCount(0);
        } else {
          await expect(pagination).toBeInViewport({ ratio: 1 });
          await pagination.getByRole("button", { name: "Halaman terakhir" }).click();
          await expect(tabel.getByText("Karyawan Uji " + jumlah, { exact: true })).toBeVisible();
        }
        await bukti(page, info, tab + "-pagination-" + jumlah);
      }
    });
  }

});

test.describe("hak baca Finance", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("finance")) });

  test("Pembayaran karyawan tetap menampilkan daftar voucher per karyawan", async ({ page }) => {
    let hakServer = false;
    await page.route("**/rest/v1/rpc/hrd_p57_baca", async (route) => {
      const response = await route.fetch();
      if (!response.ok()) return route.fulfill({ response });
      const data = await response.json();
      hakServer = Array.isArray(data.voucher);
      return route.fulfill({ response, json: { ...data, voucher: [{
        id: 101, voucher: 1, karyawan_id: "P101-A", nama: "Karyawan Uji P101", jabatan: "Staff",
        outlet: "Outlet Uji", outlet_id: "01", nominal: 20000, dibayar_pada: null,
        bank: null, akhir: null, lengkap: false, akun: null,
      }] } });
    });
    await page.goto("/head-office/transfer-karyawan/?bulan=2026-12&tab=seblak_berkah");
    await expect(page.getByRole("tab", { name: /^Seblak Berkah/ })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("table", { name: "Pembayaran karyawan" }).getByText("Karyawan Uji P101")).toBeVisible();
    expect(hakServer).toBe(true);
  });
});

test.describe("P106 · draf dan riwayat Komponen Gaji", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

  const pilihan = [
    { sub: "umum", tab: "Tarif umum", isian: "Tarif per jam Crew Outlet" },
    { sub: "karyawan", tab: "Per karyawan", isian: "Tarif khusus Karyawan Uji P101" },
  ] as const;

  for (const { sub, tab, isian } of pilihan) {
    test(`draf ${tab} dan Pengaturan Seblak bertahan ketika berpindah`, async ({ page }, info) => {
      await contohKomponen(page);
      const simpan: string[] = [];
      await page.route(/\/rest\/v1\/rpc\/hrd_(simpan_tarif_gaji|berkah_simpan_kuota|berkah_siapkan)$/, async (r) => {
        simpan.push(new URL(r.request().url()).pathname);
        await r.fulfill({ json: null });
      });
      const atas = page.getByRole("tablist", { name: "Komponen Gaji" });
      const tarif = atas.getByRole("tab", { name: "Tarif gaji" });
      const berkah = atas.getByRole("tab", { name: "Seblak Berkah" });
      await page.goto(komponen);
      if (sub === "karyawan") await page.getByRole("tab", { name: tab, exact: true }).click();
      const nominal = page.getByRole("textbox", { name: isian, exact: true });
      await nominal.fill("4321");
      await expect(page.getByRole("button", { name: "Simpan", exact: true })).toHaveCount(1);
      await bukti(page, info, "p106-tarif-" + sub);
      await berkah.click();
      await expect(nominal).toHaveCount(0);
      const isianTersembunyi = page.getByRole("textbox", { name: isian, exact: true, includeHidden: true });
      expect(await isianTersembunyi.evaluate((input) => {
        (input as HTMLElement).focus();
        return document.activeElement === input;
      })).toBe(false);
      await expect(page.getByRole("table", { name: "Seblak Berkah" })).toBeVisible();
      if (sub === "umum") await bukti(page, info, "p106-daftar-seblak");
      await page.getByRole("button", { name: "Pengaturan", exact: true }).click();
      const voucher = page.getByRole("textbox", { name: "Nominal per voucher" });
      await voucher.fill("23456");
      if (sub === "umum") await bukti(page, info, "p106-pengaturan-seblak");
      await tarif.click();
      await expect(nominal).toHaveValue("Rp4.321");
      await expect(voucher).toHaveCount(0);
      await expect(page).toHaveURL(komponen + "?tab=tarif-gaji&sub=" + sub);
      await page.goBack();
      await expect(voucher).toHaveValue("Rp23.456");
      await page.goForward();
      await expect(nominal).toHaveValue("Rp4.321");
      expect(simpan).toEqual([]);

      await page.getByRole("button", { name: "Batal", exact: true }).click();
      const dialog = page.getByRole("alertdialog");
      await dialog.getByRole("button", { name: "Buang", exact: true }).click();
      await expect(nominal).toHaveValue("");
      await berkah.click();
      await expect(voucher).toHaveValue("Rp23.456");
      await page.getByRole("button", { name: "Batal", exact: true }).click();
      await dialog.getByRole("button", { name: "Buang", exact: true }).click();
      await page.getByRole("button", { name: "Pengaturan", exact: true }).click();
      await expect(voucher).toHaveValue("Rp20.000");
      expect(simpan).toEqual([]);
    });
  }

  test("alamat lama, muat ulang, konfirmasi dan riwayat sub-tab", async ({ page }) => {
    await contohKomponen(page);
    const umum = page.getByRole("tab", { name: "Tarif umum" });
    const karyawan = page.getByRole("tab", { name: "Per karyawan" });
    const nominal = page.getByRole("textbox", { name: pilihan[1].isian, exact: true });
    const dialog = page.getByRole("alertdialog");
    await page.goto("/head-office/pengaturan-gaji/?sub=karyawan");
    await expect(page).toHaveURL(komponen + "?tab=tarif-gaji&sub=karyawan");
    await expect(karyawan).toHaveAttribute("aria-selected", "true");
    await page.reload();
    await expect(karyawan).toHaveAttribute("aria-selected", "true");
    await nominal.fill("4321");
    const panjang = await page.evaluate(() => history.length);
    await umum.click();
    await dialog.getByRole("button", { name: "Lanjut mengubah" }).click();
    await expect(page).toHaveURL(komponen + "?tab=tarif-gaji&sub=karyawan");
    await expect(nominal).toHaveValue("Rp4.321");
    expect(await page.evaluate(() => history.length)).toBe(panjang);

    await umum.click();
    await dialog.getByRole("button", { name: "Buang", exact: true }).click();
    await expect(page).toHaveURL(komponen + "?tab=tarif-gaji&sub=umum");
    await page.goBack();
    await expect(nominal).toHaveValue("");
    await nominal.fill("9876");
    await page.goForward();
    await expect(umum).toHaveAttribute("aria-selected", "true");
    await expect(dialog).toHaveCount(0);
    await page.goBack();
    await expect(nominal).toHaveValue("Rp9.876");

    await page.goto(komponen + "?tab=tarif-gaji&sub=tidak-valid");
    await expect(umum).toHaveAttribute("aria-selected", "true");
  });

  test("Simpan memberi satu permintaan dan draf bulan lama tidak dipakai", async ({ page }) => {
    let periode = bulan;
    let nilai: number | null = null;
    const kiriman: string[] = [];
    await contohKomponen(page, 1, () => ({
      periode, boleh_ubah: true, per_karyawan: nilai === null ? {} : {
        "P101-0": { tarif_jam_khusus: nilai, revisi: 1 },
      },
    }));
    await page.route("**/rest/v1/rpc/hrd_simpan_tarif_gaji", (r) => {
      const { data } = r.request().postDataJSON();
      kiriman.push(data.periode);
      if (data.periode !== periode) return r.fulfill({ status: 400, json: {
        code: "P0001", message: "Bulan gaji sudah berganti. Muat ulang sebelum menyimpan.",
      } });
      nilai = data.perubahan["P101-0"].tarif_jam_khusus;
      return r.fulfill({ json: null });
    });

    await page.goto(komponen + "?tab=tarif-gaji&sub=karyawan");
    const nominal = page.getByRole("textbox", { name: pilihan[1].isian, exact: true });
    const simpan = page.getByRole("button", { name: "Simpan", exact: true });
    const tabs = page.getByRole("tablist", { name: "Komponen Gaji" });
    const berkah = tabs.getByRole("tab", { name: "Seblak Berkah" });
    const tarif = tabs.getByRole("tab", { name: "Tarif gaji" });

    await nominal.fill("4321");
    await simpan.dblclick();
    await expect(page.getByText("Pengaturan gaji tersimpan.", { exact: true })).toHaveCount(1);
    await expect(simpan).toBeDisabled();
    expect(kiriman).toEqual([bulan]);

    await nominal.fill("9876");
    await berkah.click();
    periode = "2027-01-01";
    nilai = null;
    const dimuat = page.waitForResponse("**/rest/v1/rpc/hrd_baca_tarif_gaji");
    await tarif.click();
    expect(await (await dimuat).json()).toMatchObject({ periode });
    await expect(nominal).toHaveValue("");
    await expect(simpan).toBeDisabled();
    expect(kiriman).toEqual([bulan]);
  });

  test("draf Owner tidak terbawa saat sesi HRD masuk di halaman yang sama", async ({ page }) => {
    const sesiLain = await storagePeran("hrd");
    const penyimpanan = sesiLain.origins[0].localStorage[0];
    await contohKomponen(page);
    await page.goto(komponen + "?tab=tarif-gaji&sub=karyawan");
    const nominal = page.getByRole("textbox", { name: pilihan[1].isian, exact: true });
    await nominal.fill("4321");
    await expect(nominal).toHaveValue("Rp4.321");

    await page.evaluate(({ name, value }) => {
      localStorage.setItem(name, value);
      const pembaruan = new BroadcastChannel(name);
      pembaruan.postMessage({ event: "SIGNED_IN", session: JSON.parse(value) });
      pembaruan.close();
    }, penyimpanan);
    await expect(nominal).toHaveValue("");
    await expect(page.getByRole("button", { name: "Simpan", exact: true })).toBeDisabled();
  });

});

test.describe("Revisi P106 · verifikasi ulang draf", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

  const layar = [
    { id: "umum", alamat: "?tab=tarif-gaji&sub=umum", tab: "Tarif gaji", lain: "Seblak Berkah",
      baca: "hrd_baca_tarif_gaji", isian: "Tarif per jam Crew Outlet", nama: "Tarif umum" },
    { id: "karyawan", alamat: "?tab=tarif-gaji&sub=karyawan", tab: "Tarif gaji", lain: "Seblak Berkah",
      baca: "hrd_baca_tarif_gaji", isian: "Tarif khusus Karyawan Uji P101", nama: "Per karyawan" },
    { id: "seblak", alamat: "?tab=seblak-berkah", tab: "Seblak Berkah", lain: "Tarif gaji",
      baca: "hrd_berkah_baca", isian: "Nominal per voucher", nama: "Pengaturan Seblak" },
  ];

  async function bukaEditor(page: Page, target: typeof layar[number]) {
    await page.goto(komponen + target.alamat);
    if (target.tab === "Seblak Berkah") await page.getByRole("button", { name: "Pengaturan", exact: true }).click();
    return page.getByRole("textbox", { name: target.isian, exact: true });
  }

  function tabAtas(page: Page, nama: string) {
    return page.getByRole("tablist", { name: "Komponen Gaji" }).getByRole("tab", { name: nama, exact: true });
  }

  for (const target of layar) {
    test(`draf ${target.nama} bertahan saat pembacaan gagal dan Coba lagi`, async ({ page }, info) => {
      await contohKomponen(page);
      const nominal = await bukaEditor(page, target);
      const simpan = page.getByRole("button", { name: "Simpan", exact: true });
      const baca = "**/rest/v1/rpc/" + target.baca;
      await nominal.fill("4321");
      await tabAtas(page, target.lain).click();
      await expect(nominal).toHaveCount(0);

      let jawab: () => void = () => {};
      const ditahan = new Promise<void>((selesai) => { jawab = selesai; });
      await page.route(baca, async (r) => {
        await ditahan;
        await r.fulfill({ status: 503, json: { code: "PGRST000" } });
      }, { times: 1 });
      const mulai = page.waitForRequest(baca);
      try {
        await tabAtas(page, target.tab).click();
        await mulai;
        await expect(nominal).toHaveValue("Rp4.321");
        await expect(simpan).toBeDisabled();
      } finally {
        jawab();
      }
      const galat = page.getByRole("alert").filter({ has: page.getByRole("button", { name: "Coba lagi" }) });
      await expect(galat).toBeVisible();
      await expect(nominal).toHaveValue("Rp4.321");
      await expect(simpan).toBeDisabled();
      await bukti(page, info, "p106-revisi-coba-" + target.id);

      await galat.getByRole("button", { name: "Coba lagi" }).click();
      await expect(galat).toHaveCount(0);
      await expect(nominal).toHaveValue("Rp4.321");
      await expect(simpan).toBeEnabled();
    });
  }

  for (const target of [layar[0], layar[2]]) {
    test(`draf ${target.nama} dilepas ketika server menolak akses`, async ({ page }) => {
      await contohKomponen(page);
      const nominal = await bukaEditor(page, target);
      await nominal.fill("4321");
      await tabAtas(page, target.lain).click();
      await expect(nominal).toHaveCount(0);
      await page.route("**/rest/v1/rpc/" + target.baca, (r) => r.fulfill({
        status: 403, json: { code: "42501" },
      }), { times: 1 });
      await tabAtas(page, target.tab).click();
      await expect(page.getByRole("alert").filter({ hasText: "tidak tersedia untuk peranmu" })).toBeVisible();
      await expect(nominal).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Simpan", exact: true })).toHaveCount(0);
      await page.getByRole("button", { name: "Coba lagi" }).click();
      const editor = target.tab === "Seblak Berkah"
        ? page.getByRole("button", { name: "Pengaturan", exact: true }) : nominal;
      if (target.tab === "Seblak Berkah") await editor.click();
      await expect(nominal).toHaveValue(target.tab === "Seblak Berkah" ? "Rp20.000" : "");
    });
  }

  for (const target of layar.slice(0, 2)) {
    test(`konflik ${target.nama} memblokir Simpan dan draf lama tetap terlihat`, async ({ page }) => {
      let revisi = 1;
      let tarif = 20000;
      const kiriman: number[] = [];
      await contohKomponen(page);
      await page.route("**/rest/v1/rpc/hrd_baca_tarif_gaji", (r) => r.fulfill({ json: {
        periode: bulan, boleh_ubah: true,
        umum: { berlaku_mulai: bulan, revisi, outlet: {
          tarif_jam: tarif, transport_harian: 2000, uang_makan_harian: 0, lembur_harian: 0,
          tunjangan_spv: 0, tunjangan_wakil_spv: 0,
        }, ck: { tarif_jam: 2000, transport_harian: 0, lembur_jam: 0 } },
        per_karyawan: { "P101-0": { ...tarifKaryawanKosong, berlaku_mulai: bulan, revisi, tarif_jam_khusus: tarif } },
        karyawan: [{ id: "P101-0", nama: "Karyawan Uji P101", outlet_id: "01", outlet: "Outlet Uji", jabatan: "Staff" }],
      } }));
      await page.route("**/rest/v1/rpc/hrd_simpan_tarif_gaji", (r) => {
        const { data } = r.request().postDataJSON();
        const dasar = data.tab === "umum" ? data.revisi : data.perubahan["P101-0"].revisi;
        kiriman.push(dasar);
        if (dasar !== revisi) return r.fulfill({ status: 400, json: { code: "P0001", message: "Tarif sudah diubah." } });
        return r.fulfill({ status: 204 });
      });

      const nominal = await bukaEditor(page, target);
      const simpan = page.getByRole("button", { name: "Simpan", exact: true });
      await expect(nominal).toHaveValue("Rp20.000");
      await nominal.fill("4321");
      await tabAtas(page, target.lain).click();
      await expect(nominal).toHaveCount(0);
      revisi = 2;
      tarif = 34567;
      const dimuat = page.waitForResponse("**/rest/v1/rpc/hrd_baca_tarif_gaji");
      await tabAtas(page, target.tab).click();
      await dimuat;
      await expect(page.getByRole("alert").filter({ hasText: /Tarif (umum|karyawan) sudah diubah/ })).toBeVisible();
      await expect(simpan).toBeDisabled();
      await expect(nominal).toHaveValue("Rp4.321");
      expect(kiriman).toEqual([]);

      await page.getByRole("button", { name: "Batal", exact: true }).click();
      await page.getByRole("alertdialog").getByRole("button", { name: "Buang", exact: true }).click();
      await expect(nominal).toHaveValue("Rp34.567");

      await nominal.fill("45678");
      await simpan.click();
      await expect(page.getByText("Pengaturan gaji tersimpan.")).toBeVisible();
      expect(kiriman).toEqual([2]);
    });
  }

  test("hak tarif menjadi baca-saja dan draf lama tidak kembali ketika hak pulih", async ({ page }) => {
    let bolehUbah = true;
    await contohKomponen(page, 1, () => ({ periode: bulan, boleh_ubah: bolehUbah, per_karyawan: {} }));
    const nominal = await bukaEditor(page, layar[0]);
    await nominal.fill("4321");
    await tabAtas(page, layar[0].lain).click();
    bolehUbah = false;
    await tabAtas(page, layar[0].tab).click();
    await expect(page.getByRole("table", { name: "Tarif umum" })).toBeVisible();
    await expect(nominal).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Simpan", exact: true })).toHaveCount(0);

    await tabAtas(page, layar[0].lain).click();
    bolehUbah = true;
    await tabAtas(page, layar[0].tab).click();
    await expect(nominal).toHaveValue("");
  });

  test("draf pengaturan Seblak tidak terbawa ke periode aktif yang baru", async ({ page }) => {
    let aktif = bulan;
    await contohKomponen(page);
    await page.route("**/rest/v1/rpc/hrd_berkah_baca", (r) => r.fulfill({ json: {
      aktif, hari: aktif, bulan_tersedia: [aktif], outlet_diatur: true,
      pengaturan: { bulan: aktif, nominal: aktif === bulan ? 20000 : 34000, jumlah_voucher: 1, revisi: 1 },
      outlet: [{ id: "01", nama: "Outlet Uji", dapat: true, bonus: true, aplikasi: "GoFood" }],
      voucher: [{ voucher: 1, tanggal: aktif.slice(0, 7) + "-11", nominal: 20000 }],
      audit: [], hasil: [],
    } }));
    const nominal = await bukaEditor(page, layar[2]);
    await nominal.fill("4321");
    await tabAtas(page, layar[2].lain).click();
    aktif = "2027-01-01";
    await tabAtas(page, layar[2].tab).click();
    await expect(nominal).toHaveValue("Rp34.000");
    await expect(page.getByRole("button", { name: "Simpan", exact: true })).toBeDisabled();
  });

  test("penyunting lain menyimpan Seblak di bulan sama saat draf Owner tersembunyi", async ({ page, browser }, info) => {
    let pengaturan = { bulan, nominal: 20000, jumlah_voucher: 1, revisi: 1 };
    let outlet = [{ id: "01", nama: "Outlet Uji", dapat: true, bonus: true, aplikasi: "GoFood" }];
    const simpanOleh: string[] = [];
    const revisiKiriman: number[] = [];
    const penyiapan: string[] = [];

    async function sambungkan(layar: Page, peran: string) {
      await contohKomponen(layar);
      await layar.route("**/rest/v1/rpc/hrd_berkah_baca", async (r) => r.fulfill({ json: {
        aktif: bulan, hari: bulan, bulan_tersedia: [bulan], outlet_diatur: true,
        audit: [], pengaturan, outlet, hasil: [],
        voucher: [{ voucher: 1, tanggal: "2026-12-11", mulai: bulan, nominal: pengaturan.nominal }],
      } }));
      await layar.route("**/rest/v1/rpc/hrd_berkah_siapkan", async (r) => {
        penyiapan.push(peran);
        return r.fulfill({ status: 204 });
      });
      await layar.route("**/rest/v1/rpc/hrd_berkah_simpan_kuota", async (r) => {
        const isi = r.request().postDataJSON();
        simpanOleh.push(peran);
        revisiKiriman.push(isi.p_revisi);
        if (isi.p_revisi !== pengaturan.revisi) return r.fulfill({ status: 400, json: {
          code: "P0001", message: "Pengaturan sudah berubah. Muat ulang sebelum menyimpan.",
        } });
        pengaturan = { ...pengaturan, nominal: isi.p_nominal, jumlah_voucher: isi.p_jumlah_voucher, revisi: isi.p_revisi + 1 };
        outlet = isi.p_outlet.map((o: Omit<typeof outlet[number], "nama">) => ({ ...o, nama: "Outlet Uji" }));
        return r.fulfill({ status: 204 });
      });
    }

    await sambungkan(page, "Owner");
    const draf = await bukaEditor(page, layar[2]);
    const bonus = (layar: Page) => layar.getByRole("switch", { name: /Bonus checkpoint/ });
    const simpan = page.getByRole("button", { name: "Simpan", exact: true });
    await draf.fill("23456");
    await bonus(page).click();
    await tabAtas(page, "Tarif gaji").click();
    await expect(draf).toHaveCount(0);

    const kedua = await browser.newContext({ ...info.project.use, storageState: await storagePeran("hrd") });
    try {
      const editor = await kedua.newPage();
      await sambungkan(editor, "HRD");
      const nominal = await bukaEditor(editor, layar[2]);
      await nominal.fill("34567");
      await editor.getByRole("switch", { name: /Dapat Seblak Berkah/ }).click();
      await editor.getByRole("button", { name: "Simpan", exact: true }).click();
      await expect(editor.getByText("Pengaturan Seblak Berkah tersimpan.")).toBeVisible();
      expect(outlet[0]).toMatchObject({ dapat: false, bonus: false });

      const dimuat = page.waitForResponse("**/rest/v1/rpc/hrd_berkah_baca");
      await tabAtas(page, "Seblak Berkah").click();
      expect(await (await dimuat).json()).toMatchObject({ pengaturan: { revisi: 2 } });
      await expect(draf).toHaveValue("Rp23.456");
      if (await simpan.isEnabled()) {
        const terkirim = page.waitForResponse("**/rest/v1/rpc/hrd_berkah_simpan_kuota");
        await simpan.click();
        await terkirim;
      }
      expect(pengaturan).toMatchObject({ nominal: 34567, revisi: 2 });
      expect(outlet[0]).toMatchObject({ dapat: false, bonus: false });
      expect(simpanOleh).toEqual(["HRD"]);
      await expect(page.getByText(/Pengaturan sudah berubah/)).toBeVisible();
      await expect(simpan).toBeDisabled();
      await expect(draf).toHaveValue("Rp23.456");
      await expect(page.getByRole("switch", { name: /Dapat Seblak Berkah/ })).toBeChecked();
      await expect(bonus(page)).not.toBeChecked();
      await bukti(page, info, "p106-revisi-konflik-seblak");

      await page.getByRole("button", { name: "Batal", exact: true }).click();
      await page.getByRole("alertdialog").getByRole("button", { name: "Buang", exact: true }).click();
      await page.getByRole("button", { name: "Pengaturan", exact: true }).click();
      await expect(draf).toHaveValue("Rp34.567");
      await expect(page.getByRole("switch", { name: /Dapat Seblak Berkah/ })).not.toBeChecked();

      await draf.fill("45678");
      pengaturan = { ...pengaturan, nominal: 56789, revisi: 3 };
      const outletTerbaru = { ...outlet[0], dapat: true, aplikasi: "GrabFood" };
      outlet = [outletTerbaru];
      await simpan.click();
      await expect(page.getByText("Pengaturan sudah berubah. Muat ulang sebelum menyimpan.", { exact: true })).toBeVisible();
      expect(revisiKiriman).toEqual([1, 2]);
      expect(pengaturan).toMatchObject({ nominal: 56789, revisi: 3 });
      expect(outlet[0]).toEqual(outletTerbaru);
      await expect(draf).toHaveValue("Rp45.678");

      await page.getByRole("button", { name: "Batal", exact: true }).click();
      await page.getByRole("alertdialog").getByRole("button", { name: "Buang", exact: true }).click();
      await expect(draf).toHaveCount(0);

      let jawab: () => void = () => {};
      const ditahan = new Promise<void>((selesai) => { jawab = selesai; });
      let bulanDibaca: string | undefined;
      await page.route("**/rest/v1/rpc/hrd_berkah_baca", async (r) => {
        bulanDibaca = r.request().postDataJSON().p_bulan;
        await ditahan;
        await r.fallback();
      }, { times: 1 });

      try {
        await page.getByRole("button", { name: "Pengaturan", exact: true }).click();
        await expect(draf).toBeDisabled();
        await expect(simpan).toBeDisabled();
        await expect.poll(() => bulanDibaca).toBe(bulan);
      } finally {
        jawab();
      }

      await expect(draf).toHaveValue("Rp56.789");
      await expect(page.getByRole("switch", { name: /Dapat Seblak Berkah/ })).toBeChecked();
      await expect(bonus(page)).not.toBeChecked();
      await expect(page.getByRole("combobox", { name: /Aplikasi .*Outlet Uji/ })).toContainText("GrabFood");
      await draf.fill("67890");
      await simpan.click();
      await expect(page.getByText("Pengaturan Seblak Berkah tersimpan.", { exact: true })).toBeVisible();
      await expect(draf).toHaveValue("Rp67.890");
      await expect(simpan).toBeDisabled();
      expect(revisiKiriman).toEqual([1, 2, 3]);
      expect(pengaturan).toMatchObject({ nominal: 67890, revisi: 4 });
      expect(outlet[0]).toEqual(outletTerbaru);
      expect(penyiapan).toEqual([]);
      await bukti(page, info, "p106-lanjut-setelah-konflik");
    } finally {
      await kedua.close();
    }
  });
});
