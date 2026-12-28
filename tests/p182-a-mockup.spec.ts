import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test } from "@playwright/test";

test("mockup HRD menampilkan urutan draf dan kontrol yang sesuai aplikasi", async ({ page }) => {
  const galat: string[] = [];
  page.on("pageerror", (error) => galat.push(error.message));
  const file = resolve("docs/modul/hrd/referensi-mockup/mockup-hrd-v4-m4.html");
  await page.goto(pathToFileURL(file).href);
  for (const bingkai of ["desk", "hp"]) {
    const rekap = page.locator("#rekapabsen ." + bingkai);
    await expect(rekap.getByRole("heading", { name: "Rekap absen", exact: true })).toBeVisible();
    await expect(rekap.getByText("Unduh", { exact: true })).toHaveCount(0);
    await expect(rekap.getByText("Jabatan", { exact: true })).toHaveCount(0);
    const foto = page.locator("#foto ." + bingkai);
    await expect(foto.getByRole("columnheader")).toHaveText([
      "Nama", "Tanggal", "Masuk", "Pulang", "Total jam", "Penanda", "Catatan", "Status", "Aksi",
    ]);
    await expect(page.locator("#foto-besar ." + bingkai)).not.toContainText("Atribut tidak dipakai");

    const jadwal = page.locator("#jadwal ." + bingkai);
    const kepala = jadwal.locator("[data-jd]");
    const analisa = jadwal.locator("[data-kd]");
    await expect(kepala).toHaveText(["29 Des", "30 Des", "31 Des", "1 Jan", "2 Jan", "3 Jan", "4 Jan"]);
    await expect(analisa).toHaveText(["29 Des 2026", "30 Des 2026", "31 Des 2026", "1 Jan 2027",
      "2 Jan 2027", "3 Jan 2027", "4 Jan 2027"]);
    const pola = jadwal.locator("table.jd2 tbody tr").first();
    await expect(pola.getByRole("button").first()).toHaveAttribute("data-h", "1");
    await pola.getByRole("button", { name: "Masuk" }).first().dispatchEvent("click");
    await jadwal.getByLabel("Berlaku mulai").fill("2026-12-28");
    await expect(kepala).toHaveText(["28 Des", "29 Des", "30 Des", "31 Des", "1 Jan", "2 Jan", "3 Jan"]);
    await expect(pola.locator("[data-h='0']")).toHaveText("Masuk");
    await expect(pola.locator("[data-h='1']")).toHaveText("Libur");
    const ck = page.locator("#jadwal-ck ." + bingkai);
    await expect(ck.locator("[data-jd]")).toHaveText(["29 Des", "30 Des", "31 Des", "1 Jan", "2 Jan", "3 Jan", "4 Jan"]);
  }
  expect(galat).toEqual([]);
});
