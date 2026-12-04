import { randomUUID } from "node:crypto";
import { expect, type Page } from "@playwright/test";

const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aEksAAAAASUVORK5CYII=", "base64");

export async function lampirkanNotaUji(page: Page, berkas?: string) {
  const hasil = page.waitForResponse((r) => r.request().method() === "POST" &&
    new URL(r.url()).pathname.startsWith("/storage/v1/object/ck-nota/"));
  await page.getByLabel("Pilih foto nota", { exact: true }).setInputFiles(berkas ?? { name: "nota-uji.png", mimeType: "image/png", buffer: png });
  expect((await hasil).ok()).toBe(true);
  await expect(page.getByRole("button", { name: "Perbesar foto nota 1", exact: true })).toBeEnabled();
}

export async function dataFotoNotaUji(token: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url || !/^http:\/\/127\.0\.0\.1:(54321|60101|60201|60301|60401|60501)$/.test(url))
    throw new Error("Foto nota uji hanya boleh di Supabase lokal.");
  const klaim = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString()) as { sub: string };
  const path = klaim.sub + "/" + randomUUID() + ".png";
  const respons = await fetch(url + "/storage/v1/object/ck-nota/" + path, {
    method: "POST",
    headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, Authorization: "Bearer " + token, "content-type": "image/png" },
    body: new Uint8Array(png),
  });
  if (!respons.ok) throw new Error("Unggah foto nota uji gagal (" + respons.status + ").");
  return { foto_nota: [path] };
}
