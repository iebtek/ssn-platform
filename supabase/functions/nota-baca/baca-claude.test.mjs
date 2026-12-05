import { test } from "node:test";
import assert from "node:assert/strict";
import { bacaClaude, logPembacaan, model } from "./baca-claude.ts";

const penanda = ["uji", "khong"].join("-");
const foto = new Uint8Array([0, 1, 7, 50]);
const base64 = Buffer.from(foto).toString("base64");
const ambil = async () => new Response(foto);
const baca = (kirim, sumber = ambil, akses = penanda) => bacaClaude(["uji.jpg"], akses, sumber, kirim);
const takDipanggil = () => assert.fail("Permintaan seharusnya dilewati");
const hasil = (yakin) => ({ baris: [{ nama: "Telur uji", satuan: "pcs", jumlah: 10, harga: 22000, subtotal: 220000 }], total: 220000, yakin });
const api = (teks, stop_reason = "end_turn") => Response.json({
  stop_reason, usage: { input_tokens: 20, output_tokens: 40, tambahan: penanda },
  content: [{ type: "thinking" }, { type: "text", text: teks }],
});

test("P14z2 mengirim baris Faktur dan menolak ID asing dari respons AI", async () => {
  const faktur = [{ id: "telur", nama: "CK-Telur Ayam", satuan: "pcs", jumlah: 30, harga: 1000 }];
  const baris = { nama: "Telur Ayam", satuan: "kg", jumlah: 10, harga: 25200, subtotal: 252000, satuan_beda: true };
  const data = await bacaClaude(["uji.jpg"], penanda, ambil, async (_url, pilihan) => {
    const body = JSON.parse(pilihan.body);
    const prompt = body.messages[0].content.at(-1).text;
    assert.match(prompt, /"id":"telur","nama":"CK-Telur Ayam","satuan":"pcs","jumlah":30/);
    assert.doesNotMatch(prompt, /"harga":/);
    return api(JSON.stringify({ total: 504000, yakin: 1, baris: [
      { ...baris, faktur_baris_id: "telur" }, { ...baris, faktur_baris_id: "asing" },
    ] }));
  }, undefined, faktur);
  assert.deepEqual(data.hasil.baris.map((b) => [b.faktur_baris_id, b.satuan]), [["telur", "kg"], [null, "kg"]]);
  assert.equal(data.penyebab, "berhasil");
});

test("kunci kosong dan foto 404 terpisah", async () => {
  assert.equal((await baca(takDipanggil, takDipanggil, "")).penyebab, "kunci_kosong");
  const gagal = await baca(takDipanggil, async () => new Response(null, { status: 404 }));
  assert.equal(gagal.penyebab, "foto_gagal");
  assert.equal(gagal.status, 404);
});

for (const status of [400, 401, 429, 529]) test("API " + status + " tercatat tanpa isi sensitif", async (t) => {
  const log = t.mock.method(console, "error", () => {});
  const hasil = await baca(async () => Response.json({ error: { type: "galat_uji",
    message: "Galat uji " + penanda + " " + base64 + " " + "panjang ".repeat(60),
  } }, { status }));
  assert.equal(hasil.penyebab, "ai_ditolak");
  logPembacaan("upaya-uji", model, 1, hasil);
  assert.equal(log.mock.callCount(), 1);
  const [teks] = log.mock.calls[0].arguments;
  assert.ok(!teks.includes(penanda) && !teks.includes(base64));
  const data = JSON.parse(teks);
  assert.equal(data.status, status);
  assert.equal(data.upaya, "upaya-uji");
  assert.equal(data.error.type, "galat_uji");
  assert.equal(data.error.message.length, 300);
  assert.deepEqual(data.ukuran_foto_byte, [4]);
  assert.equal(data.jumlah_foto, 1);
});

for (const stop of ["max_tokens", "refusal"]) test(stop + " dicatat sebagai terpotong", async () => {
  const data = await baca(async () => api("", stop));
  assert.equal(data.penyebab, "ai_terpotong");
  assert.equal(data.stop_reason, stop);
  assert.deepEqual(data.usage, { input_tokens: 20, output_tokens: 40 });
});

test("JSON salah bentuk atau tidak dapat diurai berbeda dari 0 baris", async () => {
  for (const teks of ["{", "{}", '{"baris":[null],"total":null,"yakin":null}']) {
    assert.equal((await baca(async () => api(teks))).penyebab, "json_rusak");
  }
  assert.equal((await baca(async () => api('{"baris":[],"total":null,"yakin":0.3}'))).penyebab, "kosong");
});

for (const yakin of [0.3, 0.9]) test("hasil bernilai yakin " + yakin + " dipertahankan", async () => {
  const data = await baca(async (_url, req) => {
    const payload = JSON.parse(req.body);
    assert.equal(payload.max_tokens, 16000);
    assert.equal(payload.output_config.effort, "low");
    assert.equal(payload.output_config.format.type, "json_schema");
    assert.equal(payload.model, model);
    assert.equal(payload.messages[0].content[0].source.data, base64);
    return api(JSON.stringify(hasil(yakin)));
  });
  assert.equal(data.penyebab, yakin < 0.5 ? "yakin_rendah" : "berhasil");
  assert.deepEqual(data.hasil, hasil(yakin));
});
