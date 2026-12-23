import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { klikAksiBilah, tombolBilah, lainnyaBilah } from "./bilah-aksi";
import { cariDataInduk } from "./data-induk-fixture";
import { sesiUji, storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

async function fixture() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url || !/^http:\/\/127\.0\.0\.1:(54321|60101|60201|60301|60401|60501|60601|60701|60801)$/.test(url))
    throw new Error("BUG-80 memakai Supabase lokal.");
  const kode = randomUUID().slice(0, 8);
  const sesi = await sesiUji("qa-bug80-" + kode, "owner", true);
  async function rpc<T>(nama: string, data: object) {
    const respons = await fetch(url + "/rest/v1/rpc/ck_" + nama, {
      method: "POST",
      headers: { Authorization: "Bearer " + sesi.access_token, apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, "Content-Type": "application/json" },
      body: JSON.stringify({ data }),
    });
    expect(respons.ok, "RPC " + nama + " HTTP " + respons.status).toBe(true);
    return await respons.json() as T;
  }
  const nama = "[Contoh] Bahan BUG80 " + kode;
  const item_id = await rpc<string>("simpan_bahan", {
    nama, sku: "B80-" + kode, satuan: [{ satuan: "gram", konversi_ke_dasar: 1, harga_beli: 100 }],
  });
  const opname = () => rpc<string>("simpan_opname", {
    tanggal: new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date()),
    baris: [{ item_id, jenis_item: "bahan", rincian_satuan: { gram: 1 } }],
  });
  return { rpc, kode, nama, item_id, opname };
}

test("BUG-80 · popup Hapus menampilkan identitas dan alasan stok", async ({ page }) => {
  const { nama, item_id, opname } = await fixture();
  await opname();
  await page.goto("/central-kitchen/bahan-baku/");
  const baris = await cariDataInduk(page, "Bahan Baku", nama);
  await baris.getByRole("button", { name: "Hapus " + nama, exact: true }).click();
  const dialog = page.getByRole("alertdialog", { name: "Hapus bahan baku?" });
  await expect(dialog.locator("dt").filter({ hasText: "Nama" })).toBeVisible();
  await expect(dialog.locator("dl div").filter({ has: page.locator("dt").filter({ hasText: /^Nama$/ }) }).locator("dd")).toHaveText(nama);
  await expect(dialog.locator("dl div").filter({ has: page.locator("dt").filter({ hasText: /^SKU$/ }) }).locator("dd")).toHaveText("B80-" + nama.slice(-8));
  await dialog.getByRole("button", { name: "Ya, hapus" }).click();
  const ditolak = page.getByRole("alertdialog", { name: "Bahan baku tidak bisa dihapus" });
  await expect(ditolak.getByText("Masih dipakai", { exact: true })).toBeVisible();
  await expect(ditolak.getByRole("link", { name: "Lihat Detail Stok" }))
    .toHaveAttribute("href", "/central-kitchen/inventori-stok/?stok=" + item_id);
  await expect(ditolak.getByRole("button", { name: "Ya, hapus" })).toHaveCount(0);
  await expect(ditolak.locator('[data-slot="alert-dialog-cancel"]')).toHaveText("Tutup");
  await expect(ditolak.getByRole("button")).toHaveCount(2);
});

test("BUG-80 · Hapus dari detail Bahan Baku kembali ke daftar", async ({ page }) => {
  const { rpc, kode } = await fixture();
  const nama = "[Contoh] Bahan Detail " + kode;
  await rpc("simpan_bahan", {
    nama, sku: "B80D-" + kode,
    satuan: [{ satuan: "gram", konversi_ke_dasar: 1, harga_beli: 100 }],
  });
  await page.goto("/central-kitchen/bahan-baku/");
  const baris = await cariDataInduk(page, "Bahan Baku", nama);
  await baris.getByRole("button", { name: "Ubah " + nama, exact: true }).click();
  await klikAksiBilah(page, "Hapus");
  const dialog = page.getByRole("alertdialog", { name: "Hapus bahan baku?" });
  await dialog.getByRole("button", { name: "Ya, hapus" }).click();
  await expect(page.getByRole("status").filter({ hasText: nama + " dihapus." })).toBeVisible();
  await expect(page.getByRole("row", { name: nama, exact: false })).toHaveCount(0);
});

test.describe("simulasi BUG-80", () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  const contoh = { id: "id-bahan-uji", nama: "Sirup Contoh", sku: "SKU-UJI", status: "aktif", monitor: false, min_stok: 0 };
  const pemasok = { id: "id-pemasok-uji", nama: "Supplier Contoh", kota: "Kota Uji", status: "aktif" };
  const saldo = { jenis: "Saldo", nomor: "-1003", id: contoh.id };
  const pesanDipakai = (daftar: object[]) => ({
    code: "P0001", message: "MASIH_DIPAKAI", details: JSON.stringify(daftar),
  });

  async function server(page: Page, peran = "owner") {
    let bahan = [contoh];
    let supplier = [pemasok];
    const respons: ({ status: number; json: object } | "jaringan")[] = [];
    await page.addInitScript(() => {
      localStorage.setItem("sb-127-auth-token", JSON.stringify({
        access_token: "sesi-sintetis", refresh_token: "perbarui-sintetis",
        expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: "uji", user_metadata: { full_name: "Akun Uji" } },
      }));
    });
    await page.route("**/rest/v1/**", async (route) => {
      const nama = new URL(route.request().url()).pathname.split("/").at(-1);
      switch (nama) {
        case "peran_saya": return route.fulfill({ json: peran });
        case "hrd_pemberitahuan": return route.fulfill({ json: { pesan: [], belum: 0 } });
        case "hrd_team_outlet": return route.fulfill({ json: false });
        case "ck_bahan": return route.fulfill({ json: bahan });
        case "ck_supplier": return route.fulfill({ json: supplier });
        case "ck_bahan_satuan": return route.fulfill({ json: [
          { id: "satuan-uji", bahan_id: contoh.id, satuan: "ml", konversi_ke_dasar: 1, urutan: 1, status: "aktif" },
        ] });
        case "ck_stok_saldo": return route.fulfill({ json: null });
        case "ck_rincian_metode_supplier": return route.fulfill({ json: { revisi: 0, metode: [], riwayat: [] } });
        case "ck_hapus_bahan":
        case "ck_hapus_supplier": {
          const ditolak = respons.shift();
          if (ditolak === "jaringan") return route.abort("failed");
          if (ditolak) return route.fulfill(ditolak);
          if (nama === "ck_hapus_bahan") bahan = [];
          else supplier = [];
          return route.fulfill({ json: null });
        }
        default: return route.fulfill({ json: [] });
      }
    });
    return respons;
  }

  const popup = (page: Page) => page.getByRole("alertdialog");
  const konfirmasi = (page: Page) => popup(page).getByRole("button", { name: "Ya, hapus", exact: true });
  const kaki = (page: Page) => popup(page).locator('[data-slot="alert-dialog-cancel"]');
  const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

  test("Supplier dari detail ditolak atau berhasil dan memuat ulang daftar", async ({ page }) => {
    const respons = await server(page);
    respons.push({ status: 400, json: pesanDipakai([]) });
    await page.goto("/central-kitchen/supplier/");
    await tombol(page, "Ubah " + pemasok.nama).click();
    await klikAksiBilah(page, "Hapus");
    await expect(popup(page).locator("dd")).toHaveText([pemasok.nama, pemasok.kota]);
    await konfirmasi(page).click();
    await expect(popup(page)).toHaveAccessibleName("Supplier tidak bisa dihapus");
    await expect(popup(page)).toContainText(pemasok.nama + " tidak bisa dihapus karena masih dipakai.");
    await expect(popup(page).getByText("Masih dipakai", { exact: true })).toHaveCount(0);
    await kaki(page).click();
    await klikAksiBilah(page, "Hapus");
    await konfirmasi(page).click();
    await expect(page.getByRole("status").filter({ hasText: pemasok.nama + " dihapus." })).toHaveCount(1);
    await expect(page.getByRole("row").filter({ hasText: pemasok.nama })).toHaveCount(0);
  });

  test("Bahan Baku ditolak dari detail dan Escape mengembalikan fokus tanpa membuang isian", async ({ page }) => {
    const respons = await server(page);
    respons.push({ status: 400, json: pesanDipakai([saldo]) });
    await page.goto("/central-kitchen/bahan-baku/");
    await tombol(page, "Ubah " + contoh.nama).click();
    const nama = page.getByLabel("Nama bahan", { exact: true });
    await nama.fill("Nama belum disimpan");
    await klikAksiBilah(page, "Hapus");
    await expect(kaki(page)).toBeFocused();
    await konfirmasi(page).click();
    await expect(popup(page)).toHaveAccessibleName("Bahan baku tidak bisa dihapus");
    await expect(kaki(page)).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(popup(page)).toBeHidden();
    await expect(nama).toHaveValue("Nama belum disimpan");
    await expect(page.viewportSize()!.width < 640 ? lainnyaBilah(page) : tombolBilah(page).getByRole("button", { name: "Hapus", exact: true })).toBeFocused();
  });

  for (const [jalur, nama] of [["bahan-baku", contoh.nama], ["supplier", pemasok.nama]]) {
    test("Purchasing tidak punya Hapus di daftar dan detail " + jalur, async ({ page }) => {
      await server(page, "purchasing");
      await page.goto("/central-kitchen/" + jalur + "/");
      const ubah = tombol(page, "Ubah " + nama);
      await expect(ubah).toBeVisible();
      await expect(tombol(page, "Hapus " + nama)).toHaveCount(0);
      await ubah.click();
      await expect(tombolBilah(page)).toBeVisible();
      await expect(tombolBilah(page).locator('[data-aksi="hapus"]')).toHaveCount(0);
    });
  }

  test("Form tambah tidak punya Hapus, galat dapat dicoba ulang dan bersih saat dibuka kembali", async ({ page }) => {
    const respons = await server(page);
    respons.push("jaringan", { status: 503, json: { message: "Gangguan uji" } });
    await page.goto("/central-kitchen/supplier/");
    await tombol(page, "Buat supplier").click();
    await expect(tombolBilah(page)).toBeVisible();
    await expect(tombolBilah(page).locator('[data-aksi="hapus"]')).toHaveCount(0);
    await page.goto("/central-kitchen/bahan-baku/");
    await tombol(page, "Buat bahan baku").click();
    await expect(tombolBilah(page)).toBeVisible();
    await expect(tombolBilah(page).locator('[data-aksi="hapus"]')).toHaveCount(0);
    await tombolBilah(page).getByRole("button", { name: "Batal" }).click();
    await tombol(page, "Hapus " + contoh.nama).click();
    await konfirmasi(page).click();
    await expect(popup(page).getByRole("alert")).toBeVisible();
    await konfirmasi(page).click();
    await expect.poll(() => respons.length).toBe(0);
    await expect(popup(page).getByRole("alert")).toBeVisible();
    await kaki(page).click();
    await expect(tombol(page, "Hapus " + contoh.nama)).toBeFocused();
    await tombol(page, "Hapus " + contoh.nama).click();
    await expect(popup(page).getByRole("alert")).toHaveCount(0);
    await konfirmasi(page).click();
    await expect(page.getByText(contoh.nama + " dihapus.", { exact: true })).toBeVisible();
  });

  for (const [width, height, tema] of [[1280, 720, "light"], [360, 800, "dark"], [360, 520, "dark"]] as const) {
    test("ukuran popup " + width + "×" + height, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.addInitScript((nilai) => localStorage.setItem("ssn-theme", nilai), tema);
      const respons = await server(page);
      const jumlah = height === 520 ? 14 : 1;
      respons.push({ status: 400, json: pesanDipakai([
        saldo, ...Array.from({ length: jumlah }, (_, i) => ({ jenis: i % 2 ? "FP" : "PO", nomor: "UJI-" + (i + 1), id: "draf-uji-" + i })),
      ]) });
      await page.goto("/central-kitchen/bahan-baku/");
      await tombol(page, "Hapus " + contoh.nama).click();
      const simpanGambar = async (keadaan: string) => {
        if (!process.env.BUG80_GAMBAR) return;
        await page.screenshot({ path: "docs/modul/ui/qa-screenshot/bug-80/" + keadaan + "-" + width + "x" + height + "-" + (tema === "light" ? "terang" : "gelap") + ".png", animations: "disabled" });
      };
      await expect(kaki(page)).toBeFocused();
      await expect(popup(page).locator("dd")).toHaveText([contoh.nama, contoh.sku]);
      if (height !== 520) await simpanGambar("hapus");
      await konfirmasi(page).click();
      await expect(popup(page)).toHaveAccessibleName("Bahan baku tidak bisa dihapus");
      await expect(popup(page).getByText("Stok −1.003 ml")).toBeVisible();
      const ukuran = await popup(page).evaluate((el) => {
        const [kepala, isi, kaki, silang] = Array.from(el.children);
        return { lebar: el.getBoundingClientRect().width, radius: getComputedStyle(el).borderRadius,
          garis: getComputedStyle(kepala).borderBottomWidth, isiBergulir: isi.scrollHeight > isi.clientHeight,
          kaki: kaki.getBoundingClientRect().bottom, judulKanan: kepala.firstElementChild!.getBoundingClientRect().right,
          silangKiri: silang.getBoundingClientRect().left,
        };
      });
      expect(ukuran.lebar).toBe(width === 360 ? 328 : 512);
      expect(ukuran.radius).toBe("8px");
      expect(ukuran.garis).toBe("1px");
      expect(ukuran.judulKanan).toBeLessThanOrEqual(ukuran.silangKiri);
      expect(ukuran.kaki).toBeLessThan(height);
      expect(ukuran.isiBergulir).toBe(height === 520);
      await simpanGambar("ditolak");
    });
  }
});
