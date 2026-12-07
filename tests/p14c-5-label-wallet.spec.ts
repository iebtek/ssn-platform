import { mkdir } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { kerjakanWallet, type Bayar, type Klaim } from "../supabase/functions/wallet-kirim/kirim";
import { walletTiruan } from "../scripts/finance/wallet-tiruan.mjs";
import { hariProduksi } from "./fixture-produksi-db";
import { storagePeran } from "./local-auth.mjs";

const bayar: Bayar = {
  metode: "tunai", akun: "contoh-kasir", kategori: "kategori-bahan", kategori_ambigu: false,
  total: 1000, waktu: "2026-12-07T00:00:00Z", catatan: "Barang contoh · BYR-CONTOH",
  cocokkan: false, boleh_post: true,
};
const klaim: Klaim = { klaim: "contoh", generasi: "contoh", token: ["uji", "tiruan"].join("-"), bayar };

test("Wallet membaca label untuk tiga metode dan mengirim Pengeluaran biasa", async ({}, info) => {
  test.skip(info.project.name !== "chromium-360", "Tes HTTP cukup satu proyek");
  const mock = await walletTiruan();
  try {
    mock.labels[0].name = "  qRiS ";
    mock.labels[1].name = " TRANSFER ";
    for (const metode of ["qris", "transfer", "tunai"] as const) {
      const hasil = await kerjakanWallet({ ...klaim, bayar: { ...bayar, metode } }, mock.alamat, async () => true);
      expect(hasil.hasil).toBe("tercatat");
    }
    expect(mock.kiriman).toEqual(["qris", "transfer", "tunai"].map((metode) => [{
      accountId: "contoh-kasir", categoryId: "kategori-bahan", amount: { value: -1000, currencyCode: "IDR" },
      recordDate: "2026-12-07T00:00:00.000Z", labelIds: ["label-" + metode],
      recordState: "cleared", note: bayar.catatan,
    }]));
    expect(mock.jejak.filter((req) => req.jalur === "labels").map((req) => req.metode))
      .toEqual(["GET", "GET", "GET"]);
  } finally { await mock.tutup(); }
});

test("Label tidak ada atau ambigu menahan POST, Coba lagi membaca daftar terbaru", async ({}, info) => {
  test.skip(info.project.name !== "chromium-360", "Tes HTTP cukup satu proyek");
  const mock = await walletTiruan();
  try {
    for (const metode of ["qris", "transfer", "tunai"] as const) {
      const i = mock.labels.findIndex((l) => l.id === "label-" + metode);
      const [label] = mock.labels.splice(i, 1);
      const tugas = { ...klaim, bayar: { ...bayar, metode } };
      expect(await kerjakanWallet(tugas, mock.alamat, async () => true))
        .toEqual({ hasil: "gagal", kode: "label_hilang" });
      mock.labels.push(label, { id: "label-ambigu", name: " " + label.name.toUpperCase() + " " });
      expect(await kerjakanWallet(tugas, mock.alamat, async () => true))
        .toEqual({ hasil: "gagal", kode: "label_hilang" });
      mock.labels.pop();
    }
    expect(mock.kiriman).toHaveLength(0);
    mock.labels.find((l) => l.id === "label-tunai")!.id = "label-tunai-baru";
    const retry = { ...klaim, bayar: { ...bayar, cocokkan: true } };
    expect(await kerjakanWallet(retry, mock.alamat, async () => true))
      .toEqual({ hasil: "tercatat", id_wallet: "record-1" });
    expect(mock.jejak.slice(-3).map(({ metode, jalur }) => [metode, jalur]))
      .toEqual([["GET", "records"], ["GET", "labels"], ["POST", "records"]]);
    expect(mock.kiriman[0][0].labelIds).toEqual(["label-tunai-baru"]);
  } finally { await mock.tutup(); }
});

test("Dialog Bayar mengubah baris Label ketika metode dipilih", async ({ page }, info) => {
  const sesi = await storagePeran("owner");
  await page.addInitScript((nilai) => localStorage.setItem("sb-127-auth-token", nilai), sesi.origins[0].localStorage[0].value);
  const id = "00000000-0000-4000-8000-000000000155";
  await page.route("**/rest/v1/ck_supplier?**", (r) => r.fulfill({ json: [{ id, nama: "Supplier contoh", status: "aktif" }] }));
  await page.route("**/rest/v1/ck_faktur?**", (r) => r.fulfill({ json: [{
    id, supplier_id: id, nomor: "FP-CONTOH", tanggal: hariProduksi, dibuat_pada: hariProduksi,
    status: "Diterima", status_bayar: "siap_bayar", total: 1000,
  }] }));
  await page.route("**/rpc/fin_pilihan_bayar", (r) => r.fulfill({ json: {
    metode: [{ jenis: "qris" }, { jenis: "transfer", penyedia: "Bank contoh" }, { jenis: "tunai" }],
    akun: [{ id: "contoh-kasir", nama: "Kasir" }], akun_terakhir: null, kategori: "Bahan Pasar dan Bahan",
    catatan: "Barang contoh · FP-CONTOH",
  } }));
  await page.goto("/head-office/pembayaran-supplier/");
  await page.getByRole("checkbox", { name: "Pilih FP-CONTOH", exact: true }).check();
  await page.getByRole("button", { name: "Bayar", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Bayar Supplier contoh" });
  const ringkasan = dialog.locator("dl").filter({ hasText: "Akan dicatat" });
  await expect(ringkasan.locator("dt")).toHaveText(["Wallet", "Akan dicatat", "Kategori", "Label", "Catatan"]);
  const label = ringkasan.locator("dt").filter({ hasText: /^Label$/ }).locator("xpath=following-sibling::dd[1]");
  for (const metode of ["QRIS", "Transfer", "Tunai"]) {
    await dialog.getByRole("button", { name: metode, exact: true }).click();
    await expect(label).toHaveText(metode);
  }
  await expect(dialog.getByText("Di Wallet semua metode dicatat sebagai Transfer.", { exact: false })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  if (process.env.P14C5_GAMBAR && info.project.name.startsWith("chromium")) {
    const dir = "docs/modul/finance/qa-screenshot/p14c-5";
    await mkdir(dir, { recursive: true });
    await ringkasan.screenshot({ path: dir + "/label-dialog-" + page.viewportSize()!.width + ".png", animations: "disabled" });
  }
});
