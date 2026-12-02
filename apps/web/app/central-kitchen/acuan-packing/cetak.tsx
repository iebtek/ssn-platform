"use client";

import { InfoCetak } from "../_bersama/kop-cetak";
import { formatNumber } from "@ssn/domain";
import { LembarCetakAcuan } from "../acuan-produksi/lembar-cetak";
import type { Bahan, Packing } from "../acuan-produksi/resep";

export function CetakPacking({ packing, bahanMaster, satuan, href, kembali }: {
  packing: Packing; bahanMaster: Bahan[]; satuan: string; href: string; kembali: () => void;
}) {
  return <LembarCetakAcuan judul={"Acuan Packing · " + packing.nama} tujuan="Acuan Packing"
    href={href} kembali={kembali}>
    <InfoCetak isian={[["Nomor", packing.kode], ["Satuan kemasan", satuan], ["Status", packing.aktif ? "Aktif" : "Nonaktif"]]} />
    <section className="grid gap-2">
      <h2 className="font-semibold">Komposisi untuk 1 kemasan</h2>
      <div className="kartu-resep-tabel overflow-x-auto rounded-md border" tabIndex={0} role="region" aria-label="Komposisi">
        <table aria-label="Komposisi untuk 1 kemasan">
          <thead><tr>
            <th scope="col">No</th><th scope="col">Bahan</th>
            <th scope="col" data-angka>Jumlah</th><th scope="col">Satuan</th>
          </tr></thead>
          <tbody>{packing.baris.map((baris, i) => {
            const bahan = bahanMaster.find(({ id }) => id === baris.id);
            return bahan && <tr key={baris.id}>
              <td>{i + 1}</td><td className="wrap-anywhere">{bahan.nama}</td>
              <td data-angka className="whitespace-nowrap">{formatNumber(baris.takaran)}</td><td>{bahan.satuan}</td>
            </tr>;
          })}</tbody>
        </table>
      </div>
    </section>
  </LembarCetakAcuan>;
}
