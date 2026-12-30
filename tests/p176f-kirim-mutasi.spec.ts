import { expect, test, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

async function siapkanCrew(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem("ssn-theme", "light");
    localStorage.setItem("ssn-outlet-aktif", "02");
  });
  const rpc = (nama: string, json: unknown) => page.route("**/rest/v1/rpc/" + nama, (route) => route.fulfill({ json }));
  await rpc("peran_saya", "crew");
  await rpc("hrd_team_outlet", true);
  await rpc("hrd_boleh_ajukan_kompensasi", false);
  await rpc("hrd_pengumuman_jumlah", 0);
  await rpc("hrd_pengumuman", []);
  await rpc("hrd_data_diri", { id: "p176f-crew", nama_lengkap: "Crew Uji", outlet_id: "02", outlet: "Outlet Uji" });
  await rpc("hrd_onboarding_saya", null);
  await rpc("hrd_tim_hari_ini", []);
  await rpc("hrd_m2_daftar", []);
  await rpc("hrd_absen_hari", { sekarang: "2026-12-30T03:00:00Z", tanggal: "2026-12-30", id: "p176f-crew", nama: "Crew Uji", outlet: "Outlet Uji", outlet_id: "02", jam_kerja: null, titik: null, libur: false, masuk: null, pulang: null, pengumuman: 0, tahan_pulang: null, teman: [] });
  await rpc("outlet_pilihan", { mode: "terkunci", outlet_id: "02", pilihan: [{ id: "02", nama: "Outlet Uji", aktif: true, status: "Buka" }] });
}

test.describe("P176-F Kirim Mutasi", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

  test("Crew tidak mendapat menu atau rute langsung Kirim Mutasi", async ({ page }) => {
    await siapkanCrew(page);
    await page.goto("/outlet/kirim-mutasi/");
    await expect(page.getByRole("link", { name: "Kirim Mutasi", exact: true })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Kirim Mutasi", exact: true })).toHaveCount(0);
  });
});
