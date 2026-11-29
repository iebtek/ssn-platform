import type { Page } from "@playwright/test";

export async function pembeliContohUntukTes(page: Page) {
  const nama = ["Outlet Contoh 1", "Outlet Contoh 2", "Outlet Contoh 3", "Pembeli Umum Contoh"];
  await page.route("**/rest/v1/ck_pembeli?**", (route) => route.fulfill({
    json: nama.map((nama, urutan) => ({
      id: "pembeli-" + urutan, nama, telepon: "fiktif", status: "aktif",
    })),
  }));
}
