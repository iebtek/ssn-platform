"use client";

import { jarakTabel } from "../_bersama/tabel-dasar";
import { formatNumber } from "@ssn/domain";
import { Status } from "../_bersama/status";
import { LembarCetakAcuan } from "../acuan-produksi/lembar-cetak";
import { bahanContoh } from "../acuan-produksi/contoh";
import type { Packing } from "../acuan-produksi/resep";

export function CetakPacking({ packing, satuan, href, kembali }: {
  packing: Packing; satuan: string; href: string; kembali: () => void;
}) {
  return <LembarCetakAcuan judul={"Acuan Packing · " + packing.nama} tujuan="Acuan Packing"
    href={href} kembali={kembali}>
    <dl className="grid grid-cols-2 gap-3 rounded-md border p-3 text-sm sm:grid-cols-3">
      <div><dt>Kode</dt><dd className="font-semibold">{packing.kode}</dd></div>
      <div><dt>Satuan kemasan</dt><dd className="font-semibold">{satuan || "—"}</dd></div>
      <div><dt>Status</dt><dd><Status nilai={packing.aktif ? "Aktif" : "Nonaktif"} /></dd></div>
    </dl>
    <section className="grid gap-2">
      <h2 className="font-semibold">Komposisi untuk 1 kemasan</h2>
      <div className="kartu-resep-tabel overflow-x-auto rounded-md border" tabIndex={0} role="region" aria-label="Komposisi">
        <table className={jarakTabel} aria-label="Komposisi untuk 1 kemasan">
          <thead><tr>
            <th scope="col">No</th><th scope="col">Bahan</th>
            <th scope="col" data-angka>Jumlah</th><th scope="col">Satuan</th>
          </tr></thead>
          <tbody>{packing.baris.map((baris, i) => {
            const bahan = bahanContoh.find(({ id }) => id === baris.id);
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
