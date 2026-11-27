import { readFile } from "node:fs/promises";

export const fotoContoh = "tests/p5-foto-contoh.jpg";
const bucket = "ck-terbuang-foto";

export async function unggahFotoUji(url, sesi, path) {
  const response = await fetch(url + "/storage/v1/object/" + bucket + "/" + path, {
    method: "POST",
    headers: {
      apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      Authorization: "Bearer " + sesi.access_token,
      "Content-Type": "image/jpeg",
    },
    body: await readFile(fotoContoh),
  });
  if (!response.ok) throw Error("Unggah foto uji gagal (" + response.status + ").");
}

export async function terbuangDenganFoto(call, payload) {
  const simpan = (data) => call("rpc/ck_simpan_terbuang", { data });
  const draf = await simpan({ ...payload, draf: true });
  const rows = await call("ck_stok_terbuang_baris?terbuang_id=eq." + draf.id);
  for (const row of rows) await call.foto(draf.id + "/" + row.id + ".jpg");
  return simpan({ ...payload, id: draf.id, draf: false });
}
