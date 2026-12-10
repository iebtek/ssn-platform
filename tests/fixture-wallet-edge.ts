type Handler = (req: Request) => Promise<Response>;

let handler: Handler | undefined;

// Modul Edge hanya menjalankan Deno.serve sekali per proses Playwright.
// Semua tes yang memuat modul ini berbagi handler, dengan env dan fetch per skenario.
export async function denganWalletEdge<T>(
  env: ReadonlyMap<string, string>,
  fetchUji: typeof fetch,
  jalankan: (web: Handler) => Promise<T>,
) {
  const globalDeno = globalThis as typeof globalThis & { Deno?: unknown };
  const denoAsli = globalDeno.Deno;
  const fetchAsli = globalThis.fetch;
  globalDeno.Deno = {
    env: { get: (nama: string) => env.get(nama) },
    serve: (web: Handler) => { handler = web; },
  };
  globalThis.fetch = fetchUji;
  try {
    if (!handler) await import("../supabase/functions/wallet-kirim/index");
    if (!handler) throw new Error("Handler Edge Wallet belum terdaftar.");
    return await jalankan(handler);
  } finally {
    globalThis.fetch = fetchAsli;
    if (denoAsli === undefined) delete globalDeno.Deno;
    else globalDeno.Deno = denoAsli;
  }
}
