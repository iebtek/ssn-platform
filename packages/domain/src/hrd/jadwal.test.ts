import { describe, expect, it } from "vitest";
import { cakupanPekanDraf, hitungJadwal, periksaJadwal, pekanDrafJadwal, statusPerbandinganJadwal, versiJadwalPada, type AnggotaJadwal } from "./jadwal";

const anggota: AnggotaJadwal = {
  id: "UJI-01", nama: "Karyawan Uji", jabatan: "Staff", outlet_asal: "01",
  jenis_kelamin: "Perempuan", tampil: true, pola: "1111001",
};

it.each([[0, 0, "Pas"], [0, null, null], [2, 3, "Kurang"], [4, 3, "Lebih"]] as const)(
  "membandingkan %s terjadwal dengan kebutuhan %s", (terjadwal, kebutuhan, status) => {
    expect(statusPerbandinganJadwal(terjadwal, kebutuhan)).toBe(status);
  },
);

it("menyatakan rentang berlaku terpisah dari tujuh hari simulasi lintas bulan", () => {
  expect(cakupanPekanDraf("2026-12-28", "2027-01-01")).toEqual({ akhir: "2027-01-03", sampai: "2026-12-31" });
  expect(cakupanPekanDraf("2026-12-14", null)).toEqual({ akhir: "2026-12-20", sampai: null });
});

describe("jadwal Outlet P49", () => {
  it("memilih tanggal terdekat, lalu revisi terbaru pada tanggal sama", () => {
    const versi = [
      { id: 4, berlaku_mulai: "2026-12-21" },
      { id: 3, berlaku_mulai: "2026-12-18" },
      { id: 1, berlaku_mulai: "2026-12-14" },
      { id: 2, berlaku_mulai: "2026-12-18" },
    ];
    expect(versiJadwalPada(versi, "2026-12-13")).toBeUndefined();
    expect(versiJadwalPada(versi, "2026-12-17")?.id).toBe(1);
    expect(versiJadwalPada(versi, "2026-12-20")?.id).toBe(3);
    expect(versiJadwalPada(versi, "2026-12-21")?.id).toBe(4);
  });

  it("memakai kemunculan hari pertama sejak draf mulai dan mengecualikan versi berikutnya", () => {
    const pekan = pekanDrafJadwal("2026-12-30", "2027-01-02");
    expect(pekan.map(({ tanggal }) => tanggal)).toEqual([
      "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03", "2027-01-04", "2027-01-05",
    ]);
    expect(pekan.map(({ indeks }) => indeks)).toEqual([2, 3, 4, 5, 6, 0, 1]);
    expect(pekan.map(({ diLuarDraf }) => diLuarDraf)).toEqual([
      null, null, null, "Versi berikutnya", "Versi berikutnya", "Versi berikutnya", "Versi berikutnya",
    ]);
    const mulaiSenin = pekanDrafJadwal("2026-12-28", null);
    expect(mulaiSenin.map(({ hari }) => hari)).toEqual(["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"]);
    expect(mulaiSenin.every(({ diLuarDraf }) => diLuarDraf === null)).toBe(true);
    expect(pekanDrafJadwal("2026-12-16", null).map(({ tanggal }) => tanggal)).toEqual([
      "2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19", "2026-12-20", "2026-12-21", "2026-12-22",
    ]);
  });

  it("menghitung hari aktif, mengecualikan freelance dan Tidak tampil, serta membulatkan ideal", () => {
    const orang = [anggota, { ...anggota, id: "2", tampil: false }, { ...anggota, id: "3", freelance: true }];
    expect(hitungJadwal(orang, [4, 4, 4, 4, 4, 5, 6])).toEqual({
      aktif: 1, terjadwal: [1, 1, 1, 1, 0, 0, 1], ideal: 7,
    });
    expect(hitungJadwal(orang, [4, 4, 4, 4, 4, 5, null]).ideal).toBeNull();
  });

  it("membedakan peringatan dan info serta mencocokkan tanggal penugasan lintas Outlet", () => {
    const hasil = periksaJadwal({
      anggota: [anggota, { ...anggota, id: "2", jabatan: "SPV", tampil: false, outlet_asal: "05", jenis_kelamin: null, pola: "1111110" }],
      outlet: "01", berlaku: "2026-12-18", liburBerurutan: true, butuh: [0, 0, 0, 0, 2, 0, 0],
      lintas: [
        { id: anggota.id, outlet_id: "03", tanggal: "2026-12-21" },
        { id: anggota.id, outlet_id: "02", tanggal: "2026-12-14" },
        { id: anggota.id, outlet_id: "04", tanggal: "2027-01-04" },
      ],
    });
    expect(hasil.perOrang).toEqual([
      { peringatan: ["Masuk juga di Outlet 03 pada 2026-12-21", "Masuk juga di Outlet 04 pada 2027-01-04"], info: [] },
      { peringatan: ["SPV/Wakil SPV perlu masuk Jumat–Minggu"], info: ["Tidak tampil", "Jenis kelamin belum diisi", "Outlet asal 05", "6 hari/minggu"] },
    ]);
    expect(hasil.perOutlet.hari).toContainEqual({ indeks: 4, tanpaPimpinan: true, jumatTanpaPerempuan: true, kurang: 2 });
  });

  it("menampilkan kode dan nama Outlet asal bila nama tersedia", () => {
    const hasil = periksaJadwal({
      anggota: [{ ...anggota, outlet_asal: "00" }, { ...anggota, id: "UJI-02", outlet_asal: "99" }],
      outlet: "01", outletDaftar: [{ id: "00", nama: "Central Kitchen" }],
      berlaku: "2026-12-21", lintas: [], liburBerurutan: false, butuh: [],
    });
    expect(hasil.perOrang.map((orang) => orang.info)).toEqual([
      ["Outlet asal 00-Central Kitchen"], ["Outlet asal 99"],
    ]);
  });

  it("mengecek libur berurutan lintas Minggu, ID bermasalah, dan tujuh hari kerja", () => {
    const periksa = (orang: AnggotaJadwal[]) => periksaJadwal({
      anggota: orang, outlet: "00", berlaku: "2026-12-18", lintas: [], liburBerurutan: true, butuh: [],
    });
    expect(periksa([{ ...anggota, pola: "0111110" }]).perOrang[0].peringatan).toEqual([]);
    expect(periksa([{ ...anggota, pola: "0101111" }]).perOrang[0].peringatan).toEqual(["Dua hari libur tidak berurutan"]);
    expect(periksa([anggota, { ...anggota, nama: "", pola: "1111111" }]).perOrang[1].peringatan)
      .toEqual(["ID tidak ditemukan di Data Karyawan", "ID ganda di jadwal Outlet", "Lebih dari 6 hari/minggu"]);
    expect(periksa([anggota]).perOutlet).toEqual({ pimpinanBelumLengkap: false, hari: [] });
  });
});
