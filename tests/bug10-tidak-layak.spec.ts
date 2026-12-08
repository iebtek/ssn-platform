import { expect, test, type Locator, type Page } from "@playwright/test";
import { fixtureProduksi, hariProduksi } from "./fixture-produksi-db";
import { pngUji } from "./foto-uji";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("inventory")) });

async function ketik(input: Locator, nilai: string) {
  await input.press("ControlOrMeta+a");
  await input.pressSequentially(nilai);
}

async function pilihFoto(page: Page) {
  await page.getByLabel("Foto QC", { exact: true })
    .setInputFiles({ name: "qc-uji.png", mimeType: "image/png", buffer: pngUji });
}

for (const urutan of ["angka lalu foto", "foto lalu angka", "ketik cepat saat foto diproses", "isian lama dengan fill"] as const) {
  test("BUG-10 · " + urutan, async ({ page }) => {
    const uji = await fixtureProduksi(100, "Saus BUG10", 10);
    const log = await uji.rpc<{ id: string }>("ck_simpan_log_masak", {
      produk_id: uji.produkId, tanggal: hariProduksi, batch: 1, hasil_real: 100,
    });
    if (urutan === "ketik cepat saat foto diproses") {
      await page.addInitScript(() => {
        const decode = HTMLImageElement.prototype.decode;
        HTMLImageElement.prototype.decode = async function () {
          const siap = decode.call(this);
          if (!this.src.startsWith("blob:")) return siap;
          // Tahan hasil decode, biarkan jalur kompresi dan unggah aplikasi berjalan seperti biasa.
          await Promise.all([siap, new Promise<void>((resolve) =>
            window.addEventListener("bug10-lanjutkan-foto", () => resolve(), { once: true }),
          )]);
        };
      });
    }
    await page.goto("/central-kitchen/log-produksi/?id=" + log.id);
    const layak = page.getByRole("textbox", { name: "Layak jual " + uji.namaPacking, exact: true });
    const tidak = page.getByRole("textbox", { name: "Tidak layak " + uji.namaPacking, exact: true });
    const catatan = page.getByRole("textbox", { name: "Catatan", exact: true });
    const foto = page.getByRole("img", { name: "Foto QC 1", exact: true });
    const simpan = page.getByRole("button", { name: "Simpan packing", exact: true });
    await expect(tidak).toBeEditable();

    if (urutan === "foto lalu angka") {
      await pilihFoto(page);
      await expect(foto).toBeVisible();
    }
    if (urutan === "ketik cepat saat foto diproses") {
      await pilihFoto(page);
      await expect(page.getByRole("button", { name: "Memproses foto…" })).toBeDisabled();
      await expect(simpan).toBeDisabled();
    }

    await test.step("Isi 3 Layak jual dan 1 Tidak layak, lalu pindah fokus", async () => {
      if (urutan === "isian lama dengan fill") {
        await layak.fill("3");
        await tidak.fill("1");
      } else {
        await ketik(layak, "3");
        await ketik(tidak, urutan === "ketik cepat saat foto diproses" ? "12" : "1");
        if (urutan === "ketik cepat saat foto diproses") await tidak.press("Backspace");
      }
      await catatan.click();
      await catatan.fill("Satu kemasan sobek");
      await expect(layak).toHaveValue("3");
      await expect(tidak).toHaveValue("1");
    });

    if (urutan === "angka lalu foto" || urutan === "isian lama dengan fill") await pilihFoto(page);
    if (urutan === "ketik cepat saat foto diproses") {
      await page.evaluate(() => window.dispatchEvent(new Event("bug10-lanjutkan-foto")));
    }
    await expect(foto).toBeVisible();

    await test.step("Periksa form dan payload sebelum membaca hasil simpan", async () => {
      await expect(layak).toHaveValue("3");
      await expect(tidak).toHaveValue("1");
      await expect(page.getByText("Tidak layak (1 kemasan)", { exact: true })).toBeVisible();
      await simpan.click();
      const dialog = page.getByRole("alertdialog", { name: "Simpan packing?" });
      await expect(dialog.getByRole("status").filter({ hasText: "Memeriksa patokan opname…" })).toBeHidden();
      const [respons] = await Promise.all([
        page.waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).pathname === "/rest/v1/rpc/ck_simpan_packing"),
        dialog.getByRole("button", { name: "Ya, Simpan", exact: true }).click(),
      ]);
      expect(respons.request().postDataJSON()).toMatchObject({ data: {
        log_id: log.id, baris: [{ varian_id: uji.varian, layak_jual: 3, tidak_layak: 1 }],
        catatan_qc: "Satu kemasan sobek", foto: [expect.any(String)],
      } });
      expect(respons.ok(), "RPC Simpan packing berhasil").toBe(true);
      await expect(page.getByRole("status").filter({ hasText: /Packing ke-1 tersimpan.*Tidak layak/ })).toBeVisible();
    });

    const [tersimpan] = await uji.rpc<{ packing: { baris: object[]; stok_terbuang_id: string | null }[] }[]>(
      "ck_log_produksi", { id: log.id },
    );
    expect(tersimpan.packing).toMatchObject([{
      baris: [{ varian_id: uji.varian, layak_jual: 3, tidak_layak: 1, jumlah: 4 }],
      stok_terbuang_id: expect.any(String),
    }]);
    expect(await uji.saldo(uji.varian)).toBe(3);
  });
}
