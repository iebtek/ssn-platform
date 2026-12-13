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
    if (path.endsWith("/hrd_p57_ulang_gaji")) return Response.json(null);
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
  expect(dilalui).toEqual(["/auth/v1/user", "/rest/v1/rpc/hrd_p57_ulang_gaji", "/rest/v1/rpc/hrd_p57_tanda_gaji", "/functions/v1/periode-gaji",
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

test("P57 gaji pulih sebelum hitung ulang ketika respons simpan terputus", async () => {
  const url = "http://p57.test";
  const data = {
    id: "transaksi-uji", aksi: "bayar_gaji", bulan: "2025-02-01", jenis: "tf1", karyawan_id: "karyawan-uji",
    tanggal: "2025-03-05", biaya_admin: 2500, nominal_tampil: 55000, bukti: "bukti-uji.pdf",
  };
  let resmi: typeof data | undefined;
  let jumlahHitung = 0;
  let jumlahSimpan = 0;
  const panggil: typeof fetch = async (sumber, pilihan) => {
    const path = new URL(String(sumber)).pathname;
    if (path.endsWith("/user")) return Response.json({ id: "aktor-uji" });
    if (path.endsWith("/hrd_p57_tanda_gaji")) return Response.json("versi-uji");
    if (path.endsWith("/periode-gaji")) {
      jumlahHitung++;
      return Response.json({ orang: [{ id: data.karyawan_id, nominal: { tf1: 55000 } }] });
    }
    const kirim = JSON.parse(String(pilihan?.body)).data;
    if (path.endsWith("/hrd_p57_ulang_gaji")) {
      if (!resmi) return Response.json(null);
      if (kirim.biaya_admin === resmi.biaya_admin) return Response.json(resmi.id);
      return Response.json({
        code: "P0001", hint: "P57_SUDAH_TERSIMPAN", message: "Buka Ganti bukti.",
        details: JSON.stringify({ tanggal: resmi.tanggal, biaya_admin: resmi.biaya_admin }),
      }, { status: 400 });
    }
    jumlahSimpan++;
    resmi = kirim;
    throw new TypeError("Respons penyimpanan putus");
  };
  const kirim = (biaya_admin: number) => bayarGaji(new Request(url, {
    method: "POST", headers: { authorization: "Bearer sesi-uji" },
    body: JSON.stringify({ ...data, biaya_admin }),
  }), url, "anon-uji", "server-uji", panggil);
  expect((await kirim(2500)).status).toBe(502);
  expect(await (await kirim(2500)).json()).toBe(data.id);
  const beda = await kirim(3000);
  expect(beda.status).toBe(409);
  expect(await beda.json()).toEqual({ pesan: "Buka Ganti bukti.", tersimpan: { tanggal: data.tanggal, biaya_admin: 2500 } });
  expect({ jumlahHitung, jumlahSimpan }).toEqual({ jumlahHitung: 1, jumlahSimpan: 1 });
});

for (const rekap of ["hilang", "riwayat", "gagal", "putus"] as const) {
  for (const identik of [true, false]) {
    test(`P57 gaji cek ulang setelah rekap ${rekap} dan kiriman ${identik ? "identik" : "berbeda"}`, async () => {
      const url = "http://p57.test";
      const data = {
        id: "transaksi-uji", aksi: "bayar_gaji", bulan: "2025-02-01", jenis: "tf1", karyawan_id: "karyawan-uji",
        tanggal: "2025-03-05", biaya_admin: 2500, nominal_tampil: 55000, bukti: "bukti-uji.pdf",
      };
      let resmi: typeof data | undefined;
      let jumlahCek = 0;
      let jumlahSimpan = 0;
      const siapSimpan = Promise.withResolvers<void>();
      const izinkanSimpan = Promise.withResolvers<void>();
      const rekapAwal = { orang: [{ id: data.karyawan_id, nominal: { tf1: data.nominal_tampil } }] };

      const jalankan = (isian: typeof data, percobaanUlang = false) => bayarGaji(new Request(url, {
        method: "POST", headers: { authorization: "Bearer sesi-uji" }, body: JSON.stringify(isian),
      }), url, "anon-uji", "server-uji", async (sumber, pilihan) => {
        const path = new URL(String(sumber)).pathname;
        if (path.endsWith("/user")) return Response.json({ id: "aktor-uji" });
        if (path.endsWith("/hrd_p57_ulang_gaji")) {
          jumlahCek++;
          if (!resmi) return Response.json(null);
          const { data: kirim } = JSON.parse(String(pilihan?.body));
          if (kirim.biaya_admin === resmi.biaya_admin) return Response.json(resmi.id);
          return Response.json({
            code: "P0001", hint: "P57_SUDAH_TERSIMPAN", message: "Buka Ganti bukti.",
            details: JSON.stringify({ tanggal: resmi.tanggal, biaya_admin: resmi.biaya_admin }),
          }, { status: 400 });
        }
        if (path.endsWith("/hrd_p57_tanda_gaji")) return Response.json("versi-uji");
        if (path.endsWith("/periode-gaji")) {
          if (!percobaanUlang) return Response.json(rekapAwal);
          expect(resmi).toBeUndefined();
          izinkanSimpan.resolve();
          expect((await pertama).status).toBe(200);

          if (rekap === "putus") throw new TypeError("Respons rekap putus");
          if (rekap === "gagal") return new Response(null, { status: 503 });
          if (rekap === "hilang") return Response.json({ orang: [] });
          return Response.json({ orang: [{ ...rekapAwal.orang[0], riwayatTransfer: true }] });
        }
        expect(path).toBe("/rest/v1/rpc/hrd_p57_bayar_gaji");
        jumlahSimpan++;
        siapSimpan.resolve();
        await izinkanSimpan.promise;
        resmi = JSON.parse(String(pilihan?.body)).data;
        return Response.json(data.id);
      });

      const pertama = jalankan(data);
      await siapSimpan.promise;
      const ulang = await jalankan({ ...data, biaya_admin: identik ? data.biaya_admin : 3000 }, true);
      expect(ulang.status).toBe(identik ? 200 : 409);
      expect(await ulang.json()).toEqual(identik ? data.id : {
        pesan: "Buka Ganti bukti.", tersimpan: { tanggal: data.tanggal, biaya_admin: data.biaya_admin },
      });
      expect({ jumlahCek, jumlahSimpan }).toEqual({ jumlahCek: 3, jumlahSimpan: 1 });
    });
  }
}
