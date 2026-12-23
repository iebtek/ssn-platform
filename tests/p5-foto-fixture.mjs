import { sesiUji } from "./local-auth.mjs";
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

export async function ajukanTerbuangDenganFoto(call, payload) {
  const simpan = (data) => call("rpc/ck_simpan_terbuang", { data });
  const draf = await simpan({ ...payload, draf: true });
  const rows = await call("ck_stok_terbuang_baris?terbuang_id=eq." + draf.id);
  for (const row of rows) await call.foto(draf.id + "/" + row.id + ".jpg");
  return simpan({ ...payload, id: draf.id, draf: false });
}

export async function setujuiTerbuangUji(id) {
  const sesi = await sesiUji("qa-persetujuan-stok", "purchasing", true);
  const rest = process.env.NEXT_PUBLIC_SUPABASE_URL + "/rest/v1/";
  const headers = {
    apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    Authorization: "Bearer " + sesi.access_token,
    "Content-Type": "application/json",
  };
  const dokumen = await fetch(rest + "ck_stok_terbuang?select=diubah_pada&id=eq." + id, { headers });
  if (!dokumen.ok) throw Error("Versi dokumen uji gagal dibaca.");
  const [versi] = await dokumen.json();
  const respons = await fetch(rest + "rpc/ck_putuskan_terbuang", {
    method: "POST",
    headers,
    body: JSON.stringify({ data: { id, keputusan: "setujui", diubah_pada: versi.diubah_pada } }),
  });
  const hasil = await respons.json();
  if (!respons.ok || hasil.status !== "Disetujui") throw Error("Persetujuan stok uji gagal: " + hasil.message);
  return hasil;
}

export async function terbuangDenganFoto(call, payload) {
  const ajukan = await ajukanTerbuangDenganFoto(call, payload);
  return setujuiTerbuangUji(ajukan.id);
}
