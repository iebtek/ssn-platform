import { mkdir } from "node:fs/promises";
import { expect, test } from "@playwright/test";

test("wajah, mata dan huruf putih dengan latar luar transparan", async ({ page }, info) => {
  await page.goto("/");
  const iconUrl = await page.locator('link[rel="icon"]').getAttribute("href");
  expect(iconUrl).toBe("/brand/maskot.png");

  const samples = [
    { path: "/brand/logo.png", white: [[119, 185], [100, 214], [496, 219], [710, 248]] },
    { path: iconUrl!, white: [[81, 91], [74, 107]] },
  ];
  for (const sample of samples) {
    const pixels = await page.evaluate(async ({ path, white }) => {
      const image = new Image();
      image.src = path;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(image, 0, 0);
      return {
        outside: ctx.getImageData(0, 0, 1, 1).data[3],
        inside: white.map(([x, y]) => Array.from(ctx.getImageData(x, y, 1, 1).data)),
      };
    }, sample);
    expect(pixels.outside).toBe(0);
    for (const rgba of pixels.inside) expect(rgba).toEqual([255, 255, 255, 255]);
  }
  if (!process.env.P0D_SCREENSHOTS || info.project.name !== "chromium-360") return;
  const folder = "docs/modul/produksi-ck/qa-screenshot/p0d";
  await mkdir(folder, { recursive: true });
  const imageUrl = new URL(iconUrl!, page.url()).href;
  const backgrounds = await page.locator("html").evaluate((root) =>
    ["terang", "gelap"].map((theme) => {
      root.classList.toggle("dark", theme === "gelap");
      return { theme, color: getComputedStyle(root).getPropertyValue("--sidebar").trim() };
    }),
  );
  // Kanvas QA terpisah dari menu HP. Gambar diambil dari ikon aplikasi yang dilayani build.
  for (const { theme, color } of backgrounds) {
    await page.setContent(`<meta name="viewport" content="width=device-width, initial-scale=1">
      <style>body{margin:0}figure{margin:0;display:grid;place-items:center;height:256px;background:${color}}</style>
      <figure><img src="${imageUrl}" width="192" height="192" alt="Maskot Seblak Ngambek"></figure>`);
    await page.locator("img").evaluate((image) => (image as HTMLImageElement).decode());
    await page.locator("figure").screenshot({ path: folder + "/" + theme + "-360-maskot-terpisah.png" });
  }
});
