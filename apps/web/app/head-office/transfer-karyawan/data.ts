import { db } from "@ssn/db";
import { muatPeriode, type PeriodeGajiTersaji } from "../../_hrd/gaji/data";
import type { NilaiStatusWallet } from "../../_finance/status-wallet";

export type JenisTagihan = "tf1" | "tf2" | "seblak_berkah" | "freelance" | "kompensasi";
export type Rekening = { bank: string | null; akhir: string | null; lengkap: boolean; akun: string | null };
type Penerima = { karyawan_id?: string; nama: string; jabatan: string; outlet_id: string; outlet: string };
type Voucher = Rekening & Penerima & { id: number; voucher: number; nominal: number; dibayar_pada: string | null };
type Shift = Rekening & Penerima & { id: string; mulai: string; nominal: number; dibayar_pada: string | null };
type Kompensasi = Rekening & Penerima & {
  id: string; nomor: string; mulai: string; nominal: number; dibayar_pada: string | null;
  biaya_admin: number; nomor_bayar: string; wallet_bayar: string | null; akun_id: string | null; kategori_id: string | null;
  status_wallet: NilaiStatusWallet | null; pesan_wallet: string | null; bukti: string | null;
  pemulihan: { wallet_bayar: string; nomor: string; status_wallet: NilaiStatusWallet }[];
};
export type Pembayaran = {
  id: string; karyawan_id?: string; jenis: JenisTagihan; voucher_id: number | null; shift_id?: string | null; nominal: number; tanggal: string;
  biaya_admin: number; batal: boolean; nomor: string; wallet_bayar: string | null; akun: string | null; akun_id: string | null;
  kategori_id: string | null; status_wallet: NilaiStatusWallet | null; pesan_wallet: string | null; bukti: string | null;
};
export type BarisTransfer = Rekening & Penerima & {
  id: string; jenis: JenisTagihan; nominal: number | null; voucher?: number; voucher_id?: number; shift_id?: string; mulai?: string; kompensasi_id?: string; nomor?: string;
  resmi: boolean; pembayaran?: Pembayaran; pemulihan: Pembayaran[];
};
type Bacaan = { rekening: (Rekening & { id: string })[]; voucher: Voucher[]; freelance?: Shift[]; transfer: Pembayaran[] };

export type TransferTersimpan = { tanggal: string; biaya_admin: number };
export type RingkasanTagihanGaji = { total: number; tf1: number; tf2: number };

export class GalatTransferTersimpan extends Error {
  constructor(pesan: string, readonly tersimpan: TransferTersimpan) { super(pesan); }
}

export function galatTransfer(pesan: string, nilai?: unknown) {
  if (nilai && typeof nilai === "object" && "tanggal" in nilai && typeof nilai.tanggal === "string"
    && /^\d{4}-\d{2}-\d{2}$/.test(nilai.tanggal) && "biaya_admin" in nilai
    && typeof nilai.biaya_admin === "number" && Number.isSafeInteger(nilai.biaya_admin)) {
    return new GalatTransferTersimpan(pesan, { tanggal: nilai.tanggal, biaya_admin: nilai.biaya_admin });
  }
  return new Error(pesan);
}

export async function rpcTransfer<T>(nama: string, data: object) {
  const client = db();
  const rpc = client.rpc as unknown as (nama: string, arg: { data: object }) =>
    PromiseLike<{ data: T; error: { code: string; message: string; hint?: string; details?: string } | null }>;
  const hasil = await rpc.call(client, nama, { data });
  if (hasil.error) {
    const { code, message, hint, details } = hasil.error;
    if (hint === "P57_SUDAH_TERSIMPAN" && details) throw galatTransfer(message, JSON.parse(details));
    throw new Error(code === "P0001" ? message
      : code === "42501" ? "Akses ditolak." : "Pembayaran karyawan belum bisa diproses.");
  }
  return hasil.data;
}

const rekeningKosong: Rekening = { bank: null, akhir: null, lengkap: false, akun: null };

function susunDaftar(bacaan: Bacaan, kompensasi: Kompensasi[], gaji?: PeriodeGajiTersaji) {
  const berdasarkanTagihan = new Map<string, Pembayaran[]>();
  for (const pembayaran of bacaan.transfer) {
    const kunci = pembayaran.shift_id ? "shift." + pembayaran.shift_id : pembayaran.voucher_id === null ? pembayaran.jenis + "." + pembayaran.karyawan_id
      : "voucher." + pembayaran.voucher_id;
    const ada = berdasarkanTagihan.get(kunci);
    if (ada) ada.push(pembayaran);
    else berdasarkanTagihan.set(kunci, [pembayaran]);
  }
  function riwayat(id: string) {
    const daftar = berdasarkanTagihan.get(id) ?? [];
    return { pembayaran: daftar.find((p) => !p.batal), pemulihan: daftar.filter((p) => p.batal) };
  }

  const rekening = new Map(bacaan.rekening.map((r) => [r.id, r]));
  const resmi = new Set(gaji?.bayar.filter((b) => b.status === "dibayar").map((b) => "tf" + b.tahap + "." + b.karyawan_id));
  const daftar: BarisTransfer[] = [];
  for (const o of gaji?.orang ?? []) {
    for (const jenis of ["tf1", "tf2"] as const) {
      const id = jenis + "." + o.id;
      const bayar = riwayat(id);
      const sudah = resmi.has(id) || !!bayar.pembayaran;
      const nominal = bayar.pembayaran?.nominal ?? o.nominal?.[jenis] ?? null;
      if (!sudah && !bayar.pemulihan.length && (o.riwayatTransfer || nominal === null || nominal <= 0)) continue;
      const tujuan = rekening.get(o.id) ?? rekeningKosong;
      daftar.push({ id, jenis, nominal, karyawan_id: o.id, nama: o.nama, jabatan: o.jabatan,
        outlet_id: o.outlet_id, outlet: o.outlet, bank: tujuan.bank, akhir: tujuan.akhir,
        lengkap: tujuan.lengkap, akun: tujuan.akun, resmi: sudah, ...bayar });
    }
  }
  for (const v of bacaan.voucher) {
    const id = "voucher." + v.id;
    daftar.push({ ...v, id, jenis: "seblak_berkah", voucher_id: v.id, resmi: !!v.dibayar_pada, ...riwayat(id) });
  }
  for (const shift of bacaan.freelance ?? []) {
    const id = "shift." + shift.id;
    daftar.push({ ...shift, id, jenis: "freelance", shift_id: shift.id, jabatan: "Freelance", resmi: !!shift.dibayar_pada, ...riwayat(id) });
  }
  return [...daftar, ...kompensasi.map(barisKompensasi)];
}

function barisKompensasi(k: Kompensasi): BarisTransfer {
  const dasar = { id: k.id, karyawan_id: k.karyawan_id, jenis: "kompensasi" as const,
    nominal: k.nominal, voucher_id: null, tanggal: tanggalWIB.format(new Date(k.dibayar_pada ?? k.mulai + "T12:00:00Z")),
    biaya_admin: k.biaya_admin, akun: k.akun, akun_id: k.akun_id, kategori_id: k.kategori_id };
  return { ...k, id: "kompensasi." + k.id, jenis: "kompensasi", kompensasi_id: k.id,
    resmi: !!k.dibayar_pada, pembayaran: k.dibayar_pada ? { ...dasar, batal: false,
      nomor: k.nomor_bayar, wallet_bayar: k.wallet_bayar, status_wallet: k.status_wallet,
      pesan_wallet: k.pesan_wallet, bukti: k.bukti } : undefined,
    pemulihan: k.pemulihan.map((p) => ({ ...dasar, ...p, batal: true, pesan_wallet: null, bukti: null })),
  };
}

export async function muatKompensasiAktif(id: string) {
  const [k] = await rpcTransfer<Kompensasi[]>("hrd_p57_kompensasi", { id });
  return k && barisKompensasi(k);
}

export const tanggalWIB = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" });

export function hitungTagihanGajiBelumDibayar(gaji?: PeriodeGajiTersaji): RingkasanTagihanGaji {
  const hasil = { total: 0, tf1: 0, tf2: 0 };
  for (const orang of gaji?.orang ?? []) {
    for (const tahap of [1, 2] as const) {
      const kunci = tahap === 1 ? "tf1" : "tf2";
      const nominal = orang.nominal?.[kunci];
      const pembayaran = gaji?.bayar.find((item) => item.karyawan_id === orang.id && item.tahap === tahap);
      if (nominal == null || nominal <= 0 || pembayaran?.status === "dibayar") continue;
      hasil.total++;
      hasil[kunci]++;
    }
  }
  return hasil;
}

function bulanSebelum(bulan: string) {
  return new Date(Date.UTC(Number(bulan.slice(0, 4)), Number(bulan.slice(5, 7)) - 2, 1)).toISOString().slice(0, 7) + "-01";
}

export async function muatTransfer(bulan: string, bulanBerjalan?: string) {
  const muatGaji = (periode: string) => muatPeriode(periode).then((data) => ({ data, galat: "" }))
    .catch(() => ({ data: undefined, galat: "Tagihan gaji belum bisa dimuat." }));
  const butuhBanner = bulanBerjalan === bulan;
  const [bacaan, gaji, kompensasi, gajiBulanLalu] = await Promise.all([
    rpcTransfer<Bacaan>("hrd_p57_baca", { bulan }),
    muatGaji(bulan),
    rpcTransfer<Kompensasi[]>("hrd_p57_kompensasi", { bulan }).then((data) => ({ data, galat: "" }))
      .catch(() => ({ data: [], galat: "Tagihan Kompensasi belum bisa dimuat." })),
    butuhBanner ? muatGaji(bulanSebelum(bulan)) : Promise.resolve({ data: undefined, galat: "" }),
  ]);
  const tagihanBulanLalu = hitungTagihanGajiBelumDibayar(gajiBulanLalu.data);
  return { daftar: susunDaftar(bacaan, kompensasi.data, gaji.data), galatGaji: gaji.galat,
    galatKompensasi: kompensasi.galat, tagihanBulanLalu: butuhBanner ? tagihanBulanLalu : undefined,
    galatGajiBulanLalu: butuhBanner ? gajiBulanLalu.galat : "" };
}

export async function muatKirimPayslip(bulan: string) {
  const { data, error } = await db().rpc("hrd_p58_wa_tersedia", { p_bulan: bulan });
  if (error) throw new Error("Aksi Kirim ke WA belum bisa dimuat.");
  return data as string[];
}

export async function penerimaPayslip(bulan: string, karyawan: string) {
  const { data, error } = await db().rpc("hrd_p58_wa", { p_bulan: bulan, p_karyawan: karyawan });
  if (error || !data) throw new Error("Penerima WA belum tersedia.");
  return data as { nama: string; panggilan: string; telepon: string; templat: string };
}
