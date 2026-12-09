import { periksaTumpangTindih, type Kategori } from "./sumber.ts";

import assert from "node:assert/strict";
import { test } from "node:test";
import { siapkanBerkas } from "./siapkan-berkas.ts";
import { idLinkGoogle, sumberGoogle, unduhGambarGoogle, type BerkasDrive } from "./google.ts";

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

test("Gambar Docs boleh diunduh lewat HTTPS pada host Google", async () => {
  const server = ["docs.google.com", "lh7-rt.docs.google.com", "lh3.googleusercontent.com", "www.googleapis.com"];
  for (const hostname of server) {
    const isi = new Response("gambar uji", { headers: { "content-type": "image/png" } });
    const hasil = await unduhGambarGoogle(`https://${hostname}/gambar?uji=contoh`, "Panduan Uji", new AbortController().signal, undefined,
      async (alamat, opsi) => {
        assert.equal(new URL(String(alamat)).hostname, hostname);
        assert.equal(opsi?.redirect, "manual");
        assert.ok(opsi?.signal);
        return isi;
      });
    assert.equal(hasil, isi);
  }
});

test("Alamat gambar yang ditolak hanya menyebut judul dan hostname", async (t) => {
  const batas = new AbortController().signal;
  const larangan = [
    ["https://bukan-google.example/gambar?uji=contoh", "bukan-google.example"],
    ["https://docs.google.com.example/gambar", "docs.google.com.example"],
    ["https://bukandocs.google.com/gambar", "bukandocs.google.com"],
    ["https://drive.google.com/gambar", "drive.google.com"],
    ["https://docs.google.com@bukan-google.example/gambar", "bukan-google.example"],
    ["http://docs.google.com/gambar", "docs.google.com"],
    ["https://docs.google.com:443/gambar", "docs.google.com"],
    ["https://docs.google.com:8443/gambar", "docs.google.com"],
    ["https://uji:contoh@docs.google.com/gambar", "docs.google.com"],
    ["alamat rusak?uji=contoh", "tidak diketahui"],
  ];
  const minta = t.mock.fn<typeof fetch>();
  for (const [alamat, hostname] of larangan) {
    await assert.rejects(unduhGambarGoogle(alamat, "Panduan Uji", batas, undefined, minta),
      { message: `Gambar di dokumen Panduan Uji ditolak: server ${hostname}.` });
  }
  assert.equal(minta.mock.callCount(), 0);
});

test("Galat transport gambar tidak meneruskan URL bertanda tangan", async () => {
  const alamat = "https://lh7-rt.docs.google.com/gambar?uji=contoh";
  await assert.rejects(unduhGambarGoogle(alamat, "Panduan Uji", new AbortController().signal, undefined, async () => {
    throw new Error("Permintaan gagal: " + alamat);
  }), { message: "Gambar di dokumen Panduan Uji gagal diunduh: koneksi ke lh7-rt.docs.google.com terputus." });
});

const gambar = () => new Response("gambar uji", { headers: { "content-type": "image/png" } });
const bergeser = (location: string) => new Response(null, { status: 302, headers: { location } });

test("BUG-15 · tiga pengalihan HTTPS Google diikuti secara manual", async () => {
  const awal = "https://docs.google.com/gambar";
  const tujuan = ["https://lh3.googleusercontent.com/satu", "/dua", "//www.googleapis.com/tiga"];
  const jejak: string[] = [];
  const hasil = await unduhGambarGoogle(awal, "Panduan Uji", new AbortController().signal, "tiruan",
    async (alamat, opsi) => {
      assert.equal(opsi?.redirect, "manual");
      assert.equal(new Headers(opsi?.headers).has("authorization"), false);
      jejak.push(String(alamat));
      return jejak.length <= tujuan.length ? bergeser(tujuan[jejak.length - 1]) : gambar();
    });
  assert.equal(await hasil.text(), "gambar uji");
  assert.deepEqual(jejak, [awal, "https://lh3.googleusercontent.com/satu",
    "https://lh3.googleusercontent.com/dua", "https://www.googleapis.com/tiga"]);
});

test("BUG-15 · pengalihan ke host lain, port, atau kredensial ditolak sebelum fetch", async () => {
  const awal = "https://docs.google.com/gambar";
  for (const [tujuan, host] of [
    ["https://luar.example/gambar?uji=contoh", "luar.example"],
    ["//docs.google.com:443/gambar", "docs.google.com"],
    ["/\t/docs.google.com:443/gambar", "docs.google.com"],
    ["https://uji:contoh@docs.google.com/gambar", "docs.google.com"],
    ["http://docs.google.com/gambar", "docs.google.com"],
  ]) {
    let panggilan = 0;
    await assert.rejects(unduhGambarGoogle(awal, "Panduan Uji", new AbortController().signal, "tiruan",
      async (alamat, opsi) => {
        assert.equal(String(alamat), awal);
        panggilan++;
        const berizin = new Headers(opsi?.headers).has("authorization");
        return berizin ? bergeser(tujuan) : new Response(null, { status: 403 });
      }), { message: `Gambar di dokumen Panduan Uji gagal diunduh: pengalihan ke server ${host} ditolak.` });
    assert.equal(panggilan, 2);
  }
});

test("BUG-15 · hanya satu percobaan berizin dan berhenti pada batas pengalihan", async () => {
  const awal = "https://docs.google.com/gambar";
  for (const status of [401, 403]) {
    let jumlah = 0;
    const hasil = await unduhGambarGoogle(awal, "Panduan Uji", new AbortController().signal, "tiruan",
      async (_alamat, opsi) => {
        const token = new Headers(opsi?.headers).get("authorization");
        if (++jumlah === 1) {
          assert.equal(token, null);
          return new Response(null, { status });
        }
        assert.equal(token, "Bearer tiruan");
        return gambar();
      });
    assert.equal(await hasil.text(), "gambar uji");
    assert.equal(jumlah, 2);
  }
  let izin = 0;
  await assert.rejects(unduhGambarGoogle(awal, "Panduan Uji", new AbortController().signal, "tiruan",
    async (_alamat, opsi) => {
      if (new Headers(opsi?.headers).has("authorization")) izin++;
      return new Response(null, { status: 403 });
    }), /status 403 dari docs\.google\.com\.$/);
  assert.equal(izin, 1);
  let lompatan = 0;
  await assert.rejects(unduhGambarGoogle(awal, "Panduan Uji", new AbortController().signal, undefined,
    async () => bergeser("/gambar/" + ++lompatan)), /lebih dari 3 pengalihan\.$/);
  assert.equal(lompatan, 4);
});

test("BUG-15 · pesan gambar tidak membocorkan alamat atau respons dan dokumen lain tetap siap", async () => {
  const awal = "https://docs.google.com/gambar?uji=contoh";
  const nama = "Panduan Uji";
  const batas = new AbortController().signal;
  await assert.rejects(unduhGambarGoogle(awal, nama, batas, undefined, async () => new Response("uji=contoh", {
    headers: { "content-type": "text/html" },
  })), { message: "Gambar di dokumen Panduan Uji gagal diunduh: bukan gambar." });
  await assert.rejects(unduhGambarGoogle(awal, nama, AbortSignal.abort(), undefined, async () => {
    throw new Error(awal);
  }), { message: "Gambar di dokumen Panduan Uji gagal diunduh: waktu habis." });
  const hasil = await siapkanBerkas([
    { id: "sop1", nama, dokumen: awal }, { id: "sop2", nama: "Panduan Lain", dokumen: null },
  ], async ({ dokumen: alamat, nama: judul }) => {
    if (alamat) await unduhGambarGoogle(alamat, judul, batas, undefined,
      async () => new Response(awal, { status: 403 }));
    return [{ jenis: "paragraf", teks: "Panduan contoh" }];
  }, batas);
  assert.deepEqual(hasil, {
    berkas: [{ drive_id: "sop2", judul: "Panduan Lain", isi: [{ jenis: "paragraf", teks: "Panduan contoh" }] }],
    gagal: [{ nama, galat: "Gambar di dokumen Panduan Uji gagal diunduh: status 403 dari docs.google.com." }],
  });
});
