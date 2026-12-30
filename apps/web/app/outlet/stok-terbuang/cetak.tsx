"use client";

import { formatTanggal } from "../../central-kitchen/_bersama/isian";
import { InfoCetak, LembarCetak } from "../../central-kitchen/_bersama/kop-cetak";
import type { DetailTerbuang } from "./data";

export function CetakTerbuang({ dok, outlet }: { dok: DetailTerbuang; outlet: string }) {
  return <LembarCetak judul="Stok Terbuang" label="Cetak Stok Terbuang" unit={outlet} merek="seblak-ngambek" tandaTangan={["Dibuat", "Diperiksa"]}>
    <InfoCetak isian={[["Nomor", dok.nomor], ["Tanggal", formatTanggal(dok.tanggal)], ["Status", dok.status], ["Catatan", dok.catatan]]} />
    <table className="w-full border-collapse text-sm"><thead><tr><th className="border p-2 text-left">Barang</th><th className="border p-2 text-right">Jumlah</th><th className="border p-2 text-left">Satuan</th><th className="border p-2 text-left">Alasan</th></tr></thead><tbody>{dok.baris.map((b) => <tr key={b.id}><td className="border p-2">{b.nama}</td><td className="border p-2 text-right">{b.qty}</td><td className="border p-2">{b.satuan}</td><td className="border p-2">{b.alasan || "—"}</td></tr>)}</tbody></table>
  </LembarCetak>;
}
