import { db, pesanGalatCK } from "@ssn/db";

export async function rpcPembayaran<T>(nama: string, data?: object): Promise<T> {
  const client = db();
  const rpc = client.rpc as unknown as (nama: string, arg?: { data: object }) =>
    PromiseLike<{ data: T; error: { message: string; code?: string } | null }>;
  const hasil = await rpc.call(client, nama, data ? { data } : undefined);
  if (hasil.error) throw new Error(hasil.error.message.includes(" ") ? hasil.error.message : pesanGalatCK(hasil.error));
  return hasil.data;
}
