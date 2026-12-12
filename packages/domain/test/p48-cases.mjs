import assert from "node:assert/strict";
import { test } from "node:test";
import { nilaiHariAbsen, ringkasBulanAbsen } from "../src/hrd/rekap-absen.ts";

test("P48 memakai jam CK P47 dan tetap menahan temuan setelah Banding foto", () => {
  const hari = {
    tanggal: "2026-12-08",
    masuk: "07:00", pulang: "15:30", jadwal: "masuk", perlu_dicek: false,
    bagian_kosong: null, penolakan: null, banding: [],
    izin_hari: null, izin_sebagian: null, lembur: false,
    jam: {
      berlaku_mulai: "2026-11-17", jam_masuk: "07:00", jam_pulang: "15:00",
      toleransi_telat_menit: 5, batas_pulang_cepat_menit: 0, mode_lembur: "per_jam",
    },
  };
  assert.equal(nilaiHariAbsen(hari).lembur, true);
  assert.equal(nilaiHariAbsen({ ...hari, pulang: "14:00" }).pulangCepat, true);
  const menunggu = { ...hari, tanggal: "2026-12-09", perlu_dicek: true, banding: [
    { id: "uji", nomor: "B-1", rincian: "penolakan_absen", status: "Disetujui", tf2: false },
  ] };
  assert.deepEqual(ringkasBulanAbsen([hari,hari,menunggu], "2026-12", "2026-12-09"), {
    hadir: 1, telat: 0, menitTelat: 0, alpa: 0, izin: 0, sakit: 0, libur: 0, menit: 480, perluDicek: 1,
  });
});
