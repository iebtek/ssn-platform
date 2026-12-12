import { batasiRincian, siapkanRekapGaji, tampilkanRekap, type OverlayGaji, type SnapshotGaji, type SumberGaji } from "#domain/hrd/rekap-gaji";
import { GalatPeriode, handlerPeriode } from "./handler.ts";

const url = Deno.env.get("SUPABASE_URL")!;
const server = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const kunci = Deno.env.get("SUPABASE_ANON_KEY")!;

async function rpc(nama: string, data: Record<string, unknown>, token = "Bearer " + server, apikey = server) {
  const hasil = await fetch(url + "/rest/v1/rpc/" + nama, {
    method: "POST", headers: { authorization: token, apikey, "content-type": "application/json" },
    body: JSON.stringify(data), signal: AbortSignal.timeout(15000),
  });
  if (hasil.ok) return hasil.json();
  if (hasil.status === 401 || hasil.status === 403) throw new GalatPeriode("Akses ditolak.", hasil.status);
  const detail = await hasil.json().catch(() => null);
  if (detail?.code === "P0001" && typeof detail.message === "string") throw new GalatPeriode(detail.message, 409);
  throw new GalatPeriode("Periode gaji belum bisa diproses. Coba lagi.", 502);
}

type DataPeriode = {
  sumber: SumberGaji | null; snapshot: SnapshotGaji | null; ditutup: string | null;
  tanda: string | null; overlay: OverlayGaji;
};

Deno.serve(handlerPeriode({
  async aktor(token) {
    const respons = await fetch(url + "/auth/v1/user", {
      headers: { authorization: token, apikey: kunci }, signal: AbortSignal.timeout(8000),
    });
    if (respons.status === 401 || respons.status === 403) return null;
    if (!respons.ok) throw new GalatPeriode("Sesi belum bisa diperiksa.", 502);
    const pengguna = await respons.json();
    if (typeof pengguna?.id !== "string") return null;
    const peran = await rpc("peran_saya", {}, token, kunci);
    return { id: pengguna.id, peran };
  },
  async periode(bulan, aktor, tandaTutup, peran) {
    const permintaan = { p_bulan: bulan, p_aktor: aktor };
    const data: DataPeriode = await rpc("hrd_p54_sumber", permintaan);
    if (data.snapshot) return batasiRincian(tampilkanRekap(data.snapshot, data.overlay, data.ditutup, null), peran);
    if (!data.sumber) throw new GalatPeriode("Sumber gaji belum tersedia.", 409);
    const snapshot = siapkanRekapGaji(bulan, data.sumber);
    const tersaji = tampilkanRekap(snapshot, data.overlay, null, data.tanda);
    if (!tandaTutup) return batasiRincian(tersaji, peran);
    if (tandaTutup !== data.tanda) throw new GalatPeriode("Sumber periode berubah. Buka ulang peringatan sebelum menutup.", 409);
    const orang = tersaji.orang.map(({ id, nama, outlet_id, outlet, jabatan, hasil, alasan, terlambat }) =>
      ({ id, nama, outlet_id, outlet, jabatan, hasil, alasan, terlambat }));
    await rpc("hrd_p54_tutup", { ...permintaan, p_tanda: tandaTutup, p_snapshot: { ...snapshot, orang } });
    const akhir: DataPeriode = await rpc("hrd_p54_sumber", permintaan);
    if (!akhir.snapshot) throw new GalatPeriode("Penutupan periode belum bisa diperiksa.", 502);
    return batasiRincian(tampilkanRekap(akhir.snapshot, akhir.overlay, akhir.ditutup, null), peran);
  },
}));

