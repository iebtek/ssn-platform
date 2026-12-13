import { expect, test } from "@playwright/test";
import { bayarGaji } from "../supabase/functions/wallet-kirim/pembayaran";

test("P58 meneruskan isi P54 bersama transaksi TF 2 dan mempertahankan percobaan ulang P57", async ({}, info) => {
  test.skip(info.project.name !== "chromium-360", "Regresi HTTP cukup satu profil.");
  const url = "http://p58.test";
  const orang = { id: "P58-UJI", outlet_id: "00", nominal: { tf1: 40000, tf2: 20000 }, hasil: { komponen: { tf2: 20000 } } };
  const panggilan: string[] = [];
  let sudah = false;
  const panggil: typeof fetch = async (a, opsi) => {
    const path = new URL(String(a)).pathname;
    panggilan.push(path);
    if (path.endsWith("/user")) return Response.json({ id: "aktor-uji" });
    if (path.endsWith("/hrd_p57_ulang_gaji")) return Response.json(sudah ? "bayar-uji" : null);
    if (path.endsWith("/hrd_p57_tanda_gaji")) return Response.json("tanda-uji");
    if (path.endsWith("/periode-gaji")) return Response.json({ orang: [orang] });
    expect(path).toBe("/rest/v1/rpc/hrd_p58_bayar_tf2");
    const isi = JSON.parse(String(opsi?.body));
    expect(isi.p_isi).toEqual(orang);
    expect(isi.data).toMatchObject({ aktor: "aktor-uji", nominal: 20000, tanda: "tanda-uji", biaya_admin: 2500 });
    sudah = true;
    return Response.json("bayar-uji");
  };
  for (let percobaan = 0; percobaan < 2; percobaan++) {
    const req = new Request(url, { method: "POST", headers: { authorization: "Bearer sesi-uji" },
      body: JSON.stringify({ id: "bayar-uji", aksi: "bayar_gaji", bulan: "2026-11-01", jenis: "tf2",
        karyawan_id: orang.id, nominal_tampil: 20000, biaya_admin: 2500 }) });
    expect(await (await bayarGaji(req, url, "anon-uji", "server-uji", panggil)).json()).toBe("bayar-uji");
  }
  expect(panggilan.filter((a) => a.includes("p58_bayar"))).toHaveLength(1);
  expect(panggilan.filter((a) => a.includes("p57_ulang"))).toHaveLength(2);
});
