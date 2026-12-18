import { mkdir } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

const sekarang = "2026-12-16T03:05:00Z";
const pengumuman = { id: "pengumuman-uji", jumlah: 1, judul: "Persiapan operasional outlet" };
const judulJam = "Jam kerja hari ini";
const judulDialog = "Konfirmasi pengumuman";

type Keadaan = "onboarding" | "sudah" | "libur" | "pengajuan-kosong" | "popup-sendiri" | "popup-teman";

async function siapkan(page: Page, keadaan: Keadaan, tema: "light" | "dark") {
  const jadwal = { jam_masuk: "10:00:00", jam_pulang: "18:00:00", batas_pulang_cepat_menit: 15 };
  const langkah = Array.from({ length: 7 }, (_, i) => ({
    langkah: i + 1, mulai: sekarang, selesai: i < 2 ? sekarang : null, tuntas: i < 2, dibaca: null, total: null,
  }));
  const daftar = Array.from({ length: 4 }, (_, i) => ({
    id: "pengajuan-" + i, rincian: "tidak_masuk", tanggal: "2026-12-" + (16 - i),
    sebab: "sakit", status: i ? "Disetujui" : "Menunggu HRD",
  }));
  const respons: Record<string, unknown> = {
    peran_saya: "crew",
    hrd_team_outlet: true,
    hrd_boleh_ajukan_kompensasi: false,
    hrd_data_diri: { id: "p104-crew", nama_lengkap: "Karyawan Uji", outlet_id: "03", outlet: "Outlet Uji" },
    hrd_onboarding_saya: keadaan === "onboarding" ? { nama: "Karyawan Uji", outlet: "Outlet Uji", jabatan: "Staff", langkah } : null,
    hrd_absen_hari: {
      sekarang, tanggal: "2026-12-16", id: "p104-crew", nama: "Karyawan Uji", outlet: "Outlet Uji", outlet_id: "03",
      jam_kerja: jadwal, titik: null, libur: keadaan === "libur",
      masuk: keadaan.startsWith("popup-") ? sekarang : null, pulang: null, pengumuman: 0,
      tahan_pulang: keadaan.startsWith("popup-") ? pengumuman : null,
      teman: [
        { id: "p104-teman", nama: "Teman Uji", jabatan: "Staff", jenis: "pulang",
          tahan_pulang: keadaan === "popup-teman" ? { judul: pengumuman.judul, jumlah: 1 } : null },
        { id: "p104-teman-siap", nama: "Kru Siap", jabatan: "Staff", jenis: "pulang" },
      ],
    },
    hrd_pengumuman: [{
      ...pengumuman, wajib: true, dikirim: sekarang, dikonfirmasi: keadaan === "popup-sendiri" ? null : sekarang,
      batas: "2026-12-16", isi: "Isi pengumuman fiktif.", pengirim_peran: "hrd",
    }],
    hrd_tim_hari_ini: ["masuk", "telat", "belum", "libur", "masuk", "libur", "masuk"].map((status, i) =>
      ({ nama: "Kru " + (i + 1), status, jam: "10:05" })),
    hrd_m2_daftar: keadaan === "pengajuan-kosong" ? [] : daftar,
  };
  for (const [nama, json] of Object.entries(respons)) {
    await page.route("**/rpc/" + nama, (rute) => rute.fulfill({ json }));
  }
  await page.addInitScript((pilihan) => {
    localStorage.setItem("ssn-theme", pilihan);
    localStorage.setItem("ssn-sidebar-aplikasi", "terbuka");
    Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: {
      async getUserMedia() { throw new DOMException("Izin kamera uji", "NotAllowedError"); },
    } });
  }, tema);
  await page.goto("/outlet/");
}

async function bukti(page: Page, keadaan: Keadaan, tema: "light" | "dark", chromium: boolean) {
  const folder = process.env.P104_BUKTI;
  if (folder && chromium) {
    await mkdir(folder, { recursive: true });
    await page.screenshot({ path: folder + "/" + keadaan + "-" + page.viewportSize()!.width +
      "-" + (tema === "light" ? "terang" : "gelap") + ".png", animations: "disabled" });
  }
}

for (const tema of ["light", "dark"] as const) {
  for (const keadaan of ["onboarding", "sudah", "libur", "pengajuan-kosong", "popup-sendiri", "popup-teman"] as const) {
    test("P104 · " + keadaan + " · " + tema, async ({ browser, browserName }, info) => {
      test.setTimeout(25_000);
      const width = info.project.use.viewport!.width;
      const viewport = { width, height: width === 360 ? 1000 : 720 };
      const storageState = await storagePeran("owner");
      if (info.project.use.baseURL) storageState.origins[0].origin = new URL(info.project.use.baseURL).origin;
      const page = await browser.newPage({ ...info.project.use, viewport, storageState });
      try {
        await siapkan(page, keadaan, tema);
        if (keadaan === "popup-sendiri") {
          await page.getByRole("dialog", { name: pengumuman.judul }).getByRole("button", { name: "Nanti" }).click();
        }
        const jam = page.getByRole("region", { name: judulJam });
        await expect(jam).toBeVisible();
        await expect(page.getByText("Absen (Apps Script)", { exact: true })).toHaveCount(0);
        const kartuPengumuman = page.locator("[data-pengumuman-team-outlet]");
        await expect(kartuPengumuman.getByText(pengumuman.judul, { exact: true })).toBeVisible();
        await expect(kartuPengumuman.getByRole("link", { name: "Baca", exact: true })).toHaveAttribute("href",
          "/outlet/pengumuman/?id=" + pengumuman.id);
        await expect(kartuPengumuman.getByText("HRD · Wajib dikonfirmasi")).toBeVisible();
        expect((await kartuPengumuman.getByRole("link", { name: "Baca", exact: true }).boundingBox())!.height).toBe(36);

        if (keadaan === "onboarding") {
          await expect(page.getByRole("button", { name: "Absenkan teman / freelance", exact: true })).toHaveCount(0);
          const progres = page.getByRole("region", { name: "Progres onboarding" });
          await expect(jam.getByRole("button", { name: "Absen masuk" })).toBeEnabled();
          await expect(progres.getByText("Hubungi HRD untuk follow up item di bawah ini")).toBeVisible();
          expect((await jam.boundingBox())!.y).toBeLessThan((await progres.boundingBox())!.y);
        } else {
          await expect(page.getByRole("heading", { name: "Halo, Karyawan Uji" })).toBeVisible();
          await expect(page.getByRole("region", { name: "Progres onboarding" })).toHaveCount(0);
          const tombolTeman = page.getByRole("button", { name: "Absenkan teman / freelance", exact: true });
          await expect(tombolTeman).toHaveCount(1);
          expect((await tombolTeman.boundingBox())!.height).toBe(36);
          expect((await tombolTeman.locator("svg").boundingBox())!.width).toBe(14);
          await expect(page.getByRole("heading", { name: "Tim hari ini" })).toBeVisible();
          await expect(page.locator("[data-avatar-tim]:visible")).toHaveCount(viewport.width === 360 ? 5 : 7);
          await expect(page.getByRole("heading", { name: "Pengajuan saya" })).toBeVisible();
        }

        if (keadaan === "sudah") {
          const menu = page.getByRole("navigation", { name: "Menu Crew", exact: true });
          if (!(await menu.isVisible())) await page.getByRole("button", { name: "Buka atau tutup menu", exact: true }).click();
          const absensi = menu.getByRole("button", { name: "Absensi", exact: true });
          if (await absensi.getAttribute("aria-expanded") === "false") await absensi.click();
          await expect(menu.getByRole("link", { name: "Riwayat absen", exact: true })).toBeVisible();
          await expect(menu.getByRole("link", { name: "Jadwal", exact: true })).toBeVisible();
          await expect(menu.getByRole("link", { name: "Absen", exact: true })).toHaveCount(0);
          if (viewport.width === 360) await page.keyboard.press("Escape");
          await expect(page.getByText(/Tidak masuk · Sakit/)).toHaveCount(3);
        }
        if (keadaan === "pengajuan-kosong") await expect(page.getByText("Belum ada pengajuan", { exact: true })).toBeVisible();
        if (keadaan === "libur") await expect(jam.getByText("Libur hari ini", { exact: true })).toBeVisible();
        if (keadaan === "popup-sendiri") {
          const pulang = jam.getByRole("button", { name: "Absen pulang" });
          await expect(pulang).toBeEnabled();
          await pulang.click();
          const popup = page.getByRole("dialog", { name: judulDialog });
          await expect(popup.getByText(pengumuman.judul, { exact: true })).toBeVisible();
          await expect(popup.getByRole("button", { name: "Batal", exact: true })).toBeVisible();
          await expect(popup.getByRole("link", { name: "Buka pengumuman" })).toHaveAttribute("href",
            "/outlet/pengumuman/?id=" + pengumuman.id);
        }
        if (keadaan === "popup-teman") {
          if (viewport.width === 360) await page.setViewportSize({ width: 360, height: 720 });
          const absenTim = tema === "light"
            ? page.getByRole("link", { name: "Absen tim" })
            : page.getByRole("button", { name: "Absenkan teman / freelance", exact: true });
          await expect(absenTim).toBeVisible();
          await absenTim.click({ timeout: 5_000 });
          const tabel = page.getByRole("table", { name: "Pilih teman" });
          await expect(tabel.getByRole("button", { name: "Absen pulang Kru Siap" })).toBeEnabled();
          await tabel.getByRole("button", { name: "Absen pulang Teman Uji" }).click({ timeout: 5_000 });
          const popup = page.getByRole("dialog", { name: judulDialog });
          await expect(popup.getByText("Teman Uji", { exact: true })).toBeVisible();
          await expect(popup.getByText(pengumuman.judul, { exact: true })).toBeVisible();
          await expect(popup.getByRole("link")).toHaveCount(0);
          await expect(popup).toContainText("pilih Hubungkan akun saat masuk dan hubungi HRD bila perlu");
          await expect(popup).toContainText("lewat akunnya sendiri");
          const tutup = popup.getByRole("button", { name: "Tutup", exact: true });
          await expect(popup.getByRole("button")).toHaveCount(1);
          await expect(tutup).toHaveCSS("width", "36px");
          await expect(tutup).toBeFocused();
          await page.setViewportSize(viewport);
        }
        const lebar = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        expect(lebar).toBeLessThanOrEqual(0);
        await bukti(page, keadaan, tema, browserName === "chromium");
        if (keadaan === "onboarding" && browserName === "chromium" && process.env.P104_BUKTI) {
          await page.getByText("Masuk grup WA", { exact: true }).scrollIntoViewIfNeeded();
          await page.screenshot({ path: process.env.P104_BUKTI + "/onboarding-hrd-" + width +
            "-" + (tema === "light" ? "terang" : "gelap") + ".png", animations: "disabled" });
        }

        if (keadaan === "onboarding") {
          await page.goto("/outlet/absen/?pilih=teman");
          await expect(page.getByRole("table", { name: "Pilih teman", exact: true })).toBeVisible();
        }
        if (keadaan === "popup-teman") {
          const popup = page.getByRole("dialog", { name: judulDialog });
          await popup.getByRole("button", { name: "Tutup", exact: true }).click();
          await expect(page.getByRole("button", { name: "Absen pulang Teman Uji" })).toBeFocused();
          await page.getByRole("button", { name: "Absen pulang Kru Siap" }).click({ timeout: 5_000 });
          await expect(page.getByRole("heading", { name: "Izinkan kamera" })).toBeVisible();
        }
        if (keadaan === "libur") {
          const masuk = jam.getByRole("button", { name: "Absen masuk" });
          await masuk.click();
          const popup = page.getByRole("alertdialog", { name: "Jadwalmu libur, tetap absen?" });
          await expect(popup.getByText(/Akan ditandai Perlu dicek setelah masuk dan pulang tercatat, kecuali lembur disetujui/)).toBeVisible();
          await popup.getByRole("button", { name: "Batal" }).click();
          await expect(masuk).toBeFocused();
          await masuk.click();
          await popup.getByRole("button", { name: "Tetap absen" }).click();
          await expect(page.getByRole("heading", { name: "Izinkan kamera" })).toBeVisible();
        }
      } finally {
        await page.context().close();
      }
    });
  }
}
