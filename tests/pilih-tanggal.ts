import { expect, type Page } from "@playwright/test";

const namaBulan = new Intl.DateTimeFormat("id-ID", { month: "long", timeZone: "UTC" });

export async function pilihTanggal(page: Page, iso: string, label = "Tanggal") {
  const [tahun, bulan, hari] = iso.split("-").map(Number);
  const tujuan = tahun * 12 + bulan - 1;
  await page.getByLabel(label, { exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Pilih tanggal", exact: true });
  const kalender = dialog.getByRole("region");
  const [nama, tahunTampil] = (await kalender.getAttribute("aria-label"))!.split(" ");
  const bulanTampil = Array.from({ length: 12 }, (_, i) => namaBulan.format(new Date(Date.UTC(2026, i, 1)))).indexOf(nama);
  const selisih = tujuan - (Number(tahunTampil) * 12 + bulanTampil);
  const panah = dialog.getByRole("button", { name: selisih < 0 ? "Bulan sebelumnya" : "Bulan berikutnya" });
  for (let i = 0; i < Math.abs(selisih); i++) await panah.click();
  await dialog.getByRole("button", {
    name: hari + " " + namaBulan.format(new Date(iso + "T00:00:00Z")) + " " + tahun,
    exact: true,
  }).click();
  await expect(dialog).toBeHidden();
}
