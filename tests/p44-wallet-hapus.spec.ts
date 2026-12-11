import assert from "node:assert/strict";
import { test } from "@playwright/test";
import { walletTiruan } from "../scripts/finance/wallet-tiruan.mjs";
import { kerjakanWallet } from "../supabase/functions/wallet-kirim/kirim";

test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "chromium-360", "Tes HTTP Wallet cukup satu profil.");
});

test("P44 menghapus hanya ID yang diklaim setelah cek referensi", async () => {
  const wallet = await walletTiruan();
  try {
    wallet.records.push({ id: "uji-hapus" }, { id: "uji-pertahankan" });
    const tugas = { klaim: "uji", generasi: "uji", token: ["wallet", "uji"].join("-"), hapus_id: "uji-hapus" };
    const kuota = async () => true;
    assert.deepEqual(await kerjakanWallet(tugas, wallet.alamat, kuota), { hasil: "dihapus" });
    assert.deepEqual(wallet.jejak.map(({ metode, jalur }) => [metode, jalur]),
      [["GET", "records/references"], ["DELETE", "records"]]);
    assert.deepEqual(wallet.hapusan, [["uji-hapus"]]);
    assert.deepEqual(wallet.records, [{ id: "uji-pertahankan" }]);
    assert.deepEqual(await kerjakanWallet(tugas, wallet.alamat, kuota), { hasil: "gagal", kode: "hapus_tidak_pasti" });
    assert.deepEqual(wallet.hapusan, [["uji-hapus"]]);
  } finally { await wallet.tutup(); }
});

test("P44 menahan penghapusan saat referensi aktif atau kuota habis", async () => {
  const wallet = await walletTiruan();
  try {
    wallet.records.push({ id: "uji-dirujuk" });
    wallet.rujukan.set("uji-dirujuk", { standingOrders: { total: 1, hasMore: false } });
    const tugas = { klaim: "uji", generasi: "uji", token: ["wallet", "uji"].join("-"), hapus_id: "uji-dirujuk" };
    assert.deepEqual(await kerjakanWallet(tugas, wallet.alamat, async () => true), { hasil: "gagal", kode: "masih_dirujuk" });
    assert.deepEqual(await kerjakanWallet(tugas, wallet.alamat, async () => false), { hasil: "ulang" });
    assert.equal(wallet.hapusan.length, 0);
    assert.equal(wallet.records.length, 1);
  } finally { await wallet.tutup(); }
});

test("P44 mencocokkan nomor tepat setelah respons POST putus, termasuk admin", async () => {
  const wallet = await walletTiruan();
  try {
    const bayar = {
      akun: "contoh-b", metode: "transfer" as const, kategori: "kategori-bahan", kategori_ambigu: false,
      total: 2500, waktu: "2026-12-11T00:00:00Z", catatan: "Biaya admin · BYR-UJI-1",
      penanda: "Biaya admin · BYR-UJI-1", admin: true, cocokkan: false, boleh_post: true,
    };
    const tugas = { klaim: "uji", generasi: "uji", token: ["wallet", "uji"].join("-"), bayar };
    wallet.records.push({ id: "serupa", accountId: "contoh-b", note: "Biaya admin · BYR-UJI-10" });
    wallet.skenario.push("tersimpan-putus");
    assert.deepEqual(await kerjakanWallet(tugas, wallet.alamat, async () => true), { hasil: "ulang", cocokkan: true });
    const ulang = { ...tugas, bayar: { ...bayar, cocokkan: true, boleh_post: false } };
    const pulih = await kerjakanWallet(ulang, wallet.alamat, async () => true);
    assert.equal(pulih.hasil, "tercatat");
    assert.equal(wallet.kiriman.length, 1);
    assert.equal(wallet.kiriman[0][0].amount.value, -2500);
    assert.deepEqual(wallet.kiriman[0][0].labelIds, ["label-transfer"]);
    assert.deepEqual(await kerjakanWallet({ ...ulang, bayar: { ...ulang.bayar, hapus: true } },
      wallet.alamat, async () => true), { hasil: "dihapus", cocokkan: true });
    assert.deepEqual(wallet.records.map(({ id }) => id), ["serupa"]);
    assert.equal(wallet.kiriman.length, 1);
  } finally { await wallet.tutup(); }
});
