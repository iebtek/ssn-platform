import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const source = stripTypeScriptTypes(readFileSync(new URL("../supabase/functions/maintenance-retensi/index.ts", import.meta.url), "utf8"));
function worker({ responsHapus = 204 } = {}) {
  const calls = [];
  let panggil;
  runInNewContext(source, {
    Deno: { serve: (handler) => { panggil = handler; }, env: { get: (nama) => ({
      MAINTENANCE_CRON_SECRET: "otorisasi-fiktif", SUPABASE_URL: "https://contoh.invalid",
      SUPABASE_SERVICE_ROLE_KEY: "akun-fiktif",
    })[nama] } },
    fetch: async (url, opsi) => {
      calls.push([url, opsi]);
      if (opsi.method === "DELETE") return new Response(null, { status: responsHapus });
      return Response.json(["foto-kedaluwarsa.jpg"]);
    },
    AbortSignal, Response,
  });
  return { calls, panggil };
}

test("Pekerja retensi menolak permintaan tanpa otorisasi", async () => {
  const { panggil, calls } = worker();
  const response = await panggil(new Request("https://contoh.invalid", { method: "POST" }));
  assert.equal(response.status, 403);
  assert.deepEqual(calls, []);
});

for (const [statusStorage, diharapkan] of [[204, 204], [500, 502]]) {
  test("Pekerja retensi memakai penghapusan objek Storage dan membaca hasil " + statusStorage, async () => {
    const { panggil, calls } = worker({ responsHapus: statusStorage });
    const response = await panggil(new Request("https://contoh.invalid", {
      method: "POST", headers: { "x-maintenance-cron": "otorisasi-fiktif" },
    }));
    assert.equal(response.status, diharapkan);
    assert.equal(calls[0][0], "https://contoh.invalid/rest/v1/rpc/hrd_foto_maintenance_kedaluwarsa");
    assert.equal(calls[1][0], "https://contoh.invalid/storage/v1/object/hrd-maintenance");
    assert.equal(calls[1][1].method, "DELETE");
    assert.deepEqual(JSON.parse(calls[1][1].body), { prefixes: ["foto-kedaluwarsa.jpg"] });
  });
}
