import { expect, test } from "@playwright/test";
import type { BuktiAbsen, FotoAbsen } from "../apps/web/app/head-office/periksa-foto/data";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("hrd")), colorScheme: "light" });

test("Penanda menyaring tanda di kedua foto dan mengosongkan pilihan baris", async ({ page }, info) => {
  const tanggal = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" });
  const bukti: BuktiAbsen = {
    id: "foto-uji", jenis: "masuk", waktu: tanggal + "T04:00:00Z", foto: "contoh.jpg",
    lokasi: "dalam_radius", offline: false, status: "belum",
  };
  const row: FotoAbsen = {
    sumber: "crew", subjek: "A", tanggal, nama: "Crew Uji Radius", outlet_id: "01", outlet: "Outlet Uji",
    bukti: [bukti, { ...bukti, jenis: "pulang", id: "foto-pulang", lokasi: "luar_radius", offline: true }],
    masuk: bukti.waktu, pulang: null, status: "belum", atribut: [], alasan: null, revisi: null, terkunci: false,
  };
  const rows: FotoAbsen[] = [
    row,
    { ...row, subjek: "B", nama: "Crew Uji Gps", bukti: [{ ...bukti, lokasi: "gps_gagal" }] },
    { ...row, subjek: "C", nama: "Freelance Uji", sumber: "freelance", bukti: [{ ...bukti, lokasi: "titik_belum_ada" }] },
  ];
  await page.route("**/rest/v1/rpc/hrd_p48_foto", (route) => route.fulfill({ json: rows }));
  await page.route("**/storage/v1/object/sign/**", (route) => route.fulfill({ status: 404, json: {} }));
  await page.goto("/head-office/periksa-foto/");
  const tabel = page.getByRole("table", { name: "Periksa foto" });
  const hasil = (nama: string) => tabel.getByRole("row").filter({ hasText: nama });
  await expect(hasil("Crew Uji Radius")).toContainText("Luar radius · Offline");
  const folder = process.env.P182_GAMBAR;
  const gambar = folder && info.project.name.startsWith("chromium");
  const ukuran = page.viewportSize()!.width + ".png";
  await hasil("Crew Uji Gps").getByRole("checkbox").check();
  const filter = page.getByRole("button", { name: /^Filter Penanda/ });
  await filter.click();
  await expect(page.getByRole("option")).toHaveText(["Luar radius", "GPS gagal", "Titik belum ada", "Offline", "Freelance"]);
  await page.getByRole("option", { name: "Luar radius" }).click();
  await expect(hasil("Crew Uji Gps")).toHaveCount(0);
  await expect(hasil("Freelance Uji")).toHaveCount(0);
  await expect(hasil("Crew Uji Radius")).toHaveCount(1);
  await expect(page.getByRole("button", { name: "OK terpilih" })).toHaveCount(0);
  if (gambar) await page.screenshot({ path: folder + "/penanda-" + ukuran, animations: "disabled" });
  if (!await page.getByRole("option", { name: "GPS gagal" }).isVisible()) await filter.click();
  await page.getByRole("option", { name: "GPS gagal" }).click();
  await expect(hasil("Crew Uji Gps")).toHaveCount(1);
  await expect(hasil("Crew Uji Radius")).toHaveCount(1);
  await expect(hasil("Freelance Uji")).toHaveCount(0);
  await page.getByRole("heading", { name: "Periksa foto" }).click();
  await page.getByRole("textbox", { name: "Cari nama" }).fill("Freelance");
  await expect(tabel.getByText("Freelance Uji")).toHaveCount(0);
  await page.getByRole("button", { name: "Hapus pencarian dan filter" }).click();
  await expect(hasil("Freelance Uji")).toHaveCount(1);
  await expect(filter).toHaveAccessibleName("Filter Penanda");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
});
