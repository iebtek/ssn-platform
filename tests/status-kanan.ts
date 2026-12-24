import { expect, type Locator } from "@playwright/test";

export async function periksaStatusKanan(tabel: Locator, status: string[] = ["Status"]) {
  await expect.poll(async () => {
    const judul = (await tabel.getByRole("columnheader").allTextContents()).map((teks) => teks.trim());
    if (judul.at(-1) === "Aksi") judul.pop();
    return judul.slice(-status.length);
  }).toEqual(status);
}

export async function geserKeUjung(tabel: Locator) {
  await tabel.evaluate((el) => {
    const wadah = el.closest<HTMLElement>("[data-slot=table-container]")!;
    wadah.scrollLeft = wadah.scrollWidth;
  });
}
