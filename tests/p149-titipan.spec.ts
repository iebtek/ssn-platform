import { expect, test, type Page } from "@playwright/test";
import { storageUji } from "./local-auth.mjs";

const tanggal = "2026-12-22";
const pengantaran = "/head-office/pengantaran-barang/";
const akun = "44444444-4444-4444-8444-444444444444";
const fotoUji = {
  name: "bukti.png",
  mimeType: "image/png",
  buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNoWHAAAAOEAeE2qCkcAAAAAElFTkSuQmCC", "base64"),
};
const tugasSupplier = {
  id: "tugas-po", po_id: "tugas-po", faktur_id: null, nomor: "PO-UJI-1", jenis: "Supplier", tanggal,
  supplier: "Pemasok Uji", barang: [{ nama: "Tepung Uji", jumlah: 5, satuan: "kg" }], tujuan: "01",
  antar_ke: "Outlet Uji", status: "Menunggu", boleh_lapor: true, versi_alur: 2, riwayat: [],
};
const titipan = {
  ...tugasSupplier, id: "tugas-titipan", po_id: null, nomor: "TT-UJI-1", jenis: "Titipan", supplier: "Toko Uji",
  barang: [{ nama: "Gas Uji", jumlah: "2 tabung", satuan: "" }, { nama: "Lakban Uji", jumlah: "3", satuan: "" }],
  boleh_batal: true,
};

async function siapkan(page: Page, peran: string, tanggapi: (rpc: string, data: Record<string, unknown>) => unknown) {
  const user = { id: akun, user_metadata: { full_name: "Tim Uji" } };
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const klaim = Buffer.from(JSON.stringify({ exp, sub: akun })).toString("base64url");
  const sesi = storageUji({
    user, access_token: "eyJhbGciOiJub25lIn0." + klaim + ".dWpp", refresh_token: "sesi-uji", expires_at: exp,
  }).origins[0].localStorage[0];
  await page.addInitScript(({ name, value }) => {
    localStorage.setItem(name, value);
    localStorage.setItem("ssn-theme", "light");
    navigator.geolocation.getCurrentPosition = (sukses) => sukses({
      coords: { latitude: -6.2, longitude: 106.8, accuracy: 10 },
      timestamp: Date.now(),
    } as GeolocationPosition);
  }, sesi);
  const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
  await page.route(/\/(rest|storage|auth)\/v1\//, async (route) => {
    const url = new URL(route.request().url());
    if (route.request().method() === "OPTIONS") return route.fulfill({ headers });
    if (url.pathname === "/auth/v1/user") return route.fulfill({ json: user, headers });
    if (url.pathname.startsWith("/storage/")) return route.fulfill({ json: { Key: "uji" }, headers });
    const rpc = url.pathname.split("/").at(-1) ?? "";
    const bawaan: Record<string, unknown> = {
      peran_saya: peran, hrd_team_outlet: false, hrd_pemberitahuan: { pesan: [], belum: 0 },
    };
    const data = (route.request().postDataJSON() as { data?: Record<string, unknown> } | null)?.data ?? {};
    return route.fulfill({ json: rpc in bawaan ? bawaan[rpc] : tanggapi(rpc, data), headers });
  });
}

const daftar = (peran: string, tugas: object[]) =>
  ({ hari_ini: tanggal, akun_id: akun, peran, koreksi: false, lapor: true, konfirmasi: false, daftar: tugas });

async function tidakMelebar(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
}

async function bukaRincian(page: Page, nomor: string) {
  await page.getByRole("button", { name: "Aksi " + nomor, exact: true }).click();
  await page.getByRole("menuitem", { name: "Lihat rincian", exact: true }).click();
  return page.getByRole("dialog", { name: "Rincian · " + nomor, exact: true });
}

test("P149 · Purchasing menambah titipan dua baris", async ({ page }, info) => {
  let kiriman: Record<string, unknown> | undefined;
  await siapkan(page, "purchasing", (rpc, data) => {
    if (rpc === "hrd_daftar_ambil") return daftar("purchasing", kiriman ? [titipan] : []);
    if (rpc === "hrd_opsi_titipan") {
      return { hari_ini: tanggal, lokasi: [{ id: "00", nama: "Central Kitchen", tanggal }, { id: "01", nama: "Outlet Uji", tanggal: "2026-12-24" }] };
    }
    if (rpc === "hrd_buat_titipan") {
      kiriman = data;
      return { id: data.id, nomor: "TT-UJI-1" };
    }
    return [];
  });
  await page.goto(pengantaran);
  const tambah = page.getByRole("button", { name: "Tambah titipan", exact: true });
  await expect(tambah).toBeVisible();
  await tidakMelebar(page);
  await page.screenshot({ path: "docs/modul/hrd/qa-screenshot/p149/tombol-" + info.project.use.viewport!.width + ".png" });
  await tambah.click();
  const popup = page.getByRole("dialog", { name: "Tambah titipan", exact: true });
  const simpan = popup.getByRole("button", { name: "Simpan", exact: true });
  await expect(simpan).toBeDisabled();
  await popup.getByLabel("Nama barang 1", { exact: true }).fill("Gas Uji");
  await popup.getByLabel("Jumlah barang 1", { exact: true }).fill("2 tabung");
  await popup.getByRole("button", { name: "Tambah barang", exact: true }).click();
  await popup.getByLabel("Nama barang 2", { exact: true }).fill("Lakban Uji");
  await popup.getByLabel("Jumlah barang 2", { exact: true }).fill("3");
  await popup.getByRole("combobox", { name: "Ambil di", exact: true }).click();
  await page.getByRole("option", { name: "Alamat lain", exact: true }).click();
  await popup.getByLabel("Alamat Ambil di", { exact: true }).fill("Toko Uji");
  await popup.getByRole("combobox", { name: "Antar ke", exact: true }).click();
  await page.getByRole("option", { name: "Outlet Uji", exact: true }).click();
  await expect(popup.getByText("Otomatis mengikuti rute terdekat ke tujuan, bisa diganti.")).toBeVisible();
  await tidakMelebar(page);
  await expect(simpan).toBeEnabled();
  await page.screenshot({
    path: "docs/modul/hrd/qa-screenshot/p149/titipan-" + info.project.use.viewport!.width + ".png", animations: "disabled",
  });
  await simpan.click();

  await expect(popup).toBeHidden();
  await expect(page.getByRole("status").filter({ hasText: "Titipan TT-UJI-1 masuk daftar Logistik." })).toBeVisible();
  expect(kiriman).toMatchObject({
    barang: [{ nama: "Gas Uji", jumlah: "2 tabung" }, { nama: "Lakban Uji", jumlah: "3" }],
    asal: "lain", asal_alamat: "Toko Uji", tujuan: "01", tanggal: "",
  });
});

test("P149 · filter Jenis dan Ambil di, lalu titipan diambil dan diserahkan", async ({ page }, info) => {
  let status = "Menunggu";
  await siapkan(page, "logistik", (rpc) => {
    if (rpc === "hrd_daftar_ambil") {
      return daftar("logistik", [tugasSupplier, {
        ...titipan, status, boleh_batal: false, boleh_lapor: status === "Menunggu", boleh_serah: status === "Dalam perjalanan",
      }, {
        ...titipan, id: "tugas-titipan-2", nomor: "TT-UJI-2", supplier: "Gudang Uji", boleh_batal: false,
      }]);
    }
    if (rpc === "hrd_lapor_ambil") return (status = "Dalam perjalanan");
    if (rpc === "hrd_serah_ambil") return (status = "Diserahkan");
    return [];
  });
  await page.goto(pengantaran);
  const tabel = page.getByRole("table", { name: "Tugas pengantaran terbuka", exact: true });
  await expect(tabel.locator("tbody tr")).toHaveCount(3);
  await expect(page.getByRole("button", { name: "Tambah titipan", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Filter Jenis", exact: true }).click();
  await page.getByRole("option", { name: /Titipan/ }).click();
  await page.keyboard.press("Escape");
  await expect(tabel.locator("tbody tr")).toHaveCount(2);
  await page.getByRole("button", { name: "Filter Ambil di", exact: true }).click();
  await page.getByRole("option", { name: /Toko Uji/ }).click();
  await page.keyboard.press("Escape");
  await expect(tabel.locator("tbody tr")).toHaveCount(1);
  await expect(tabel.locator("tbody tr")).toContainText("TT-UJI-1");
  await tidakMelebar(page);
  await page.screenshot({ path: "docs/modul/hrd/qa-screenshot/p149/pengantaran-" + info.project.use.viewport!.width + ".png" });

  let rincian = await bukaRincian(page, "TT-UJI-1");
  await expect(rincian).toContainText("2 tabung");
  await expect(rincian.getByRole("button", { name: "Batalkan titipan", exact: true })).toHaveCount(0);
  await rincian.getByRole("button", { name: "Sudah diambil", exact: true }).click();
  const ambil = page.getByRole("dialog", { name: "Sudah diambil · TT-UJI-1", exact: true });
  await ambil.getByLabel("Foto barang", { exact: true }).setInputFiles(fotoUji);
  const konfirmasiTanggal = ambil.getByRole("checkbox");
  if (await konfirmasiTanggal.count()) await konfirmasiTanggal.check();
  await ambil.getByRole("button", { name: "Simpan", exact: true }).click();
  await expect(ambil).toBeHidden();

  rincian = await bukaRincian(page, "TT-UJI-1");
  await rincian.getByRole("button", { name: "Sudah diserahkan", exact: true }).click();
  const serah = page.getByRole("dialog", { name: "Sudah diserahkan · TT-UJI-1", exact: true });
  await serah.getByLabel("Foto serah", { exact: true }).setInputFiles(fotoUji);
  await serah.getByRole("button", { name: "Simpan", exact: true }).click();
  await expect(serah).toBeHidden();
  await expect(page.getByRole("status").filter({ hasText: "TT-UJI-1 sudah Diserahkan." })).toBeVisible();
});

test("P149 · pembuat membatalkan titipan yang belum diambil", async ({ page }, info) => {
  const gambar = (nama: string) => page.screenshot({
    path: "docs/modul/hrd/qa-screenshot/p149/" + nama + "-" + info.project.use.viewport!.width + ".png", animations: "disabled",
  });
  let kiriman: Record<string, unknown> | undefined;
  await siapkan(page, "owner", (rpc, data) => {
    if (rpc === "hrd_daftar_ambil") return daftar("owner", kiriman ? [] : [titipan]);
    if (rpc === "hrd_batalkan_titipan") kiriman = data;
    return [];
  });
  await page.goto(pengantaran);
  let rincian = await bukaRincian(page, "TT-UJI-1");
  await expect(rincian.locator("[data-slot=dialog-footer] button").first()).toHaveText("Batalkan titipan");
  await gambar("rincian");
  await rincian.getByRole("button", { name: "Batalkan titipan", exact: true }).click();
  const popup = page.getByRole("alertdialog", { name: "Void titipan TT-UJI-1?", exact: true });
  await popup.getByRole("button", { name: "Batal", exact: true }).click();
  await expect(popup).toBeHidden();
  await expect(page.getByRole("button", { name: "Aksi TT-UJI-1", exact: true })).toBeFocused();

  rincian = await bukaRincian(page, "TT-UJI-1");
  await rincian.getByRole("button", { name: "Batalkan titipan", exact: true }).click();
  const konfirmasi = popup.getByRole("button", { name: "Batalkan titipan", exact: true });
  await expect(konfirmasi).toBeDisabled();
  await popup.getByLabel("Alasan Void").fill("Uji batal");
  await gambar("void-titipan");
  await konfirmasi.click();
  await expect(popup).toBeHidden();
  await expect(page.getByRole("status").filter({ hasText: "Titipan TT-UJI-1 dibatalkan." })).toBeVisible();
  expect(kiriman).toMatchObject({ id: titipan.id, alasan: "Uji batal" });
});

test("BUG-83 · tugas Faktur selesai bertanggal hari ini tidak tampil di Catat", async ({ page }) => {
  const faktur = (nomor: string, status: string, boleh_lapor = false) =>
    ({ ...tugasSupplier, id: nomor, po_id: null, faktur_id: nomor, nomor, status, boleh_lapor });
  await siapkan(page, "logistik", (rpc) => rpc !== "hrd_daftar_ambil" ? [] : daftar("logistik", [
    faktur("FK-MENUNGGU", "Menunggu", true),
    faktur("FK-BATAL-LAPOR", "Dibatalkan", true),
    faktur("FK-TERAMBIL", "Terambil"),
    faktur("FK-DISERAHKAN", "Diserahkan"),
    faktur("FK-BATAL", "Dibatalkan"),
  ]));
  await page.goto(pengantaran);
  const tabel = page.getByRole("table", { name: "Tugas pengantaran terbuka", exact: true });
  await expect(tabel.getByRole("row").filter({ hasText: "FK-MENUNGGU" })).toBeVisible();
  await expect(tabel.getByRole("row").filter({ hasText: "FK-BATAL-LAPOR" })).toBeVisible();
  await expect(tabel.locator("tbody tr")).toHaveCount(2);
});
