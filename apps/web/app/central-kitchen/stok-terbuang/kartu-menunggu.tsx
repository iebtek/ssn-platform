"use client";

import { ClipboardCheck } from "lucide-react";
import { formatNumber } from "@ssn/domain";
import { KartuRingkasHariIni } from "../_bersama/kartu-ringkas-hari-ini";
import { TabelKartuRingkas, tanggalRingkas } from "../_bersama/kartu-ringkas-bertab";

export function KartuMenungguTerbuang({ dokumen, buka }: {
  dokumen?: readonly { id: string; nomor: string; tanggal: string; barang: unknown[] | null }[];
  buka: (id: string) => void;
}) {
  const jumlah = dokumen?.length ?? 0;
  return <KartuRingkasHariIni
    kunci="ck-terbuang-menunggu"
    judul="Menunggu persetujuan"
    ikon={<ClipboardCheck aria-hidden />}
    keteranganBolehTurun
    keterangan={jumlah > 0 && <span className="max-md:hidden"><span aria-hidden>· </span>Dokumen stok terbuang</span>}
    nilai={jumlah}
    satuan="dokumen"
    segmen={[{ label: "menunggu", jumlah, warna: "warning" }]}
    catatanKosong={dokumen?.length === 0 ? "Tidak ada dokumen yang menunggu persetujuan." : undefined}
    memuat={!dokumen}
  >
    {!!jumlah && <TabelKartuRingkas
      judul="Dokumen menunggu persetujuan"
      kolom={["Nomor", "Tanggal", "Total barang"]}
      kolomAngka={["Total barang"]}
      sembunyikanHP={["Total barang"]}
      rows={(dokumen ?? []).map((d) => ({
        id: d.id,
        nama: d.nomor,
        aksiNama: { jalankan: () => buka(d.id), tampilkanNama: true },
        sel: [tanggalRingkas(d.tanggal), d.barang ? formatNumber(d.barang.length) : "—"],
      }))}
    />}
  </KartuRingkasHariIni>;
}
