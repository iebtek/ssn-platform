"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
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

export type Masalah = {
  bidang: string;
  pesan: string;
  pilihan?: string;
  indeks?: number;
  /** Hanya menahan Tampilkan; Lanjut tetap boleh. */
  longgar?: boolean;
};

export type BagianForm = {
  judul: string;
  pendek?: string;
  ringkas: string;
  rinci?: string;
  opsionalKosong?: boolean;
  perluDicek?: boolean;
  peringatan?: ReactNode;
  masalah?: Masalah;
  isi: ReactNode;
};

export function Bidang({
  nama,
  galat,
  children,
  className,
}: {
  nama: string;
  galat?: Masalah;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const salah = galat?.bidang === nama ? galat : undefined;
  useEffect(() => {
    if (!salah || !ref.current) return;
    const wadah = ref.current;
    const isian = wadah.querySelectorAll<HTMLElement>("input:not([type=hidden]),textarea,[role=combobox]");
    const baris = wadah.querySelectorAll<HTMLElement>("tbody input");
    const target = salah.indeks !== undefined ? baris[salah.indeks] : isian[0] || wadah.querySelector("button");
    if (!target) return;
    target.setAttribute("aria-invalid", "true");
    target.setAttribute("aria-describedby", "pesan-produk");
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "center" });
    const pesan = wadah.querySelector<HTMLElement>("#pesan-produk");
    if (pesan) {
      const bilah = document.querySelector<HTMLElement>("[data-bilah-aksi]");
      pesan.style.scrollMarginBottom = (bilah?.offsetHeight ?? 0) + 12 + "px";
      pesan.scrollIntoView({ block: "nearest" });
    }
    return () => {
      target.removeAttribute("aria-invalid");
      target.removeAttribute("aria-describedby");
    };
  }, [salah]);
  return (
    <div ref={ref} className={cn("min-w-0 space-y-2", className)}>
      {children}
      {salah && (
        <p id="pesan-produk" role="alert" className="text-sm text-destructive">
          {salah.pesan}
        </p>
      )}
    </div>
  );
}

const varianStatus = { "Perlu diisi": "Belum sesuai", "Perlu dicek": "Perlu dicek" } as const;

export function FormulirBagian({
  judul,
  identitas,
  status,
  statusTambahan,
  boleh,
  berubah,
  baru,
  kembali,
  hapus,
  salin,
  ringkasan,
  samping,
  bagian: semuaBagian,
  namaData,
  sudahTayang,
  jadwalWaktu,
  masalahSimpan,
  infoTerbit,
  galat,
  galatBidang,
  gagal,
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
  baru?: boolean;
  kembali: () => void;
  hapus?: () => void;
  salin?: () => void;
  ringkasan: ReactNode;
  samping: IsiSamping;
  bagian: BagianForm[];
  namaData: string;
  sudahTayang: boolean;
  jadwalWaktu?: string;
  masalahSimpan?: Masalah;
  infoTerbit?: ReactNode;
  galat?: string;
  galatBidang?: Masalah;
  gagal?: (m?: Masalah) => void;
  riwayat?: ReactNode;
  mati?: () => void;
  simpan: (cara: CaraSimpan) => void;
}) {
  const belumLengkap = semuaBagian.slice(0, -1).some((b) => !!b.masalah);
  const bagian = semuaBagian.map((b, i) =>
    i === semuaBagian.length - 1 && belumLengkap ? { ...b, opsionalKosong: true } : b,
  );
  const [langkah, setLangkah] = useState(0);
  const [terbit, setTerbit] = useState(false);
  const [dilihat, setDilihat] = useState<Set<number>>(
    () => new Set(baru ? [0] : semuaBagian.map((_, i) => i)),
  );
  const batal = useBatalUbah();
  const atas = useRef<HTMLElement>(null);
  const akhir = bagian.length - 1;
  const kini = bagian[Math.min(langkah, akhir)]!;
  const keluar = () => batal.batal(berubah, kembali);

  function pindah(i: number, masalah?: Masalah) {
    const tujuan = Math.max(0, Math.min(i, akhir));
    setDilihat((lama) => new Set([...lama, langkah, tujuan]));
    setLangkah(tujuan);
    gagal?.(masalah);
    if (!masalah) {
      requestAnimationFrame(() => {
        atas.current?.scrollIntoView({ block: "start", behavior: "smooth" });
        atas.current?.querySelector<HTMLElement>("[data-langkah]")?.focus({ preventScroll: true });
      });
    }
  }

  function lanjut() {
    if (kini.masalah && !kini.masalah.longgar) return pindah(langkah, kini.masalah);
    pindah(langkah + 1);
  }

  const pertama = bagian.findIndex((b) => !!b.masalah);
  const keadaan = (i: number): KeadaanLangkah => {
    if (i !== langkah && !dilihat.has(i)) return "Belum";
    const b = bagian[i]!;
    if (b.perluDicek && (!b.masalah || b.masalah.longgar)) return "Perlu dicek";
    return b.masalah ? "Perlu diisi" : "Selesai";
  };
  const bermasalah = (k: KeadaanLangkah): k is "Perlu diisi" | "Perlu dicek" =>
    k === "Perlu diisi" || k === "Perlu dicek";
  const kiniKeadaan = keadaan(langkah);
  const teksLanjut = kini.opsionalKosong ? "Lewati" : "Lanjut";

  function perbaiki() {
    const i = masalahSimpan ? 0 : Math.max(0, pertama);
    const m = masalahSimpan ?? bagian[i]?.masalah;
    setTerbit(false);
    setDilihat(new Set(bagian.map((_, n) => n)));
    setTimeout(() => pindah(i, m), 150);
  }

  function simpanMati() {
    if (!boleh) return;
    if (masalahSimpan) return perbaiki();
    mati?.();
  }

  function kirim(e: FormEvent) {
    e.preventDefault();
    if (!boleh) return;
    if (langkah < akhir) lanjut();
    else if (mati) simpanMati();
    else setTerbit(true);
  }

  return (
    <section ref={atas} data-gulir-halaman className={cn(formHalaman, "@container min-w-0")}>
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
                  <Status
                    nilai={status}
                    varian={status === "Tampil" || status === "Diterapkan" ? "Tampil" : undefined}
                  />
                  {statusTambahan}
                </>
              }
            />
          }
          penanda={
            <div data-langkah tabIndex={-1} className="outline-none">
              <PenandaRingkas
                pilih={(i) => pindah(i)}
                langkah={bagian.map((b, i) => {
                  const k = keadaan(i);
                  const sekarang = i === langkah;
                  return {
                    judul: b.judul,
                    pendek: b.pendek,
                    keadaan: k,
                    sekarang,
                    suara: sekarang ? "Sekarang" + (bermasalah(k) ? ", " + k : "") : k,
                  };
                })}
              />
              {bermasalah(kiniKeadaan) && (
                <span className="mt-1 block md:hidden">
                  <Status nilai={kiniKeadaan} varian={varianStatus[kiniKeadaan]} />
                </span>
              )}
            </div>
          }
        >
          {galat && <PesanInduk gagal>{galat}</PesanInduk>}
          {galatBidang?.bidang === "simpan" && (
            <p role="alert" className="text-sm text-destructive">{galatBidang.pesan}</p>
          )}
          <Card className={cn(kartuIsian, "min-w-0 gap-4 md:@max-[1000px]:px-4")}>
            <div className="flex items-center gap-2 max-md:sr-only">
              <h2 className="text-base font-semibold">{kini.judul}</h2>
              {bermasalah(kiniKeadaan) && (
                <span className="ml-auto">
                  <Status nilai={kiniKeadaan} varian={varianStatus[kiniKeadaan]} />
                </span>
              )}
            </div>
            {jadwalWaktu && (
              <CatatanJadwal kata="tampil" sudahTayang={sudahTayang} waktu={jadwalWaktu} boleh={boleh} />
            )}
            {langkah === akhir && (
              <ul data-periksa aria-label="Isi tiap langkah" className="shrink-0 divide-y overflow-hidden rounded-lg border bg-background">
                {bagian.slice(0, akhir).map((b, j) => (
                  <li key={b.judul} className="flex min-w-0 items-start gap-3 px-3 py-2.5">
                    <span className="mt-0.5">
                      <TitikLangkah nomor={j + 1} keadaan={keadaan(j)} />
                    </span>
                    <div className="min-w-0 flex-1 text-sm wrap-anywhere">
                      <p className="font-semibold">
                        {b.judul}
                        <span className="sr-only">, {keadaan(j)}</span>
                      </p>
                      <p className="text-muted-foreground">{b.rinci ?? b.ringkas}</p>
                      {b.masalah && !(b.peringatan && b.masalah.longgar) && (
                        <p className={nadaLangkah["Perlu diisi"].teks}>{b.masalah.pesan}</p>
                      )}
                      {b.peringatan}
                    </div>
                    <Button
                      type="button"
                      variant="link"
                      className="h-auto min-h-11 px-1 md:min-h-0"
                      aria-label={(boleh ? "Ubah " : "Lihat ") + b.judul}
                      onClick={() => pindah(j)}
                    >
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
            classNameAksi={cn("sm:max-md:flex sm:max-md:justify-end", kelasBilahProduk.aksi)}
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
                      <Button
                        type="button"
                        variant="outline"
                        className="min-h-11 md:min-h-0"
                        onClick={() => pindah(langkah - 1)}
                      >
                        <ArrowLeft aria-hidden="true" /> Kembali
                      </Button>
                    ),
                  }
                : { aksi: "batal", label: "Batal", jalankan: keluar, prioritas: 2 },
              langkah < akhir && {
                aksi: "kirim",
                label: teksLanjut,
                jalankan: lanjut,
                prioritas: 1,
                tombol: (
                  <Button type="button" variant="outline" className="min-h-11 md:min-h-0" onClick={lanjut}>
                    {teksLanjut} <ArrowRight aria-hidden="true" />
                  </Button>
                ),
              },
            ]}
            utama={
              mati ? (
                <TombolAksi type="button" aksi="simpan" utama onClick={simpanMati}>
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
          masalah={pertama >= 0 ? bagian[pertama]!.judul + ": " + bagian[pertama]!.masalah!.pesan : undefined}
          masalahSimpan={masalahSimpan ? bagian[0]!.judul + ": " + masalahSimpan.pesan : undefined}
          tutup={() => setTerbit(false)}
          perbaiki={perbaiki}
          kirim={(cara) => {
            setTerbit(false);
            simpan(cara);
          }}
        >
          {infoTerbit}
        </DialogTerbit>
      )}
      {batal.dialog}
    </section>
  );
}
