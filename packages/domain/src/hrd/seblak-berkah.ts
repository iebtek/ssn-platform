const hariMs = 86_400_000;

export type AplikasiBerkah = "ShopeeFood" | "GoFood" | "GrabFood";

export const dompetBerkah = {
  ShopeeFood: "ShopeePay",
  GoFood: "GoPay",
  GrabFood: "OVO",
} as const satisfies Record<AplikasiBerkah, string>;

export type JumlahVoucherBerkah = 1 | 2;

export type AturanBerkah = {
  nominal: number;
  jumlahVoucher: JumlahVoucherBerkah;
};

export const bawaanBerkah: AturanBerkah = { nominal: 20_000, jumlahVoucher: 2 };

export function tanggalVoucherBerkah(bulan: string, voucher: JumlahVoucherBerkah): string {
  const awal = new Date(bulan + "T00:00:00Z");
  awal.setUTCDate(1 + (5 - awal.getUTCDay() + 7) % 7 + 7 * (2 * voucher - 1));
  return awal.toISOString().slice(0, 10);
}

export function jendelaBerkah(bulan: string, aturan: AturanBerkah, terakhir: string) {
  const voucher = aturan.jumlahVoucher === 1 ? [1] as const : [1, 2] as const;
  return voucher.map((nomor) => {
    const tanggal = tanggalVoucherBerkah(bulan, nomor);
    const jendela = { mulai: terakhir, tanggal };
    terakhir = tanggal;
    return jendela;
  });
}

export type HariBerkah = {
  jadwal: "masuk" | "libur" | null;
  hadir: boolean; // Absen masuk dan pulang lengkap tanpa penolakan efektif.
  izinSah: boolean;
  bandingSah: boolean;
  absenPerluDicek: boolean;
  dibatalkan: boolean;
};

export function alpaBerkah(hari: HariBerkah): "alpa" | "perlu_dicek" | null {
  if (hari.jadwal !== "masuk" || hari.hadir || hari.izinSah || hari.bandingSah || hari.dibatalkan) return null;
  return hari.absenPerluDicek ? "perlu_dicek" : "alpa";
}

export function cakupanPenggantiBerkah(kosong: number, pengganti: number) {
  if (pengganti >= kosong) return "tertutup";
  return pengganti > 0 ? "perlu_dicek" : "alpa";
}

export type KejadianAlpa = { tanggal: string; status: "alpa" | "perlu_dicek" | "dibatalkan" };
type JendelaBerkah = { mulai: string; tanggal: string };
type KaryawanBerkah = {
  mulaiKerja: string | null;
  keluar: string | null;
  tidakTampil: boolean;
  outletDapat: boolean;
  reviewSebelumnya: "Sudah" | "Belum" | null;
};

export type HasilBerkah = "layak" | "outlet" | "keluar" | "tidak_tampil" | "masa_kerja" | "review" | "alpa" | "perlu_dicek";

export function nilaiBerkah(karyawan: KaryawanBerkah, voucher: JendelaBerkah, alpa: KejadianAlpa[],
  pertama?: JendelaBerkah): HasilBerkah {
  if (!karyawan.outletDapat) return "outlet";
  if (karyawan.keluar && karyawan.keluar <= voucher.tanggal) return "keluar";
  if (karyawan.tidakTampil) return "tidak_tampil";
  if (karyawan.mulaiKerja && Date.parse(voucher.tanggal) - Date.parse(karyawan.mulaiKerja) < 14 * hariMs) return "masa_kerja";
  if (karyawan.reviewSebelumnya === "Belum") return "review";

  function hitung(jendela: JendelaBerkah) {
    const kejadian = alpa.filter(({ tanggal }) => tanggal >= jendela.mulai && tanggal < jendela.tanggal);
    return {
      pasti: kejadian.filter(({ status }) => status === "alpa").length,
      perluDicek: kejadian.filter(({ status }) => status === "perlu_dicek").length,
    };
  }

  const sekarang = hitung(voucher);
  const awal = pertama ? hitung(pertama) : { pasti: 0, perluDicek: 0 };
  if (sekarang.pasti > 0 || awal.pasti >= 2) return "alpa";
  if (sekarang.perluDicek > 0 || awal.pasti + awal.perluDicek >= 2) return "perlu_dicek";
  return "layak";
}
