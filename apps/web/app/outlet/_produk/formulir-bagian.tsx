"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Copy } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { cn } from "@ssn/ui/utils";
import { Card } from "../../gaya/b/_ui/card";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { useBatalUbah } from "../../central-kitchen/_bersama/dialog-konfirmasi";
import { KembaliInduk, PesanInduk } from "../../central-kitchen/_bersama/induk";
import { kartuIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import { formHalaman } from "../../central-kitchen/_bersama/kelas-tabel";
import { KepalaDetail } from "../../central-kitchen/_bersama/kepala-detail";
import { Status } from "../../central-kitchen/_bersama/status";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import type { CaraSimpan } from "../_bersama/data-produk";
import {
  kelasBilahProduk,
  nadaLangkah,
  PenandaRingkas,
  TataLetakRingkas,
  TitikLangkah,
  type IsiSamping,
  type KeadaanLangkah,
} from "./tata-letak-ringkas";
import { CatatanJadwal, DialogTerbit } from "./terbit-ui";

export type BagianForm = {
  judul: string;
  pendek?: string;
  ringkas: string;
  masalah?: string;
  longgar?: boolean;
  isi: ReactNode;
};

export function FormulirBagian({
  judul,
  identitas,
  status,
  statusTambahan,
  boleh,
  berubah,
  kembali,
  hapus,
  salin,
  ringkasan,
  samping,
  bagian,
  namaData,
  sudahTayang,
  jadwalWaktu,
  masalahSimpan,
  galat,
  riwayat,
  mati,
  simpan,
}: {
  judul: string;
  identitas: string;
  status: string;
  statusTambahan?: ReactNode;
  boleh: boolean;
  berubah: boolean;
  kembali: () => void;
  hapus?: () => void;
  salin?: () => void;
  ringkasan: ReactNode;
  samping: IsiSamping;
  bagian: BagianForm[];
  namaData: string;
  sudahTayang: boolean;
  jadwalWaktu?: string;
  masalahSimpan?: string;
  galat?: string;
  riwayat?: ReactNode;
  mati?: () => void;
  simpan: (cara: CaraSimpan) => void;
}) {
  const [langkah, setLangkah] = useState(0);
  const [terbit, setTerbit] = useState(false);
  const [dilihat, setDilihat] = useState<Set<number>>(() => new Set([0]));
  const batal = useBatalUbah();
  const akhir = bagian.length - 1;
  const kini = bagian[Math.min(langkah, akhir)]!;
  const keluar = () => batal.batal(berubah, kembali);

  function pindah(i: number) {
    const tujuan = Math.max(0, Math.min(i, akhir));
    setDilihat((lama) => new Set([...lama, langkah, tujuan]));
    setLangkah(tujuan);
  }

  const pertama = bagian.findIndex((b) => !!b.masalah);
  const keadaan = (i: number): KeadaanLangkah => {
    if (i !== langkah && !dilihat.has(i)) return "Belum";
    return bagian[i]!.masalah ? "Perlu diisi" : "Selesai";
  };

  function kirim(e: FormEvent) {
    e.preventDefault();
    if (!boleh) return;
    if (langkah < akhir) {
      pindah(langkah + 1);
    } else if (mati) {
      if (!masalahSimpan) mati();
      else pindah(0);
    } else {
      setTerbit(true);
    }
  }

  return (
    <section className={cn(formHalaman, "@container min-w-0")}>
      <form className="flex min-w-0 flex-1 flex-col gap-4" noValidate onSubmit={kirim}>
        <TataLetakRingkas
          samping={samping}
          kepala={
            <KepalaDetail
              judul={judul}
              identitas={identitas}
              kembali={<KembaliInduk judul={judul} kembali={keluar} />}
              statusTambahan={
                <>
                  <Status nilai={status} varian={status === "Tampil" || status === "Diterapkan" ? "Tampil" : undefined} />
                  {statusTambahan}
                </>
              }
            />
          }
          penanda={
            <PenandaRingkas
              pilih={pindah}
              langkah={bagian.map((b, i) => ({
                judul: b.judul,
                pendek: b.pendek,
                keadaan: keadaan(i),
                sekarang: i === langkah,
              }))}
            />
          }
        >
          {galat && <PesanInduk gagal>{galat}</PesanInduk>}
          <Card className={cn(kartuIsian, "min-w-0 gap-4")}>
            <h2 className="text-base font-semibold">{kini.judul}</h2>
            {jadwalWaktu && (
              <CatatanJadwal kata="tampil" sudahTayang={sudahTayang} waktu={jadwalWaktu} boleh={boleh} />
            )}
            {langkah === akhir && (
              <ul aria-label="Isi tiap langkah" className="divide-y overflow-hidden rounded-lg border bg-background">
                {bagian.slice(0, akhir).map((b, j) => (
                  <li key={b.judul} className="flex min-w-0 items-start gap-3 px-3 py-2.5">
                    <span className="mt-0.5">
                      <TitikLangkah nomor={j + 1} keadaan={keadaan(j)} />
                    </span>
                    <div className="min-w-0 flex-1 text-sm wrap-anywhere">
                      <p className="font-semibold">{b.judul}</p>
                      <p className="text-muted-foreground">{b.ringkas}</p>
                      {b.masalah && <p className={nadaLangkah["Perlu diisi"].teks}>{b.masalah}</p>}
                    </div>
                    <Button type="button" variant="link" className="h-auto px-1" onClick={() => pindah(j)}>
                      {boleh ? "Ubah" : "Lihat"}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            <div className="min-w-0">{kini.isi}</div>
          </Card>
          {langkah === akhir && riwayat}
        </TataLetakRingkas>
        {boleh && (
          <BilahAksi
            ringkasan={<div className={kelasBilahProduk.angka}>{ringkasan}</div>}
            className={kelasBilahProduk.wadah}
            classNameAksi={kelasBilahProduk.aksi}
            sekunder={[
              hapus && { aksi: "hapus", label: "Hapus", jalankan: hapus, merusak: true },
              salin && {
                aksi: "putuskan",
                label: "Salin kelompok",
                jalankan: salin,
                tombol: (
                  <Button type="button" variant="outline" className="min-h-11 md:min-h-0" onClick={salin}>
                    <Copy aria-hidden="true" /> Salin kelompok
                  </Button>
                ),
              },
              langkah > 0
                ? {
                    aksi: "batal",
                    label: "Kembali",
                    jalankan: () => pindah(langkah - 1),
                    prioritas: 2,
                    tombol: (
                      <Button type="button" variant="outline" className="min-h-11 md:min-h-0" onClick={() => pindah(langkah - 1)}>
                        <ArrowLeft aria-hidden="true" /> Kembali
                      </Button>
                    ),
                  }
                : { aksi: "batal", label: "Batal", jalankan: keluar, prioritas: 2 },
              langkah < akhir && {
                aksi: "kirim",
                label: "Lanjut",
                jalankan: () => pindah(langkah + 1),
                prioritas: 1,
                tombol: (
                  <Button type="button" variant="outline" className="min-h-11 md:min-h-0" onClick={() => pindah(langkah + 1)}>
                    Lanjut <ArrowRight aria-hidden="true" />
                  </Button>
                ),
              },
            ]}
            utama={
              mati ? (
                <TombolAksi type="button" aksi="simpan" utama onClick={() => (!masalahSimpan ? mati() : pindah(0))}>
                  Simpan
                </TombolAksi>
              ) : (
                <TombolAksi type="button" aksi="simpan" utama onClick={() => setTerbit(true)}>
                  Tampilkan
                </TombolAksi>
              )
            }
          />
        )}
        {!boleh && (
          <BilahAksi
            ringkasan={<div className={kelasBilahProduk.angka}>{ringkasan}</div>}
            className={kelasBilahProduk.wadah}
            classNameAksi={kelasBilahProduk.aksi}
            sekunder={[
              langkah > 0
                ? { aksi: "batal", label: "Kembali", jalankan: () => pindah(langkah - 1) }
                : { aksi: "batal", label: "Kembali", jalankan: kembali },
              langkah < akhir && { aksi: "kirim", label: "Lanjut", jalankan: () => pindah(langkah + 1) },
            ]}
          />
        )}
      </form>
      {terbit && (
        <DialogTerbit
          kata="tampil"
          nama={namaData}
          sudahTayang={sudahTayang}
          jadwalWaktu={jadwalWaktu}
          masalah={pertama >= 0 ? `${bagian[pertama]!.judul}: ${bagian[pertama]!.masalah}` : undefined}
          masalahSimpan={masalahSimpan}
          tutup={() => setTerbit(false)}
          perbaiki={() => {
            setTerbit(false);
            pindah(masalahSimpan ? 0 : Math.max(0, pertama));
          }}
          kirim={(cara) => {
            setTerbit(false);
            simpan(cara);
          }}
        />
      )}
      {batal.dialog}
    </section>
  );
}

