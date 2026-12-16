"use client";

import { useState } from "react";
import { formatNumber } from "@ssn/domain";
import type { TarifCK, TarifOutlet, TarifUmumGaji } from "../../../../../packages/domain/src/hrd/tarif-gaji";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { bacaNominalGaji, type DataGaji, type SimpanTarif } from "./data";
import { NominalGaji } from "./isian";
import { TabelPengaturan, type PropertiPengaturan } from "./tabel-pengaturan";

const formatBulan = new Intl.DateTimeFormat("id-ID", { month: "long", timeZone: "Asia/Jakarta" });

const komponen: {
  outlet: keyof TarifOutlet; ck?: keyof TarifCK; nama: string; keterangan: string | string[];
}[] = [
  { outlet: "tarif_jam", ck: "tarif_jam", nama: "Tarif per jam", keterangan: "Dibayar per jam kerja: gaji pokok = jumlah jam kerja × tarif per jam." },
  { outlet: "transport_harian", ck: "transport_harian", nama: "Transport per hari", keterangan: "Per hari hadir" },
  { outlet: "uang_makan_harian", nama: "Uang makan per hari", keterangan: "Per hari hadir" },
  { outlet: "lembur_harian", ck: "lembur_jam", nama: "Lembur",
    keterangan: [
      "Crew Outlet: per hari (nominal tetap)",
      "Crew CK: per menit, ditambah nominal harian bila lembur disetujui",
    ] },
  { outlet: "tunjangan_spv", nama: "Tunjangan jabatan SPV", keterangan: "Per bulan, dapat diganti per karyawan" },
  { outlet: "tunjangan_wakil_spv", nama: "Tunjangan jabatan Wakil SPV", keterangan: "Per bulan, dapat diganti per karyawan" },
];

export function TarifUmum({ data, ...properti }: PropertiPengaturan & { data: DataGaji }) {
  const [draf, aturDraf] = useState<{ awal: DataGaji["umum"]; nilai: Record<string, string> }>();
  const umum = draf ? draf.awal : data.umum;
  const isian = draf?.nilai ?? {};
  const bulanKerja = formatBulan.format(new Date(data.periode + "T00:00:00+07:00"));

  function nominal<K extends keyof TarifUmumGaji>(grup: K, kolom: keyof TarifUmumGaji[K]) {
    const awal = umum?.[grup][kolom];
    return awal == null ? "" : formatNumber(Number(awal));
  }

  function input<K extends keyof TarifUmumGaji>(grup: K, kolom: keyof TarifUmumGaji[K], nama: string, sibuk: boolean) {
    const kunci = grup + "." + String(kolom);
    const awal = nominal(grup, kolom);
    return <NominalGaji key={kunci} label={nama + (grup === "ck" ? " Crew CK" : " Crew Outlet")} nilai={isian[kunci] ?? awal}
      bacaSaja={!properti.bolehUbah} sibuk={sibuk} ubah={(teks) => {
        setIsian(kunci, teks, awal);
      }} />;
  }

  function setIsian(kunci: string, teks: string, awal: string) {
    aturDraf((lama) => {
      const nilai = { ...lama?.nilai };
      if (teks === awal) delete nilai[kunci];
      else nilai[kunci] = teks;
      return Object.keys(nilai).length ? { awal: umum, nilai } : undefined;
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
      [outlet, tarif("outlet", outlet, nama + " Crew Outlet")])) as TarifOutlet;
    const ck = Object.fromEntries(komponen.flatMap(({ ck, nama }) =>
      ck ? [[ck, tarif("ck", ck, nama + " Crew CK")]] : [])) as TarifCK;
    return { tab: "umum", periode: data.periode, revisi: umum?.revisi ?? null, outlet, ck };
  }

  const konflik = draf && draf.awal?.revisi !== data.umum?.revisi
    ? "Tarif umum sudah diubah. Gunakan Batal untuk melihat data terbaru." : undefined;
  return <TabelPengaturan {...properti} berubah={!!draf} konflik={konflik} buang={() => aturDraf(undefined)}
    siapkanSimpan={siapkanSimpan} ringkasan={"Berlaku mulai bulan " + bulanKerja} tabel={(sibuk) => ({
      judul: "Tarif umum", kolom: ["Komponen", "Crew Outlet", "Crew CK", "Keterangan"], kolomAngka: ["Crew Outlet", "Crew CK"],
      toolbar: null, page: 1, setPage: () => {},
      rows: komponen.map((r) => ({ id: r.outlet, sel: [
        <TeksSel key="komponen" className="max-w-none">{r.nama}</TeksSel>,
        input("outlet", r.outlet, r.nama, sibuk),
        r.ck ? input("ck", r.ck, r.nama, sibuk) : <span key="ck" className="text-muted-foreground">Tidak berlaku</span>,
        <div key="keterangan">
          {[r.keterangan].flat().map((teks) => <div key={teks}>{teks}</div>)}
        </div>,
      ] })),
    })} />;
}
