import { batasiRincian, bekukanRekapGaji, siapkanRekapGaji, tampilkanRekap, tarifAtributDariSlip, type OverlayGaji, type SnapshotGaji, type SumberGaji } from "#domain/hrd/rekap-gaji";
import { GalatPeriode, handlerPeriode } from "./handler.ts";
import { bekukanPayslip } from "#domain/hrd/payslip";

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

type ValidasiBaca = { bulan: string; tanda: string; snapshot: string; waktu: string };

async function siapkanRevisiPayslip(periode: ReturnType<typeof tampilkanRekap>, sumber: SumberGaji, overlay: OverlayGaji) {
  const slipBeratribut = Object.entries(periode.slip)
    .filter(([, slip]) => (slip.isi.hasil?.komponen.kejadianAtribut ?? 0) > 0
      || (slip.isi.hasil?.komponen.dendaAtribut ?? 0) !== 0);
  const subjek = new Set(slipBeratribut.map(([id]) => id));
  const tarifHistoris = new Map(slipBeratribut.flatMap(([id, slip]) => {
    const tarif = tarifAtributDariSlip(slip);
    return tarif === undefined ? [] : [[id, tarif] as const];
  }));
  const pembanding = new Map<string, ReturnType<typeof bekukanPayslip>>();
  if (slipBeratribut.length) {
    const lama = siapkanRekapGaji(periode.bulan, sumber, overlay, "pembanding-slip-lama", tarifHistoris);
    for (const orang of tampilkanRekap(lama, overlay, null, periode.tanda).orang) {
      if (subjek.has(orang.id)) pembanding.set(orang.id, bekukanPayslip(orang));
    }
  }
  const perluHistoris = slipBeratribut.some(([id, slip]) => {
    const sudahBayar = overlay.bayar.some((t) => t.karyawan_id === id && t.tahap === 2 && t.status === "dibayar");
    const aktif = periode.orang.find((o) => o.id === id);
    return sudahBayar && (slip.isi.hasil?.komponen.dendaAtribut ?? 0) !== 0 && slip.isi.dasarKoreksiTf2 === undefined
      && [slip.isi.koreksiTf2, aktif?.koreksiTf2, pembanding.get(id)?.koreksiTf2].some((k) => k !== undefined);
  });
  type HariHistoris = SumberGaji["orang"][number]["hari"];
  const historis: Record<string, { versi: number; hari: HariHistoris }> = perluHistoris
    ? await rpc("hrd_p58_hari_historis", { p_bulan: periode.bulan }) : {};
  const verifikasi = new Map<string, { versi: number; denganAtribut: number; tanpaAtribut: number }>();
  const komponenPokok = ["hadir", "jamReguler", "gajiBruto", "kejadianTelat", "dendaTelat",
    "kejadianAtribut", "dendaAtribut", "gajiPokokBersih", "fraksiTf1", "tf1", "sisaGajiPokok"] as const;
  for (const orang of sumber.orang) {
    const bukti = historis[orang.id];
    const resmi = periode.slip[orang.id];
    if (!bukti || !resmi || bukti.versi !== resmi.versi || !tarifHistoris.has(orang.id)) continue;
    const { outlet_id, outlet, jabatan } = resmi.isi;
    const sumberHistoris = { ...sumber, orang: [{ ...orang, outlet_id, outlet, jabatan, hari: bukti.hari }] };
    try {
      const [dengan] = siapkanRekapGaji(periode.bulan, sumberHistoris, overlay, "pembanding-slip-lama", tarifHistoris).orang;
      const [tanpa] = siapkanRekapGaji(periode.bulan, sumberHistoris, overlay).orang;
      const hitung = dengan?.hasil;
      const tersimpan = resmi.isi.hasil;
      if (!hitung || !tersimpan || !tanpa?.hasil
        || hitung.skema !== tersimpan.skema || (dengan.koreksiTf2 ?? 0) !== (resmi.isi.koreksiTf2 ?? 0)
        || !komponenPokok.every((k) => hitung.komponen[k] === tersimpan.komponen[k])) continue;
      verifikasi.set(orang.id, { versi: resmi.versi, denganAtribut: dengan.koreksiTf2 ?? 0, tanpaAtribut: tanpa.koreksiTf2 ?? 0 });
    } catch {
      // Bukti yang gagal dihitung tetap kosong. P58 menahan slip ini saja.
      continue;
    }
  }

  return Object.fromEntries(periode.orang.flatMap((o) => {
    const slip = periode.slip[o.id] && bekukanPayslip(o);
    return slip ? [[o.id, { ...slip, pembandingAtributLama: pembanding.get(o.id),
      bandingSaatTerbit: verifikasi.get(o.id) }]] : [];
  }));
}

async function revisiPayslip(
  periode: ReturnType<typeof tampilkanRekap>, sumber: SumberGaji, overlay: OverlayGaji, validasi?: ValidasiBaca | null,
) {
  if (!periode.tanda || !Object.keys(periode.slip).length) return periode;
  const slip: OverlayGaji["slip"] | null = await rpc(validasi ? "hrd_p92_revisi" : "hrd_p58_revisi", {
    p_bulan: periode.bulan, p_tanda: periode.tanda, p_isi: await siapkanRevisiPayslip(periode, sumber, overlay),
    ...(validasi ? { p_validasi: validasi } : {}),
  });
  return slip ? { ...periode, slip } : periode;
}

const gaji = handlerPeriode({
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
  async periode(bulan, aktor, tandaTutup, peran, cekRevisi) {
    const permintaan = { p_bulan: bulan, p_aktor: aktor };
    const { data, validasi }: { data: DataPeriode; validasi: ValidasiBaca | null } = cekRevisi && !tandaTutup
      ? await rpc("hrd_p92_baca", permintaan)
      : { data: await rpc("hrd_p54_sumber", permintaan), validasi: null };
    if (data.snapshot) return batasiRincian(tampilkanRekap(data.snapshot, data.overlay, data.ditutup, null), peran);
    if (!data.sumber) throw new GalatPeriode("Sumber gaji belum tersedia.", 409);
    const snapshot = siapkanRekapGaji(bulan, data.sumber, data.overlay);
    const rekap = tampilkanRekap(snapshot, data.overlay, null, data.tanda);
    if (!tandaTutup) return batasiRincian(cekRevisi ? await revisiPayslip(rekap, data.sumber, data.overlay, validasi) : rekap, peran);
    if (tandaTutup !== data.tanda) throw new GalatPeriode("Sumber periode berubah. Buka ulang peringatan sebelum menutup.", 409);
    await rpc("hrd_p54_tutup", { ...permintaan, p_tanda: tandaTutup, p_snapshot: {
      ...bekukanRekapGaji(snapshot, data.overlay.tf1Beku),
      revisiSlip: await siapkanRevisiPayslip(rekap, data.sumber, data.overlay),
    } });
    const akhir: DataPeriode = await rpc("hrd_p54_sumber", permintaan);
    if (!akhir.snapshot) throw new GalatPeriode("Penutupan periode belum bisa diperiksa.", 502);
    return batasiRincian(tampilkanRekap(akhir.snapshot, akhir.overlay, akhir.ditutup, null), peran);
  },
});


async function retensi(req: Request) {
  const otorisasi = Deno.env.get("P54_RETENSI_SCHEDULER");
  if (req.method !== "POST" || !otorisasi || req.headers.get("x-p54-retensi") !== otorisasi) {
    return new Response(null, { status: 403 });
  }
  try {
    const foto: { bucket: string; jalur: string }[] = await rpc("hrd_p54_foto_kedaluwarsa", {});
    const bucket = new Map<string, string[]>();
    for (const { bucket: nama, jalur } of foto) bucket.set(nama, [...(bucket.get(nama) ?? []), jalur]);
    for (const [nama, prefixes] of bucket) {
      const respons = await fetch(url + "/storage/v1/object/" + nama, {
        method: "DELETE",
        headers: { authorization: "Bearer " + server, apikey: server, "content-type": "application/json" },
        body: JSON.stringify({ prefixes }), signal: AbortSignal.timeout(10000),
      });
      if (!respons.ok) return new Response(null, { status: 502 });
    }
    return new Response(null, { status: 204 });
  } catch {
    return new Response(null, { status: 502 });
  }
}

async function periksaRevisi(req: Request) {
  const otorisasi = Deno.env.get("P54_RETENSI_SCHEDULER");
  if (req.method !== "POST" || !otorisasi || req.headers.get("x-p54-retensi") !== otorisasi) {
    return new Response(null, { status: 403 });
  }
  let tahap = "baca permintaan";
  try {
    const { bulan } = await req.json();
    if (typeof bulan !== "string" || !/^\d{4}-(0[1-9]|1[0-2])-01$/.test(bulan)) {
      return new Response(null, { status: 400 });
    }
    tahap = "muat sumber";
    const data: DataPeriode | null = await rpc("hrd_p58_sumber_revisi", { p_bulan: bulan });
    if (data?.sumber) {
      tahap = "hitung dan simpan revisi";
      const snapshot = siapkanRekapGaji(bulan, data.sumber, data.overlay);
      await revisiPayslip(tampilkanRekap(snapshot, data.overlay, null, data.tanda), data.sumber, data.overlay);
    }
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("[P58] Penjadwal revisi gagal", {
      tahap,
      jenis: error instanceof Error ? error.name : "Galat tidak dikenal",
      status: error instanceof GalatPeriode ? error.status : undefined,
    });
    return new Response(null, { status: 502 });
  }
}

Deno.serve((req) => {
  const aksi = new URL(req.url).searchParams.get("aksi");
  if (aksi === "retensi") return retensi(req);
  if (aksi === "revisi-payslip") return periksaRevisi(req);
  return gaji(req);
});
