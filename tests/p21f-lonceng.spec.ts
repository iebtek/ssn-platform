import { mkdir } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

for (const [peran, jalur] of [
  ["owner", "/head-office/"],
  ["manager", "/head-office/"],
  ["hrd", "/head-office/"],
  ["finance", "/central-kitchen/"],
  ["inventory", "/central-kitchen/"],
  ["purchasing", "/central-kitchen/"],
  ["logistik", "/head-office/"],
] as const) {
  test("P21f · lonceng baca-saja untuk " + peran, async ({ browser }, info) => {
    const context = await browser.newContext({ ...info.project.use, storageState: await storagePeran(peran === "finance" ? "manager" : peran) });
    try {
      const page = await context.newPage();
      // Helper sesi tidak menyediakan Finance. Hak Finance asli diperiksa di pgTAP dan P21a.
      if (peran === "finance") await page.route("**/rest/v1/rpc/peran_saya", (r) => r.fulfill({ json: "finance" }));
      // Pengumuman umum baca-saja. Pemberitahuan pribadi memakai jalur baca terpisah (P35).
      await page.route("**/rest/v1/rpc/hrd_pemberitahuan", (r) => r.fulfill({ json: { belum: 0, pesan: [] } }));
      await page.route("**/rest/v1/rpc/hrd_pengumuman", (r) => r.fulfill({ json: [{
        id: "p21f-contoh", judul: "Pengumuman Contoh", isi: "Isi fiktif untuk QA.",
        pengirim_peran: "hrd", dikirim: "2026-12-08T00:00:00+07:00", wajib: false, batas: "2026-12-09", dibaca: null,
      }] }));
      // Pisahkan pengumuman baca-saja dari pemberitahuan pribadi yang dibuat spec lain.
      await page.route("**/rest/v1/rpc/hrd_pemberitahuan", (r) => r.fulfill({ json: { belum: 0, pesan: [] } }));
      let penulisan = 0;
      for (const rpc of ["hrd_baca_broadcast", "hrd_baca_pemberitahuan"]) {
        await page.route("**/rest/v1/rpc/" + rpc, (r) => { penulisan++; return r.abort(); });
      }
      await page.goto(jalur);
      await page.getByRole("button", { name: "Pengumuman", exact: true }).click();
      const panel = page.getByRole("dialog", { name: "Pengumuman" });
      const tautan = panel.getByRole("link", { name: /Pengumuman Contoh/ });
      await expect(tautan).toBeVisible();
      await expect(panel.getByText(/belum dibaca|wajib|belum dikonfirmasi/i)).toHaveCount(0);
      await panel.getByRole("link", { name: "Lihat semua" }).click();
      const tabel = page.getByRole("table", { name: "Pengumuman" });
      await expect(tabel.getByText("Wajib, batas 2026-12-09", { exact: true })).toBeInViewport();
      await expect(page.getByRole("main").getByText(/belum dibaca|belum (?:di)?konfirmasi/i)).toHaveCount(0);
      if (process.env.P21F_GAMBAR && peran === "owner" && info.project.name.startsWith("chromium")) {
        await mkdir("docs/modul/hrd/qa-screenshot/p21f", { recursive: true });
        await page.screenshot({ path: "docs/modul/hrd/qa-screenshot/p21f/pengumuman-" + page.viewportSize()!.width + ".png",
          animations: "disabled" });
      }
      await page.getByRole("link", { name: "Pengumuman Contoh", exact: true }).click();
      await expect(page.getByRole("heading", { name: "Pengumuman Contoh" })).toBeVisible();
      await expect(page.getByText("Isi fiktif untuk QA.")).toBeVisible();
      await expect(page.getByText("Wajib · batas 2026-12-09", { exact: true })).toBeVisible();
      await expect(page.getByRole("button", { name: "Saya sudah membaca" })).toHaveCount(0);
      expect(penulisan).toBe(0);
    } finally { await context.close(); }
  });
}
