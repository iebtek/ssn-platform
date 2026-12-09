import { bersihkanFoto } from "./retensi.ts";

Deno.serve((req) => bersihkanFoto(req, {
  pemicu: Deno.env.get("LOGISTIK_CRON_SECRET"),
  alamat: Deno.env.get("SUPABASE_URL"),
  akses: Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),
}));
