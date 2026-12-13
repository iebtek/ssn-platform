import { expect, test } from "@playwright/test";
import type { FotoAbsen } from "../apps/web/app/head-office/periksa-foto/data";
import { storagePeran } from "./local-auth.mjs";

test("P88 label status foto berbagi ikon dan warna antara filter dan tabel", async ({ browser }, info) => {
  const konteks = await browser.newContext({ ...info.project.use, storageState: await storagePeran("manager") });
  try {
    const page = await konteks.newPage();
    const tanggal = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" });
    const status = [
      ["belum", "Menunggu HRD", "bg-warning"], ["ok", "Selesai · OK", "bg-success"],
      ["ditolak", "Ditolak", "bg-destructive/10"],
    ] as const;
    const data: FotoAbsen[] = status.map(([nilai], i) => ({
      sumber: "crew", subjek: "P88-" + i, tanggal, nama: "Crew Contoh " + i, terkunci: false,
      status: nilai, outlet_id: "01", outlet: "Outlet Contoh", bukti: [], masuk: null, pulang: null,
      atribut: [], alasan: null, revisi: null,
    }));
    await page.route("**/rest/v1/rpc/hrd_p48_foto", (route) => route.fulfill({ json: data }));
    await page.goto("/head-office/periksa-foto/");
    const tabel = page.getByRole("table", { name: "Periksa foto" });
    const filter = page.getByRole("button", { name: /^Filter Status/ });
    await filter.click();
    await page.getByText("Hapus filter", { exact: true }).click();
    if (await page.getByRole("option", { name: "Selesai · OK" }).count() === 0) await filter.click();
    for (const [, label, warna] of status) {
      const opsi = page.getByRole("option", { name: label }).getByText(label, { exact: true });
      const baris = tabel.getByText(label, { exact: true });
      const kelas = await baris.getAttribute("class");
      expect(kelas?.split(" ")).toContain(warna);
      await expect(opsi).toHaveClass(kelas!);
      expect(await opsi.locator("svg").getAttribute("class")).toBe(await baris.locator("svg").getAttribute("class"));
    }
  } finally {
    await konteks.close();
  }
});
