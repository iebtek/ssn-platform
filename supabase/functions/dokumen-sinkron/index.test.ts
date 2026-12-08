import assert from "node:assert/strict";
import { test } from "node:test";
import type { Kategori } from "./sumber.ts";

test("P24 · Edge melewati kategori nonaktif, menyimpan galat per kategori, dan membedakan link kosong", async () => {
  const kategori = (id: string, nama_lama: string | null, aktif = true, template_spk = false): Kategori =>
    ({ id, nama: id, nama_lama, aktif, template_spk, drive_id: null });
  const semua = [kategori("rusak", "Peraturan SN"), kategori("nonaktif", "SOP CK", false),
    kategori("baik", "SOP Outlet"), kategori("template", "Template", true, true)];
  const env = new Map([
    ["SUPABASE_URL", "http://127.0.0.1"], ["SUPABASE_SERVICE_ROLE_KEY", "uji-server"],
    ["SUPABASE_ANON_KEY", "uji-publik"], ["DOKUMEN_MODE", "contoh"],
  ]);
  const tulis: Record<string, unknown>[] = [];
  let proses!: (request: Request) => Promise<Response>;
  const fetchAsli = globalThis.fetch;
  Object.defineProperty(globalThis, "Deno", { configurable: true, value: {
    env: { get: (nama: string) => env.get(nama) },
    serve: (handler: typeof proses) => { proses = handler; },
  } });
  try {
    globalThis.fetch = async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith("/peran_saya")) return Response.json("manager");
      if (url.pathname.endsWith("/hrd_sumber_dokumen")) return Response.json(semua);
      assert.ok(url.pathname.endsWith("/hrd_simpan_sinkron_dokumen"));
      const { data } = JSON.parse(String(init?.body));
      tulis.push(data);
      return data.kategori_id === "rusak" && data.berkas
        ? Response.json({ code: "P0001", message: "Dokumen uji tidak dapat disimpan." }, { status: 400 })
        : Response.json(false);
    };
    await import("./index.ts");
    const panggil = (data: object) => proses(new Request("http://127.0.0.1", {
      method: "POST", headers: { authorization: "Bearer contoh" }, body: JSON.stringify(data),
    }));
    const pertama = await (await panggil({})).json();
    assert.deepEqual(pertama.hasil.map((d: { id: string }) => d.id), ["rusak", "baik", "template"]);
    assert.equal(pertama.hasil[0].galat, "Dokumen uji tidak dapat disimpan.");
    assert.equal(pertama.hasil[1].jumlah, 1);
    assert.equal(tulis.find((d) => d.galat)?.kategori_id, "rusak");
    assert.ok(!tulis.some((d) => d.kategori_id === "nonaktif"));

    env.delete("DOKUMEN_MODE");
    const kedua = await (await panggil({ kategori_id: "template" })).json();
    assert.deepEqual(kedua.hasil, [{ id: "template", nama: "template" }]);
    assert.deepEqual(tulis.at(-1), { kategori_id: "template", sumber_drive_id: null, belum_diisi: true });
  } finally {
    globalThis.fetch = fetchAsli;
    Reflect.deleteProperty(globalThis, "Deno");
  }
});
