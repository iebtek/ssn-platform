import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  batasCheckPoint, galatTujuanRute, hariTahanLogistik, jamKeMenit, jarakMeterLogistik, masihBisaKirimOffline,
  ruteUntukHari, statusAkhirAmbil, statusCheckPoint, statusWaktuLogistik,
} from "../src/logistik.ts";

const rutin = { outlet: ["01", "02"], tiba: ["09:30", "12:30"] };

describe("P38 · rute dan CheckPoint", () => {
  it("Tidak jalan dan Diganti meniadakan rute pada tanggal tersebut", () => {
    for (const jenis of ["Tidak jalan", "Diganti"]) {
      assert.equal(ruteUntukHari(rutin, { jenis, outlet: [] }), null);
    }
  });

  it("Tambah rute mempertahankan jam rutin, menambah outlet unik, dan bisa menjadi rute mandiri", () => {
    const khusus = { outlet: ["02", "03", "04"], tiba: ["15:00", "16:00"] };
    const opsi = { jenis: "Tambah rute", outlet: khusus.outlet, rute: khusus };
    assert.equal(ruteUntukHari(rutin), rutin);
    const gabung = ruteUntukHari(rutin, opsi);
    assert.deepEqual(gabung, { outlet: ["01", "02", "03", "04"], tiba: ["09:30", "15:00", "16:00", "16:00"] });
    assert.deepEqual(ruteUntukHari(rutin, { jenis: "Tambah rute", outlet: ["01", "03"] }),
      { outlet: ["01", "02", "03"], tiba: ["09:30", "12:30", "12:30"] });
    assert.equal(batasCheckPoint(gabung, "03"), "16:00");
    assert.deepEqual(ruteUntukHari(rutin, { jenis: "Tambah rute", outlet: ["03"] }),
      { outlet: ["01", "02", "03"], tiba: ["09:30", "12:30", "12:30"] });
    assert.equal(ruteUntukHari(null, opsi), khusus);
    assert.equal(ruteUntukHari(null, { jenis: "Tambah rute", outlet: ["03"] }), null);
  });

  it("menandai jam yang tidak naik dan outlet ganda pada baris yang salah", () => {
    const pertama = { outlet: "01", tiba: "09:31" };
    assert.deepEqual(galatTujuanRute([pertama, { outlet: "02", tiba: "09:30" }, pertama]),
      ["", "Jam tiba harus setelah 09.31.", "Outlet ini sudah dipilih."]);
    assert.deepEqual(galatTujuanRute([pertama], [{ outlet: "02", tiba: "09:31" }]),
      ["Jam sudah dipakai oleh jadwal reguler."]);
    assert.deepEqual(galatTujuanRute([pertama, { outlet: "03", tiba: "16:00" }], [
      { outlet: "01", tiba: "15:00", tanggal: "04/01/2027" },
      { outlet: "02", tiba: "16:00", tanggal: "11/01/2027" },
    ], "khusus"), [
      "Outlet sudah ada dalam jadwal khusus tanggal 04/01/2027.",
      "Jam sudah dipakai oleh jadwal khusus tanggal 11/01/2027.",
    ]);
  });

  it("batas melekat pada outlet dan jadwal lama dapat memakai batas terakhir", () => {
    assert.equal(batasCheckPoint(rutin,  "02"), "12:30");
    assert.equal(batasCheckPoint(rutin,  "01"), "09:30");
    assert.equal(batasCheckPoint(rutin,  "03"), null);
    assert.equal(batasCheckPoint({ ...rutin, tiba: ["09:30"] },  "02"), "09:30");
    assert.equal(jamKeMenit("25:00"), null);
    assert.equal(statusWaktuLogistik("09:30", "09:30"), "Tepat");
    assert.equal(statusWaktuLogistik("09:31", "09:30"), "Telat");
    assert.equal(statusWaktuLogistik("09:31", null), "Di luar jadwal");
  });

  it("radius dan persetujuan tidak menghapus hasil perbandingan waktu", () => {
    assert.ok(Math.abs(jarakMeterLogistik({ lintang: 0, bujur: 0 }, { lintang: 0, bujur: 0.001 }) - 111) < 0.5);
    assert.equal(statusCheckPoint({ waktu: "Tepat", jarak: null, radius: 100 }), "Perlu dicek");
    assert.equal(statusCheckPoint({ waktu: "Telat", jarak: 101, radius: 100, keputusan: "Setujui" }), "Telat");
    assert.equal(statusCheckPoint({ waktu: "Tepat", jarak: 100, radius: 100 }), "Tepat");
    assert.equal(statusCheckPoint({ waktu: "Di luar jadwal", jarak: 10, radius: 100 }), "Perlu dicek");
    assert.equal(statusCheckPoint({ waktu: "Di luar jadwal", jarak: 10, radius: 100, keputusan: "Setujui" }), "Tepat");
    assert.equal(statusCheckPoint({ waktu: "Di luar jadwal", jarak: 10, radius: 100, keputusan: "Tolak" }), "Tidak dihitung");
    assert.equal(statusCheckPoint({ waktu: "Di luar jadwal", jarak: null, radius: 100, keputusan: "Setujui", dikecualikan: true }), "Tidak dihitung");
  });

  it("antrean offline hanya dalam jendela tiga hari", () => {
    assert.equal(masihBisaKirimOffline(0, hariTahanLogistik), true);
    assert.equal(masihBisaKirimOffline(0, hariTahanLogistik + 1), false);
    assert.equal(masihBisaKirimOffline(1, 0), false);
  });

  it("offline atau selisih lebih dari lima menit perlu diperiksa", () => {
    const dalamRadius = { waktu:"Tepat",jarak:10,radius:100 };
    assert.equal(statusCheckPoint({ ...dalamRadius,offline:true }), "Perlu dicek");
    assert.equal(statusCheckPoint({ ...dalamRadius,selisihJamDetik:301 }), "Perlu dicek");
    assert.equal(statusCheckPoint({ ...dalamRadius,selisihJamDetik:300 }), "Tepat");
    assert.equal(statusCheckPoint({ ...dalamRadius,offline:true,keputusan:"Setujui" }), "Tepat");
    assert.equal(statusCheckPoint({ ...dalamRadius,offline:true,dikecualikan:true }), "Tidak dihitung");
  });
});

describe("P38 · pengambilan", () => {
  const waktu = { tanggal: "2026-12-10", hariIni: "2026-12-10", sekarang: hariTahanLogistik };
  it("menunggu sampai akhir tanggal ambil dan diterima otomatis setelah tiga hari konfirmasi", () => {
    assert.equal(statusAkhirAmbil({ ...waktu, status: "Menunggu" }), "Menunggu");
    assert.equal(statusAkhirAmbil({ ...waktu, status: "Menunggu", hariIni: "2026-12-11" }), "Tidak terambil");
    assert.equal(statusAkhirAmbil({ ...waktu, status: "Menunggu konfirmasi", jamLapor: 1 }), "Menunggu konfirmasi");
    assert.equal(statusAkhirAmbil({ ...waktu, status: "Menunggu konfirmasi", jamLapor: 0 }), "Dikecualikan");
  });

  it("koreksi mendahului pengecualian, dan pembatalan dipertahankan", () => {
    assert.equal(statusAkhirAmbil({ ...waktu, status: "Terambil", ruteDikecualikan: true }), "Dikecualikan");
    assert.equal(statusAkhirAmbil({ ...waktu, status: "Dibatalkan", ruteDikecualikan: true }), "Dibatalkan");
    assert.equal(statusAkhirAmbil({ ...waktu, status: "Menunggu", ruteDikecualikan: true, koreksi: "Terambil" }), "Terambil");
    assert.equal(statusAkhirAmbil({ ...waktu, status: "Dalam perjalanan" }), "Dalam perjalanan");
    assert.equal(statusAkhirAmbil({ ...waktu, status: "Diserahkan" }), "Diserahkan");
    assert.equal(statusAkhirAmbil({ ...waktu, status: "Dalam perjalanan", koreksi: "Diserahkan" }), "Diserahkan");
  });
});
