import type { DokumenDocs } from "./blok-docs.ts";

const drive = "https://www.googleapis.com/drive/v3/files";
const oauth = "https://oauth2.googleapis.com/token";
const folderMime = "application/vnd.google-apps.folder";
const dokumenMime = "application/vnd.google-apps.document";
const kategori = new Set(["Peraturan SN", "SOP Outlet", "SOP CK", "SOP HO", "Panduan aplikasi", "Template"]);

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

export async function* dokumenDiFolder(akar: string, token: string) {
  const headers = { Authorization: "Bearer " + token };
  async function* berkas(induk: string, mime: string) {
    if (!/^[a-zA-Z0-9_-]+$/.test(induk)) throw new Error("ID folder Drive tidak valid.");
    let pageToken: string | undefined;
    do {
      const query = new URLSearchParams({ q: "'" + induk + "' in parents and trashed = false and mimeType = '" + mime + "'",
        fields: "nextPageToken,files(id,name)", supportsAllDrives: "true", includeItemsFromAllDrives: "true", pageSize: "100" });
      if (pageToken) query.set("pageToken", pageToken);
      const hasil = await fetch(drive + "?" + query, { headers, signal: AbortSignal.timeout(15_000) });
      if (!hasil.ok) throw new Error("Folder Drive belum bisa dibaca.");
      const data = await hasil.json() as { files?: { id: string; name: string }[]; nextPageToken?: string };
      yield* data.files ?? [];
      pageToken = data.nextPageToken;
    } while (pageToken);
  }

  for await (const folder of berkas(akar, folderMime)) {
    if (!kategori.has(folder.name)) continue;
    for await (const file of berkas(folder.id, dokumenMime)) {
      const respons = await fetch("https://docs.googleapis.com/v1/documents/" + encodeURIComponent(file.id) + "?includeTabsContent=true",
        { headers, signal: AbortSignal.timeout(15_000) });
      if (!respons.ok) throw new Error("Google Docs belum bisa dibaca.");
      const dokumen: DokumenDocs = await respons.json();
      yield { id: file.id, nama: file.name, kategori: folder.name, dokumen };
    }
  }
}
