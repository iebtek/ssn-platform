import { alamatWallet, kerjakanWallet, type Klaim } from "./kirim.ts";

import { bayarGaji } from "./pembayaran.ts";

const respons = (status: number, isi: object) => Response.json(isi, {
  status, headers: { "cache-control": "no-store" },
});

async function periksaAkses(a: string, b: string) {
  const bytes = new TextEncoder();
  const [kiri, kanan] = await Promise.all([a, b].map((nilai) => crypto.subtle.digest("SHA-256", bytes.encode(nilai))));
  const pembanding = new Uint8Array(kanan);
  return new Uint8Array(kiri).reduce((beda, n, i) => beda | (n ^ pembanding[i]), 0) === 0;
}

Deno.serve(async (req) => {
  const diterima = req.headers.get("x-wallet-cron");
  if (!diterima && (req.method === "OPTIONS" || req.headers.has("authorization"))) {
    const url = Deno.env.get("SUPABASE_URL");
    const anon = Deno.env.get("SUPABASE_ANON_KEY");
    const server = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anon || !server) return respons(503, { pesan: "Server transfer belum siap." });
    return bayarGaji(req, url, anon, server);
  }
  const pembanding = Deno.env.get("WALLET_CRON_SECRET");
  if (req.method !== "POST") return respons(405, { pesan: "Gunakan POST." });
  if (!diterima || !pembanding || !await periksaAkses(diterima, pembanding)) {
    return respons(401, { pesan: "Akses ditolak." });
  }

  try {
    const dasar = alamatWallet(Deno.env.get("WALLET_MODE"), Deno.env.get("WALLET_TIRUAN_URL"));
    if (!dasar) return respons(503, { pesan: "Pengiriman Wallet belum diaktifkan." });
    const supabase = Deno.env.get("SUPABASE_URL");
    const server = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabase || !server) return respons(503, { pesan: "Server Wallet belum siap." });

    async function rpc<T>(nama: string, data: object): Promise<T> {
      const res = await fetch(supabase + "/rest/v1/rpc/" + nama, {
        method: "POST",
        headers: { authorization: "Bearer " + server, apikey: server!, "content-type": "application/json" },
        body: JSON.stringify({ data }),
        signal: AbortSignal.timeout(5000),
        redirect: "error",
      });
      if (!res.ok) throw new Error("Penyimpanan Wallet gagal.");
      if (nama.endsWith("_selesai")) return undefined as T;
      return await res.json();
    }

    const mulai = Date.now();
    let selesai = 0;
    while (selesai < 12 && Date.now() - mulai < 40_000) {
      const tugas = await rpc<Klaim | null>("fin_wallet_p44_ambil", {});
      if (!tugas) break;
      const { klaim, generasi } = tugas;
      const hasil = await kerjakanWallet(tugas, dasar, () => rpc<boolean>("fin_wallet_kuota", { klaim, generasi }));
      await rpc(tugas.p44 ? "fin_wallet_p44_selesai" : "fin_wallet_selesai", { klaim, generasi, ...hasil });
      selesai++;
      if (hasil.tunggu || hasil.hasil === "terputus") break;
    }
    return respons(200, { selesai });
  } catch {
    // Jangan memantulkan respons upstream atau header otorisasi.
    return respons(502, { pesan: "Pekerjaan Wallet belum selesai." });
  }
});
