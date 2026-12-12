import { test } from "node:test";
import assert from "node:assert/strict";
import { GalatPeriode, handlerPeriode } from "./handler.ts";

const bulan = "2026-11-01";
const tanda = "0".repeat(32);
const kirim = (aksi: string, peran?: string, extra: Record<string, unknown> = {}) => new Request(
  "http://localhost/periode-gaji", { method: "POST", headers: peran ? { authorization: "Bearer " + peran } : {},
    body: JSON.stringify({ bulan, aksi, tanda, ...extra }) });
const aktor = async (token: string) => ({ id: "penguji", peran: token.replace("Bearer ", "") });

test("menolak tanpa sesi dan Crew sebelum akses database", async () => {
  const handler = handlerPeriode({ aktor, periode: () => { throw new Error("tidak seharusnya dibaca"); } });
  assert.equal((await handler(kirim("baca"))).status, 401);
  assert.equal((await handler(kirim("baca", "crew"))).status, 403);
  assert.equal((await handler(kirim("tutup", "finance"))).status, 403);
  assert.equal((await handler(kirim("tutup", "owner", { tanda: "salah" }))).status, 400);
});

test("keputusan penutupan diteruskan untuk Owner, Manager dan HRD; Finance hanya membaca", async () => {
  const handler = handlerPeriode({
    aktor,
    periode: async (bulan, akun, tanda) => ({ bulan, akun, tanda }),
  });
  for (const peran of ["owner", "manager", "hrd"]) {
    const hasil = await handler(kirim("tutup", peran));
    assert.equal(hasil.status, 200);
    assert.deepEqual(await hasil.json(), { bulan, akun: "penguji", tanda });
  }
  const hasil = await handler(kirim("baca", "finance", { aktor: "palsu" }));
  assert.equal(hasil.headers.get("cache-control"), "no-store");
  assert.deepEqual(await hasil.json(), { bulan, akun: "penguji", tanda: null });
});

test("menyampaikan konflik sumber tanpa meneruskan detail tak terduga", async () => {
  const handler = handlerPeriode({
    aktor, periode: async () => { throw new GalatPeriode("Sumber periode berubah.", 409); },
  });
  const hasil = await handler(kirim("tutup", "hrd"));
  assert.equal(hasil.status, 409);
  assert.deepEqual(await hasil.json(), { pesan: "Sumber periode berubah." });
});
