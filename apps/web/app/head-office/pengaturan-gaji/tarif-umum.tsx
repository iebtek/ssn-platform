"use client";

import { useState } from "react";
import { formatNumber } from "@ssn/domain";
import type { TarifCK, TarifOutlet, TarifUmumGaji } from "../../../../../packages/domain/src/hrd/tarif-gaji";
import { bacaNominalGaji, type DataGaji, type SimpanTarif } from "./data";
import { NominalGaji } from "./isian";
import { TabelPengaturan, type PropertiPengaturan } from "./tabel-pengaturan";

const komponen: {
  outlet: keyof TarifOutlet; ck?: keyof TarifCK; nama: string; keterangan: string;
  satuanOutlet?: string; satuanCK?: string;
}[] = [
  { outlet: "tarif_jam", ck: "tarif_jam", nama: "Tarif per jam", keterangan: "Gaji pokok = jam dibayar × tarif" },
  { outlet: "transport_harian", ck: "transport_harian", nama: "Transport per hari", keterangan: "Per hari hadir" },
  { outlet: "uang_makan_harian", nama: "Uang makan per hari", keterangan: "Per hari hadir" },
  { outlet: "lembur_harian", ck: "lembur_jam", nama: "Lembur", satuanOutlet: "/hari", satuanCK: "/jam",
    keterangan: "Per hari (nominal tetap) atau per jam (dihitung per menit). CK juga mendapat tarif harian untuk lembur yang disetujui." },
  { outlet: "tunjangan_spv", nama: "Tunjangan jabatan SPV", keterangan: "Per bulan, dapat diganti per karyawan" },
  { outlet: "tunjangan_wakil_spv", nama: "Tunjangan jabatan Wakil SPV", keterangan: "Per bulan, dapat diganti per karyawan" },
  { outlet: "denda_atribut", nama: "Denda atribut", keterangan: "Per pelanggaran dari Periksa foto" },
];

export function TarifUmum({ data, ...properti }: PropertiPengaturan & { data: DataGaji }) {
  const [isian, aturIsian] = useState<Record<string, string>>({});
  const umum = data.umum;

  function nominal<K extends keyof TarifUmumGaji>(grup: K, kolom: keyof TarifUmumGaji[K]) {
    const awal = umum?.[grup][kolom];
    return awal == null ? "" : formatNumber(Number(awal));
  }

  function input<K extends keyof TarifUmumGaji>(grup: K, kolom: keyof TarifUmumGaji[K], nama: string, sibuk: boolean, satuan?: string) {
    const kunci = grup + "." + String(kolom);
    const awal = nominal(grup, kolom);
    return <NominalGaji label={nama + (grup === "ck" ? " CK" : " Team Outlet")} nilai={isian[kunci] ?? awal}
      bacaSaja={!properti.bolehUbah} sibuk={sibuk} satuan={satuan} ubah={(teks) => {
        setIsian(kunci, teks, awal);
      }} />;
  }

  function setIsian(kunci: string, teks: string, awal: string) {
    aturIsian((lama) => {
      const lanjut = { ...lama };
      if (teks === awal) delete lanjut[kunci];
      else lanjut[kunci] = teks;
      return lanjut;
    });
  }

  function siapkanSimpan(): SimpanTarif {
    const tarif = <K extends keyof TarifUmumGaji>(grup: K, kolom: keyof TarifUmumGaji[K], nama: string) => {
      const teks = isian[grup + "." + String(kolom)];
      const angka = teks === undefined ? umum?.[grup][kolom] : bacaNominalGaji(teks, nama);
      if (angka == null) throw new Error("Lengkapi semua tarif umum sebelum menyimpan.");
      return Number(angka);
    };
    const outlet = Object.fromEntries(komponen.map(({ outlet, nama }) =>
      [outlet, tarif("outlet", outlet, nama + " Team Outlet")])) as TarifOutlet;
    const ck = Object.fromEntries(komponen.flatMap(({ ck, nama }) =>
      ck ? [[ck, tarif("ck", ck, nama + " CK")]] : [])) as TarifCK;
    return { tab: "umum", periode: data.periode, revisi: umum?.revisi ?? null, outlet, ck };
  }

  return <TabelPengaturan {...properti} berubah={Object.keys(isian).length > 0} buang={() => aturIsian({})}
    siapkanSimpan={siapkanSimpan} ringkasan="Dipakai mulai periode berjalan" tabel={(sibuk) => ({
      judul: "Tarif umum", kolom: ["Komponen", "Team Outlet", "CK", "Keterangan"], kolomAngka: ["Team Outlet", "CK"],
      toolbar: null, page: 1, setPage: () => {},
      rows: komponen.map((r) => ({ id: r.outlet, sel: [
        r.nama,
        input("outlet", r.outlet, r.nama, sibuk, r.satuanOutlet),
        r.ck ? input("ck", r.ck, r.nama, sibuk, r.satuanCK) : <span className="text-muted-foreground">Tidak berlaku</span>,
        <span>{r.keterangan}</span>,
      ] })),
    })} />;
}
