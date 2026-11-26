import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types.generated";

export function createBrowserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "Atur NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY untuk memakai Supabase.",
    );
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
  if (!url || !apikey) throw new Error("Konfigurasi login belum lengkap.");
  const settings = await fetch(url + "/auth/v1/settings", { headers: { apikey } });
  if (!settings.ok || !(await settings.json()).external?.google) {
    throw new Error("Penyedia Google belum aktif.");
  }
  const { error } = await db().auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo, queryParams: { prompt: "select_account" } },
  });
  if (error) throw error;
}
