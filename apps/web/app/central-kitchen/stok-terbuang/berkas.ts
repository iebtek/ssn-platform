import { db } from "@ssn/db";

export const bucketFoto = "ck-terbuang-foto";
export const pathFoto = (dokumen: string, baris: string) => dokumen + "/" + baris + ".jpg";
export const storageFotoTerbuang = () => db().storage.from(bucketFoto);

const kompresi = new WeakMap<File, Promise<Blob | undefined>>();
export function siapkanFoto(file: File) {
  const lama = kompresi.get(file);
  if (lama) return lama;
  const baru = import("./kompres-foto").then(({ kecilkanFoto }) => kecilkanFoto(file)).catch(() => undefined);
  kompresi.set(file, baru);
  return baru;
}

export async function unggahFoto(path: string, foto: Blob) {
  const { error } = await storageFotoTerbuang().upload(path, foto, {
    contentType: "image/jpeg",
    upsert: true,
    cacheControl: "0",
  });
  if (error) throw error;
}

export async function bersihkanFoto(dokumen: string, simpan: readonly string[] = []) {
  const hapus: string[] = [];
  const aktif = new Set(simpan);
  const limit = 100;
  for (let offset = 0; ; offset += limit) {
    const { data, error } = await storageFotoTerbuang().list(dokumen, {
      limit, offset, sortBy: { column: "name", order: "asc" },
    });
    if (error) throw error;
    for (const f of data) {
      const path = dokumen + "/" + f.name;
      if (f.id && !aktif.has(path)) hapus.push(path);
    }
    if (data.length < limit) break;
  }
  for (let i = 0; i < hapus.length; i += limit) {
    const { error } = await storageFotoTerbuang().remove(hapus.slice(i, i + limit));
    if (error) throw error;
  }
}
