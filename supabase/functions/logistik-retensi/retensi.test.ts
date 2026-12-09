import assert from "node:assert/strict";
import test from "node:test";
import { bersihkanFoto } from "./retensi.ts";

const konfigurasi = { pemicu:"simulasi",akses:"simulasi",alamat:"https://contoh.invalid" };
const jalur = "00000000-0000-0000-0000-000000000001/00000000-0000-0000-0000-000000000002.jpg";
const req = (pemicu: string) => new Request(konfigurasi.alamat,{ method:"POST",headers:{"x-logistik-cron":pemicu} });

test("pemicu tidak sah berhenti sebelum membaca atau menghapus", async () => {
  const hasil = await bersihkanFoto(req("salah"),konfigurasi,() => { throw new Error("Tidak boleh dipanggil"); });
  assert.equal(hasil.status,403);
});

test("hanya jalur kedaluwarsa dari bucket privat diteruskan ke Storage API", async () => {
  const panggilan: string[] = [];
  const hasil = await bersihkanFoto(req("simulasi"),konfigurasi,async (url,opsi) => {
    panggilan.push(new URL(String(url)).pathname);
    if (opsi?.method === "POST") return Response.json([jalur]);
    assert.equal(opsi?.method,"DELETE");
    assert.deepEqual(JSON.parse(String(opsi.body)),{ prefixes:[jalur] });
    return Response.json([{ name:jalur }]);
  });
  assert.deepEqual(panggilan,["/rest/v1/rpc/hrd_foto_logistik_kedaluwarsa","/storage/v1/object/hrd-logistik"]);
  assert.deepEqual(await hasil.json(),{ dihapus:1 });
});

test("kegagalan Storage dilaporkan tanpa isi respons atau jalur foto", async () => {
  const hasil = await bersihkanFoto(req("simulasi"),konfigurasi,async (_,opsi) =>
    opsi?.method === "POST" ? Response.json([jalur]) : new Response(jalur,{status:500}));
  assert.equal(hasil.status,502);
  assert.deepEqual(await hasil.json(),{galat:"Pembersihan foto belum berhasil."});
});
