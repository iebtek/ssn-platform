import { describe, expect, it } from "vitest";
import { alpaBerkah, bawaanBerkah, cakupanPenggantiBerkah, jendelaBerkah, nilaiBerkah, type KejadianAlpa } from "./seblak-berkah";

const [pertama, kedua] = jendelaBerkah("2027-01-01", bawaanBerkah, "2026-12-25");
const karyawan = { mulaiKerja: "2026-12-25", keluar: null, tidakTampil: false, outletDapat: true, reviewSebelumnya: null };
const alpa = (tanggal: string, status: KejadianAlpa["status"] = "alpa"): KejadianAlpa => ({ tanggal, status });
const hari = { jadwal: "masuk" as const, hadir: false, izinSah: false, bandingSah: false, absenPerluDicek: false, dibatalkan: false };

describe("Seblak Berkah", () => {
  it("memakai tanggal voucher terakhir yang sebenarnya, termasuk lintas tahun", () => {
    expect([pertama, kedua]).toEqual([
      { mulai: "2026-12-25", tanggal: "2027-01-08" },
      { mulai: "2027-01-08", tanggal: "2027-01-22" },
    ]);
    expect(jendelaBerkah("2027-02-01", { nominal: 20_000, jumlahVoucher: 1 }, "2027-01-22"))
      .toEqual([{ mulai: "2027-01-22", tanggal: "2027-02-12" }]);
  });

  it("satu voucher tetap pada Jumat kedua saat ada lima Jumat", () => {
    expect(jendelaBerkah("2027-01-01", { ...bawaanBerkah, jumlahVoucher: 1 }, "2026-12-25"))
      .toEqual([{ mulai: "2026-12-25", tanggal: "2027-01-08" }]);
  });

  it("mengukur 14 hari pada tanggal voucher dan hanya memblokir review Belum", () => {
    expect(nilaiBerkah(karyawan, pertama, [])).toBe("layak");
    expect(nilaiBerkah({ ...karyawan, mulaiKerja: "2026-12-26" }, pertama, [])).toBe("masa_kerja");
    expect(nilaiBerkah({ ...karyawan, reviewSebelumnya: "Belum" }, pertama, [])).toBe("review");
    expect(nilaiBerkah({ ...karyawan, reviewSebelumnya: "Sudah" }, pertama, [])).toBe("layak");
    expect(nilaiBerkah({ ...karyawan, keluar: pertama.tanggal }, pertama, [])).toBe("keluar");
    expect(nilaiBerkah({ ...karyawan, tidakTampil: true }, pertama, [])).toBe("tidak_tampil");
    expect(nilaiBerkah({ ...karyawan, outletDapat: false }, pertama, [])).toBe("outlet");
  });

  it("memasukkan batas awal, mengeluarkan tanggal voucher dan membawa dua alpa awal", () => {
    const catatan = [alpa("2026-12-24"), alpa("2026-12-25"), alpa("2027-01-07"), alpa("2027-01-22")];
    expect(nilaiBerkah(karyawan, pertama, catatan)).toBe("alpa");
    expect(nilaiBerkah(karyawan, kedua, catatan, pertama)).toBe("alpa");
    catatan[2].status = "dibatalkan";
    expect(nilaiBerkah(karyawan, kedua, catatan, pertama)).toBe("layak");
    expect(nilaiBerkah(karyawan, kedua, [...catatan, alpa("2027-01-08")], pertama)).toBe("alpa");
  });

  it("membatalkan alpa tanpa menghapus penghalang lain", () => {
    const batal = [alpa("2027-01-03", "dibatalkan")];
    expect(nilaiBerkah(karyawan, pertama, batal)).toBe("layak");
    expect(nilaiBerkah({ ...karyawan, reviewSebelumnya: "Belum" }, pertama, batal)).toBe("review");
  });

  it("hanya menilai hari terjadwal dan menghormati kehadiran, izin serta banding sah", () => {
    expect(alpaBerkah(hari)).toBe("alpa");
    expect(alpaBerkah({ ...hari, jadwal: null })).toBeNull();
    expect(alpaBerkah({ ...hari, jadwal: "libur" })).toBeNull();
    expect(alpaBerkah({ ...hari, hadir: true })).toBeNull();
    expect(alpaBerkah({ ...hari, izinSah: true })).toBeNull();
    expect(alpaBerkah({ ...hari, bandingSah: true })).toBeNull();
    expect(alpaBerkah({ ...hari, dibatalkan: true })).toBeNull();
    expect(alpaBerkah({ ...hari, absenPerluDicek: true })).toBe("perlu_dicek");
  });

  it.each(["GPS gagal", "masuk setelah pukul 20.00", "rentang kerja lebih dari 12 jam"])(
    "absen lengkap tetap memenuhi syarat ketika Perlu dicek karena %s",
    () => {
      const status = alpaBerkah({ ...hari, hadir: true, absenPerluDicek: true });
      expect(status).toBeNull();
      const kejadian = status ? [alpa("2027-01-06", status)] : [];
      expect(nilaiBerkah(karyawan, pertama, kejadian)).toBe("layak");
      expect(nilaiBerkah(karyawan, kedua, kejadian, pertama)).toBe("layak");
    },
  );

  it("menahan hasil ambigu ketika jumlah pengganti kurang", () => {
    expect(cakupanPenggantiBerkah(2, 0)).toBe("alpa");
    expect(cakupanPenggantiBerkah(2, 1)).toBe("perlu_dicek");
    expect(cakupanPenggantiBerkah(2, 2)).toBe("tertutup");
    expect(nilaiBerkah(karyawan, pertama, [alpa("2027-01-07", "perlu_dicek")])).toBe("perlu_dicek");
    expect(nilaiBerkah(karyawan, kedua, [alpa("2027-01-07", "perlu_dicek")], pertama)).toBe("layak");
    expect(nilaiBerkah(karyawan, kedua, [alpa("2027-01-06"), alpa("2027-01-07", "perlu_dicek")], pertama)).toBe("perlu_dicek");
  });
});
