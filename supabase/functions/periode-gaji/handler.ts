export const peranBaca = ["owner", "manager", "hrd", "finance"];
export const peranTutup = ["owner", "manager", "hrd"];

type Dependensi = {
  aktor: (token: string) => Promise<{ id: string; peran: string } | null>;
  periode: (bulan: string, aktor: string, tanda: string | null, peran: string, cekRevisi: boolean) => Promise<unknown>;
};

const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, x-client-info, apikey, content-type",
  "access-control-allow-methods": "POST, OPTIONS",
  "cache-control": "no-store",
};
const jawab = (isi: unknown, status: number) => Response.json(isi, { status, headers: cors });

export class GalatPeriode extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function handlerPeriode(deps: Dependensi) {
  return async (req: Request) => {
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (req.method !== "POST") return jawab({ pesan: "Gunakan POST." }, 405);
    const token = req.headers.get("authorization");
    if (!token?.startsWith("Bearer ")) return jawab({ pesan: "Akses ditolak." }, 401);
    try {
      const aktor = await deps.aktor(token);
      if (!aktor) return jawab({ pesan: "Akses ditolak." }, 401);
      if (!peranBaca.includes(aktor.peran)) return jawab({ pesan: "Akses ditolak." }, 403);
      const data = await req.json().catch(() => null);
      if (!data || typeof data.bulan !== "string" || !/^\d{4}-(0[1-9]|1[0-2])-01$/.test(data.bulan)
        || (data.aksi !== "baca" && data.aksi !== "tutup")
        || (data.aksi === "tutup" && (typeof data.tanda !== "string" || !/^[a-f0-9]{32}$/.test(data.tanda)))) {
        return jawab({ pesan: "Permintaan periode gaji tidak valid." }, 400);
      }
      if (data.aksi === "tutup" && !peranTutup.includes(aktor.peran)) return jawab({ pesan: "Akses ditolak." }, 403);
      return jawab(await deps.periode(data.bulan, aktor.id, data.aksi === "tutup" ? data.tanda : null, aktor.peran, data.cekRevisi === true), 200);
    } catch (error) {
      if (error instanceof GalatPeriode) return jawab({ pesan: error.message }, error.status);
      return jawab({ pesan: "Periode gaji belum bisa diproses. Coba lagi." }, 500);
    }
  };
}

