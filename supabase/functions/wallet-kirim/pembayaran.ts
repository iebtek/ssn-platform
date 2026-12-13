const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, apikey, content-type, x-client-info",
  "access-control-allow-methods": "POST, OPTIONS",
  "cache-control": "no-store",
};
const jawab = (status: number, pesan: string) => Response.json({ pesan }, { status, headers: cors });

async function tolakRPC(respons: Response, bawaan: string) {
  const galat = await respons.json().catch(() => null);
  if (galat?.code === "P0001" && typeof galat.message === "string") {
    if (galat.hint === "P57_SUDAH_TERSIMPAN" && typeof galat.details === "string") {
      return Response.json({ pesan: galat.message, tersimpan: JSON.parse(galat.details) }, { status: 409, headers: cors });
    }
    return jawab(409, galat.message);
  }
  return jawab(respons.status === 403 ? 403 : 502, bawaan);
}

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

  const batas = AbortSignal.timeout(15_000);
  const opsi = { signal: batas, redirect: "error" } as const;
  const pengguna = { authorization, apikey: anon };
  const layanan = { authorization: "Bearer " + server, apikey: server };
  function post(path: string, headers: Record<string, string>, body: object, signal = batas) {
    return panggil(url + path, { ...opsi, signal, method: "POST", headers: { ...headers, "content-type": "application/json" }, body: JSON.stringify(body) });
  }

  try {
    const masuk = await panggil(url + "/auth/v1/user", { ...opsi, headers: pengguna });
    if (!masuk.ok) return jawab(masuk.status < 500 ? 401 : 502, "Sesi belum bisa diperiksa.");
    const { id: aktor } = await masuk.json();
    if (typeof aktor !== "string") return jawab(401, "Akses ditolak.");

    const tahap = jenis;
    const tagihan = { id: data.id, jenis: tahap, aktor, bulan: data.bulan, karyawan_id: data.karyawan_id,
      nominal_tampil: data.nominal_tampil, tanggal: data.tanggal, biaya_admin: data.biaya_admin, bukti: data.bukti };
    async function cekTersimpan(signal = batas) {
      const ulang = await post("/rest/v1/rpc/hrd_p57_ulang_gaji", layanan, { data: tagihan }, signal);
      if (!ulang.ok) return tolakRPC(ulang, "Pembayaran belum bisa diperiksa.");
      const sudah = await ulang.json();
      return sudah ? Response.json(sudah, { headers: cors }) : undefined;
    }

    const sudah = await cekTersimpan();
    if (sudah) return sudah;

    async function bacaSumber() {
      try {
        const tanda = await post("/rest/v1/rpc/hrd_p57_tanda_gaji", layanan, { data: { aktor, bulan: tagihan.bulan } });
        if (!tanda.ok) return jawab(tanda.status === 403 ? 403 : 409, "Tagihan gaji tidak tersedia.");
        const versi = await tanda.json();
        const rekap = await post("/functions/v1/periode-gaji", pengguna, { bulan: tagihan.bulan, aksi: "baca" });
        if (!rekap.ok) return jawab(502, "Tagihan gaji belum bisa dimuat.");
        const daftar: TagihanGaji = await rekap.json();
        const orang = daftar.orang.find((o) => o.id === tagihan.karyawan_id);
        const nominal = orang?.nominal?.[tahap];
        if (!orang || orang.riwayatTransfer || typeof nominal !== "number" || !Number.isSafeInteger(nominal) || nominal <= 0) {
          return jawab(409, "Tagihan belum siap dibayar.");
        }
        return { nominal, versi, orang };
      } catch {
        return jawab(502, "Tagihan gaji belum bisa dimuat.");
      }
    }

    const sumber = await bacaSumber();
    if (sumber instanceof Response) {
      // Permintaan lain bisa selesai sesudah cek awal dan sebelum rekap
      // berubah. Beri pengecekan ini batas baru bila rekap sempat timeout.
      return await cekTersimpan(AbortSignal.timeout(5_000)) ?? sumber;
    }

    const dataBayar = { ...tagihan, nominal: sumber.nominal, tanda: sumber.versi };
    const dibayar = tahap === "tf2"
      ? await post("/rest/v1/rpc/hrd_p58_bayar_tf2", layanan, { data: dataBayar, p_isi: sumber.orang })
      : await post("/rest/v1/rpc/hrd_p57_bayar_gaji", layanan, { data: dataBayar });
    if (dibayar.ok) return Response.json(await dibayar.json(), { headers: cors });
    return await tolakRPC(dibayar, "Pembayaran belum bisa diproses.");
  } catch {
    return jawab(502, "Pembayaran belum bisa diproses.");
  }
}
