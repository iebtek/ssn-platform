import { mkdir } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

const rpc = (nama: string) => "**/rest/v1/rpc/" + nama;
test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("hrd")) });

for (const jumlah of [0, 2]) {
  test("Beranda HRD memakai warna dan ikon yang sesuai untuk " + jumlah + " pekerjaan", async ({ page }, info) => {
    const width = page.viewportSize()!.width;
    await page.setViewportSize({ width, height: width === 1280 ? 720 : 900 });
    await page.route(rpc("hrd_p86_beranda"), (route) => route.fulfill({ json: {
      hari: "2026-12-16", dimuat: "2026-12-16T04:00:00Z",
      outlet: [{ id: "01", nama: "Outlet Uji", versi: jumlah ? null : 1, anggota_jadwal: jumlah ? 0 : 1,
        berikutnya: jumlah ? "2026-12-17" : null, terjadwal: 1, masuk: 1, telat: 0, belum: 0, lokasi: 0 }],
      foto: { jumlah, sejak: null }, pengajuan: { izin: jumlah, banding: jumlah },
      freelance: jumlah, pengganti: jumlah, aktif: 1, onboarding: { berjalan: jumlah, menunggu_hrd: 0 },
      gaji: { bulan: "2026-12-01", temuan: jumlah }, celah: [],
      rincian: { foto: [], pengganti: [], batas_banding: "2027-01-02T16:59:00Z",
        gaji: jumlah ? [{ outlet_id: "01", nama: "Outlet Uji", jumlah }] : [],
        onboarding: jumlah ? [{ outlet_id: "01", nama: "Outlet Uji", langkah: 4, jumlah }] : [] },
    } }));
    await page.route(rpc("hrd_baca_bulan_jadwal"), (route) => route.fulfill({ json: { omzet: [], abaikan: [], tanggal_merah: [] } }));
    await page.route(rpc("hrd_baca_pengaturan_jadwal"), (route) => route.fulfill({ json: { kebutuhan: { aturan: null } } }));
    await page.goto("/head-office/dashboard-hrd/");
    const kartu = page.locator("[data-kartu-angka]");
    const verifikasi = kartu.filter({ hasText: "Verifikasi" });
    const lencana = (label: string, teks: string) => page.getByRole("link", { name: label, exact: true })
      .locator("xpath=ancestor::li").getByText(teks, { exact: true });
    const foto = lencana("Periksa foto", jumlah + " foto");
    const tanpaJadwal = lencana("Belum tersedia", (jumlah ? 1 : 0) + " Outlet");
    const ikon = jumlah ? "clock" : "circle-check";
    const token = jumlah ? "warning" : "success";
    const folder = process.env.P99_GAMBAR;
    if (folder && info.project.name.startsWith("chromium")) {
      await mkdir(folder, { recursive: true });
    }
    for (const gelap of [false, true]) {
      await page.evaluate((aktif) => document.documentElement.classList.toggle("dark", aktif), gelap);
      for (const status of [foto, verifikasi.getByText("HRD", { exact: true }),
        lencana("Pengajuan", jumlah + " pengajuan"), lencana("Banding", jumlah + " banding"),
        lencana("Freelance", jumlah + " shift"), lencana("Perlu pengganti", jumlah + " posisi")]) {
        await expect(status.locator("svg.lucide-" + ikon)).toHaveCount(1);
        const warna = await status.evaluate((el, token) => {
          const contoh = document.createElement("span");
          contoh.style.backgroundColor = "var(--" + token + ")";
          contoh.style.color = "var(--" + token + "-foreground)";
          el.append(contoh);
          const css = getComputedStyle(el);
          const patokan = getComputedStyle(contoh);
          const hasil = {
            latar: css.backgroundColor, teks: css.color, ikon: getComputedStyle(el.querySelector("svg")!).color,
            latarToken: patokan.backgroundColor, teksToken: patokan.color,
            halaman: getComputedStyle(document.body).backgroundColor,
            kartu: getComputedStyle(el.closest("[data-slot=card]")!).backgroundColor,
          };
          contoh.remove();
          return hasil;
        }, token);
        expect(warna.latar).toBe(warna.latarToken);
        expect(warna.teks).toBe(warna.teksToken);
        expect(warna.ikon).toBe(warna.teksToken);
        if (status === foto) {
          await info.attach(gelap ? "warna gelap" : "warna terang", {
            body: JSON.stringify(warna), contentType: "application/json",
          });
        }
      }
      const ikonMasalah = "svg.lucide-" + (jumlah ? "triangle-alert" : "circle-check");
      await expect(tanpaJadwal.locator(ikonMasalah)).toHaveCount(1);
      await expect(kartu.getByText((jumlah ? 1 : 0) + " kosong", { exact: true }).locator(ikonMasalah)).toHaveCount(1);
      await expect(kartu.getByText(jumlah + " baru", { exact: true })
        .locator("svg.lucide-" + (jumlah ? "rotate-cw" : "circle-check"))).toHaveCount(1);
      if (jumlah) {
        await expect(lencana("Rekap Outlet Uji", "2 temuan")).toHaveClass(/bg-violet-100/);
        await expect(page.getByText("2 tugas belum selesai", { exact: true })).toHaveClass(/bg-muted/);
      }
      if (folder && info.project.name.startsWith("chromium") && !gelap) {
        await page.screenshot({ path: folder + "/beranda-hrd-" + jumlah + "-" + width + "-terang.png",
          animations: "disabled", fullPage: true });
      }
    }
  });
}
