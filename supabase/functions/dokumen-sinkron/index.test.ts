import assert from "node:assert/strict";
import { test } from "node:test";
import type { Kategori } from "./sumber.ts";

test("P24 · Edge melewati kategori nonaktif, membedakan kegagalan simpan dari hasil tersimpan, dan membedakan link kosong", async () => {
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
    assert.equal(pertama.hasil[0].galat, undefined);
    assert.equal(pertama.hasil[0].permintaan_gagal, "Dokumen uji tidak dapat disimpan.");
    assert.equal(pertama.hasil[1].jumlah, 1);
    assert.equal(tulis.filter((d) => d.kategori_id === "rusak").length, 1);
    assert.equal(tulis.find((d) => d.galat), undefined);
    assert.ok(!tulis.some((d) => d.kategori_id === "nonaktif"));

    env.delete("DOKUMEN_MODE");
    const kedua = await (await panggil({ kategori_id: "template" })).json();
    assert.deepEqual(kedua.hasil, [{ id: "template", nama: "template", berubah: false }]);
    assert.deepEqual(tulis.at(-1), { kategori_id: "template", sumber_drive_id: null, belum_diisi: true });

    const kunci = await crypto.subtle.generateKey(
      { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
      true, ["sign", "verify"],
    );
    const pkcs8 = await crypto.subtle.exportKey("pkcs8", kunci.privateKey);
    env.set("DOKUMEN_AKUN_ROBOT_JSON", JSON.stringify({
      client_email: ["robot-uji", "example.test"].join("@"),
      private_key: "-----BEGIN PRIVATE KEY-----" + Buffer.from(pkcs8).toString("base64") + "-----END PRIVATE KEY-----",
    }));
    const gambar = {
      body: { content: [{ paragraph: { elements: [{ inlineObjectElement: { inlineObjectId: "gambar" } }] } }] },
      inlineObjects: { gambar: { inlineObjectProperties: { embeddedObject: {
        imageProperties: { contentUri: "https://docs.google.com/gambar?signature=contoh" },
      } } } },
    };
    const jenisDocs = "application/vnd.google-apps.document";
    semua[2].drive_id = "folder-contoh";
    semua[3].drive_id = "template-lama";
    let peran = "manager";
    globalThis.fetch = async (input, init) => {
      const url = new URL(String(input));
      if (url.hostname === "oauth2.googleapis.com") return Response.json({ access_token: "otorisasi-tiruan" });
      if (url.hostname === "docs.google.com") return new Response("keterangan rahasia", { status: 403 });
      if (url.pathname.endsWith("/peran_saya")) return Response.json(peran);
      if (url.pathname.endsWith("/auth/v1/user")) return Response.json({ id: "pelaku-uji" });
      if (url.pathname.endsWith("/hrd_sumber_dokumen")) return Response.json(semua);
      if (url.pathname.endsWith("/hrd_simpan_sinkron_dokumen") || url.pathname.endsWith("/hrd_simpan_sumber_dokumen")) {
        tulis.push(JSON.parse(String(init?.body)).data);
        return Response.json(false);
      }
      if (url.pathname.endsWith("/files/template-baru")) {
        return Response.json({ id: "template-baru", name: "SPK Baru", mimeType: jenisDocs });
      }
      if (url.pathname.endsWith("/files/template-lama")) {
        return Response.json({ id: "template-lama", name: "SPK Lama", mimeType: jenisDocs });
      }
      if (url.pathname.endsWith("/documents/template-lama")) return Response.json({
        body: { content: [{ paragraph: { elements: [{ textRun: { content: "{{kolom_asing}}" } }] } }] },
      });
      if (url.pathname.endsWith("/files/folder-contoh")) {
        return Response.json({ id: "folder-contoh", name: "SOP", mimeType: "application/vnd.google-apps.folder" });
      }
      if (url.pathname.endsWith("/files")) return Response.json({ files: [
        { id: "dok-gagal", name: "Dokumen Gagal", mimeType: jenisDocs },
        { id: "dok-sukses", name: "Dokumen Sukses", mimeType: jenisDocs },
        { id: "file-lain", name: "File lain", mimeType: "application/pdf" },
      ] });
      if (url.pathname.endsWith("/documents/dok-sukses")) return Response.json({
        body: { content: [{ paragraph: { elements: [{ textRun: { content: "Isi contoh" } }] } }] },
      });
      if (/\/documents\/(dok-gagal|template-baru)$/.test(url.pathname)) return Response.json(gambar);
      throw new Error("Permintaan uji tidak dikenal.");
    };
    tulis.length = 0;
    const parsial = await (await panggil({ kategori_id: "baik" })).json();
    assert.equal(parsial.hasil[0].jumlah, 1);
    assert.equal(parsial.hasil[0].dilewati, 1);
    assert.equal(tulis.length, 1);
    assert.deepEqual(tulis[0].ditemukan, ["dok-gagal", "dok-sukses"]);
    assert.deepEqual(tulis[0].dokumen_gagal, [
      { nama: "Dokumen Gagal", galat: "Gambar di dokumen Dokumen Gagal gagal diunduh: status 403 dari docs.google.com." },
    ]);
    assert.doesNotMatch(JSON.stringify(tulis), /signature|otorisasi-tiruan|keterangan rahasia/);
    const masukan = { id: "template", aksi: "simpan", nama: "Template", template_spk: true,
      link: "https://docs.google.com/document/d/template-baru/edit" };
    const ganti = await panggil(masukan);
    assert.equal(ganti.status, 400);
    assert.match((await ganti.json()).galat, /SPK Baru.*status 403/);
    assert.equal(tulis.length, 1, "Gagal konversi tidak memanggil RPC pengganti template");
    peran = "inventory";
    assert.equal((await panggil(masukan)).status, 403);
    assert.equal(tulis.length, 1, "Peran tanpa akses tidak dapat menulis");
    peran = "manager";
    const template = await (await panggil({ kategori_id: "template" })).json();
    assert.equal(template.hasil[0].jumlah, 0);
    assert.equal(template.hasil[0].galat, "Template memuat kolom yang tidak dikenal.");
    assert.deepEqual(tulis.at(-1)?.ditemukan, ["template-lama"]);
    assert.equal((tulis.at(-1)?.berkas as unknown[]).length, 1, "Versi asing tetap bisa diperiksa di pratinjau");
  } finally {
    globalThis.fetch = fetchAsli;
    Reflect.deleteProperty(globalThis, "Deno");
  }
});
