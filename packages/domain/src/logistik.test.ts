import { describe, expect, it } from "vitest";
import {
  batasCheckPoint, hariTahanLogistik, jamKeMenit, jarakMeterLogistik, masihBisaKirimOffline,
  ruteUntukHari, statusAkhirAmbil, statusCheckPoint, statusWaktuLogistik,
} from "./logistik";

const rutin = { outlet: ["01", "02"], berangkat: "09:00", tiba: ["09:30", "12:30"] };

describe("P38 · rute dan CheckPoint", () => {
  it("Tidak jalan dan Diganti meniadakan rute pada tanggal tersebut", () => {
    for (const jenis of ["Tidak jalan", "Diganti"] as const) {
      expect(ruteUntukHari(rutin, { jenis, outlet: [] })).toBeNull();
    }
  });

  it("Tambah rute mempertahankan jam rutin, menambah outlet unik, dan bisa menjadi rute mandiri", () => {
    const opsi = { jenis: "Tambah rute", outlet: ["02", "03"], rute: rutin } as const;
    expect(ruteUntukHari(rutin)).toBe(rutin);
    expect(ruteUntukHari(rutin, opsi)).toEqual({ ...rutin, outlet: ["01", "02", "03"] });
    expect(ruteUntukHari(null, opsi)).toBe(rutin);
    expect(ruteUntukHari(null, { jenis: "Tambah rute", outlet: ["03"] })).toBeNull();
  });

  it("urutan kedatangan menentukan batas, dan urutan tambahan memakai batas terakhir", () => {
    expect(batasCheckPoint(rutin, "Berangkat", "00", 0)).toBe("09:00");
    expect(batasCheckPoint(rutin, "Tiba", "02", 1)).toBe("09:30");
    expect(batasCheckPoint(rutin, "Tiba", "01", 3)).toBe("12:30");
    expect(batasCheckPoint(rutin, "Tiba", "03", 2)).toBeNull();
    expect(batasCheckPoint(rutin, "Tiba", "02", 0)).toBeNull();
    expect(batasCheckPoint(null, "Berangkat", "00", 0)).toBeNull();
    expect(jamKeMenit("25:00")).toBeNull();
    expect(statusWaktuLogistik("09:30", "09:30")).toBe("Tepat");
    expect(statusWaktuLogistik("09:31", "09:30")).toBe("Telat");
    expect(statusWaktuLogistik("09:31", null)).toBe("Di luar jadwal");
  });

  it("radius dan persetujuan tidak menghapus hasil perbandingan waktu", () => {
    expect(jarakMeterLogistik({ lintang: 0, bujur: 0 }, { lintang: 0, bujur: 0.001 })).toBeCloseTo(111, 0);
    expect(statusCheckPoint({ waktu: "Tepat", jarak: null, radius: 100 })).toBe("Perlu dicek");
    expect(statusCheckPoint({ waktu: "Telat", jarak: 101, radius: 100, keputusan: "Setujui" })).toBe("Telat");
    expect(statusCheckPoint({ waktu: "Tepat", jarak: 100, radius: 100 })).toBe("Tepat");
    expect(statusCheckPoint({ waktu: "Di luar jadwal", jarak: 10, radius: 100 })).toBe("Perlu dicek");
    expect(statusCheckPoint({ waktu: "Di luar jadwal", jarak: 10, radius: 100, keputusan: "Setujui" })).toBe("Tepat");
    expect(statusCheckPoint({ waktu: "Di luar jadwal", jarak: 10, radius: 100, keputusan: "Tolak" })).toBe("Tidak dihitung");
    expect(statusCheckPoint({ waktu: "Di luar jadwal", jarak: null, radius: 100, keputusan: "Setujui", dikecualikan: true })).toBe("Tidak dihitung");
  });

  it("antrean offline hanya dalam jendela tiga hari", () => {
    expect(masihBisaKirimOffline(0, hariTahanLogistik)).toBe(true);
    expect(masihBisaKirimOffline(0, hariTahanLogistik + 1)).toBe(false);
    expect(masihBisaKirimOffline(1, 0)).toBe(false);
  });

  it("offline atau selisih lebih dari lima menit perlu diperiksa", () => {
    const dalamRadius = { waktu:"Tepat",jarak:10,radius:100 } as const;
    expect(statusCheckPoint({ ...dalamRadius,offline:true })).toBe("Perlu dicek");
    expect(statusCheckPoint({ ...dalamRadius,selisihJamDetik:301 })).toBe("Perlu dicek");
    expect(statusCheckPoint({ ...dalamRadius,selisihJamDetik:300 })).toBe("Tepat");
    expect(statusCheckPoint({ ...dalamRadius,offline:true,keputusan:"Setujui" })).toBe("Tepat");
    expect(statusCheckPoint({ ...dalamRadius,offline:true,dikecualikan:true })).toBe("Tidak dihitung");
  });
});

describe("P38 · pengambilan", () => {
  const waktu = { tanggal: "2026-12-10", hariIni: "2026-12-10", sekarang: hariTahanLogistik };
  it("menunggu sampai akhir tanggal ambil dan diterima otomatis setelah tiga hari konfirmasi", () => {
    expect(statusAkhirAmbil({ ...waktu, status: "Menunggu" })).toBe("Menunggu");
    expect(statusAkhirAmbil({ ...waktu, status: "Menunggu", hariIni: "2026-12-11" })).toBe("Tidak terambil");
    expect(statusAkhirAmbil({ ...waktu, status: "Menunggu konfirmasi", jamLapor: 1 })).toBe("Menunggu konfirmasi");
    expect(statusAkhirAmbil({ ...waktu, status: "Menunggu konfirmasi", jamLapor: 0 })).toBe("Dikecualikan");
  });

  it("koreksi mendahului pengecualian, dan pembatalan dipertahankan", () => {
    expect(statusAkhirAmbil({ ...waktu, status: "Terambil", ruteDikecualikan: true })).toBe("Dikecualikan");
    expect(statusAkhirAmbil({ ...waktu, status: "Dibatalkan", ruteDikecualikan: true })).toBe("Dibatalkan");
    expect(statusAkhirAmbil({ ...waktu, status: "Menunggu", ruteDikecualikan: true, koreksi: "Terambil" })).toBe("Terambil");
  });
});
