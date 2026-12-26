"use client";

import { useRef, useState } from "react";
import { Check, FileImage, Send, Upload } from "lucide-react";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { normalisasiHp, validasiDataKaryawan } from "../../../../../packages/domain/src/karyawan-validasi";
import { Input } from "@ssn/ui/components/input";
import { Button } from "@ssn/ui/components/button";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { PratinjauFoto } from "../../_hrd/pratinjau-foto";
import { warnaLangkah } from "../../_kerangka/warna-langkah";
import { hrd, unggahFotoKaryawan, type Isi, type Outlet, type Pengajuan } from "./data";
import { Bagian, bidang, IsianBidang, IsianHrd, type Kunci } from "./isian";
import { cekPengajuanKaryawan, diriPengajuan, kerjaPengajuan, rekeningPengajuan } from "../../../../../packages/domain/src/karyawan-pengajuan";
import { formatNamaOrang } from "@ssn/domain";

const langkah = ["Data kerja", "Data diri", "Rekening", "Foto"];


export function FormPengajuan({ jenis, outlet, selesai, kembali, gmail, awal = {} }: {
  jenis: Exclude<Pengajuan["jenis"], "hubungkan_akun">; gmail?: string | null; outlet: Outlet[]; selesai: () => void; kembali: () => void; awal?: Isi;
}) {
  const [halaman, setHalaman] = useState(0);
  const [isian, setIsian] = useState<Isi>({});
  const [foto, setFoto] = useState<Partial<Record<"karyawan" | "ktp", File>>>({});
  const inputFoto = useRef<Partial<Record<"karyawan" | "ktp", HTMLInputElement | null>>>({});
  const form = useRef<HTMLElement>(null);
  const [galatIsian, setGalatIsian] = useState<Partial<Record<Kunci, string>>>({});
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const daftar = jenis === "daftar_baru";
  const judul = daftar ? "Daftar karyawan baru" : "Ajukan perubahan";
  const ubah = (kunci: Kunci, nilai: string) => {
    setIsian((v) => ({ ...v, [kunci]: nilai, ...(kunci === "provinsi" ? { kota: "" } : {}) }));
    setGalatIsian((v) => ({ ...v, [kunci]: undefined }));
  };
  const nilai = { ...awal, ...isian };
  const label = {
    bank: nilai.jenis_rekening === "e-wallet" ? "Nama e-wallet" : "Nama bank",
    nomor_rekening: nilai.jenis_rekening === "e-wallet" ? "Nomor e-wallet" : "Nomor rekening",
  };
  function fokus(kolom: Kunci) {
    document.querySelector<HTMLElement>(
      `[data-kolom-pengajuan="${kolom}"] button, [data-kolom-pengajuan="${kolom}"] input:not([type="hidden"])`,
    )?.focus();
  }
  function pindah(tahap: number) {
    setHalaman(tahap);
    window.scrollTo(0, 0);
  }
  async function lanjut() {
    setGalat("");
    const isi = Object.fromEntries(Object.entries(isian).filter(([kunci, v]) => kunci !== "outlet_id" &&
      (jenis !== "perubahan" || v !== (awal[kunci] ?? undefined)))
      .map(([kunci, v]) => [kunci, typeof v === "string" ? v.trim() : v]));
    if (!daftar && Object.hasOwn(isi, "jenis_rekening")) {
      isi.bank = nilai.bank ?? "";
      isi.nama_pemilik_rekening = nilai.nama_pemilik_rekening ?? "";
    }
    for (const kunci of ["nama_lengkap", "nama_panggilan"] as const) {
      if (typeof isi[kunci] === "string") isi[kunci] = formatNamaOrang(isi[kunci]);
    }
    if (typeof isi.telepon === "string") isi.telepon = normalisasiHp(isi.telepon);
    const diperiksa = {
      ...(daftar ? nilai : isi),
      ...(daftar || foto.karyawan ? { foto: !!foto.karyawan } : {}),
      ...(daftar || foto.ktp ? { foto_ktp: !!foto.ktp } : {}),
    };
    const kolomTahap = [kerjaPengajuan, diriPengajuan, rekeningPengajuan, []][halaman];
    const format = validasiDataKaryawan({ ...(!daftar && isi.kota !== undefined ? { provinsi: nilai.provinsi } : {}), ...isi });
    const galatBaru = {
      ...Object.fromEntries(cekPengajuanKaryawan(diperiksa, daftar ? halaman : "perubahan").map((k) => [
        k, (k === "foto" || k === "foto_ktp" ? "Pilih " : "Isi ") + (label[k as keyof typeof label] ?? bidang[k]).toLowerCase() + ".",
      ])),
      ...Object.fromEntries(Object.entries(format).filter(([k]) => !daftar || kolomTahap.some((kolom) => k === kolom))),
    };
    setGalatIsian(galatBaru);
    const pertama = Object.keys(galatBaru)[0] as Kunci | undefined;
    if (pertama) { requestAnimationFrame(() => setTimeout(() => fokus(pertama), 0)); return; }
    if (daftar && halaman < 3) { pindah(halaman + 1); return; }
    setSibuk(true);
    try {
      if (foto.karyawan) isi.foto = await unggahFotoKaryawan("karyawan", foto.karyawan);
      if (foto.ktp) isi.foto_ktp = await unggahFotoKaryawan("ktp", foto.ktp);
      await hrd("hrd_ajukan_data", { jenis, outlet_id: String(isian.outlet_id ?? ""), isi });
      selesai();
    } catch (e) {
      if (e instanceof Error && "kolom" in e && typeof e.kolom === "string" && Object.hasOwn(bidang, e.kolom)) {
        const kunci = e.kolom as Kunci;
        const tahap = [kerjaPengajuan, diriPengajuan, rekeningPengajuan].findIndex((kolom) => kolom.some((k) => k === kunci));
        if (daftar && tahap >= 0) setHalaman(tahap);
        setGalatIsian({ [kunci]: e.message });
        requestAnimationFrame(() => fokus(kunci));
      } else setGalat(e instanceof Error ? e.message : "Pengajuan belum berhasil dikirim.");
    }
    finally { setSibuk(false); }
  }
  const fotoIsian = <div className="grid gap-4 sm:grid-cols-2">
    {([["karyawan","foto"],["ktp","foto_ktp"]] as const).map(([jenisFoto, kunci]) => {
      const file = foto[jenisFoto];
      const ubahFoto = (baru?: File) => {
        setFoto((v) => ({ ...v, [jenisFoto]: baru }));
        setGalatIsian((v) => ({ ...v, [kunci]: undefined }));
      };
      return <IsianHrd key={kunci} kunci={kunci} nama={bidang[kunci]} wajib={daftar} galat={galatIsian[kunci]} anak={(id, akses) =>
        <div className={file ? "grid gap-2" : "grid gap-2 rounded-lg border border-dashed bg-card p-4"}>
          {!file && <FileImage aria-hidden className="size-5 text-muted-foreground" />}
          <Input aria-label={bidang[kunci]} id={id + "-input"} type="file" accept="image/*"
            className="hidden" tabIndex={-1} aria-hidden="true" disabled={sibuk} ref={(el) => { inputFoto.current[jenisFoto] = el; }}
            onChange={(e) => {
              const baru = e.currentTarget.files?.[0];
              if (baru) ubahFoto(baru);
              e.currentTarget.value = "";
            }} />
          {!file && <Button type="button" variant="outline" id={id} aria-label={"Pilih foto " + bidang[kunci]}
            aria-required={daftar || undefined} {...akses} ref={(el) => {
              if (el && galat && Object.keys(galatIsian)[0] === kunci) queueMicrotask(() => el.focus());
            }}
            disabled={sibuk} onClick={() => inputFoto.current[jenisFoto]?.click()}>
            <Upload aria-hidden className="size-3.5" />Pilih foto
          </Button>}
          {file && <PratinjauFoto foto={file} label={bidang[kunci]} sibuk={sibuk}
            ganti={() => inputFoto.current[jenisFoto]?.click()} hapus={() => ubahFoto()} />}
        </div>} />;
    })}
  </div>;
  const pilihan = { nilai, ubah, outlet, galat: galatIsian, wajib: daftar };
  return <section ref={form} className="flex min-w-0 flex-1 flex-col gap-4">
    <header>
      <h1 className="text-2xl font-semibold tracking-tight">{judul}</h1>
      <p className="text-sm text-muted-foreground">{daftar ? (gmail ? "Gmail: " + gmail + " (otomatis)" : "Gmail diisi otomatis.") : "Perubahan rekening dan NIK diperiksa HRD."}</p>
    </header>
    {daftar && <ol aria-label="Langkah pendaftaran" className="isolate flex w-full max-w-[35rem]">
      {langkah.map((label, i) => <li key={label} aria-current={halaman === i ? "step" : undefined}
        className="relative flex flex-1 flex-col items-center gap-1.5 text-center text-xs md:text-[13px]">
        {i > 0 && <span aria-hidden className={"absolute top-3.5 -z-10 h-px w-[calc(100%-2.5rem)] right-[calc(50%+1.25rem)] " + (i <= halaman ? "bg-success-foreground" : "bg-border")} />}
        <span className={"grid size-7 place-items-center rounded-full border text-xs font-semibold " +
          warnaLangkah[i < halaman ? "selesai" : i === halaman ? "sekarang" : "belum"]}>
          {i < halaman ? <Check className="size-4" aria-label="Selesai" /> : i + 1}
        </span>
        <span className={i === halaman ? "font-semibold" : "text-muted-foreground"}>{label}</span>
      </li>)}
    </ol>}
    {daftar && halaman === 0 && <Bagian judul="Data kerja"><IsianBidang daftar={kerjaPengajuan} tigaKolom {...pilihan} /></Bagian>}
    {(!daftar || halaman === 1) && <Bagian judul="Data diri">
      <IsianBidang daftar={daftar ? diriPengajuan : ["nama_lengkap","nama_panggilan","telepon", ...diriPengajuan]} tigaKolom {...pilihan} />
    </Bagian>}
    {(!daftar || halaman === 2) && <Bagian judul="Rekening">
      <IsianBidang daftar={nilai.jenis_rekening ? rekeningPengajuan : ["jenis_rekening"]} {...pilihan} label={label} />
    </Bagian>}
    {(!daftar || halaman === 3) && <Bagian judul="Foto">{fotoIsian}</Bagian>}
    {galat && <PesanInduk gagal>{galat}</PesanInduk>}
    <BilahAksi sekunder={[{ aksi: "batal", label: halaman ? "Kembali" : "Batal",
      jalankan: halaman ? () => pindah(halaman - 1) : kembali, disabled: sibuk }]}
      utama={<TombolAksi aksi="simpan" utama disabled={sibuk} onClick={() => void lanjut()}>
        {daftar && halaman < 3 ? "Lanjut" : <><Send aria-hidden />Kirim data</>}
      </TombolAksi>} />
  </section>;
}
