import { expect, test } from "@playwright/test";
import { walletTiruan } from "../scripts/finance/wallet-tiruan.mjs";
import { kerjakanWallet } from "../supabase/functions/wallet-kirim/kirim";
import { bayarGaji } from "../supabase/functions/wallet-kirim/pembayaran";

test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "chromium-360", "Uji HTTP cukup satu profil.");
});

test("P57 membaca nominal gaji dari P54 dengan identitas pengguna terverifikasi", async () => {
  const url = "http://p57.test";
  const dilalui: string[] = [];
  let disimpan: Record<string, unknown> | undefined;
  const panggil: typeof fetch = async (sumber, pilihan) => {
    const path = new URL(String(sumber)).pathname;
    dilalui.push(path);
    if (path.endsWith("/user")) return Response.json({ id: "aktor-uji" });
    if (path.endsWith("/hrd_p57_tanda_gaji")) return Response.json("versi-uji");
    if (path.endsWith("/periode-gaji")) return Response.json({
      orang: [{ id: "karyawan-uji", nominal: { tf1: 55000, tf2: 30000 } }],
    });
    disimpan = JSON.parse(String(pilihan?.body)).data;
    return Response.json("berhasil");
  };
  const req = new Request(url, { method: "POST", headers: { authorization: "Bearer sesi-uji" }, body: JSON.stringify({
    aksi: "bayar_gaji", bulan: "2025-02-01", jenis: "tf1", karyawan_id: "karyawan-uji",
    nominal: 1, nominal_tampil: 1, aktor: "aktor-palsu", tanda: "versi-palsu",
  }) });
  expect((await bayarGaji(req, url, "anon-uji", "server-uji", panggil)).ok).toBeTruthy();
  expect(dilalui).toEqual(["/auth/v1/user", "/rest/v1/rpc/hrd_p57_tanda_gaji", "/functions/v1/periode-gaji",
    "/rest/v1/rpc/hrd_p57_bayar_gaji"]);
  expect(disimpan).toMatchObject({ nominal: 55000, nominal_tampil: 1, aktor: "aktor-uji", tanda: "versi-uji" });
});

test("P57 Wallet tiruan mencocokkan respons putus lalu menghapus pengeluaran dan admin", async () => {
  const wallet = await walletTiruan({ kategori: [{ id: "kategori-uji-gaji", name: "Gaji Karyawan" }] });
  try {
    wallet.labels.push({ id: "label-uji-tf1", name: "Gaji TF 1" });
    const utama = { akun: "contoh-b", metode: "Gaji TF 1", kategori: "kategori-uji-gaji",
      total: 55000, waktu: "2025-02-01T08:00:00Z", catatan: "Gaji TF 1 · Karyawan Uji · TK-UJI",
      penanda: " · TK-UJI", admin: false, cocokkan: false, boleh_post: true };
    const admin = { ...utama, total: 2500, catatan: "Biaya admin · TK-UJI",
      penanda: "Biaya admin · TK-UJI", admin: true };
    const tugas = { klaim: "klaim-uji", generasi: "generasi-uji", token: "wallet-uji" };
    const jalankan = (bayar: typeof utama) => kerjakanWallet({ ...tugas, bayar }, wallet.alamat, async () => true);
    wallet.skenario.push("tersimpan-putus");
    expect(await jalankan(utama)).toMatchObject({ hasil: "ulang", cocokkan: true });
    const cocok = await jalankan({ ...utama, cocokkan: true, boleh_post: false });
    expect(cocok.hasil).toBe("tercatat");
    const biaya = await jalankan(admin);
    expect(biaya.hasil).toBe("tercatat");
    expect(wallet.kiriman.map((r) => [r[0].amount.value, r[0].categoryId, r[0].labelIds]))
      .toEqual([[-55000, "kategori-uji-gaji", ["label-uji-tf1"]], [-2500, "kategori-uji-gaji", ["label-uji-tf1"]]]);
    for (const hapus_id of [cocok.id_wallet, biaya.id_wallet]) {
      expect(hapus_id).toBeTruthy();
      const hasil = await kerjakanWallet({ ...tugas, hapus_id }, wallet.alamat, async () => true);
      expect(hasil.hasil).toBe("dihapus");
    }
    expect(wallet.records).toHaveLength(0);
  } finally {
    await wallet.tutup();
  }
});
