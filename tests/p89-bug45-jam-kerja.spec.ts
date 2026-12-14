import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";
import { gambarP89 } from "./p89-bukti";

test.describe("P89 BUG-45 · Jam kerja", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("hrd")) });

  test("jam masuk, jam pulang dan dua toleransi sejajar serta utuh", async ({ page }, info) => {
    await page.route("**/rest/v1/rpc/hrd_baca_pengaturan_jadwal", (route) => route.fulfill({ json: {
      hari_ini: "2026-12-14", boleh_ubah: true, bulan_omzet: [], outlet: [],
      denda: { berlaku_mulai: null, revisi: null, aturan: null },
      kebutuhan: { berlaku_mulai: null, revisi: null, aturan: null },
    } }));
    await page.route("**/rest/v1/rpc/hrd_baca_jam_kerja_jadwal", (route) => route.fulfill({ json: {
      hari_ini: "2026-12-14", boleh_ubah: true,
      outlet: [{ id: "01", nama: "Outlet Uji", aktif: {
        outlet_id: "01", berlaku_mulai: "2026-01-01", jam_masuk: "07:00:00", jam_pulang: "15:00:00",
        toleransi_telat_menit: 5, batas_pulang_cepat_menit: 0, mode_lembur: "per_hari",
        nominal_lembur: 10000, diubah_pada: "2026-01-01T00:00:00Z",
      }, mendatang: [] }],
    } }));

    const width = page.viewportSize()!.width;
    await page.setViewportSize({ width, height: width === 360 ? 800 : 720 });
    await page.goto("/head-office/pengaturan-jadwal/");
    await page.getByRole("button", { name: "Ubah 01 · Outlet Uji", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: /Ubah jam kerja/ });
    const label = ["Jam masuk", "Jam pulang", "Toleransi telat (menit)", "Batas pulang cepat (menit)"];
    for (const nama of label) await expect(dialog.getByLabel(nama, { exact: true })).toBeVisible();

    const ukuran = await dialog.evaluate((el, daftarLabel) => {
      const kotak = (node: Element) => {
        const { left, top, right, bottom, height } = node.getBoundingClientRect();
        return { left, top, right, bottom, height };
      };
      const inputs = [...el.querySelectorAll("input")];
      return daftarLabel.map((nama) => {
        const input = inputs.find((item) => [...(item.labels ?? [])].some((l) => l.textContent?.trim() === nama));
        if (!input) throw new Error("Isian tidak ditemukan: " + nama);
        const bidang = kotak(input);
        const pemicu = input.parentElement?.querySelector("button");
        const batas = { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
        for (let wadah = input.parentElement; wadah; wadah = wadah.parentElement) {
          const css = getComputedStyle(wadah);
          const area = kotak(wadah);
          const kiri = area.left + wadah.clientLeft;
          const atas = area.top + wadah.clientTop;
          if (/^(auto|scroll|hidden|clip)$/.test(css.overflowX)) {
            batas.left = Math.max(batas.left, kiri);
            batas.right = Math.min(batas.right, kiri + wadah.clientWidth);
          }
          if (/^(auto|scroll|hidden|clip)$/.test(css.overflowY)) {
            batas.top = Math.max(batas.top, atas);
            batas.bottom = Math.min(batas.bottom, atas + wadah.clientHeight);
          }
        }
        return { nama, bidang, batas, pemicu: pemicu ? kotak(pemicu) : null };
      });
    }, label);
    await info.attach("ukuran Jam kerja", { body: JSON.stringify({ width, ukuran }), contentType: "application/json" });
    for (const { nama, bidang, batas, pemicu } of ukuran) {
      expect.soft(bidang.height, nama).toBeGreaterThan(0);
      for (const [kotak, tepi] of [[bidang, batas], ...(pemicu ? [[pemicu, bidang]] : [])]) {
        expect.soft(kotak.left, nama).toBeGreaterThanOrEqual(tepi.left - 0.5);
        expect.soft(kotak.top, nama).toBeGreaterThanOrEqual(tepi.top - 0.5);
        expect.soft(kotak.right, nama).toBeLessThanOrEqual(tepi.right + 0.5);
        expect.soft(kotak.bottom, nama).toBeLessThanOrEqual(tepi.bottom + 0.5);
      }
    }
    const [masuk, pulang, telat, cepat] = ukuran.map(({ bidang }) => bidang);
    expect(ukuran.map(({ pemicu }) => Boolean(pemicu))).toEqual([true, true, false, false]);
    for (const [kiri, kanan] of [[masuk, pulang], [telat, cepat]]) {
      expect.soft(kiri.right).toBeLessThan(kanan.left);
      expect.soft(Math.abs(kiri.top - kanan.top)).toBeLessThanOrEqual(1);
      expect.soft(Math.abs(kiri.bottom - kanan.bottom)).toBeLessThanOrEqual(1);
    }
    expect(telat.top).toBeGreaterThan(masuk.bottom);
    expect(Math.abs(masuk.left - telat.left)).toBeLessThanOrEqual(1);
    expect(Math.abs(pulang.left - cepat.left)).toBeLessThanOrEqual(1);
    const tinggi = ukuran.map(({ bidang }) => bidang.height);
    expect(Math.max(...tinggi) - Math.min(...tinggi)).toBeLessThanOrEqual(1);
    await gambarP89(page, "jam-kerja");
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  });
});
