export const galatKoneksiCK = "Koneksi lambat atau terputus. Data Anda aman.";

const rpcBacaCK = new Set([
  "/rest/v1/rpc/boleh_lihat_harga",
  "/rest/v1/rpc/ck_rekap_stok",
  "/rest/v1/rpc/ck_pratinjau_telat_input",
  "/rest/v1/rpc/ck_periksa_nama_impor",
]);

function sinyalBerbatas(pembatal?: AbortSignal | null) {
  if (typeof AbortSignal.timeout === "function" && typeof AbortSignal.any === "function") {
    const batas = AbortSignal.timeout(15_000);
    return { signal: pembatal ? AbortSignal.any([pembatal, batas]) : batas };
  }
  const controller = new AbortController();
  const batal = () => controller.abort(pembatal?.reason);
  const timer = setTimeout(() => controller.abort(), 15_000);
  if (pembatal?.aborted) batal();
  else pembatal?.addEventListener("abort", batal, { once: true });
  return {
    signal: controller.signal,
    bersihkan: () => {
      clearTimeout(timer);
      pembatal?.removeEventListener("abort", batal);
    },
  };
}

export const fetchBerbatas: typeof fetch = async (input, init) => {
  const request = input instanceof Request ? input : undefined;
  const url = new URL(request?.url ?? String(input));
  const metode = (init?.method ?? request?.method ?? "GET").toUpperCase();
  const bacaCK =
    (/^\/rest\/v1\/ck_[^/]+$/.test(url.pathname) && ["GET", "HEAD"].includes(metode)) ||
    (metode === "POST" && (
      rpcBacaCK.has(url.pathname) ||
      url.pathname.startsWith("/storage/v1/object/sign/ck-terbuang-foto/")
    ));
  if (!bacaCK && !url.pathname.startsWith("/auth/v1/")) return fetch(input, init);
  const pembatal = init?.signal ?? request?.signal;
  for (let sisa = bacaCK ? 1 : 0; ; sisa--) {
    const { signal, bersihkan } = sinyalBerbatas(pembatal);
    try {
      const respons = await fetch(input, { ...init, signal });
      if (!bacaCK && !bersihkan) return respons;
      if (bacaCK && [502, 503, 504].includes(respons.status) && !respons.headers.get("content-type")?.includes("json")) {
        void respons.body?.cancel().catch(() => {});
        throw new Error(galatKoneksiCK);
      }
      // JSON yang mulai diterima tetap harus selesai sebelum batas yang sama.
      const isi = respons.body ? await respons.arrayBuffer() : null;
      return new Response(isi, respons);
    } catch (error) {
      if (!bacaCK || pembatal?.aborted) throw error;
      if (!sisa) throw new Error(galatKoneksiCK, { cause: error });
    } finally {
      bersihkan?.();
    }
  }
};
