import { pesanGalatCK } from "./galat-ck";
import { buatKunciTab } from "./kunci-tab";
import { fetchPantauCK } from "./pantau-galat";
export { pantauGalatCK, type GalatPermintaanCK } from "./pantau-galat";
export { galatKoneksiCK } from "./permintaan";
import { createClient } from "@supabase/supabase-js";
import type { Database, Json } from "./database.types.generated";

export class LoginBelumDisiapkan extends Error {}

const kunciTab = buatKunciTab();

export function createBrowserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new LoginBelumDisiapkan();
  }
  return createClient<Database>(url, anonKey, {
    auth: { lock: kunciTab },
    db: { retry: false },
    global: { fetch: fetchPantauCK },
  });
}

export type Undangan = Database["public"]["Tables"]["undangan"]["Row"];
export type Peran = Database["public"]["Enums"]["peran"];
let client: ReturnType<typeof createBrowserClient>;
export function db() {
  return (client ??= createBrowserClient());
}
export async function daftarUndangan() {
  const result = await db().from("undangan").select("*").order("dibuat_pada", { ascending: false });
  if (result.error) throw result.error;
  return result.data;
}
export async function undang(alamat: string, peran: Peran) {
  const { error } = await db().from("undangan").insert({ alamat, peran });
  if (error) throw error;
}
export async function ubahUndangan(current: Undangan, change: { peran: Peran } | { aktif: boolean }) {
  const { data, error } = await db()
    .from("undangan")
    .update(change)
    .eq("id", current.id)
    .eq("peran", current.peran)
    .eq("aktif", current.aktif)
    .select("id")
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("UNDANGAN_BERUBAH");
}

export async function masukGoogle(redirectTo: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const apikey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !apikey) throw new LoginBelumDisiapkan();
  const settings = await fetch(url + "/auth/v1/settings", { headers: { apikey } });
  if (!settings.ok) throw new Error("Gagal memeriksa konfigurasi login.");
  const { external } = await settings.json();
  if (external?.google === false) throw new LoginBelumDisiapkan();
  if (external?.google !== true) throw new Error("Konfigurasi penyedia tidak terbaca.");
  const { error } = await db().auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo, queryParams: { prompt: "select_account" } },
  });
  if (error) throw error;
}

type NamaViewCK = Extract<keyof Database["public"]["Views"], `ck_${string}`>;
type NamaTulisCK = Extract<keyof Database["public"]["Functions"], `ck_${"simpan" | "void" | "hapus" | "putuskan"}_${string}`>;
export function bacaCK<N extends NamaViewCK>(view: N) {
  return db().from(view).select("*");
}
export function tulisCK(nama: NamaTulisCK, data: Database["public"]["Functions"]["ck_simpan_bahan"]["Args"]["data"]) {
  return db().rpc(nama, { data });
}
export function rekapStok(mulai: string, akhir: string) {
  return db().rpc("ck_rekap_stok", { mulai, akhir });
}

export { pesanGalatCK };

type Induk = { id?: string; nama: string; status?: "aktif" | "nonaktif" };
type Satuan = {
  satuan: string;
  konversi_ke_dasar: number;
  sku?: string | null;
  harga_beli?: number;
  status?: "aktif" | "nonaktif";
};
type Dokumen<Baris> = { id?: string; tanggal: string; catatan?: string; draf?: boolean; baris: Baris[] };
type Barang = { bahan_id: string; satuan: string; qty: number; harga_satuan?: number };
type Item = { item_id: string; jenis_item?: "bahan" | "produk" };
type InputSimpan = {
  ck_simpan_bahan: Induk & {
    sku: string;
    satuan: Satuan[];
    kategori_id?: string;
    kategori_baru?: string;
    bisa_dijual?: boolean;
    monitor?: boolean;
    min_stok?: number;
    frekuensi_opname?: Database["public"]["Functions"]["ck_simpan_bahan"]["Args"]["data"];
  };
  ck_simpan_supplier: Induk & { alamat?: string; kota?: string; telepon?: string; keterangan?: string };
  ck_simpan_po: Dokumen<Barang> & { supplier_id: string;
    pengambilan?: { tanggal: string; tujuan: string; alamat: string | null; catatan: string } | null };
  ck_simpan_faktur: Dokumen<
    Omit<Barang, "qty"> & { qty?: number; qty_diterima?: number; po_baris_id?: string; nominal?: number }
  > & { supplier_id: string; po_id?: string };
  ck_simpan_opname: Dokumen<Item & { rincian_satuan: Record<string, number | null>; catatan?: string }>;
  ck_simpan_terbuang: Dokumen<Item & { qty: number; satuan: string; alasan: string; catatan?: string }> & { perbaiki?: boolean };
  ck_putuskan_terbuang: { id: string; keputusan: "setujui" | "tolak"; diubah_pada: string; alasan?: string };
};
type InputCK = InputSimpan &
  Record<Extract<NamaTulisCK, `ck_void_${string}`>, { id: string; alasan_void: string }> &
  Record<Extract<NamaTulisCK, `ck_hapus_${string}`>, { id: string }>;

export async function jalankanCK<N extends keyof InputCK>(nama: N, input: InputCK[N]) {
  const { data: hasil, error } = await tulisCK(nama, input);
  const data = hasil as Json;
  if (error) throw new Error(pesanGalatCK(error), { cause: error });
  if (typeof window !== "undefined") window.dispatchEvent(new Event("ssn:mutasi-ck"));
  const doc = data && typeof data === "object" && !Array.isArray(data) ? data : undefined;
  return {
    id: typeof data === "string" ? data : typeof doc?.id === "string" ? doc.id : input.id,
    nomor: typeof doc?.nomor === "string" ? doc.nomor : undefined,
    status: typeof doc?.status === "string" ? doc.status : undefined,
    baris: Array.isArray(doc?.baris) ? doc.baris.flatMap((item) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) return [];
      const { id, item_id } = item;
      return typeof id === "string" && typeof item_id === "string" ? [{ id, item_id }] : [];
    }) : undefined,
    peringatan: Array.isArray(doc?.peringatan)
      ? doc.peringatan.filter((s): s is string => typeof s === "string")
      : [],
  };
}
export async function bolehLihatHarga() {
  const { data, error } = await db().rpc("boleh_lihat_harga");
  if (error) throw new Error(pesanGalatCK(error), { cause: error });
  return data === true;
}
