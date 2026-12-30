"use client";

import { wilayah } from "../../../../../packages/domain/src/karyawan-wilayah";
import { ukuranSeragam } from "../../../../../packages/domain/src/karyawan-validasi";
import { diriPengajuan } from "../../../../../packages/domain/src/karyawan-pengajuan";
import { useId, useState, type ReactNode } from "react";
import { Input } from "@ssn/ui/components/input";
import { Card } from "../../gaya/b/_ui/card";
import { Field, FieldLabel } from "../../gaya/b/_ui/field";
import { kartuIsian, latarIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { PilihTanggal } from "../../central-kitchen/_bersama/pilih-tanggal";
import { daftarJabatan, namaOutlet, type Isi, type Outlet } from "./data";
import { formatNamaOrang } from "@ssn/domain";

export const bidang = {
  nama_lengkap: "Nama lengkap", nama_panggilan: "Nama panggilan", outlet_id: "Outlet", jabatan: "Jabatan",
  tempat_lahir: "Tempat lahir", tanggal_lahir: "Tanggal lahir", alamat: "Alamat", provinsi: "Provinsi",
  kota: "Kota/Kabupaten", kode_pos: "Kode pos", jenis_kelamin: "Jenis kelamin", ukuran_seragam: "Ukuran seragam",
  telepon: "No. HP", jenis_rekening: "Jenis rekening", bank: "Bank / E-wallet", nama_pemilik_rekening: "Atas nama", nomor_rekening: "Nomor rekening",
  shopeepay: "ShopeePay", gopay: "GoPay", ovo: "OVO", nik: "NIK", foto: "Foto karyawan",
  foto_ktp: "Foto KTP", tampil_di_web: "Tampil di Web", wajib_absen: "Wajib absen", skema_manual: "Skema manual",
  tarif_jam_khusus: "Tarif/jam khusus", setor_tunai_tetap: "Setor tunai tetap", catatan: "Catatan",
  menggantikan_id: "Menggantikan ID", tanggal_tercatat: "Tanggal bergabung", tanggal_keluar: "Tanggal keluar", jenis_resign: "Jenis resign", email: "Gmail",
} as const;
export type Kunci = keyof typeof bidang;
export const diri = [...diriPengajuan, "telepon"] as const;
export const rekening = ["jenis_rekening","bank","nama_pemilik_rekening","nomor_rekening","shopeepay","gopay","ovo"] as const;

export function Bagian({ judul, children }: { judul: string; children: ReactNode }) {
  return <Card className={kartuIsian + " gap-3"}>
    <h2 className="font-semibold">{judul}</h2>{children}
  </Card>;
}
export function GridIsian({ children, tigaKolom }: { children: ReactNode; tigaKolom?: boolean }) {
  return <div className={"grid min-w-0 gap-3 sm:grid-cols-2 " + (tigaKolom ? "md:grid-cols-3" : "")}>{children}</div>;
}
export function IsianHrd({ nama, anak, nilai, ubah, pilihan, tipe = "teks", kunci, galat, wajib }: {
  nama: string; anak?: (id: string, akses: { "aria-invalid"?: true; "aria-describedby"?: string }) => ReactNode;
  nilai?: string; ubah?: (nilai: string) => void;
  pilihan?: { label: string; value: string }[]; tipe?: "teks" | "tanggal";
  kunci?: Kunci; galat?: string; wajib?: boolean;
}) {
  const id = useId();
  const [sedangMengetik, setSedangMengetik] = useState(false);
  const namaOrang = kunci === "nama_lengkap" || kunci === "nama_panggilan";
  const teks = nilai ?? "";
  function selesaiMengetik(nilaiBaru: string) {
    if (!namaOrang || !sedangMengetik) return;
    setSedangMengetik(false);
    ubah?.(formatNamaOrang(nilaiBaru));
  }
  const akses = galat ? { "aria-invalid": true as const, "aria-describedby": id + "-galat" } : {};
  return <Field className="gap-1.5" data-kolom-pengajuan={kunci} aria-describedby={akses["aria-describedby"]}>
    <FieldLabel htmlFor={id}>{nama}{wajib && <span aria-hidden className="text-destructive"> *</span>}</FieldLabel>
    {anak ? anak(id, akses) : pilihan && ubah ? <Pilihan cari={kunci === "outlet_id"} id={id} label={nama} value={nilai ?? ""} ubah={ubah}
      opsi={pilihan} placeholder={"Pilih " + nama.toLowerCase()} className={latarIsian} />
      : tipe === "tanggal" && ubah ? <div role="group" aria-label={nama}><PilihTanggal id={id} nilai={nilai ?? ""} ubah={ubah} pilihTahun={kunci === "tanggal_lahir"} /></div>
      : <Input {...akses} aria-required={wajib || undefined} id={id}
        value={namaOrang && !sedangMengetik ? formatNamaOrang(teks) : teks}
        onChange={(e) => { if (namaOrang) setSedangMengetik(true); ubah?.(e.target.value); }}
        onBlur={(e) => selesaiMengetik(e.currentTarget.value)}
        onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) selesaiMengetik(e.currentTarget.value); }}
        className={latarIsian} maxLength={250} />}
    {galat && <p id={id + "-galat"} role="alert" className="text-sm text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))]">{galat}</p>}
  </Field>;
}
export function IsianBidang({ daftar, nilai, ubah, outlet = [], galat, wajib, label, tigaKolom }: {
  daftar: readonly Kunci[]; nilai: Isi; ubah: (kunci: Kunci, nilai: string) => void; outlet?: Outlet[];
  galat?: Partial<Record<Kunci, string>>; wajib?: boolean; tigaKolom?: boolean; label?: Partial<Record<Kunci, string>>;
}) {
  return <GridIsian tigaKolom={tigaKolom}>{daftar.map((kunci) => {
    const daftarWilayah = kunci === "provinsi" ? Object.keys(wilayah)
      : kunci === "kota" ? wilayah[String(nilai.provinsi ?? "")] ?? []
        : kunci === "ukuran_seragam" ? ukuranSeragam : undefined;
    const opsi = daftarWilayah ? daftarWilayah.map((label) => ({ label, value: label })) : kunci === "outlet_id" ? outlet.map((l) => ({ label: namaOutlet(l), value: l.id }))
      : kunci === "jabatan" ? daftarJabatan.map((j) => ({ label: j, value: j }))
        : kunci === "jenis_kelamin" ? ["Laki-laki", "Perempuan"].map((j) => ({ label: j, value: j }))
          : kunci === "jenis_rekening" ? [{ label: "Bank", value: "bank" }, { label: "E-wallet", value: "e-wallet" }] : undefined;
    return <IsianHrd key={kunci} kunci={kunci} nama={label?.[kunci] ?? bidang[kunci]} nilai={String(nilai[kunci] ?? "")}
      wajib={wajib} galat={galat?.[kunci]} ubah={(teks) => ubah(kunci, teks)} pilihan={opsi}
      tipe={kunci === "tanggal_lahir" || kunci === "tanggal_tercatat" ? "tanggal" : "teks"} />;
  })}</GridIsian>;
}
export function Nilai({ data, daftar }: { data: Record<string, unknown>; daftar: readonly Kunci[] }) {
  return <dl className="grid gap-3 sm:grid-cols-2">{daftar.map((kunci) => (
    <div key={kunci} className="min-w-0">
      <dt className="text-xs text-muted-foreground">{bidang[kunci]}</dt>
      <dd className="wrap-break-word text-sm">{tampilkan(data[kunci], kunci)}</dd>
    </div>
  ))}</dl>;
}
export function tampilkan(nilai: unknown, kunci?: Kunci) {
  if (typeof nilai === "boolean") return nilai ? "Ya" : "Tidak";
  if (typeof nilai === "number") return new Intl.NumberFormat("id-ID").format(nilai);
  if (typeof nilai === "string" && (kunci === "nama_lengkap" || kunci === "nama_panggilan"))
    return formatNamaOrang(nilai) || "—";
  return typeof nilai === "string" && nilai ? nilai : "—";
}
