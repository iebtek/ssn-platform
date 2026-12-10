type Konfigurasi = { pemicu?: string; alamat?: string; akses?: string };

export async function bersihkanFoto(req: Request, { pemicu, alamat, akses }: Konfigurasi, kirim = fetch) {
  if (req.method !== "POST") return Response.json({ galat: "Metode ditolak." }, { status: 405 });
  const disediakan = req.headers.get("x-logistik-cron");
  if (!pemicu || !disediakan || !samaRahasia(pemicu,disediakan)) {
    return Response.json({ galat: "Akses ditolak." }, { status: 403 });
  }
  if (!alamat || !akses) return Response.json({ galat: "Retensi belum dikonfigurasi." }, { status: 503 });
  const headers = { apikey: akses, Authorization: "Bearer " + akses, "Content-Type": "application/json" };
  const gagal = () => Response.json({ galat: "Pembersihan foto belum berhasil." }, { status: 502 });
  try {
    const daftar = await kirim(new URL("/rest/v1/rpc/hrd_foto_logistik_kedaluwarsa",alamat), {
      method:"POST",headers,body:"{}",signal:AbortSignal.timeout(10_000),
    });
    if (!daftar.ok) return gagal();
    const jalur: unknown = await daftar.json();
    if (!Array.isArray(jalur) || jalur.length > 500 || jalur.some((j) => typeof j !== "string" ||
      !/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.jpg$/.test(j))) return gagal();
    if (!jalur.length) return Response.json({ dihapus: 0 });
    const hapus = await kirim(new URL("/storage/v1/object/hrd-logistik",alamat), {
      method:"DELETE",headers,body:JSON.stringify({ prefixes:jalur }),signal:AbortSignal.timeout(35_000),
    });
    if (!hapus.ok) return gagal();
    const dihapus: unknown = await hapus.json();
    if (!Array.isArray(dihapus)) return gagal();
    return Response.json({ dihapus:dihapus.length });
  } catch { return gagal(); }
}

function samaRahasia(a: string, b: string) {
  if (a.length !== b.length) return false;
  let beda = 0;
  for (let i=0;i<a.length;i++) beda |= a.charCodeAt(i)^b.charCodeAt(i);
  return beda === 0;
}
