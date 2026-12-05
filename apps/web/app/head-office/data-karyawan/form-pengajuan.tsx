"use client";

import { useRef, useState } from "react";
import { Check, FileImage, Send } from "lucide-react";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { Input } from "@ssn/ui/components/input";
import { Button } from "@ssn/ui/components/button";
import { formHalaman } from "../../central-kitchen/_bersama/kelas-tabel";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { hrd, namaOutlet, unggahFotoKaryawan, type Isi, type Outlet, type Pengajuan } from "./data";
import { Bagian, bidang, IsianBidang, IsianHrd, type Kunci } from "./isian";
import { cekPengajuanKaryawan, diriPengajuan, kerjaPengajuan, rekeningPengajuan } from "../../../../../packages/domain/src/karyawan-pengajuan";

const langkah = ["Data kerja", "Data diri", "Rekening", "Foto"];


export function FormPengajuan({ jenis, outlet, selesai, kembali, awal = {} }: {
  jenis: Pengajuan["jenis"]; outlet: Outlet[]; selesai: () => void; kembali: () => void; awal?: Isi;
}) {
  const [halaman, setHalaman] = useState(0);
  const [isian, setIsian] = useState<Isi>({});
  const [foto, setFoto] = useState<Partial<Record<"karyawan" | "ktp", File>>>({});
  const form = useRef<HTMLElement>(null);
  const [galatIsian, setGalatIsian] = useState<Partial<Record<Kunci, string>>>({});
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const daftar = jenis === "daftar_baru";
  const hubung = jenis === "hubungkan_akun";
  const judul = daftar ? "Daftar karyawan baru" : hubung ? "Hubungkan akunmu" : "Ajukan perubahan";
  const ubah = (kunci: Kunci, nilai: string) => {
    setIsian((v) => ({ ...v, [kunci]: nilai }));
    setGalatIsian((v) => ({ ...v, [kunci]: undefined }));
  };
  const nilai = { ...awal, ...isian };
  const label = {
    bank: nilai.jenis_rekening === "e-wallet" ? "Nama e-wallet" : "Nama bank",
    nomor_rekening: nilai.jenis_rekening === "e-wallet" ? "Nomor e-wallet" : "Nomor rekening",
  };
  async function lanjut() {
    if (hubung && (!String(isian.nama_lengkap ?? "").trim() || !isian.outlet_id)) {
      setGalat("Isi outlet dan nama lengkap.");
      return;
    }
    setGalat("");
    const isi = Object.fromEntries(Object.entries(isian).filter(([kunci, v]) => kunci !== "outlet_id" &&
      (jenis !== "perubahan" || v !== (awal[kunci] ?? undefined)))
      .map(([kunci, v]) => [kunci, typeof v === "string" ? v.trim() : v]));
    if (!daftar && Object.hasOwn(isi, "jenis_rekening")) {
      isi.bank = nilai.bank ?? "";
      isi.nama_pemilik_rekening = nilai.nama_pemilik_rekening ?? "";
    }
    if (!hubung) {
      const diperiksa = {
        ...(daftar ? nilai : isi),
        ...(daftar || foto.karyawan ? { foto: !!foto.karyawan } : {}),
        ...(daftar || foto.ktp ? { foto_ktp: !!foto.ktp } : {}),
      };
      const [pertama, ...lain] = cekPengajuanKaryawan(diperiksa, daftar ? halaman : "perubahan");
      if (pertama) {
        setGalatIsian(Object.fromEntries([pertama, ...lain].map((k) => [
          k, (k === "foto" || k === "foto_ktp" ? "Pilih " : "Isi ") + (label[k as keyof typeof label] ?? bidang[k]).toLowerCase() + ".",
        ])));
        form.current?.querySelector<HTMLElement>(`[data-kolom-pengajuan="${pertama}"] :is(input,button)`)?.focus();
        return;
      }
      setGalatIsian({});
    }
    if (daftar && halaman < 3) { setHalaman(halaman + 1); return; }
    setSibuk(true);
    try {
      if (foto.karyawan) isi.foto = await unggahFotoKaryawan("karyawan", foto.karyawan);
      if (foto.ktp) isi.foto_ktp = await unggahFotoKaryawan("ktp", foto.ktp);
      await hrd("hrd_ajukan_data", { jenis, outlet_id: String(isian.outlet_id ?? ""), isi });
      selesai();
    } catch (e) { setGalat(e instanceof Error ? e.message : "Pengajuan belum berhasil dikirim."); }
    finally { setSibuk(false); }
  }
  const fotoIsian = <div className="grid gap-4 sm:grid-cols-2">
    {([["karyawan","foto"],["ktp","foto_ktp"]] as const).map(([jenisFoto, kunci]) =>
      <IsianHrd key={kunci} kunci={kunci} nama={bidang[kunci]} wajib={daftar} galat={galatIsian[kunci]} anak={(id, akses) =>
        <div className="grid gap-2 rounded-lg border border-dashed bg-card p-4">
          <FileImage aria-hidden className="size-5 text-muted-foreground" />
          <Input {...akses} aria-label={bidang[kunci]} aria-required={daftar || undefined} id={id} type="file" accept="image/*" disabled={sibuk} onChange={(e) => {
            const file = e.currentTarget.files?.[0];
            setFoto((v) => ({ ...v, [jenisFoto]: file }));
            setGalatIsian((v) => ({ ...v, [kunci]: undefined }));
          }} />
          {foto[jenisFoto] && <p className="text-xs text-muted-foreground">Foto dipilih.</p>}
        </div>} />)}
  </div>;
  const pilihan = { nilai, ubah, outlet, galat: galatIsian, wajib: daftar };
  if (hubung) return <div className="grid gap-4">
    <div className="space-y-1 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">{judul}</h1>
      <p className="text-sm text-muted-foreground">Gmail ini belum ada di data karyawan.</p>
    </div>
    <IsianHrd nama="Outlet" nilai={String(isian.outlet_id ?? "")} ubah={(v) => ubah("outlet_id", v)}
      pilihan={outlet.map((lokasi) => ({ label: namaOutlet(lokasi), value: lokasi.id }))} />
    <div className="space-y-1">
      <IsianHrd nama="Nama lengkap" nilai={String(isian.nama_lengkap ?? "")} ubah={(v) => ubah("nama_lengkap", v)} />
      <p className="text-xs text-muted-foreground">Ketik nama lengkapmu. HRD akan mencocokkannya.</p>
    </div>
    {galat && <PesanInduk gagal>{galat}</PesanInduk>}
    <Button type="button" className="w-full" disabled={sibuk} onClick={() => void lanjut()}>Kirim ke HRD</Button>
    <Button type="button" className="w-full" variant="outline" onClick={kembali}>Saya karyawan baru</Button>
  </div>;
  return <section ref={form} className={formHalaman + " min-w-0"}>
    <header>
      <h1 className="text-2xl font-semibold tracking-tight">{judul}</h1>
      <p className="text-sm text-muted-foreground">{daftar ? "Gmail diisi dari akun Google yang sedang masuk." : "Perubahan rekening dan NIK diperiksa HRD."}</p>
    </header>
    {daftar && <ol aria-label="Langkah pendaftaran" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {langkah.map((label, i) => <li key={label} aria-current={halaman === i ? "step" : undefined}
        className={"flex min-w-0 items-center gap-2 rounded-md border p-2 text-sm " + (halaman === i ? "border-primary font-semibold" : "text-muted-foreground")}>
        {i < halaman ? <Check className="size-4 shrink-0 text-success-foreground" aria-hidden /> : <span>{i + 1}</span>}{label}
      </li>)}
    </ol>}
    {daftar && halaman === 0 && <Bagian judul="Data kerja"><IsianBidang daftar={kerjaPengajuan} {...pilihan} /></Bagian>}
    {(!daftar || halaman === 1) && <Bagian judul="Data diri">
      <IsianBidang daftar={daftar ? diriPengajuan : ["nama_lengkap","nama_panggilan", ...diriPengajuan]} {...pilihan} />
    </Bagian>}
    {(!daftar || halaman === 2) && <Bagian judul="Rekening">
      <IsianBidang daftar={nilai.jenis_rekening ? rekeningPengajuan : ["jenis_rekening"]} {...pilihan} label={label} />
    </Bagian>}
    {(!daftar || halaman === 3) && <Bagian judul="Foto">{fotoIsian}</Bagian>}
    {galat && <PesanInduk gagal>{galat}</PesanInduk>}
    <BilahAksi sekunder={[{ aksi: "batal", label: halaman ? "Kembali" : "Batal",
      jalankan: halaman ? () => setHalaman(halaman - 1) : kembali, disabled: sibuk }]}
      utama={<TombolAksi aksi="simpan" utama disabled={sibuk} onClick={() => void lanjut()}>
        {daftar && halaman < 3 ? "Lanjut" : <><Send aria-hidden />Kirim data</>}
      </TombolAksi>} />
  </section>;
}
