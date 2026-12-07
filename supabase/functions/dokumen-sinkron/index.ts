import { konversiDocs } from "./blok-docs.ts";
import { contohDokumen } from "./contoh.ts";
import { dokumenDiFolder, tokenGoogle } from "./google.ts";

const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, apikey, x-client-info, content-type",
  "access-control-allow-methods": "POST, OPTIONS",
  "cache-control": "no-store",
};
const jawab = (data: unknown, status = 200) => Response.json(data, { status, headers: cors });
const ekstensi: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

async function gambarPrivat(alamat: string, project: string, auth: Record<string,string>) {
  const url = new URL(alamat);
  if (url.protocol !== "https:" || url.username || url.password || url.port ||
      !/(^|\.)(googleusercontent\.com|googleapis\.com)$/.test(url.hostname)) {
    throw new Error("Sumber gambar bukan layanan Google.");
  }
  const gambar = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(12_000) });
  const mime = gambar.headers.get("content-type")?.split(";")[0] ?? "";
  if (!gambar.ok || !Object.hasOwn(ekstensi, mime)) throw new Error("Gambar tidak tersedia atau tidak didukung.");
  const pembaca = gambar.body?.getReader();
  if (!pembaca) throw new Error("Gambar kosong.");
  const potongan: Uint8Array<ArrayBuffer>[] = [];
  let ukuran = 0;
  try {
    for (;;) {
      const { done, value } = await pembaca.read();
      if (done) break;
      ukuran += value.byteLength;
      if (ukuran > 8388608) throw new Error("Gambar melebihi 8 MB.");
      potongan.push(new Uint8Array(value));
    }
  } finally {
    await pembaca.cancel();
  }
  const bytes = new Uint8Array(await new Blob(potongan).arrayBuffer());
  const sidik = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  const jalur = Array.from(sidik, (b) => b.toString(16).padStart(2, "0")).join("") + "." + ekstensi[mime];
  const unggah = await fetch(project + "/storage/v1/object/hrd-dokumen/" + jalur, {
    method: "POST", headers: { ...auth, "content-type": mime, "x-upsert": "true" }, body: bytes,
    signal: AbortSignal.timeout(12_000),
  });
  if (!unggah.ok) throw new Error("Gambar belum bisa disimpan.");
  return jalur;
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (request.method !== "POST") return jawab({ galat: "Metode tidak didukung." }, 405);
  const project = Deno.env.get("SUPABASE_URL");
  const server = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const publik = Deno.env.get("SUPABASE_ANON_KEY");
  if (!project || !server || !publik) return jawab({ galat: "Layanan belum siap." }, 503);

  try {
    const cron = Deno.env.get("DOKUMEN_CRON_SECRET");
    const otomatis = cron && request.headers.get("x-dokumen-cron") === cron;
    if (!otomatis) {
      const authorization = request.headers.get("authorization");
      if (!authorization?.startsWith("Bearer ")) return jawab({ galat: "Akses ditolak." }, 403);
      const izin = await fetch(project + "/rest/v1/rpc/peran_saya", {
        method: "POST", headers: { authorization, apikey: publik, "content-type": "application/json" },
        body: "{}", signal: AbortSignal.timeout(8_000),
      });
      if (!izin.ok || !["owner","hrd"].includes(await izin.json())) return jawab({ galat: "Akses ditolak." }, 403);
    }

    let folderUrl: string | null = null;
    let sumber: typeof contohDokumen | ReturnType<typeof dokumenDiFolder>;
    if (Deno.env.get("DOKUMEN_MODE") === "contoh") sumber = contohDokumen;
    else {
      const akun = Deno.env.get("DOKUMEN_AKUN_ROBOT_JSON");
      const folder = Deno.env.get("DOKUMEN_FOLDER_ID");
      if (!akun || !folder || !/^[A-Za-z0-9_-]+$/.test(folder)) return jawab({ galat: "Sumber Dokumen belum disiapkan." }, 503);
      sumber = dokumenDiFolder(folder, await tokenGoogle(akun));
      folderUrl = "https://drive.google.com/drive/folders/" + folder;
    }

    const auth = { authorization: "Bearer " + server, apikey: server };
    const simpanSinkron = async (data: object) => {
      const simpan = await fetch(project + "/rest/v1/rpc/hrd_simpan_sinkron_dokumen", {
        method: "POST", headers: { ...auth, "content-type": "application/json" },
        body: JSON.stringify({ data }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!simpan.ok) throw new Error("Dokumen belum bisa disimpan.");
      return await simpan.json() === true;
    };
    let jumlah = 0;
    let berubah = 0;
    for await (const item of sumber) {
      const isi = await konversiDocs(item.dokumen, (alamat) => gambarPrivat(alamat, project, auth));
      if (await simpanSinkron({ drive_id: item.id, judul: item.nama, kategori: item.kategori, isi })) berubah++;
      jumlah++;
    }
    await simpanSinkron({ folder_url: folderUrl });
    return jawab({ jumlah, berubah });
  } catch {
    return jawab({ galat: "Sinkron belum berhasil. Coba lagi." }, 502);
  }
});
