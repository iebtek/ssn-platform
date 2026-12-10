import { db } from "@ssn/db";

export async function rpcLogistik<T>(nama: string, data: object = {}): Promise<T> {
  const respons = await db().rpc(nama as never, { data } as never);
  if (respons.error) {
    const galat = respons.error;
    throw new Error(galat.code === "42501" ? "Aksi ini tidak tersedia untuk peranmu." :
      galat.code === "P0001" ? galat.message : "Permintaan belum berhasil. Coba lagi.", { cause: galat });
  }
  return respons.data as T;
}

export function pesanLogistik(galat: unknown) {
  return galat instanceof Error ? galat.message : "Permintaan belum berhasil. Coba lagi.";
}
