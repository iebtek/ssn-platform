import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { aksesProduksi, fixtureProduksi, hariProduksi } from "./fixture-produksi-db";
import { pngUji } from "./foto-uji";
import { sesiUji, storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("inventory")) });

type Keadaan = "selesai" | "sekarang" | "belum" | "dilewati" | "dilalui" | "batal";
type Butir = [nama: string, keadaan: Keadaan, kini?: boolean];

const suara = {
  selesai: "selesai", sekarang: "posisi sekarang", belum: "belum",
  dilewati: "Dipacking dilewati", dilalui: "sudah dilalui", batal: "dibatalkan",
};

async function masakTidakLayakSemua(produk: string) {
  const sesi = await sesiUji("qa-p134-" + randomUUID().slice(0, 6), "owner", true);
  const foto = sesi.user.id + "/" + randomUUID() + ".jpg";
  const unggah = await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL + "/storage/v1/object/foto-qc/" + foto, {
    method: "POST",
    headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, Authorization: "Bearer " + sesi.access_token, "content-type": "image/jpeg" },
    body: new Uint8Array(pngUji),
  });
  expect(unggah.ok, "unggah foto uji " + unggah.status).toBe(true);
  const { id } = await aksesProduksi(sesi.access_token).rpc<{ id: string }>("ck_simpan_log_masak", {
    produk_id: produk, tanggal: hariProduksi, batch: 1, hasil_real: 100, tidak_layak_masak: 100,
    catatan: "Contoh semua tidak layak", foto: [foto],
  });
  return id;
}

async function fixtureTahap() {
  const uji = await fixtureProduksi();
  const masak = async (produk: string) => (await uji.rpc<{ id: string }>("ck_simpan_log_masak",
    { produk_id: produk, tanggal: hariProduksi, batch: 1, hasil_real: 100 })).id;
  const packing = (id: string) => uji.rpc("ck_simpan_packing", {
    log_id: id, tanggal: hariProduksi, pic: "Tim uji", jumlah_terbuang: 0, diisi_terbuang: false, catatan_qc: "", foto: [],
    baris: [{ varian_id: uji.varian, layak_jual: 2, tidak_layak: 0 }],
  });
  const selesai = (id: string) => uji.rpc("ck_selesaikan_log", { id, catatan: "" });
  const batal = (id: string) => uji.rpc("ck_void_log", { id, alasan_void: "Contoh dibatalkan" });

  const dimasak = await masak(uji.produkId);
  const tanpaPacking = await masakTidakLayakSemua(uji.produkId);
  await selesai(tanpaPacking);
  const sub = await masak(uji.subId);
  const dipacking = await masak(uji.produkId);
  await packing(dipacking);
  const beres = await masak(uji.produkId);
  await packing(beres);
  await selesai(beres);
  const voidDimasak = await masak(uji.produkId);
  await batal(voidDimasak);
  const voidDipacking = await masak(uji.produkId);
  await packing(voidDipacking);
  await batal(voidDipacking);
  const voidSelesai = await masak(uji.produkId);
  await packing(voidSelesai);
  await selesai(voidSelesai);
  await batal(voidSelesai);
  const voidSub = await masak(uji.subId);
  await selesai(voidSub);
  await batal(voidSub);

  const pendek: Butir[] = [["Dimasak", "dilalui"], ["Void", "batal", true]];
  return [
    { nama: "dimasak", id: dimasak, butir: [["Dimasak", "sekarang", true], ["Dipacking", "belum"], ["Selesai", "belum"]] as Butir[] },
    { nama: "tanpa-packing-selesai", id: tanpaPacking,
      butir: [["Dimasak", "selesai"], ["Tanpa packing", "dilewati"], ["Selesai", "selesai", true]] as Butir[] },
    { nama: "sub-dimasak", id: sub, butir: [["Dimasak", "sekarang", true], ["Tanpa packing", "dilewati"], ["Selesai", "belum"]] as Butir[] },
    { nama: "dipacking", id: dipacking, butir: [["Dimasak", "selesai"], ["Dipacking", "sekarang", true], ["Selesai", "belum"]] as Butir[] },
    { nama: "selesai", id: beres, butir: [["Dimasak", "selesai"], ["Dipacking", "selesai"], ["Selesai", "selesai", true]] as Butir[] },
    { nama: "void-dimasak", id: voidDimasak, butir: pendek },
    { nama: "void-dipacking", id: voidDipacking, butir: pendek },
    { nama: "void-selesai", id: voidSelesai,
      butir: [["Dimasak", "dilalui"], ["Dipacking", "dilalui"], ["Selesai", "dilalui"], ["Void", "batal", true]] as Butir[] },
    { nama: "void-sub-selesai", id: voidSub,
      butir: [["Dimasak", "dilalui"], ["Tanpa packing", "dilewati"], ["Selesai", "dilalui"], ["Void", "batal", true]] as Butir[] },
  ];
}

async function cekTahap(page: Page, butir: Butir[]) {
  const daftar = page.getByRole("list", { name: "Tahap Log Produksi" });
  const langkah = daftar.getByRole("listitem");
  await expect(langkah).toHaveCount(butir.length);
  for (const [i, [nama, keadaan, kini]] of butir.entries()) {
    const nomor = keadaan === "sekarang" || keadaan === "belum" ? String(i + 1) : "";
    await expect(langkah.nth(i)).toHaveText(nomor + nama + ", " + suara[keadaan]);
    await expect(langkah.nth(i)).toHaveAttribute("data-keadaan", keadaan);
    if (kini) await expect(langkah.nth(i)).toHaveAttribute("aria-current", "step");
  }
  await expect(daftar.locator("[aria-current]")).toHaveCount(1);
  const posisi = butir.find(([, , kini]) => kini)![0];
  await expect(daftar.locator("xpath=preceding-sibling::*[1]")
    .getByText(posisi === "Tanpa packing" ? "Dipacking" : posisi, { exact: true })).toBeVisible();
  await expect(daftar.getByRole("button").or(daftar.getByRole("link"))).toHaveCount(0);
  const ukuran = await daftar.evaluate((ol) => ({
    baris: new Set([...ol.children].map((li) => Math.round(li.getBoundingClientRect().y))).size,
    kanan: ol.lastElementChild!.getBoundingClientRect().right,
    batas: ol.parentElement!.getBoundingClientRect().right,
    geser: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  }));
  expect(ukuran.baris).toBe(1);
  expect(ukuran.kanan, butir.map(([nama]) => nama).join(" > ")).toBeLessThanOrEqual(ukuran.batas + 0.5);
  expect(ukuran.geser).toBeLessThanOrEqual(0);
  const kontras = await new AxeBuilder({ page }).include("ol[aria-label='Tahap Log Produksi']").withRules(["color-contrast"]).analyze();
  expect(kontras.violations).toEqual([]);
}

test("P134 · tahap Log Produksi satu baris di semua keadaan", async ({ page, browser }, info) => {
  test.setTimeout(180_000);
  const semua = await fixtureTahap();
  for (const tema of ["light", "dark"]) {
    await page.addInitScript((t) => localStorage.setItem("ssn-theme", t), tema);
    for (const lebar of [360, 1280]) {
      await page.setViewportSize({ width: lebar, height: 800 });
      for (const { nama, id, butir } of semua) {
        await page.goto("/central-kitchen/log-produksi/?id=" + id);
        await cekTahap(page, butir);
        if (process.env.P134_GAMBAR && tema === "light" && info.project.name.startsWith("chromium")) {
          await page.screenshot({ path: "docs/modul/produksi-ck/qa-screenshot/p134/" + lebar + "-" + nama + ".png", animations: "disabled" });
        }
      }
    }
  }
  const finance = await browser.newContext({ storageState: await storagePeran("finance"), viewport: { width: 360, height: 800 } });
  const layar = await finance.newPage();
  for (const { id, butir } of semua.filter(({ nama }) => nama === "dimasak" || nama === "sub-dimasak")) {
    await layar.goto("/central-kitchen/log-produksi/?id=" + id);
    await cekTahap(layar, butir);
  }
  await finance.close();
});
