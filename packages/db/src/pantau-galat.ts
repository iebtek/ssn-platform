import { pesanGalatDikenalCK } from "./galat-ck";
import { fetchBerbatas, galatKoneksiCK } from "./permintaan";

export type GalatPermintaanCK = { operasi: string; status?: number };

let laporkan: ((galat: GalatPermintaanCK) => void) | undefined;

export function pantauGalatCK(pelapor: (galat: GalatPermintaanCK) => void) {
  laporkan = pelapor;
  return () => {
    if (laporkan === pelapor) laporkan = undefined;
  };
}

export const fetchPantauCK: typeof fetch = async (input, init) => {
  const kirim = laporkan;
  if (!kirim) return fetchBerbatas(input, init);
  const request = input instanceof Request ? input : undefined;
  const url = new URL(request?.url ?? String(input));
  const operasi = url.pathname.match(/^\/rest\/v1\/(?:rpc\/)?(ck_[a-z_]+|boleh_lihat_harga)$/)?.[1]
    ?? (url.pathname.startsWith("/storage/v1/object/") &&
      url.pathname.split("/").includes("ck-terbuang-foto") ? "foto_terbuang" : undefined);
  if (!operasi) return fetchBerbatas(input, init);

  let respons: Response;
  try {
    respons = await fetchBerbatas(input, init);
  } catch (error) {
    if (!(init?.signal ?? request?.signal)?.aborted) kirim({ operasi });
    throw error;
  }
  if (!respons.ok) {
    // Periksa salinan tanpa mengubah respons yang diterima layar.
    void respons.clone().json().catch(() => null).then((galat) => {
      if (!pesanGalatDikenalCK(galat?.message) && galat?.message !== galatKoneksiCK)
        kirim({ operasi, status: respons.status });
    }).catch(() => {});
  }
  return respons;
};
