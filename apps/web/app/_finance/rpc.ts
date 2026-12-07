import { db } from "@ssn/db";
import { galatFinance } from "./galat";

export async function rpcPembayaran<T>(nama: string, data?: object): Promise<T> {
  const client = db();
  const rpc = client.rpc as unknown as (nama: string, arg?: { data: object }) =>
    PromiseLike<{ data: T; error: { message: string; code?: string } | null }>;
  try {
    const hasil = await rpc.call(client, nama, data ? { data } : undefined);
    if (hasil.error) throw hasil.error;
    return hasil.data;
  } catch (e) {
    throw new Error(galatFinance(nama, e, "Permintaan belum berhasil. Coba lagi."));
  }
}
