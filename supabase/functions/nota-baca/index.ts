import { cocokkanNota, selisihHargaRupiah, type BarisFakturNota, type HasilNota } from "./nota.ts";
import { bacaClaude, jenisHasilNota, model, logPembacaan } from "./baca-claude.ts";
import { contohDariFaktur, contohPratinjau } from "./contoh.ts";

declare const EdgeRuntime: { waitUntil(tugas: Promise<unknown>): void };

const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, apikey, x-client-info, content-type",
  "access-control-allow-methods": "POST, OPTIONS",
  "cache-control": "no-store",
};
const jawab = (data: unknown, status = 200) => Response.json(data, { status, headers: cors });
type Upaya = {
  upaya?: string;
  foto: string[];
  baris: BarisFakturNota[];
  hasil?: HasilNota | null;
  contoh?: boolean;
};

const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const pathFoto = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png)$/;
const url = Deno.env.get("SUPABASE_URL");
const server = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

async function panggilServer(nama: string, data: unknown) {
  return fetch(url + "/rest/v1/rpc/" + nama, {
    method: "POST",
    headers: { Authorization: "Bearer " + server, apikey: server!, "content-type": "application/json" },
    body: JSON.stringify({ data }),
    signal: AbortSignal.timeout(8000),
  });
}

async function kerjakan(ambil: Upaya, final: boolean, outlet: boolean) {
  const contoh = Deno.env.get("NOTA_AI_MODE") === "contoh";
  const kunci = contoh ? undefined : Deno.env.get("ANTHROPIC_API_KEY");
  const pakaiTersimpan = ambil.hasil && !ambil.contoh && Boolean(kunci);
  const modelBaca = contoh ? "contoh" : model;
  const bucket = outlet ? "outlet-nota" : "ck-nota";
  const bacaan = contoh || pakaiTersimpan
    ? jenisHasilNota(contoh ? (final ? contohDariFaktur(ambil.baris) : contohPratinjau) : ambil.hasil!)
    : await bacaClaude(ambil.foto, kunci, (jalur) => fetch(url + "/storage/v1/object/authenticated/" + bucket + "/" + jalur, {
      headers: { Authorization: "Bearer " + server, apikey: server! },
      signal: AbortSignal.timeout(8000),
    }), fetch, server, final ? ambil.baris : []);
  const { hasil, penyebab } = bacaan;
  logPembacaan(ambil.upaya, modelBaca, ambil.foto.length, bacaan);
  const layak = hasil?.baris.length ? hasil : null;
  const cocok = final ? cocokkanNota(ambil.baris, layak) : null;
  const alasan = penyebab === "yakin_rendah" ? "AI kurang yakin, cek manual"
    : !layak ? "Nota belum terbaca" : cocok?.alasan ?? null;
  const berbeda = cocok?.baris.find((b) => b.tidakTerbaca || b.tidakAdaDiNota || b.satuanBeda || b.hargaBeda || b.jumlahBeda);
  const namaBeda = ambil.baris.find((b) => b.id === berbeda?.id)?.nama;
  const selisih = !layak ? null :
    cocok?.baris.reduce((total, b) => {
      const f = ambil.baris.find((item) => item.id === b.id)!;
      return total + (selisihHargaRupiah(b.satuanBeda ? f.harga : b.hargaSatuanFaktur ?? b.hargaNota ?? f.harga, f.harga, f.jumlah) ?? 0);
    }, 0);
  const rekam = await panggilServer(outlet ? "outlet_nota_selesai" : "nota_selesai", {
    upaya: ambil.upaya, hasil, contoh, model: modelBaca,
    alasan, penyebab,
    kecocokan: cocok?.baris ?? [], selisih,
    ringkasan: namaBeda && alasan ? namaBeda + " · " + alasan : alasan,
  });
  if (!rekam.ok) throw new Error("Hasil nota belum tersimpan.");
  return { hasil: layak, contoh };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return jawab({ pesan: "Gunakan POST." }, 405);
  try {
    const authorization = req.headers.get("authorization");
    if (!authorization?.startsWith("Bearer ")) return jawab({ pesan: "Akses ditolak." }, 401);
    const pengguna = await fetch(url + "/auth/v1/user", {
      headers: { Authorization: authorization, apikey: server! },
      signal: AbortSignal.timeout(8000),
    });
    if (!pengguna.ok) return jawab({ pesan: "Akses ditolak." }, 401);
    const { id: pelaku } = await pengguna.json();
    const { id, foto, draf_id, ulang, ruang } = await req.json();
    const outlet = ruang === "outlet";
    if ((outlet && (!id || draf_id !== undefined || foto !== undefined)) ||
      (id !== undefined && (typeof id !== "string" || !uuid.test(id))) ||
      (draf_id !== undefined && (typeof draf_id !== "string" || !uuid.test(draf_id))) ||
      (ulang !== undefined && typeof ulang !== "boolean") ||
      (!id && (!Array.isArray(foto) || foto.length < 1 || foto.length > 5 ||
        foto.some((jalur: unknown) => typeof jalur !== "string" || !pathFoto.test(jalur))))) {
      return jawab({ pesan: "Foto atau Faktur tidak valid." }, 400);
    }
    const mulai = await panggilServer(outlet ? "outlet_nota_mulai" : "nota_mulai", { pelaku, id, foto, draf_id, ulang });
    if (!mulai.ok) return jawab({ pesan: "Nota tidak dapat dibaca untuk Faktur ini." }, mulai.status);
    const ambil = await mulai.json() as Upaya | null;
    if (!ambil) return jawab({ menunggu: true }, 202);
    if (!ambil.upaya) return jawab({ hasil: ambil.hasil, contoh: ambil.contoh });
    if (id && !ulang) {
      EdgeRuntime.waitUntil(kerjakan(ambil, true, outlet).catch(() => undefined));
      return jawab({ menunggu: true }, 202);
    }
    return jawab(await kerjakan(ambil, Boolean(id), outlet));
  } catch {
    return jawab({ pesan: "Nota belum terbaca." }, 502);
  }
});
