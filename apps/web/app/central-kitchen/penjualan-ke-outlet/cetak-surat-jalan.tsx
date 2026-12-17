"use client";

import { createPortal } from "react-dom";
import { angka, barangBaris, type Barang, type Nota } from "./nota";
import { lebarSJ, logoTinggi, mmKePt, type DataSuratJalan, type LembarSJ, type UkurTeksSJ } from "./surat-jalan";
import "./surat-jalan.css";

export const logoSuratJalan = "/logo-snara-struk.png";

export function dataSuratJalan(nota: Nota, katalog: readonly Barang[]): DataSuratJalan {
  const barangAktif = new Map(katalog.map((b) => [b.id, b]));
  return { nomor: nota.nomor, tanggal: nota.tanggal, pembeli: nota.pembeli, pencatat: nota.pencatat, catatan: nota.catatan,
    barang: nota.baris.map((baris) => {
      const simpanan = barangBaris(baris);
      const kini = barangAktif.get(baris.barang);
      const bisaPisah = kini?.jenis === "Produk" && kini.induk && kini.varian &&
        kini.nama === simpanan.nama && kini.induk + " " + kini.varian === simpanan.nama;
      return { nama: bisaPisah ? kini.induk : simpanan.nama, varian: bisaPisah ? kini.varian : undefined,
        jumlah: angka(baris.jumlah) ?? 0, satuan: simpanan.satuan };
    }),
  };
}

export function pengukurSuratJalan(): UkurTeksSJ {
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) throw new Error("Pengukur teks tidak tersedia.");
  return (teks, ukuran, tebal) => {
    ctx.font = (tebal ? "bold " : "") + ukuran + "px Arial, sans-serif";
    return ctx.measureText(teks).width;
  };
}

export function CetakSuratJalan({ lembar }: { lembar: LembarSJ[] }) {
  return createPortal(<div className="surat-jalan-cetak" aria-label="Surat Jalan">
    <style>{`@media print { @page ck-surat-jalan { size: 80mm ${Math.round(lembar[0].tinggi / mmKePt) + 1}mm; margin: 0; } }`}</style>
    {lembar.map(({ isi, tinggi }, i) => <svg key={i} className="surat-jalan-lembar" viewBox={`0 0 ${lebarSJ} ${tinggi}`} width={`${lebarSJ}pt`} height={`${tinggi}pt`} role="img"
      aria-label={`Halaman ${i + 1} dari ${lembar.length}`} fontFamily="Arial, sans-serif" fill="black">
      {isi.map((item, j) => item.jenis === "teks"
        ? <text key={j} x={item.x} y={item.y} fontSize={item.ukuran} fontWeight={item.tebal ? "bold" : "normal"}
          textAnchor={item.kanan ? "end" : "start"}>{item.nilai}</text>
        : item.jenis === "logo"
          ? <image key={j} href={logoSuratJalan} x={item.x} y={item.y} width={item.lebar} height={logoTinggi(item.lebar)} />
          : <line key={j} x1={item.x} x2={item.sampai} y1={item.y} y2={item.y} stroke="black" strokeWidth={item.tebal}
            strokeDasharray={item.putus ? "3 2" : undefined} />)}
    </svg>)}
  </div>, document.body);
}
