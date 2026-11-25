import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types.generated";

export function createBrowserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error("Atur NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY untuk memakai Supabase.");
  }
  return createClient<Database>(url, anonKey);
}
