import { expect, test } from "vitest";
import { susunOpnameHariIni, type BarisOpnameHariIni } from "./opname-jadwal";

const baris = (nama: string, ubah: Partial<BarisOpnameHariIni> = {}): BarisOpnameHariIni => ({
  jenis_item: "bahan", item_id: nama, nama, kategori: null, terakhir: null, draf_nomor: null,
  jadwal: { setiap: 1, periode: "minggu", hari: ["Senin", "Kamis"], urutan: "pertama", tanggal: 1, bulanan: "hari" },
  ...ubah,
});
const susun = (tanggal: string, semua: BarisOpnameHariIni[]) => susunOpnameHariIni({ tanggal, baris: semua, draf: null }, tanggal);

test("target mencakup bahan dan produk serta urut menurut status dan nama", () => {
  const hari = "2026-12-03";
  const hasil = susun(hari, [
    baris("Zat", { draf_nomor: "SO-2" }),
    baris("Saus", { jenis_item: "produk", terakhir: hari, draf_nomor: "SO-2" }),
    baris("Udang", { jadwal: { ...baris("").jadwal, periode: "hari" } }),
    baris("Botol"),
    baris("Kemasan", { jadwal: { ...baris("").jadwal, periode: "bulan", tanggal: 1, bulanan: "tanggal" } }),
    baris("Minyak", { terakhir: "2026-12-02", jadwal: { ...baris("").jadwal, hari: ["Selasa"] } }),
  ]);
  expect(hasil.baris.map(({ nama, status, jadwalTerlewat }) => [nama, status, jadwalTerlewat])).toEqual([
    ["Kemasan", "terlewat", "2026-12-01"], ["Botol", "belum", undefined],
    ["Udang", "belum", undefined], ["Zat", "draf", undefined], ["Saus", "sudah", undefined],
  ]);
  expect(hasil.hitung).toEqual({ sudah: 1, draf: 1, belum: 2, terlewat: 1, target: 4 });
});

test("jadwal berikutnya menghapus status terlewat, dan draf bukan opname final", () => {
  const p = baris("Dimsum", { jenis_item: "produk", draf_nomor: "SO-2" });
  const lewat = susun("2026-12-02", [p]);
  expect(lewat.baris[0]).toMatchObject({ status: "draf", jadwalTerlewat: "2026-11-30" });
  expect(lewat.hitung.target).toBe(0);
  const berikut = susun("2026-12-03", [{ ...p, draf_nomor: null }]);
  expect(berikut.baris[0]).toMatchObject({ status: "belum" });
  expect(berikut.baris[0]).not.toHaveProperty("jadwalTerlewat");
  expect(berikut.hitung.target).toBe(1);
});
