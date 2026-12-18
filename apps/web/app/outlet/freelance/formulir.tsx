"use client";

import { useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@ssn/ui/components/button";
import { Input } from "../../gaya/b/_ui/input";
import { formatNamaOrang } from "@ssn/domain";
import { Card } from "../../gaya/b/_ui/card";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { formHalaman, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { KembaliInduk, PesanInduk } from "../../central-kitchen/_bersama/induk";
import { kartuIsian, latarIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { IsianHrd } from "../../head-office/data-karyawan/isian";
import { Stepper } from "../../_hrd/absensi/stepper";
import {
  adalahDompetFreelance, normalisasiRekeningFreelance, normalisasiWhatsAppFreelance, penyediaDompetFreelance,
} from "../../../../../packages/domain/src/hrd/freelance";
import { daftarFreelance, NamaFreelanceTerdaftar, type IsianFreelance, type KolomNomor } from "./data";

const langkah = [{ judul: "Data diri" }, { judul: "Selfie" }, { judul: "Kirim" }];

export function LangkahFreelance({ aktif }: { aktif: number }) {
  return <Stepper langkah={langkah} aktif={aktif} />;
}
const bankLain = "lainnya";
const dompetLain = "e-wallet-lainnya";
const bank = ["BCA", "BRI", "BNI", "Mandiri", "BSI", "CIMB Niaga", "SeaBank", "Jago", ...penyediaDompetFreelance]
  .map((label) => ({ label, value: label })).concat({ label: "Lainnya", value: bankLain }, { label: "E-wallet lainnya", value: dompetLain });
const kosong: IsianFreelance = { nama: "", nomor_whatsapp: "", bank: "", nomor_rekening: "", atas_nama: "" };
type GalatIsian = Partial<Record<keyof IsianFreelance, string>>;

export function FormulirFreelance({ kembali, selesai, pilihTerdaftar }: {
  kembali: () => void;
  pilihTerdaftar: (nama: string) => void;
  selesai: (orang: { id: string; nama: string }) => void;
}) {
  const form = useRef<HTMLFormElement>(null);
  const fokusGalat = useRef<KolomNomor | "nama">(undefined);
  const [data, setData] = useState(kosong);
  const [pilihanBank, setPilihanBank] = useState("");
  const [galatIsian, setGalatIsian] = useState<GalatIsian>({});
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const penyediaKustom = pilihanBank === bankLain || pilihanBank === dompetLain;
  const dompet = pilihanBank === dompetLain || adalahDompetFreelance(data.bank);

  function ubah(kolom: keyof IsianFreelance, nilai: string) {
    setData((lama) => ({ ...lama, [kolom]: nilai }));
    setGalatIsian((lama) => ({ ...lama, [kolom]: undefined }));
    setGalat("");
  }

  useLayoutEffect(() => {
    if (sibuk || !fokusGalat.current) return;
    const tujuan = form.current?.elements.namedItem(fokusGalat.current);
    fokusGalat.current = undefined;
    if (tujuan instanceof HTMLElement) tujuan.focus();
  }, [galatIsian, sibuk]);

  function tandai(galatBaru: GalatIsian, kolom?: KolomNomor | "nama") {
    fokusGalat.current = kolom;
    setGalatIsian(galatBaru);
  }

  async function simpan(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sibuk) return;
    setGalat("");
    const wa = normalisasiWhatsAppFreelance(data.nomor_whatsapp);
    const rekening = normalisasiRekeningFreelance(data.nomor_rekening, dompet);
    const penyedia = data.bank.trim();
    if (!wa || !rekening || penyedia.length < 2) {
      tandai({
        nomor_whatsapp: wa ? undefined : "Isi nomor WhatsApp yang valid.",
        nomor_rekening: rekening ? undefined : "Nomor rekening atau e-wallet harus terdiri dari 5–20 digit.",
        bank: penyedia.length >= 2 ? undefined : "Isi bank atau e-wallet.",
      }, !wa ? "nomor_whatsapp" : !rekening ? "nomor_rekening" : undefined);
      return;
    }
    setGalatIsian({});
    setSibuk(true);
    try {
      const hasil = await daftarFreelance({ ...data, nama: formatNamaOrang(data.nama), bank: penyedia, nomor_whatsapp: wa, nomor_rekening: rekening }, dompet);
      if ("duplikat" in hasil) {
        tandai(Object.fromEntries(hasil.duplikat.map((k) => [k, "Nomor sudah terdaftar"])), hasil.duplikat[0]);
      } else {
        selesai(hasil);
      }
    } catch (e) {
      if (e instanceof NamaFreelanceTerdaftar) tandai({ nama: e.message }, "nama");
      else setGalat(e instanceof Error ? e.message : "Pendaftaran freelance belum berhasil. Coba lagi.");
    } finally {
      setSibuk(false);
    }
  }

  function isian(kolom: keyof IsianFreelance, label: string, maxLength: number, tipe: "text" | "tel" = "text") {
    return <IsianHrd nama={label} wajib galat={galatIsian[kolom]} anak={(id, akses) => (
      <Input {...akses} id={id} name={kolom} aria-required required disabled={sibuk}
        className={latarIsian} maxLength={maxLength} type={tipe} value={data[kolom]}
        onChange={(e) => ubah(kolom, e.target.value)}
        onBlur={() => {
          if (kolom === "nama") setData((lama) => ({ ...lama, nama: formatNamaOrang(lama.nama) }));
        }}
        onKeyDown={(e) => { if (e.key === "Enter" && kolom === "nama") ubah(kolom, formatNamaOrang(data[kolom])); }} />
    )} />;
  }

  return <form ref={form} className={formHalaman} onSubmit={simpan}>
    <KembaliInduk judul="Absen freelance" href="/outlet/freelance/" kembali={() => { if (!sibuk) kembali(); }} />
    <h1 className={judulHalaman}>Daftar freelance baru</h1>
    <LangkahFreelance aktif={0} />
    {galat && <PesanInduk gagal>{galat}</PesanInduk>}
    <Card className={kartuIsian + " gap-3"}>
      <h2 className="font-semibold">Data freelance</h2>
      <div className="grid min-w-0 gap-3 sm:grid-cols-2">
        <div className="grid content-start gap-1">
          {isian("nama", "Nama lengkap", 40)}
          <p className="text-xs text-muted-foreground">Isi nama lengkap. Nama satu kata tetap boleh.</p>
          {galatIsian.nama && <Button variant="link" className="h-auto w-fit p-0"
            type="button" onClick={() => pilihTerdaftar(data.nama)}>Pilih dari daftar</Button>}
        </div>
        {isian("nomor_whatsapp", "No. WhatsApp", 32, "tel")}
        <IsianHrd nama="Bank / e-wallet" wajib galat={penyediaKustom ? undefined : galatIsian.bank} anak={(id) =>
          <Pilihan id={id} label="Bank / e-wallet" value={pilihanBank} opsi={bank} disabled={sibuk}
            placeholder="Pilih bank atau e-wallet" ubah={(nilai) => {
              setPilihanBank(nilai);
              ubah("bank", nilai === bankLain || nilai === dompetLain ? "" : nilai);
            }} />
        } />
        {isian("nomor_rekening", "No. rekening / e-wallet", 40, "tel")}
        {penyediaKustom && isian("bank", "Nama bank atau e-wallet", 30)}
        {isian("atas_nama", "Atas nama", 40)}
      </div>
    </Card>
    <BilahAksi label="Aksi pendaftaran" sekunder={[{ aksi: "batal", label: "Batal", jalankan: kembali, disabled: sibuk }]}
      utama={<Button data-utama type="submit" disabled={sibuk}>{sibuk ? "Menyimpan…" : "Lanjut ke selfie"}</Button>} />
  </form>;
}
