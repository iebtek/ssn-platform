"use client";

import { useState } from "react";
import { formatNamaOrang, formatNumber } from "@ssn/domain";
import { Input } from "@ssn/ui/components/input";
import { tarifGajiBerlaku, tarifKaryawanKosong, type TarifKaryawan, type VersiTarifKaryawan } from "../../../../../packages/domain/src/hrd/tarif-gaji";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { bacaNominalGaji, type DataGaji, type KaryawanGaji, type SimpanTarif } from "./data";
import { NominalGaji } from "./isian";
import { TabelPengaturan, type PropertiPengaturan } from "./tabel-pengaturan";

const namaKolom = {
  tunjangan_khusus: "Tunjangan jabatan khusus",
  label_tunjangan: "Label tunjangan",
  loyalitas: "Loyalitas",
  setor_tunai_tetap: "Setor tunai",
  tarif_jam_khusus: "Tarif khusus",
} satisfies Record<keyof TarifKaryawan, string>;
const kunciKolom = Object.keys(namaKolom) as (keyof TarifKaryawan)[];
type Isian = Partial<Record<keyof TarifKaryawan, string>>;
type Draf = { awal: VersiTarifKaryawan | undefined; nilai: Isian };

const namaOutlet = (orang: KaryawanGaji) => orang.outlet_id + "-" + orang.outlet;
const opsi = (nilai: string[]) => [...new Set(nilai)].sort((a, b) => a.localeCompare(b, "id"));
const teks = (nilai: string | number | null) => typeof nilai === "number" ? formatNumber(nilai) : nilai ?? "";

export function PerKaryawan({ data, ...properti }: PropertiPengaturan & { data: DataGaji }) {
  const [cari, setCari] = useState("");
  const [outlet, setOutlet] = useState<string[]>([]);
  const [jabatan, setJabatan] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [isian, setIsian] = useState<Record<string, Draf>>({});
  const daftar = data.karyawan.filter((orang) => orang.nama.toLowerCase().includes(cari.trim().toLowerCase())
    && (!outlet.length || outlet.includes(namaOutlet(orang)))
    && (!jabatan.length || jabatan.includes(orang.jabatan)));

  function ubahOrang(id: string, kolom: keyof TarifKaryawan, nilai: string) {
    setIsian((lama) => {
      const awal = lama[id] ? lama[id].awal : data.per_karyawan[id];
      const baris = { ...lama[id]?.nilai };
      if (nilai === teks(awal?.[kolom] ?? null)) delete baris[kolom];
      else baris[kolom] = nilai;
      const lanjut = { ...lama };
      if (Object.keys(baris).length) lanjut[id] = { awal, nilai: baris };
      else delete lanjut[id];
      return lanjut;
    });
  }

  function siapkanSimpan(): SimpanTarif {
    const perubahan = Object.fromEntries(Object.entries(isian).map(([id, { awal: asal, nilai: edit }]) => {
      const awal = asal ?? tarifKaryawanKosong;
      const nominal = (k: Exclude<keyof TarifKaryawan, "label_tunjangan">) =>
        edit[k] === undefined ? awal[k] : bacaNominalGaji(edit[k], namaKolom[k]);
      return [id, {
        revisi: asal?.revisi ?? null,
        tunjangan_khusus: nominal("tunjangan_khusus"),
        label_tunjangan: edit.label_tunjangan === undefined ? awal.label_tunjangan : edit.label_tunjangan.trim() || null,
        loyalitas: nominal("loyalitas"),
        setor_tunai_tetap: nominal("setor_tunai_tetap"),
        tarif_jam_khusus: nominal("tarif_jam_khusus"),
      }];
    }));
    return { tab: "karyawan", periode: data.periode, perubahan };
  }

  function baris(orang: KaryawanGaji, sibuk: boolean) {
    const draf = isian[orang.id];
    const asal = (draf ? draf.awal : data.per_karyawan[orang.id]) ?? tarifKaryawanKosong;
    const edit = draf?.nilai;
    const bacaSaja = !properti.bolehUbah;
    const tarif = data.umum ? tarifGajiBerlaku(data.umum, tarifKaryawanKosong, orang) : null;
    const adaTunjanganStandar = orang.outlet_id !== "00" && ["SPV", "Wakil SPV"].includes(orang.jabatan);
    const nominal = (kolom: Exclude<keyof TarifKaryawan, "label_tunjangan">, umum?: number, satuan?: string) =>
      <NominalGaji key={kolom} label={namaKolom[kolom] + " " + orang.nama} nilai={edit?.[kolom] ?? teks(asal[kolom])}
        umum={umum} satuan={satuan} bacaSaja={bacaSaja} sibuk={sibuk}
        ubah={(nilai) => ubahOrang(orang.id, kolom, nilai)} />;
    const label = edit?.label_tunjangan ?? teks(asal.label_tunjangan);
    return {
      id: orang.id, berubah: !!edit, sel: [
        <div key="nama">
          <TeksSel bukaSaatDiketuk>{formatNamaOrang(orang.nama)}</TeksSel>
          <p className="text-xs text-muted-foreground">{orang.jabatan}</p>
        </div>,
        namaOutlet(orang),
        nominal("tunjangan_khusus", adaTunjanganStandar ? tarif?.tunjangan_jabatan : undefined),
        bacaSaja ? <TeksSel key="label">{label || "—"}</TeksSel>
          : <Input key="label" aria-label={namaKolom.label_tunjangan + " " + orang.nama} maxLength={120} disabled={sibuk}
            className="w-40 bg-background" value={label} placeholder="—"
            onChange={(e) => ubahOrang(orang.id, "label_tunjangan", e.target.value)} />,
        nominal("loyalitas", 0),
        nominal("setor_tunai_tetap", 0),
        nominal("tarif_jam_khusus", tarif?.tarif_jam, "/jam"),
      ],
    };
  }

  const jumlahKhusus = daftar.filter(({ id }) => {
    const draf = isian[id];
    const awal = draf ? draf.awal : data.per_karyawan[id];
    return kunciKolom.some((k) => (draf?.nilai[k] ?? teks(awal?.[k] ?? null)).trim() !== "");
  }).length;

  const konflik = Object.entries(isian).some(([id, draf]) =>
    draf.awal?.revisi !== data.per_karyawan[id]?.revisi || !data.karyawan.some((orang) => orang.id === id))
    ? "Tarif karyawan sudah diubah. Gunakan Batal untuk melihat data terbaru." : undefined;
  return <TabelPengaturan {...properti} berubah={Object.keys(isian).length > 0} konflik={konflik} buang={() => setIsian({})}
    siapkanSimpan={siapkanSimpan}
    ringkasan={formatNumber(daftar.length) + " karyawan · " + formatNumber(jumlahKhusus) + " diisi khusus"}
    tabel={(sibuk) => ({
      kosong: { judul: "Belum ada karyawan", catatan: "Tarif khusus dapat diatur setelah karyawan tercatat.",
        reset: !!(cari.trim() || outlet.length || jabatan.length) && (() => {
          setCari(""); setOutlet([]); setJabatan([]); setPage(1);
        }) },
      judul: "Per karyawan", kolom: ["Nama", "Outlet", ...Object.values(namaKolom)],
      kolomAngka: [namaKolom.tunjangan_khusus, namaKolom.loyalitas, namaKolom.setor_tunai_tetap, namaKolom.tarif_jam_khusus],
      page, setPage, rows: daftar.map((orang) => baris(orang, sibuk)),
      cari: <Input type="search" aria-label="Cari nama" placeholder="Cari nama…" value={cari}
        onChange={(e) => { setCari(e.target.value); setPage(1); }} />,
      toolbar: <>
        <ProductFilter label="Outlet" values={opsi(data.karyawan.map(namaOutlet))} selected={outlet}
          onChange={(nilai) => { setOutlet(nilai); setPage(1); }} />
        <ProductFilter label="Jabatan" values={opsi(data.karyawan.map((orang) => orang.jabatan))} selected={jabatan}
          onChange={(nilai) => { setJabatan(nilai); setPage(1); }} />
      </>,
    })} />;
}
