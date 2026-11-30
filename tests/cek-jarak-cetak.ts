import { expect, type Locator } from "@playwright/test";

export async function cekJarakCetak(tabel: Locator, kolomAngka: string, kolomTeks?: string) {
  const angka = tabel.getByRole("columnheader", { name: kolomAngka, exact: true });
  if (kolomTeks) await expect(tabel.getByRole("columnheader", { name: kolomTeks, exact: true })).toBeVisible();
  await expect(angka).toHaveCSS("text-align", "right");
  const indeks = await angka.evaluate((el) => (el as HTMLTableCellElement).cellIndex);
  const baris = tabel.locator("tbody tr").filter({ has: tabel.page().locator("td") })
    .filter({ hasNot: tabel.page().locator("td[colspan]") }).first();
  const isi = baris.locator(":scope > :is(th, td)").nth(indeks);
  await expect(isi).toHaveCSS("text-align", "right");

  if (!kolomTeks) return;
  for (const sel of [angka, isi]) {
    const jarak = await sel.evaluate((el) => {
      const kotakTeks = (sel: Element) => {
        const range = document.createRange();
        range.selectNodeContents(sel);
        return range.getBoundingClientRect();
      };
      return kotakTeks(el.nextElementSibling!).left - kotakTeks(el).right;
    });
    expect(jarak, kolomAngka + " → " + kolomTeks).toBeGreaterThanOrEqual(24);
  }
}
