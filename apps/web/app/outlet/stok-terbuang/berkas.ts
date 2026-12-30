import { db } from "@ssn/db";

export const bucketFoto = "outlet-terbuang-foto";
export const pathFoto = (dokumen: string, baris: string) => dokumen + "/" + baris + ".jpg";
export const storageFotoTerbuang = () => db().storage.from(bucketFoto);

const kompresi = new WeakMap<File, Promise<Blob | undefined>>();
export function siapkanFoto(file: File) {
  const lama = kompresi.get(file);
  if (lama) return lama;
  const baru = import("../../central-kitchen/stok-terbuang/kompres-foto").then(({ kecilkanFoto }) => kecilkanFoto(file)).catch(() => undefined);
  kompresi.set(file, baru);
  return baru;
}

export async function unggahFoto(path: string, foto: Blob) {
  const { error } = await storageFotoTerbuang().upload(path, foto, { contentType: "image/jpeg", upsert: true, cacheControl: "0" });
  if (error) throw error;
}

export async function bersihkanFoto(dokumen: string, simpan: readonly string[] = []) {
  const { data, error } = await storageFotoTerbuang().list(dokumen, { limit: 100, offset: 0, sortBy: { column: "name", order: "asc" } });
  if (error) throw error;
  const hapus = (Array.isArray(data) ? data : []).filter((f) => f.id && !simpan.includes(dokumen + "/" + f.name)).map((f) => dokumen + "/" + f.name);
  if (hapus.length) {
    const hasil = await storageFotoTerbuang().remove(hapus);
    if (hasil.error) throw hasil.error;
  }
}
