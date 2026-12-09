import type { DokumenDocs } from "./blok-docs.ts";

const drive = "https://www.googleapis.com/drive/v3/files";
const oauth = "https://oauth2.googleapis.com/token";
const folderMime = "application/vnd.google-apps.folder";
const dokumenMime = "application/vnd.google-apps.document";

const b64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
const encoder = new TextEncoder();

export async function tokenGoogle(json: string) {
  const akun = JSON.parse(json) as { client_email?: string; private_key?: string };
  if (!akun.client_email || !akun.private_key) throw new Error("Akun robot belum disiapkan.");
  const pem = akun.private_key.replace(/-----[^-]+-----|\s/g, "");
  const kunci = await crypto.subtle.importKey("pkcs8", Uint8Array.from(atob(pem), (c) => c.charCodeAt(0)),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const iat = Math.floor(Date.now() / 1000);
  const jwt = [
    { alg: "RS256", typ: "JWT" },
    { iss: akun.client_email, aud: oauth, iat, exp: iat + 3600,
      scope: "https://www.googleapis.com/auth/drive.readonly https://www.googleapis.com/auth/documents.readonly" },
  ].map((bagian) => b64url(encoder.encode(JSON.stringify(bagian)))).join(".");
  const tanda = new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", kunci, encoder.encode(jwt)));
  const hasil = await fetch(oauth, { method: "POST", signal: AbortSignal.timeout(10_000),
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt + "." + b64url(tanda) }) });
  if (!hasil.ok) throw new Error("Akun robot gagal masuk.");
  const { access_token } = await hasil.json() as { access_token?: string };
  if (!access_token) throw new Error("Token Google tidak tersedia.");
  return access_token;
}

export class SumberDiSampah extends Error {}

export type BerkasDrive = { id: string; name: string; mimeType: string; parents?: string[]; trashed?: boolean };

export function idLinkGoogle(link: string, template: boolean) {
  const url = new URL(link);
  const pola = template ? /^\/document\/(?:u\/\d+\/)?d\/([\w-]+)(?:\/|$)/ : /^\/drive\/(?:u\/\d+\/)?folders\/([\w-]+)(?:\/|$)/;
  const id = url.pathname.match(pola)?.[1];
  if (url.protocol !== "https:" || url.username || url.password || url.port ||
    url.hostname !== (template ? "docs.google.com" : "drive.google.com") || !id) {
    throw new Error(template ? "Masukkan link satu dokumen Google Docs." : "Link bukan folder Google Drive.");
  }
  return id;
}

function alamatGambar(alamat: string, asal?: URL) {
  let url: URL | undefined;
  try { url = new URL(alamat, asal); } catch { /* Ditangani dengan pesan singkat. */ }
  const host = url?.hostname || "tidak diketahui";
  // Periksa authority mentah juga karena URL membuang port bawaan seperti :443.
  const authority = alamat.match(/^(?:[a-z]+:)?\/\/([^/?#]*)/i)?.[1];
  const sah = url?.protocol === "https:" && !url.port && !url.username && !url.password &&
    !alamat.includes("\\") && alamat === alamat.trim() && ![...alamat].some((karakter) => karakter.charCodeAt(0) < 32) &&
    (authority === undefined ? Boolean(asal && !/^[a-z][a-z0-9+.-]*:/i.test(alamat)) : authority.toLowerCase() === host) &&
    /(^|\.)(googleusercontent\.com|googleapis\.com|docs\.google\.com)$/.test(host);
  return { url: sah ? url : undefined, host };
}

export async function unduhGambarGoogle(alamat: string, judul: string, batas: AbortSignal, token?: string, minta = fetch) {
  const awal = alamatGambar(alamat);
  if (!awal.url) throw new Error(`Gambar di dokumen ${judul} ditolak: server ${awal.host}.`);
  let url = awal.url;
  let lompatan = 0;
  let hostOtorisasi: string | undefined;
  const signal = AbortSignal.any([batas, AbortSignal.timeout(12_000)]);
  function gagal(penyebab: string) {
    return new Error(`Gambar di dokumen ${judul} gagal diunduh: ${penyebab}.`);
  }
  for (;;) {
    let respons: Response;
    try {
      respons = await minta(url, { redirect: "manual", signal,
        headers: token && hostOtorisasi === url.hostname ? { Authorization: "Bearer " + token } : undefined });
    } catch {
      throw gagal(signal.aborted ? "waktu habis" : "koneksi ke " + url.hostname + " terputus");
    }
    if ([301, 302, 303, 307, 308].includes(respons.status)) {
      await respons.body?.cancel().catch(() => undefined);
      const lokasi = respons.headers.get("location");
      if (!lokasi) throw gagal("alamat pengalihan tidak tersedia");
      const tujuan = alamatGambar(lokasi, url);
      if (!tujuan.url) throw gagal("pengalihan ke server " + tujuan.host + " ditolak");
      if (++lompatan > 3) throw gagal("lebih dari 3 pengalihan");
      url = tujuan.url;
      continue;
    }
    if (!respons.ok) {
      await respons.body?.cancel().catch(() => undefined);
      if ((respons.status === 401 || respons.status === 403) && token && !hostOtorisasi) {
        hostOtorisasi = url.hostname;
        continue;
      }
      throw gagal("status " + respons.status + " dari " + url.hostname);
    }
    if (!respons.headers.get("content-type")?.toLowerCase().startsWith("image/")) {
      await respons.body?.cancel().catch(() => undefined);
      throw gagal("bukan gambar");
    }
    return respons;
  }
}

export function sumberGoogle(token: string, batas: AbortSignal, minta = fetch) {
  const headers = { Authorization: "Bearer " + token };
  async function baca<T>(url: string): Promise<T> {
    const hasil = await minta(url, { headers, signal: AbortSignal.any([batas, AbortSignal.timeout(12_000)]) });
    if (hasil.status === 429) throw new Error("Batas permintaan Google tercapai. Coba lagi nanti.");
    if (hasil.status === 403) {
      const body = await hasil.json().catch(() => null) as {
        error?: { status?: string; errors?: { reason?: string }[] };
      } | null;
      if (body?.error?.status === "RESOURCE_EXHAUSTED" ||
        body?.error?.errors?.some(({ reason }) => /limit|quota/i.test(reason ?? ""))) {
        throw new Error("Batas permintaan Google tercapai. Coba lagi nanti.");
      }
      throw new Error("Bagikan sumber ke akun robot sebagai Pelihat.");
    }
    if (hasil.status === 404) throw new Error("Sumber Drive tidak ditemukan atau belum dibagikan.");
    if (!hasil.ok) throw new Error("Drive belum bisa dibaca. Coba lagi.");
    return hasil.json();
  }
  const metadata = (id: string) => baca<BerkasDrive>(drive + "/" + encodeURIComponent(id) +
    "?fields=id,name,mimeType,parents,trashed&supportsAllDrives=true");
  async function* anak(id: string) {
    if (!/^[\w-]+$/.test(id)) throw new Error("ID folder Drive tidak valid.");
    const query = new URLSearchParams({ q: "'" + id + "' in parents and trashed = false",
      fields: "nextPageToken,incompleteSearch,files(id,name,mimeType,parents)", supportsAllDrives: "true",
      includeItemsFromAllDrives: "true", pageSize: "100" });
    for (;;) {
      const daftar = await baca<{ files?: BerkasDrive[]; nextPageToken?: string; incompleteSearch?: boolean }>(drive + "?" + query);
      if (daftar.incompleteSearch) throw new Error("Daftar Drive belum lengkap. Coba lagi.");
      yield* daftar.files ?? [];
      if (!daftar.nextPageToken) break;
      query.set("pageToken", daftar.nextPageToken);
    }
  }
  async function sumber(id: string, template: boolean) {
    const file = await metadata(id);
    if (file.trashed) throw new SumberDiSampah("Sumber Drive sudah dipindah ke sampah.");
    if (file.mimeType !== (template ? dokumenMime : folderMime)) {
      throw new Error(template ? "Link bukan dokumen Google Docs." : "Link bukan folder Google Drive.");
    }
    return file;
  }
  async function daftar(file: BerkasDrive, template: boolean) {
    const dokumen = template ? [file] : [];
    let dilewati = 0;
    async function telusuri(id: string, lapis: number) {
      for await (const item of anak(id)) {
        if (item.mimeType === folderMime) {
          if (lapis < 4) await telusuri(item.id, lapis + 1);
        } else if (item.mimeType === dokumenMime) {
          dokumen.push(item);
          if (dokumen.length > 200) throw new Error("Maksimal 200 Google Docs per kategori. Pisahkan folder ini.");
        } else dilewati++;
      }
    }
    if (!template) await telusuri(file.id, 0);
    return { dokumen, dilewati };
  }
  async function induk(file: BerkasDrive) {
    const ids = new Set<string>();
    const antre = [...file.parents ?? []];
    while (antre.length) {
      const id = antre.shift()!;
      if (ids.has(id)) continue;
      ids.add(id);
      try {
        const parent = await metadata(id);
        antre.push(...parent.parents ?? []);
      } catch (e) {
        // Folder dapat dibagikan langsung walau induknya tidak dapat dibaca.
        if (!(e instanceof Error) || !/Pelihat|tidak ditemukan/.test(e.message)) throw e;
      }
    }
    return ids;
  }
  return { sumber, daftar, induk, anak, dokumen: (id: string) => baca<DokumenDocs>(
    "https://docs.googleapis.com/v1/documents/" + encodeURIComponent(id) + "?includeTabsContent=true") };
}
