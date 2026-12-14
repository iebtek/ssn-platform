import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";
import { gambarP89 } from "./p89-bukti";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("hrd")) });

test("nama lama rapi di daftar dan rincian, edit dikirim dalam format yang sama", async ({ page }) => {
  const orang = { id: "P89-UJI", nama_lengkap: "M. BUDI   CONTOH", outlet_id: "01",
    outlet: "Outlet Uji", jabatan: "Staff", akun: "Aktif", riwayat: [] };
  for (const [rpc, json] of Object.entries({
    hrd_daftar_karyawan: { karyawan: [orang], pengajuan: [] },
    hrd_detail_karyawan: orang, hrd_outlet: [{ id: "01", nama: "Outlet Uji" }],
    hrd_terakhir_masuk: [],
  })) await page.route("**/rest/v1/rpc/" + rpc, (route) => route.fulfill({ json }));
  const perubahan: unknown[] = [];
  await page.route("**/rest/v1/rpc/hrd_ubah_karyawan", (route) => {
    perubahan.push(route.request().postDataJSON());
    return route.fulfill({ json: null });
  });
  const width = page.viewportSize()!.width;
  await page.setViewportSize({ width, height: width === 360 ? 800 : 720 });
  await page.goto("/head-office/data-karyawan/");
  await page.getByRole("textbox", { name: "Cari nama atau ID" }).fill("BUDI   CONTOH");
  await expect(page.getByText("M. Budi Contoh", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Lihat detail M. Budi Contoh", exact: true }).click();
  await expect(page.getByRole("heading", { name: "M. Budi Contoh", exact: true })).toBeVisible();
  const nama = page.getByRole("textbox", { name: "Nama lengkap", exact: true });
  await nama.focus();
  await nama.press("Tab");
  await expect(page.getByRole("button", { name: "Simpan", exact: true })).toBeDisabled();
  await nama.fill("UJI-MA'RUF CONTOH");
  await nama.press("Enter");
  await expect(nama).toHaveValue("Uji-Ma'ruf Contoh");
  await gambarP89(page, "nama-karyawan");
  await page.getByRole("button", { name: "Simpan", exact: true }).click();
  await expect.poll(() => perubahan.length).toBe(1);
  expect(JSON.stringify(perubahan[0])).toContain("Uji-Ma'ruf Contoh");
});

test("nama akun rapi pada bilah samping dan kepala menu akun", async ({ browser }, info) => {
  const storage = await storagePeran("hrd");
  const sesi = storage.origins[0].localStorage[0];
  const data = JSON.parse(sesi.value);
  data.user.user_metadata.full_name = "  M. CREW   CONTOH ";
  sesi.value = JSON.stringify(data);
  const context = await browser.newContext({ ...info.project.use, storageState: storage });
  try {
    const page = await context.newPage();
    await page.goto("/head-office/dashboard-hrd/");
    const pemicu = page.getByRole("button", { name: "Buka atau tutup menu", exact: true });
    if (await pemicu.getAttribute("aria-expanded") !== "true") await pemicu.click();
    const akun = page.getByRole("button", { name: /Menu akun/ });
    await expect(akun.getByText("M. Crew Contoh", { exact: true })).toBeVisible();
    await akun.click();
    await expect(page.getByRole("menu").getByText("M. Crew Contoh", { exact: true })).toBeVisible();
    await gambarP89(page, "nama-menu-akun");
  } finally {
    await context.close();
  }
});
