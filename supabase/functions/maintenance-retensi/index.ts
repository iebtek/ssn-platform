// Pekerja retensi terjadwal. Hapus melalui Storage API agar isi objek ikut terhapus.
Deno.serve(async (request) => {
  if (request.method !== "POST") return new Response(null, { status: 405 });
  const token = Deno.env.get("MAINTENANCE_CRON_SECRET");
  if (!token || request.headers.get("x-maintenance-cron") !== token) return new Response(null, { status: 403 });
  const url = Deno.env.get("SUPABASE_URL");
  const akun = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !akun) return new Response(null, { status: 503 });
  const headers = { apikey: akun, Authorization: "Bearer " + akun, "Content-Type": "application/json" };
  try {
    const batas = AbortSignal.timeout(50_000);
    const baca = await fetch(url + "/rest/v1/rpc/hrd_foto_maintenance_kedaluwarsa", {
      method: "POST", headers, body: "{}", signal: batas,
    });
    if (!baca.ok) return new Response(null, { status: 502 });
    const prefixes: string[] = await baca.json();
    if (!prefixes.length) return new Response(null, { status: 204 });
    const hapus = await fetch(url + "/storage/v1/object/hrd-maintenance", {
      method: "DELETE", headers, body: JSON.stringify({ prefixes }), signal: batas,
    });
    return new Response(null, { status: hapus.ok ? 204 : 502 });
  } catch {
    return new Response(null, { status: 502 });
  }
});
