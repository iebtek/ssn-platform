import { periksaTumpangTindih, type Kategori } from "./sumber.ts";

import assert from "node:assert/strict";
import { test } from "node:test";
import { idLinkGoogle, sumberGoogle, type BerkasDrive } from "./google.ts";

const folder = (id: string): BerkasDrive => ({ id, name: id, mimeType: "application/vnd.google-apps.folder" });
const dok = (id: string): BerkasDrive => ({ id, name: id, mimeType: "application/vnd.google-apps.document" });

function apiUji(files: Record<string, BerkasDrive[]>) {
  const dilihat: string[] = [];
  const tiruan: typeof fetch = async (input) => {
    const url = new URL(String(input));
    assert.equal(url.hostname, "www.googleapis.com", "Uji link tidak membaca isi Google Docs");
    const induk = url.searchParams.get("q")?.match(/'([^']+)' in parents/)?.[1];
    if (!induk) return Response.json(folder("awal"));
    dilihat.push(induk);
    return Response.json({ files: files[induk] ?? [] });
  };
  return { api: sumberGoogle("uji-lokal", AbortSignal.timeout(1000), tiruan), dilihat };
}

test("P24 · normalisasi bentuk link umum dan tolak sumber asing", () => {
  assert.equal(idLinkGoogle("https://drive.google.com/drive/u/0/folders/folder-uji?usp=sharing", false), "folder-uji");
  assert.equal(idLinkGoogle("https://docs.google.com/document/d/template-uji/edit", true), "template-uji");
  assert.throws(() => idLinkGoogle("https://example.org/drive/folders/folder-uji", false), /bukan folder/);
  assert.throws(() => idLinkGoogle("https://docs.google.com/document/d/template-uji/edit", false), /bukan folder/);
});

test("P24 · empat lapis subfolder, hitung non-Docs, dan lewati lapis kelima", async () => {
  const { api, dilihat } = apiUji({
    awal: [dok("pertama"), folder("a"), { id: "lain", name: "lain", mimeType: "image/png" }],
    a: [folder("b")], b: [folder("c")], c: [folder("d")], d: [dok("keempat"), folder("e")], e: [dok("tidak-dibaca")],
  });
  const hasil = await api.daftar(await api.sumber("awal", false), false);
  assert.deepEqual(hasil.dokumen.map((d) => d.id), ["pertama", "keempat"]);
  assert.equal(hasil.dilewati, 1);
  assert.deepEqual(dilihat, ["awal", "a", "b", "c", "d"]);
});

test("P24 · tolak listing di atas 200 atau tidak lengkap", async () => {
  const { api } = apiUji({ awal: Array.from({ length: 201 }, (_, i) => dok(String(i))) });
  await assert.rejects(api.daftar(folder("awal"), false), /Maksimal 200/);
  const takLengkap = sumberGoogle("uji-lokal", AbortSignal.timeout(1000),
    async () => Response.json({ incompleteSearch: true, files: [] }));
  await assert.rejects(takLengkap.daftar(folder("awal"), false), /belum lengkap/);
});

test("P24 · bedakan sumber tidak ditemukan, izin, dan jenis salah", async () => {
  for (const [status, galat] of [[403, /Pelihat/], [404, /tidak ditemukan/]] as const) {
    const api = sumberGoogle("uji-lokal", AbortSignal.timeout(1000), async () => new Response(null, { status }));
    await assert.rejects(api.sumber("awal", false), galat);
  }
  const { api } = apiUji({});
  await assert.rejects(api.sumber("awal", true), /bukan dokumen/);
});

test("P24 · link Google Docs profil dan galat kuota 403", async () => {
  assert.equal(idLinkGoogle("https://docs.google.com/document/u/0/d/contoh/edit", true), "contoh");
  const api = sumberGoogle("uji-lokal", AbortSignal.timeout(1000), async () =>
    Response.json({ error: { errors: [{ reason: "userRateLimitExceeded" }] } }, { status: 403 }));
  await assert.rejects(api.sumber("awal", false), /Batas permintaan/);
});

test("P24 · periksa link sama dan dua arah folder bersarang; lewati sumber rusak dengan peringatan", async () => {
  const kategori = (id: string, aktif = true): Kategori =>
    ({ id, nama: id, nama_lama: null, aktif, drive_id: id, template_spk: false });
  const api = {
    sumber: async (id: string) => {
      if (id === "rusak" || id === "nonaktif") throw new Error("Tidak terbaca");
      return folder(id);
    },
    induk: async (file: BerkasDrive) => new Set(file.id === "anak" ? ["induk"] : []),
  };
  for (const [baru, lama] of [["induk", "induk"], ["anak", "induk"], ["induk", "anak"]]) {
    await assert.rejects(periksaTumpangTindih(api, [kategori(lama)], folder(baru), false), /bertumpuk/);
  }
  assert.deepEqual(await periksaTumpangTindih(api, [kategori("rusak"), kategori("nonaktif", false)], folder("baru"), false),
    ["Sumber rusak belum bisa diperiksa untuk tumpang tindih."]);
});
