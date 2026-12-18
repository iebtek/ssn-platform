import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

const sekarang = "2026-12-16T06:05:00Z";
const jadwal = { jam_masuk: "10:00:00", jam_pulang: "18:00:00" };
const keadaan = [
  { nama: "normal-masuk", jam: jadwal, libur: false, masuk: null },
  { nama: "normal-pulang", jam: jadwal, libur: false, masuk: sekarang },
  { nama: "libur-masuk", jam: jadwal, libur: true, masuk: null },
  { nama: "libur-pulang", jam: jadwal, libur: true, masuk: sekarang },
  { nama: "belum-diatur", jam: null, libur: false, masuk: null },
];

for (const data of keadaan) {
  test("Jam kerja · " + data.nama, async ({ page }, info) => {
    const { width } = page.viewportSize()!;
    await page.setViewportSize({ width, height: width === 360 ? 800 : 720 });
    const rpc = {
      peran_saya: "crew", hrd_team_outlet: true, hrd_boleh_ajukan_kompensasi: false, hrd_onboarding_saya: null,
      hrd_data_diri: { id: "p127-crew", nama_lengkap: "Kru Uji", outlet_id: "03", outlet: "Outlet Uji" },
      hrd_absen_hari: { sekarang, tanggal: "2026-12-16", id: "p127-crew", nama: "Kru Uji", outlet: "Outlet Uji",
        outlet_id: "03", jam_kerja: data.jam, libur: data.libur, masuk: data.masuk, pulang: null,
        teman: [], titik: null, pengumuman: 0, tahan_pulang: null },
      hrd_tim_hari_ini: [], hrd_pengumuman: [], hrd_m2_daftar: [],
    };
    for (const [nama, json] of Object.entries(rpc)) {
      await page.route("**/rpc/" + nama, (r) => r.fulfill({ contentType: "application/json", body: JSON.stringify(json) }));
    }
    await page.goto("/outlet/");
    const kartu = page.getByRole("region", { name: "Jam kerja hari ini", exact: true });
    const aksi = kartu.getByRole("button", { name: data.masuk ? "Absen pulang" : "Absen masuk", exact: true });
    await expect(aksi).toBeVisible();
    if (data.jam) await expect(aksi).toBeEnabled();
    else await expect(aksi).toBeDisabled();
    if (data.libur && !data.masuk) await expect(kartu.getByText("Belum absen", { exact: true })).toHaveCount(0);
    if (data.masuk) await expect(kartu.getByText("Masuk 13.05", { exact: true })).toBeVisible();
    const luar = (await kartu.boundingBox())!;
    const tombol = (await aksi.boundingBox())!;
    expect(tombol.height).toBe(44);
    if (width === 360) {
      const jadwalAtas = await kartu.getByText(data.libur ? "Libur hari ini" : data.jam ? "10.00 – 18.00" : "Belum diatur",
        { exact: true }).boundingBox();
      expect(tombol.y).toBeGreaterThan(jadwalAtas!.y + jadwalAtas!.height);
      const ruangIsi = await kartu.evaluate((el) => {
        const css = getComputedStyle(el);
        return el.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
      });
      expect(tombol.width).toBeCloseTo(ruangIsi, 0);
    } else {
      expect(Math.abs(tombol.y + tombol.height / 2 - luar.y - luar.height / 2)).toBeLessThanOrEqual(1);
    }

    if (process.env.P127_GAMBAR && info.project.name.startsWith("chromium")) {
      for (const gelap of [false, true]) {
        await page.locator("html").evaluate((el, nilai) => el.classList.toggle("dark", nilai), gelap);
        await kartu.screenshot({ path: `${process.env.P127_GAMBAR}/jam-${data.nama}-${width}-${gelap ? "gelap" : "terang"}.png` });
      }
    }
  });
}
