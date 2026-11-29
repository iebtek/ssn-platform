import type { StokTerbuangLog } from "@ssn/domain";
import { Card } from "../../gaya/b/_ui/card";
import { KepalaDetail } from "../_bersama/kepala-detail";
import { kartuIsian } from "../_bersama/kartu-catatan";
import { formHalaman } from "../_bersama/tabel";
import { jumlahSatuan, Kembali, LencanaPrototipe, TabelProduksi } from "../rencana-produksi/tampilan";
import { cariProduk } from "./contoh";
import { PratinjauFotoQC } from "./foto-qc";
import { tanggalID, type Log } from "./sesi";

export const nomorQC = (log: string, indeks: number) => log + "-QC-" + (indeks + 1);
const alamat = "/central-kitchen/log-produksi/";

export function TautanQC({ log, indeks, buka }: { log: Log; indeks: number; buka: (indeks: number) => void }) {
  const nomor = nomorQC(log.id, indeks);
  return <a href={alamat + "#" + nomor} className="text-muted-foreground underline hover:text-foreground" onClick={(e) => {
    e.preventDefault();
    buka(indeks);
  }}>Stok Terbuang {nomor}</a>;
}

export function DetailQC({ log, indeks, dokumen, kembali }: {
  log: Log; indeks: number; dokumen: StokTerbuangLog; kembali: () => void;
}) {
  const produk = cariProduk(log.produk);
  const packing = log.packing[indeks];
  return <section className={formHalaman}>
    <LencanaPrototipe />
    <KepalaDetail judul="Stok Terbuang" identitas={nomorQC(log.id, indeks)} status={log.alasanVoid ? "Void" : dokumen.status}
      kembali={<Kembali href={alamat + "#" + log.id} judul="Log Produksi" aksi={kembali} />} />
    <Card className={kartuIsian}>
      <h2 className="font-semibold">Informasi dokumen</h2>
      <dl className="grid gap-3 sm:grid-cols-3">
        <div><dt className="text-muted-foreground">Tanggal</dt><dd>{tanggalID(dokumen.tanggal)}</dd></div>
        <div><dt className="text-muted-foreground">Alasan</dt><dd>{dokumen.alasan}</dd></div>
        <div><dt className="text-muted-foreground">Log rujukan</dt><dd>
          <a href={alamat + "#" + log.id} onClick={(e) => { e.preventDefault(); kembali(); }} className="text-muted-foreground underline hover:text-foreground">{log.id}</a>
        </dd></div>
      </dl>
    </Card>
    <Card className={kartuIsian}>
      <h2 className="font-semibold">Rincian Barang</h2>
      <TabelProduksi nama="Rincian Barang" kolom={["Barang", "Jumlah"]} angka={["Jumlah"]}
        baris={dokumen.baris.map((r, i) => {
          const kemasan = produk.kemasan.find((k) => produk.id + ":" + k.id === r.barang);
          return { id: r.barang + i, nilai: [kemasan?.produk ?? produk.nama + " (belum dikemas)",
            jumlahSatuan(Number(r.keluar.decimal(3)), kemasan ? "kemasan" : produk.satuan)] };
        })} />
    </Card>
    {(packing.catatan || !!packing.fotoQC?.length) && <Card className={kartuIsian}>
      <h2 className="font-semibold">Catatan QC</h2>
      {packing.catatan && <p className="break-words">{packing.catatan}</p>}
      {!!packing.fotoQC?.length && <PratinjauFotoQC foto={packing.fotoQC} />}
    </Card>}
  </section>;
}
