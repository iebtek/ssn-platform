import { expect, test } from "@playwright/test";
import { alamatWallet, kerjakanWallet, type Klaim } from "../supabase/functions/wallet-kirim/kirim";
import { walletTiruan } from "../scripts/finance/wallet-tiruan.mjs";

const tokenTiruan = ["uji", "wallet", "tiruan"].join("-");
const klaim: Klaim = {
  klaim: "klaim", generasi: "generasi", token: tokenTiruan,
  bayar: { metode: "tunai", akun: "contoh-kasir", kategori: "kategori2", kategori_ambigu: false, total: 155000,
    waktu: "2026-12-04T17:30:00+00:00", catatan: "Gula 10kg @15,5rb · Supplier contoh · BYR-CONTOH",
    cocokkan: false, boleh_post: true },
};

test.describe("P14c-3 · HTTP Wallet tiruan", () => {
  test.beforeEach(({}, info) => { test.skip(info.project.name !== "chromium-360", "Tes server dijalankan sekali"); });

  test("daftar akun/kategori dan satu pengeluaran berlabel diserialkan sesuai API", async () => {
    const mock = await walletTiruan();
    try {
      const daftar = await kerjakanWallet({ ...klaim, bayar: undefined }, mock.alamat, async () => true);
      expect(daftar).toEqual({ hasil: "daftar", akun: [
        { id: "contoh-kasir", nama: "Kasir" }, { id: "contoh-b", nama: "Akun B" }, { id: "contoh-c", nama: "Akun C" },
      ], kategori: [{ id: "kategori-bahan", nama: "Bahan Pasar dan Bahan" }, { id: "kategori2", nama: "Bumbu contoh" }] });
      const hasil = await kerjakanWallet(klaim, mock.alamat, async () => true);
      expect(hasil).toEqual({ hasil: "tercatat", id_wallet: "record-1" });
      expect(mock.kiriman).toEqual([[{
        accountId: "contoh-kasir", categoryId: "kategori2", amount: { value: -155000, currencyCode: "IDR" },
        recordDate: "2026-12-04T17:30:00.000Z", labelIds: ["label-tunai"],
        recordState: "cleared", note: klaim.bayar!.catatan,
      }]]);
      expect(JSON.stringify({ hasil, daftar, jejak: mock.jejak })).not.toContain(tokenTiruan);
      expect(alamatWallet("tiruan", mock.alamat)).toBe(mock.alamat);
      expect(alamatWallet("tiruan", "https://contoh.invalid")).toBeNull();
      expect(alamatWallet(undefined, mock.alamat)).toBeNull();
    } finally { await mock.tutup(); }
  });

  test("record tersimpan tetapi respons putus diakui dengan pencocokan, tanpa POST kedua", async () => {
    const mock = await walletTiruan();
    try {
      mock.skenario.push("tersimpan-putus");
      const pertama = await kerjakanWallet(klaim, mock.alamat, async () => true);
      expect(pertama).toEqual({ hasil: "ulang", cocokkan: true });
      // Rekaman lama bisa diakui meskipun labelnya sudah dihapus.
      mock.labels.splice(0);
      const hasil = await kerjakanWallet({ ...klaim, bayar: { ...klaim.bayar!, cocokkan: true } },
        mock.alamat, async () => true);
      expect(hasil).toEqual({ hasil: "tercatat", id_wallet: "record-1" });
      expect(mock.records).toHaveLength(1);
      expect(mock.kiriman).toHaveLength(1);
      expect(mock.jejak[2]).toEqual({
        metode: "GET", jalur: "records", query: [
          ["accountId", "contoh-kasir"], ["amount", "eq.-155000"], ["note", "eq." + klaim.bayar!.catatan],
          ["recordDate", "gte.2026-12-04T17:28:00.000Z"], ["recordDate", "lte.2026-12-04T17:32:00.000Z"], ["limit", "100"],
        ],
      });
      mock.records.push({ ...mock.records[0], id: "record-ambigu" });
      const cocokkan = { ...klaim, bayar: { ...klaim.bayar!, cocokkan: true } };
      expect(await kerjakanWallet(cocokkan, mock.alamat, async () => true))
        .toEqual({ hasil: "gagal", kode: "tidak_pasti", cocokkan: true });
      mock.galatPencocokan(500);
      expect(await kerjakanWallet(cocokkan, mock.alamat, async () => true))
        .toEqual({ hasil: "gagal", kode: "tidak_pasti", cocokkan: true });
      expect(mock.kiriman).toHaveLength(1);
    } finally { await mock.tutup(); }
  });

  test("429, 500, timeout, 401, kategori hilang, dan batas upaya", async () => {
    const mock = await walletTiruan();
    try {
      mock.skenario.push(429, 500, "tunggu", 401, "batas");
      const kerjakan = (bayar = klaim.bayar!, timeout?: number) =>
        kerjakanWallet({ ...klaim, bayar }, mock.alamat, async () => true, fetch, timeout);
      expect(await kerjakan()).toEqual({ hasil: "ulang", tunggu: 120 });
      expect(await kerjakan()).toEqual({ hasil: "ulang", cocokkan: true });
      expect(await kerjakan({ ...klaim.bayar!, cocokkan: true }, 100)).toEqual({ hasil: "ulang", cocokkan: true });
      expect(mock.jejak.filter((p) => p.jalur === "records").slice(1, 4).map((p) => p.metode)).toEqual(["POST", "GET", "POST"]);
      expect(await kerjakan({ ...klaim.bayar!, cocokkan: true })).toEqual({ hasil: "terputus" });
      expect(await kerjakan({ ...klaim.bayar!, kategori: null })).toEqual({ hasil: "gagal", kode: "kategori_hilang" });
      expect(await kerjakan({ ...klaim.bayar!, cocokkan: true, boleh_post: false })).toEqual({ hasil: "gagal" });
      expect(await kerjakan()).toEqual({ hasil: "tercatat", id_wallet: "record-1", tunggu: 60 });
      expect(mock.records).toHaveLength(1);
      expect(mock.kiriman).toHaveLength(5);
    } finally { await mock.tutup(); }
  });

  test("BUG-8 · pencocokan lama utuh dan kirim ulang memakai catatan baru", async () => {
    const mock = await walletTiruan();
    try {
      const catatan_lama = "Gula 10kg @15,5rb · Supplier contoh · FP-20261204-001 · BYR-CONTOH · https://contoh.invalid";
      const bayar = { ...klaim.bayar!, catatan_lama };
      const kerjakan = () => kerjakanWallet({ ...klaim, bayar }, mock.alamat, async () => true);
      const lama = { id: "lama", accountId: bayar.akun, amount: { value: -bayar.total, currencyCode: "IDR" },
        recordDate: bayar.waktu, note: catatan_lama };
      mock.records.push(lama);
      expect(await kerjakan()).toEqual({ hasil: "tercatat", id_wallet: "lama" });
      expect(mock.kiriman).toHaveLength(0);
      expect(mock.jejak.map((r) => r.query.find(([key]) => key === "note")?.[1]))
        .toEqual(["eq." + catatan_lama, "eq." + bayar.catatan]);

      mock.records.pop();
      mock.skenario.push("tersimpan-putus");
      expect(await kerjakan()).toEqual({ hasil: "ulang", cocokkan: true });
      expect(mock.kiriman[0][0].note).toBe(bayar.catatan);
      expect(await kerjakan()).toEqual({ hasil: "tercatat", id_wallet: "record-1" });
      mock.records.push(lama);
      expect(await kerjakan()).toEqual({ hasil: "gagal", kode: "tidak_pasti", cocokkan: true });
      expect(mock.kiriman).toHaveLength(1);
    } finally { await mock.tutup(); }
  });
});

test("P14c-3 · respons Edge hanya berisi hasil ringkas dan akses pemicu diverifikasi", async ({}, info) => {
  test.skip(info.project.name !== "chromium-360", "Tes server dijalankan sekali");
  const mock = await walletTiruan();
  let web!: (req: Request) => Promise<Response>;
  const jaringan = globalThis.fetch;
  const globalDeno = globalThis as typeof globalThis & { Deno?: unknown };
  const pemicu = ["pemicu", "uji"].join("-");
  const env = new Map([
    ["WALLET_MODE", "tiruan"], ["WALLET_TIRUAN_URL", mock.alamat], ["WALLET_CRON_SECRET", pemicu],
    ["SUPABASE_URL", "http://db-uji.invalid"], ["SUPABASE_SERVICE_ROLE_KEY", ["server", "uji"].join("-")],
  ]);
  let klaimBaca = 0;
  let selesai: unknown;
  globalDeno.Deno = { env: { get: (nama: string) => env.get(nama) }, serve: (handler: typeof web) => { web = handler; } };
  globalThis.fetch = async (input, init) => {
    if (String(input).startsWith(mock.alamat + "/")) return jaringan(input, init);
    const url = new URL(String(input));
    expect(url.hostname).toBe("db-uji.invalid");
    switch (url.pathname) {
      case "/rest/v1/rpc/fin_wallet_ambil":
        expect(JSON.parse(String(init?.body))).toEqual({ data: { versi_catatan: 2 } });
        return Response.json(klaimBaca++ === 0 ? klaim : null);
      case "/rest/v1/rpc/hrd_m2_wallet_ambil":
        return Response.json(null);
      case "/rest/v1/rpc/fin_wallet_kuota":
        return Response.json(true);
      case "/rest/v1/rpc/fin_wallet_selesai":
        selesai = JSON.parse(String(init?.body));
        return new Response(null, { status: 204 });
      default:
        throw new Error("RPC tiruan tidak dikenal");
    }
  };
  try {
    await import("../supabase/functions/wallet-kirim/index");
    const req = (headers?: HeadersInit) => new Request(mock.alamat, { method: "POST", headers });
    expect((await web(req())).status).toBe(401);
    expect(klaimBaca).toBe(0);
    const hasil = await web(req({ "x-wallet-cron": pemicu }));
    expect(hasil.status).toBe(200);
    expect(await hasil.json()).toEqual({ selesai: 1 });
    expect(selesai).toEqual({ data: { klaim: klaim.klaim, generasi: klaim.generasi, hasil: "tercatat", id_wallet: "record-1" } });
    expect(mock.records).toHaveLength(1);
  } finally {
    globalThis.fetch = jaringan;
    delete globalDeno.Deno;
    await mock.tutup();
  }
});
