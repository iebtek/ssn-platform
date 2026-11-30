import { db, pesanGalatCK } from "@ssn/db";

export const storageFotoQC = () => db().storage.from("foto-qc");

export async function denganFotoQC<T>(foto: string[], aksi: (jalur: string[]) => Promise<T>) {
  const unggahan: string[] = [];
  const jalur: string[] = [];
  try {
    const perluUnggah = foto.some((f) => f.startsWith("data:"));
    const sesi = perluUnggah ? await db().auth.getSession() : undefined;
    const pengguna = sesi?.data.session?.user.id;
    for (const f of foto) {
      if (!f.startsWith("data:")) {
        jalur.push(f);
        continue;
      }
      if (!pengguna) throw Error("Masuk lagi untuk mengunggah Foto QC.");
      const path = pengguna + "/" + crypto.randomUUID() + ".jpg";
      const jpeg = await fetch(f).then((r) => r.blob());
      const { error } = await storageFotoQC().upload(path, jpeg, { contentType: "image/jpeg", cacheControl: "0" });
      if (error) throw new Error(pesanGalatCK(error), { cause: error });
      unggahan.push(path);
      jalur.push(path);
    }
    return await aksi(jalur);
  } catch (error) {
    // Policy database juga melindungi foto yang sempat tertaut bila respons simpan terputus.
    if (unggahan.length) await storageFotoQC().remove(unggahan).catch(() => undefined);
    throw error;
  }
}
