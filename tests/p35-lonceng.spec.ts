import { mkdir } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

for (const cara of ["klik", "modifier", "tengah", "tab tujuan"] as const) {
  test("Lonceng menggabungkan hitungan dan menandai pesan pribadi · " + cara, async ({ page, context, browserName }, info) => {
    test.skip(browserName === "webkit" && (cara === "modifier" || cara === "tengah"),
      "WebKit headless tidak membuka tab dari klik ini. Navigasi ke href diuji pada kasus tab tujuan.");
    const id = "00000000-0000-4000-8000-000000000135";
    let dibaca: string | null = null;
    await context.route("**/rest/v1/rpc/hrd_team_outlet", (r) => r.fulfill({ json: true }));
    await context.route("**/rest/v1/rpc/hrd_pengumuman", (r) => r.fulfill({ json: [
      { id: "pengumuman-contoh", judul: "Pengumuman contoh", dikirim: "2026-12-09T04:00:00Z", dibaca: false, wajib: false },
    ] }));
    await context.route("**/rest/v1/rpc/hrd_pemberitahuan", (r) => r.fulfill({ json: {
      belum: dibaca ? 0 : 1,
      pesan: [{ id, judul: "Periksa laporan", teks: "Laporan contoh siap diperiksa.",
        dikirim: "2026-12-10T04:00:00Z", alamat: "/head-office/maintenance/", dibaca }],
    } }));
    await context.route("**/rest/v1/rpc/hrd_baca_pemberitahuan", (r) => {
      expect(r.request().postDataJSON()).toEqual({ id });
      dibaca = "2026-12-10T04:15:00Z";
      return r.fulfill({ status: 204 });
    });
    await page.goto("/head-office/");
    await page.getByRole("button", { name: "Pengumuman, 2 belum dibaca" }).click();
    const panel = page.getByRole("dialog", { name: "Pengumuman" });
    await expect(panel.getByRole("link", { name: /Pengumuman contoh/ })).toBeVisible();
    const pesan = panel.getByRole("link", { name: /Periksa laporan/ });
    await expect(pesan).toContainText("Laporan contoh siap diperiksa.");
    await expect(pesan).toHaveAttribute("data-belum-dibaca", "");
    await expect(pesan).toContainText("Belum dibaca");
    if (cara === "klik" && process.env.P35_GAMBAR && info.project.name.startsWith("chromium")) {
      await mkdir(process.env.P35_GAMBAR, { recursive: true });
      await panel.screenshot({ path: process.env.P35_GAMBAR + "/lonceng-" + page.viewportSize()!.width + ".png" });
    }
    let tujuan = page;
    if (cara === "klik") await pesan.click();
    else if (cara === "tab tujuan") {
      // Browser menavigasi ke href yang sama saat memakai menu konteks.
      const alamat = await pesan.getAttribute("href");
      tujuan = await context.newPage();
      await tujuan.goto(alamat!);
    } else {
      const tab = context.waitForEvent("page");
      await pesan.click(cara === "tengah" ? { button: "middle" } : { modifiers: ["ControlOrMeta"] });
      tujuan = await tab;
    }
    await expect(tujuan).toHaveURL(/\/head-office\/maintenance\/$/);
    await expect(tujuan.getByRole("button", { name: "Pengumuman, 1 belum dibaca" })).toBeVisible();
    await tujuan.goto("/head-office/");
    await tujuan.getByRole("button", { name: "Pengumuman, 1 belum dibaca" }).click();
    const sudahDibaca = tujuan.getByRole("dialog", { name: "Pengumuman" }).getByRole("link", { name: /Periksa laporan/ });
    await expect(sudahDibaca).toHaveCount(1);
    await expect(sudahDibaca).not.toHaveAttribute("data-belum-dibaca");
    await expect(sudahDibaca.getByText("Belum dibaca", { exact: true })).toHaveCount(0);
  });
}
