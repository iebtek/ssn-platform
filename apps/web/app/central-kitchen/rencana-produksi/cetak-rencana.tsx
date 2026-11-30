import { formatNumber } from "@ssn/domain";
import type { RefObject } from "react";
import { createPortal } from "react-dom";
import { jarakTabel, TableCell, TableHead } from "../_bersama/tabel-dasar";
import { KopCetak } from "../_bersama/kop-cetak";
import type { KatalogProduksi } from "../log-produksi/data";
import { jumlahSatuan } from "./tampilan";
import { bahanRencana, hasilRencana, produkRencana, sisaRencana, varianRencana } from "./hitung";
import type { Rencana } from "../log-produksi/sesi";
import cetak from "../log-produksi/form.module.css";


export function CetakRencana({ rencana, katalog, kelompok, waktuCetak }: {
  rencana: Rencana[];
  katalog: KatalogProduksi;
  kelompok: ReturnType<typeof bahanRencana>;
  waktuCetak: RefObject<HTMLTimeElement | null>;
}) {
  const tanggal = new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "UTC" })
    .format(new Date(rencana[0].tanggal + "T00:00:00Z"));

  return createPortal(<article aria-label="Cetak Rencana Produksi" className={cetak.cetak}>
    <KopCetak judul="Rencana Produksi" />
    <dl className={cetak.identitasRencana}>
      <div><dt>Tanggal produksi</dt><dd>{tanggal}</dd></div>
      <div><dt>Dibuat oleh</dt><dd>{rencana.find((r) => r.dibuatOleh)?.dibuatOleh ?? "—"}</dd></div>
      <div><dt>Dicetak</dt><dd><time ref={waktuCetak} /></dd></div>
    </dl>
    <h2>Produk yang dimasak</h2>
    <table className={cetak.tabelRencana + " " + jarakTabel} aria-label="Produk yang dimasak">
      <thead><tr><TableHead angka scope="col">No</TableHead><th>Produk / Kemasan</th><TableHead angka scope="col">Batch / Jumlah</TableHead>
        <TableHead angka scope="col">Hasil / Isi</TableHead><th>PIC</th><th>Prioritas</th></tr></thead>
      {rencana.map((r, i) => {
        const p = produkRencana(katalog, r);
        if (!p) return null;
        const sisa = sisaRencana(katalog, r);
        return <tbody key={r.id}>
          <tr className={cetak.kelompokRencana}><TableCell angka>{i + 1}</TableCell><th scope="row">{p.nama}{p.jenis === "Sub Produk" && " (Sub Produk)"}</th>
            <TableCell angka>{formatNumber(r.batch)} batch</TableCell>
            <TableCell angka>{jumlahSatuan(hasilRencana(katalog, r), p.satuan)}</TableCell><td>{r.pic || "—"}</td><td>{r.prioritas}</td></tr>
          {varianRencana(katalog, r).filter((v) => v.jumlah > 0).map((v) => <tr key={v.id}><td /><td><span className={cetak.varianRencana}>{v.nama}</span></td>
            <TableCell angka>{jumlahSatuan(v.jumlah, v.satuan)}</TableCell>
            <TableCell angka>{jumlahSatuan(v.total, p.satuan)}</TableCell><td /><td /></tr>)}
          {p.jenis === "Produk" && sisa > 0 && <tr><td /><td><i className={cetak.varianRencana}>Sisa belum dikemas</i></td>
            <td /><TableCell angka>{jumlahSatuan(sisa, p.satuan)}</TableCell><td /><td /></tr>}
        </tbody>;
      })}
    </table>
    <h2>Kebutuhan bahan (total semua batch)</h2>
    <table className={cetak.tabelRencana + " " + jarakTabel} aria-label="Kebutuhan bahan">
      <thead><tr><TableHead angka scope="col">No</TableHead><th>Bahan</th><TableHead angka scope="col">Butuh</TableHead><th>Satuan</th><TableHead angka scope="col">Stok CK</TableHead><th>Cek</th></tr></thead>
      {kelompok.map((k, grup) => <tbody key={k.nama}>
        <tr className={cetak.kelompokRencana}><th colSpan={6} scope="rowgroup">{k.nama}</th></tr>
        {k.baris.map((r, i) => <tr key={r.id}><TableCell angka>{(grup ? kelompok[0].baris.length : 0) + i + 1}</TableCell><td>{r.nama}</td>
          <TableCell angka>{formatNumber(r.butuh)}</TableCell><td>{r.satuan}</td>
          <TableCell angka>{formatNumber(r.stok)}</TableCell>
          <td>☐{r.kurang > 0 && " kurang " + formatNumber(r.kurang)}</td></tr>)}
        {!k.baris.length && <tr><td colSpan={6}>—</td></tr>}
      </tbody>)}
    </table>
    <footer className={cetak.tandaTanganRencana}><p>Disiapkan</p><p>Diperiksa</p></footer>
  </article>, document.body);
}
