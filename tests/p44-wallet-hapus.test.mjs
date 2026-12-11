import assert from "node:assert/strict";
import { test } from "node:test";
import { walletTiruan } from "../scripts/finance/wallet-tiruan.mjs";
import { kerjakanWallet } from "../supabase/functions/wallet-kirim/kirim.ts";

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
