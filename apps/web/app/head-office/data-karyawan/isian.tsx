"use client";

import { useId, type ReactNode } from "react";
import { Input } from "@ssn/ui/components/input";
import { Card } from "../../gaya/b/_ui/card";
import { Field, FieldLabel } from "../../gaya/b/_ui/field";
import { kartuIsian, latarIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { PilihTanggal } from "../../central-kitchen/_bersama/pilih-tanggal";
import { daftarJabatan, namaOutlet, type Isi, type Outlet } from "./data";

export const bidang = {
  nama_lengkap: "Nama lengkap", nama_panggilan: "Nama panggilan", outlet_id: "Outlet", jabatan: "Jabatan",
  tempat_lahir: "Tempat lahir", tanggal_lahir: "Tanggal lahir", alamat: "Alamat", provinsi: "Provinsi",
  kota: "Kota/Kabupaten", kode_pos: "Kode pos", jenis_kelamin: "Jenis kelamin", ukuran_seragam: "Ukuran seragam",
  telepon: "No. HP", bank: "Bank / E-wallet", nama_pemilik_rekening: "Atas nama", nomor_rekening: "Nomor rekening",
  shopeepay: "ShopeePay", gopay: "GoPay", ovo: "OVO", nik: "NIK", kk: "No. KK", foto: "Foto karyawan",
  foto_ktp: "Foto KTP", tampil_di_web: "Tampil di Web", wajib_absen: "Wajib absen", skema_manual: "Skema manual",
  tarif_jam_khusus: "Tarif/jam khusus", setor_tunai_tetap: "Setor tunai tetap", catatan: "Catatan",
  menggantikan_id: "Menggantikan ID", tanggal_keluar: "Tanggal keluar", jenis_resign: "Jenis resign", email: "Gmail",
} as const;
export type Kunci = keyof typeof bidang;
export const diri = ["tempat_lahir","tanggal_lahir","alamat","provinsi","kota","kode_pos","jenis_kelamin","ukuran_seragam","telepon","nik","kk"] as const;
export const rekening = ["bank","nama_pemilik_rekening","nomor_rekening","shopeepay","gopay","ovo"] as const;

export function Bagian({ judul, children }: { judul: string; children: ReactNode }) {
  return <Card className={kartuIsian + " gap-3"}>
    <h2 className="font-semibold">{judul}</h2>{children}
  </Card>;
}
export function GridIsian({ children }: { children: ReactNode }) {
  return <div className="grid min-w-0 gap-3 sm:grid-cols-2">{children}</div>;
}
export function IsianHrd({ nama, anak, nilai, ubah, pilihan, tipe = "teks" }: {
  nama: string; anak?: (id: string) => ReactNode; nilai?: string; ubah?: (nilai: string) => void;
  pilihan?: { label: string; value: string }[]; tipe?: "teks" | "tanggal";
}) {
  const id = useId();
  return <Field className="gap-1.5">
    <FieldLabel htmlFor={id}>{nama}</FieldLabel>
    {anak ? anak(id) : pilihan && ubah ? <Pilihan id={id} label={nama} value={nilai ?? ""} ubah={ubah}
      opsi={pilihan} placeholder={"Pilih " + nama.toLowerCase()} className={latarIsian} />
      : tipe === "tanggal" && ubah ? <div role="group" aria-label={nama}><PilihTanggal id={id} nilai={nilai ?? ""} ubah={ubah} /></div>
      : <Input id={id} value={nilai ?? ""} onChange={(e) => ubah?.(e.target.value)} className={latarIsian} maxLength={250} />}
  </Field>;
}
export function IsianBidang({ daftar, nilai, ubah, outlet = [] }: {
  daftar: readonly Kunci[]; nilai: Isi; ubah: (kunci: Kunci, nilai: string) => void; outlet?: Outlet[];
}) {
  return <GridIsian>{daftar.map((kunci) => {
    const opsi = kunci === "outlet_id" ? outlet.map((l) => ({ label: namaOutlet(l), value: l.id }))
      : kunci === "jabatan" ? daftarJabatan.map((j) => ({ label: j, value: j }))
        : kunci === "jenis_kelamin" ? ["Laki-laki", "Perempuan"].map((j) => ({ label: j, value: j })) : undefined;
    return <IsianHrd key={kunci} nama={bidang[kunci]} nilai={String(nilai[kunci] ?? "")}
      ubah={(teks) => ubah(kunci, teks)} pilihan={opsi} tipe={kunci === "tanggal_lahir" ? "tanggal" : "teks"} />;
  })}</GridIsian>;
}
export function Nilai({ data, daftar }: { data: Record<string, unknown>; daftar: readonly Kunci[] }) {
  return <dl className="grid gap-3 sm:grid-cols-2">{daftar.map((kunci) => (
    <div key={kunci} className="min-w-0">
      <dt className="text-xs text-muted-foreground">{bidang[kunci]}</dt>
      <dd className="wrap-break-word text-sm">{tampilkan(data[kunci])}</dd>
    </div>
  ))}</dl>;
}
export function tampilkan(nilai: unknown) {
  if (typeof nilai === "boolean") return nilai ? "Ya" : "Tidak";
  if (typeof nilai === "number") return new Intl.NumberFormat("id-ID").format(nilai);
  return typeof nilai === "string" && nilai ? nilai : "—";
}
