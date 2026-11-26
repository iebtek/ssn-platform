import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types.generated";

export class LoginBelumDisiapkan extends Error {}

export function createBrowserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new LoginBelumDisiapkan();
  }
  return createClient<Database>(url, anonKey);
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
type NamaTulisCK = Extract<keyof Database["public"]["Functions"], `ck_${"simpan" | "void" | "hapus"}_${string}`>;
export function bacaCK(view: NamaViewCK) {
  return db().from(view).select("*");
}
export function tulisCK(nama: NamaTulisCK, data: Database["public"]["Functions"]["ck_simpan_bahan"]["Args"]["data"]) {
  return db().rpc(nama, { data });
}
export function rekapStok(mulai: string, akhir: string) {
  return db().rpc("ck_rekap_stok", { mulai, akhir });
}
