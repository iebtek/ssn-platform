import { expect, test } from "@playwright/test";
import type { FotoAbsen } from "../apps/web/app/head-office/periksa-foto/data";
import { storagePeran } from "./local-auth.mjs";

test("P88 Owner memilih foto terbuka, bisa Batal, dan satu klik ganda menyimpan sekali", async ({ browser }, info) => {
  const konteks = await browser.newContext({ ...info.project.use, storageState: await storagePeran("owner") });
  try {
    const page = await konteks.newPage();
    const tanggal = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" });
    const row = (subjek: string, nama: string, terkunci: boolean): FotoAbsen => ({
      sumber: "crew", subjek, tanggal, nama, terkunci, status: "belum",
      outlet_id: "01", outlet: "Outlet Contoh", bukti: [], masuk: null, pulang: null, atribut: [],
      alasan: null, revisi: null,
    });
    const data = [row("P88-A", "Baris Terbuka A", false), row("P88-B", "Baris Terbuka B", false),
      row("P88-K", "Baris Terkunci", true)];
    let kiriman = 0;
    let subjek: string[] = [];
    await page.route("**/rest/v1/rpc/hrd_p48_foto", (route) => route.fulfill({
      json: kiriman ? data.filter((item) => item.terkunci) : data,
    }));
    await page.route("**/rest/v1/rpc/hrd_p48_putus_foto", async (route) => {
      kiriman += 1;
      subjek = route.request().postDataJSON().p_items.map((item: { subjek: string }) => item.subjek);
      await route.fulfill({ json: 2 });
    });

    await page.goto("/head-office/periksa-foto/");
    const tabel = page.getByRole("table", { name: "Periksa foto" });
    const terkunci = tabel.getByRole("row", { name: /Baris Terkunci/ });
    await expect(terkunci).toBeVisible();
    await expect(terkunci.getByRole("button", { name: /^(OK|Tolak) / })).toHaveCount(0);

    for (const nama of ["Baris Terbuka A", "Baris Terbuka B"]) {
      await tabel.getByRole("checkbox", { name: new RegExp("Pilih " + nama) }).check();
    }
    await page.getByRole("button", { name: "Tolak terpilih" }).click();
    const dialog = page.getByRole("dialog", { name: /Tolak 2 absen terpilih/ });
    await expect(dialog.getByRole("button", { name: "Tolak absen" })).toBeDisabled();
    await dialog.getByRole("button", { name: "Batal", exact: true }).click();
    await expect(dialog).toHaveCount(0);
    expect(kiriman).toBe(0);
    await page.getByRole("button", { name: "OK terpilih" }).evaluate((tombol: HTMLButtonElement) => {
      tombol.click();
      tombol.click();
    });
    await expect(page.getByText("2 pemeriksaan foto tersimpan.")).toBeVisible();
    expect(kiriman).toBe(1);
    expect(subjek).toEqual(["P88-A", "P88-B"]);
    await expect(terkunci).toBeVisible();
  } finally {
    await konteks.close();
  }
});
