const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, apikey, content-type, x-client-info",
  "access-control-allow-methods": "POST, OPTIONS",
  "cache-control": "no-store",
};
const jawab = (status: number, pesan: string) => Response.json({ pesan }, { status, headers: cors });

type TagihanGaji = {
  orang: { id: string; nominal: { tf1: number | null; tf2: number | null } | null; riwayatTransfer?: boolean }[];
};

export async function bayarGaji(req: Request, url: string, anon: string, server: string, panggil = fetch) {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return jawab(405, "Gunakan POST.");
  const authorization = req.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) return jawab(401, "Akses ditolak.");

  const data = await req.json().catch(() => null);
  const jenis = data?.jenis;
  if (data?.aksi !== "bayar_gaji" || (jenis !== "tf1" && jenis !== "tf2") ||
    typeof data.karyawan_id !== "string" || typeof data.bulan !== "string" || !/^\d{4}-(0[1-9]|1[0-2])-01$/.test(data.bulan)) {
    return jawab(400, "Tagihan gaji tidak valid.");
  }

  const opsi = { signal: AbortSignal.timeout(15_000), redirect: "error" } as const;
  const pengguna = { authorization, apikey: anon };
  const layanan = { authorization: "Bearer " + server, apikey: server };
  function post(path: string, headers: Record<string, string>, body: object) {
    return panggil(url + path, { ...opsi, method: "POST", headers: { ...headers, "content-type": "application/json" }, body: JSON.stringify(body) });
  }

  try {
    const masuk = await panggil(url + "/auth/v1/user", { ...opsi, headers: pengguna });
    if (!masuk.ok) return jawab(masuk.status < 500 ? 401 : 502, "Sesi belum bisa diperiksa.");
    const { id: aktor } = await masuk.json();
    if (typeof aktor !== "string") return jawab(401, "Akses ditolak.");

    const tanda = await post("/rest/v1/rpc/hrd_p57_tanda_gaji", layanan, { data: { aktor, bulan: data.bulan } });
    if (!tanda.ok) return jawab(tanda.status === 403 ? 403 : 409, "Tagihan gaji tidak tersedia.");
    const versi = await tanda.json();
    const rekap = await post("/functions/v1/periode-gaji", pengguna, { bulan: data.bulan, aksi: "baca" });
    if (!rekap.ok) return jawab(502, "Tagihan gaji belum bisa dimuat.");
    const daftar: TagihanGaji = await rekap.json();
    const orang = daftar.orang.find((o) => o.id === data.karyawan_id);
    const nominal = orang?.nominal?.[jenis];
    if (!orang || orang.riwayatTransfer || typeof nominal !== "number" || !Number.isSafeInteger(nominal) || nominal <= 0) {
      return jawab(409, "Tagihan belum siap dibayar.");
    }

    const dibayar = await post("/rest/v1/rpc/hrd_p57_bayar_gaji", layanan, { data: {
      id: data.id, jenis, aktor, bulan: data.bulan, karyawan_id: data.karyawan_id,
      nominal_tampil: data.nominal_tampil, tanggal: data.tanggal, biaya_admin: data.biaya_admin,
      bukti: data.bukti, nominal, tanda: versi,
    } });
    if (dibayar.ok) return Response.json(await dibayar.json(), { headers: cors });
    const galat = await dibayar.json().catch(() => null);
    if (galat?.code === "P0001" && typeof galat.message === "string") return jawab(409, galat.message);
    return jawab(dibayar.status === 403 ? 403 : 502, "Pembayaran belum bisa diproses.");
  } catch {
    return jawab(502, "Pembayaran belum bisa diproses.");
  }
}
