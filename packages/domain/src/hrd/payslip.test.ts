import { describe, expect, it } from "vitest";
import { bekukanPayslip, isiTemplatPayslip } from "./payslip";
import type { PegawaiTersaji } from "./rekap-gaji";

const hasil = { komponen: { tf1: 40000, tf2: 20000, total: 60000 } } as PegawaiTersaji["hasil"];
const nominal = { tf1: 40000, tf2: 20000, total: 60000 };
const orang: PegawaiTersaji = {
  id: "P58-UJI", nama: "Crew Uji", outlet_id: "01", outlet: "Outlet Uji", jabatan: "Crew",
  hasil, alasan: null, terlambat: [], nominal, ringkasanHadir: 2, bolehRinci: true,
};

describe("Payslip", () => {
  it("mengambil angka rekap dan mode lokasi tanpa metadata akses", () => {
    const isi = bekukanPayslip(orang);
    expect(isi).toMatchObject({ mode: "Outlet", nominalTercatat: nominal, hasil });
    expect(isi).not.toHaveProperty("bolehRinci");
    expect(bekukanPayslip({ ...orang, outlet_id: "00" })?.mode).toBe("CK");
  });

  it("menahan isi bila sumber hitung atau akses rincian tidak tersedia", () => {
    expect(bekukanPayslip({ ...orang, riwayatTransfer: true })).toBeNull();
    expect(bekukanPayslip({ ...orang, hasil: null })).toBeNull();
    expect(bekukanPayslip({ ...orang, bolehRinci: false })).toBeNull();
  });
});

it("mengisi templat WA dengan teks biasa dan tautan Payslip saya", () => {
  expect(isiTemplatPayslip("Kak {nama}, {periode}\\n{tautan}", {
    nama: "Nama {periode}", periode: "November 2026", tautan: "https://contoh.test/outlet/payslip-saya/",
  })).toBe("Kak Nama {periode}, November 2026\\nhttps://contoh.test/outlet/payslip-saya/");
});
