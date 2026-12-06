import { BarisKerangka, GarisMemuat } from "../_bersama/muat";
import { BilahFilter } from "../_bersama/bilah-filter";
import { Pagination } from "../_bersama/pagination";
import { useState, type ReactNode, type UIEvent } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowDownUp } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { TombolAksi, ikonAksi } from "../_bersama/tombol-aksi";
import { Input } from "../../gaya/b/_ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../_bersama/tabel-dasar";
import { formatRupiah } from "../_bersama/isian";
import { ProductFilter as FilterStatus } from "../_bersama/filter";
import { ProductFilter } from "./filter";
import { RentangTanggal } from "../_bersama/rentang-tanggal";
import { AksiBaris } from "../_bersama/aksi-baris";
import { Status } from "../_bersama/status";
import { SelBarang } from "../_bersama/sel-barang";
import { hariTerhadapJatuhTempo } from "../../../../../packages/domain/src/termin-supplier";
import { hariIni } from "../_bersama/tanggal-ck";
import { formatNumber } from "@ssn/domain";
import { aksiDok, type AksiDok, type Jenis, type Katalog, type Dok } from "./data";
import { KartuPOBelumDifaktur, type MuatDaftarFaktur } from "./kartu-po-belum-difaktur";

import { pembayaran } from "../faktur-pembelian/data-nota";
import { LencanaPembayaran, LencanaTanpaNota } from "../faktur-pembelian/lencana-pembayaran";
import { RingkasanFaktur } from "../faktur-pembelian/kartu-pemeriksaan";

const aksiBaris = {
  lihat: { label: "Lihat detail", icon: ikonAksi.lihat },
  hapus: { label: "Hapus", icon: ikonAksi.hapus },
  ubah: { label: "Ubah", icon: ikonAksi.ubah },
  final: { label: "Simpan Final", icon: ikonAksi.simpan },
  void: { label: "Void", icon: ikonAksi.void },
  cetak: { label: "Cetak", icon: ikonAksi.cetak },
  wa: { label: "Kirim ke WA", icon: ikonAksi.wa },
  faktur: { label: "Buat Faktur Pembelian", icon: ikonAksi.faktur },
};
const kolomBawaan = ["Tanggal", "Status", "Supplier", "Barang", "Total barang"];

function JatuhTempoFaktur({ dok, hari }: { dok: Dok; hari: string }) {
  if (!dok.jatuhTempo) return "—";
  const tanggal = dok.jatuhTempo.split("-").reverse().join("/");
  if (dok.status !== "Diterima" || dok.statusBayar === "lunas") return tanggal;
  const sisa = hariTerhadapJatuhTempo(dok.jatuhTempo, hari);
  if (sisa > 1) return tanggal;
  const label = sisa < 0 ? "Lewat jatuh tempo" : sisa === 0 ? "Hari ini" : "Besok";
  return <span className={"rounded px-2 py-1 text-xs font-medium " + (sisa < 0
    ? "bg-destructive/10 text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))]"
    : "bg-warning text-warning-foreground")} title={tanggal}>{label}</span>;
}

export function gulirTabel(e: UIEvent<HTMLDivElement>) {
  const target = e.target;
  if (target instanceof HTMLElement && target.matches("[data-slot=table-container]"))
    e.currentTarget.toggleAttribute("data-bergeser", target.scrollLeft > 0);
}
export function Daftar({
  jenis,
  judul,
  data,
  status,
  sibuk,
  buat,
  pilihAksi,
  umpan,
  memuat,
  muatFaktur,
  kelolaPembelian,
  finance,
}: {
  jenis: Jenis;
  umpan: ReactNode;
  memuat: boolean;
  muatFaktur?: MuatDaftarFaktur;
  kelolaPembelian: boolean;
  finance: boolean;
  judul: string;
  data?: Katalog;
  status: string[];
  sibuk: boolean;
  buat: () => void;
  pilihAksi: (d: Dok, aksi: AksiDok) => void;
}) {
  const params = useSearchParams();
  const [search, setSearch] = useState(""),
    [supplier, setSupplier] = useState<string[]>([]),
    [pilihStatus, setStatus] = useState<string[]>(() =>
      jenis === "po" ? status.filter((nilai) => params.getAll("status").includes(nilai)) : []);
  const [awal, setAwal] = useState(""),
    [akhir, setAkhir] = useState("");
  const [page, setPage] = useState(1),
    [pageSize, setPageSize] = useState(25),
    [urut, setUrut] = useState(false);
  const [pilihBayar, setBayar] = useState<string[]>([]);
  const [tanpaNota, setTanpaNota] = useState(false);
  const dasarKolom = jenis === "faktur" ? ["Tanggal", "Status", "Pembayaran", ...kolomBawaan.slice(2)] : kolomBawaan;
  const pilihanKolom = jenis === "faktur" ? [...dasarKolom.slice(0, 3), "Jatuh tempo", ...dasarKolom.slice(3)] : dasarKolom;
  const opsi = [...pilihanKolom, ...(data?.izin ? ["Total"] : [])];
  const [kolom, setKolom] = useState([...dasarKolom, "Total"]);
  const hari = hariIni();
  const pemasok = new Map(data?.supplier.map((s) => [s.id, s.nama]));
  const nama = (d: Dok) => pemasok.get(d.supplier) ?? "Supplier terhapus";
  const kata = search.trim().toLowerCase();
  const dasar = (data?.daftar ?? []).filter(
    (d) =>
      (!awal || d.tanggal >= awal) &&
      (!akhir || d.tanggal <= akhir) &&
      (!supplier.length || supplier.includes(nama(d))) &&
      [d.nomor, nama(d), d.nomorSupplier, ...(d.barang ?? [])].some((teks) =>
        teks.toLowerCase().includes(kata),
      ),
  );
  const filtered = dasar.filter((d) => (!tanpaNota || d.alasanTanpaNota != null) && (!pilihStatus.length || pilihStatus.includes(d.status))
    && (!pilihBayar.length || (d.status !== "Void" && d.statusBayar && pilihBayar.includes(pembayaran[d.statusBayar]))));
  const pakaiMenu = data?.daftar.some((d) => aksiDok(jenis, d, kelolaPembelian, finance).length >= 2);
  if (urut) filtered.sort((a, b) => a.nomor.localeCompare(b.nomor));
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages);
  const body = filtered.slice((current - 1) * pageSize, current * pageSize);

  return (
    <section className="relative flex min-h-0 flex-1 flex-col gap-4">
      {memuat && <GarisMemuat />}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{judul}</h1>
          <p className="text-muted-foreground">
            {judul === "Purchase Order" ? "Pesanan barang ke supplier" : "Penerimaan barang dari supplier"}
          </p>
        </div>
        {(!finance && (jenis === "faktur" || kelolaPembelian)) && <TombolAksi aksi="tambah" utama disabled={!data || sibuk} onClick={buat}>Buat dokumen</TombolAksi>}
      </div>
      {umpan}
      {muatFaktur && !finance && <KartuPOBelumDifaktur daftar={data?.daftar ?? []}
        lanjutkan={(draf) => pilihAksi(draf, "ubah")} sibuk={sibuk} muatDaftar={muatFaktur}
        bungkus={kelolaPembelian ? (po, jumlahPO) =>
          <RingkasanFaktur daftar={data?.daftar ?? []} namaSupplier={nama} po={po} jumlahPO={jumlahPO} /> : undefined} />}
      <div className="flex min-h-0 flex-1 flex-col gap-4">
        <BilahFilter
          label="Pencarian dan filter dokumen"
          cari={
            <Input
              aria-label="Cari dokumen"
              placeholder="Cari nomor, supplier, atau barang…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          }
          filter={
            <>
              <RentangTanggal semuaTanggal
                nilai={[awal, akhir]}
                ubah={(a, b) => {
                  setAwal(a);
                  setAkhir(b);
                  setPage(1);
                }}
              />
              <ProductFilter
                label="Supplier"
                values={data?.supplier.map((s) => s.nama) ?? []}
                selected={supplier}
                onChange={(v) => {
                  setSupplier(v);
                  setPage(1);
                }}
              />
              <FilterStatus
                label="Status"
                statusBaris={dasar.map((d) => d.status)}
                values={status}
                selected={pilihStatus}
                onChange={(v) => {
                  setStatus(v);
                  setPage(1);
                }}
              />
              {jenis === "faktur" && <ProductFilter label="Pembayaran" values={Object.values(pembayaran)}
                selected={pilihBayar} onChange={(v) => { setBayar(v); setPage(1); }} />}
              {jenis === "faktur" && <Button type="button" size="sm" variant={tanpaNota ? "secondary" : "outline"}
                aria-pressed={tanpaNota} onClick={() => { setTanpaNota(!tanpaNota); setPage(1); }}>Tanpa nota</Button>}
              {(tanpaNota || pilihBayar.length > 0 || supplier.length > 0 || pilihStatus.length > 0 || search || awal || akhir) && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setSupplier([]);
                    setStatus([]);
                    setBayar([]);
                    setTanpaNota(false);
                    setAwal("");
                    setAkhir("");
                    setSearch("");
                    setPage(1);
                  }}
                >
                  Reset
                </Button>
              )}
            </>
          }
          kolom={
            <ProductFilter columns label="Kolom" values={opsi} selected={kolom} onChange={setKolom} />
          }
        />
        <div
          onScrollCapture={gulirTabel}
          className="p4-beku relative min-h-0 flex-1 overflow-hidden rounded-lg border [&>[data-slot=table-container]]:max-h-[65dvh]"
        >
          <Table aria-busy={memuat || undefined} aria-label={judul} className="w-full">
            <TableHeader className="sticky top-0 z-10 bg-muted">
              <TableRow>
                <TableHead scope="col" className="sticky left-0 bg-muted">
                  <button
                    className="flex items-center gap-2"
                    onClick={() => {
                      setUrut(!urut);
                      setPage(1);
                    }}
                  >
                    Nomor
                    <ArrowDownUp className="size-3" />
                  </button>
                </TableHead>
                {opsi
                  .filter((k) => kolom.includes(k))
                  .map((k) => (
                    <TableHead scope="col" key={k} angka={k === "Total" || k === "Total barang"}>
                      {k}
                    </TableHead>
                  ))}
                <TableHead scope="col" className="sticky right-0 bg-muted">
                  Aksi
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {body.map((d) => {
                const aksi = aksiDok(jenis, d, kelolaPembelian, finance)
                  .filter((item) => jenis !== "faktur" || d.status !== "Diterima" || item === "cetak" || item === "wa");
                const adaWA = aksi.includes("wa");
                const daftarAksi: AksiDok[] = ["lihat", ...aksi];
                const tindakan = daftarAksi.map((kunci) => ({
                  nama: aksiBaris[kunci].label, ikon: aksiBaris[kunci].icon, jalankan: () => pilihAksi(d, kunci),
                }));
                return (
                <TableRow key={d.id}>
                  <TableCell className="sticky left-0 bg-background font-medium">{d.nomor}</TableCell>
                  {kolom.includes("Tanggal") && (
                    <TableCell>{d.tanggal.split("-").reverse().join("/")}</TableCell>
                  )}
                  {kolom.includes("Status") && (
                    <TableCell>
                      <Status nilai={d.status} />
                    </TableCell>
                  )}
                  {jenis === "faktur" && kolom.includes("Pembayaran") && (
                    <TableCell>{d.status !== "Void" && d.statusBayar
                      ? <><LencanaPembayaran nilai={d.statusBayar} />{(d.alasanTanpaNota != null || d.notaLama) && <> <LencanaTanpaNota /></>}</>
                      : "—"}</TableCell>
                  )}
                  {jenis === "faktur" && kolom.includes("Jatuh tempo") && <TableCell>
                    <JatuhTempoFaktur dok={d} hari={hari} />
                  </TableCell>}
                  {kolom.includes("Supplier") && <TableCell>{nama(d)}</TableCell>}
                  {kolom.includes("Barang") && (
                    <TableCell><SelBarang barang={d.barang ?? []} cari={search} /></TableCell>
                  )}
                  {kolom.includes("Total barang") && (
                    <TableCell angka>{d.barang == null ? "—" : formatNumber(d.barang.length)}</TableCell>
                  )}
                  {data?.izin && kolom.includes("Total") && <TableCell angka>{formatRupiah(d.total)}</TableCell>}
                  <TableCell className="sticky right-0 bg-background">
                    {d.status === "Void" && adaWA ? <div className="flex gap-1">
                      <AksiBaris nama={d.nomor} jumlahMaks={1} tindakan={tindakan.slice(0, 1)} disabled={sibuk} />
                      <AksiBaris nama={d.nomor} jumlahMaks={3} tindakan={tindakan.slice(1)} disabled={sibuk} />
                    </div> : <AksiBaris nama={d.nomor} jumlahMaks={pakaiMenu && d.status !== "Void" ? 3 : tindakan.length}
                      tindakan={tindakan} disabled={sibuk} />}
                  </TableCell>
                </TableRow>
                );
              })}
              {memuat && !data ? <BarisKerangka kolom={["Nomor", ...opsi.filter((k) => kolom.includes(k)), "Aksi"]} /> : !body.length && data && (
                <TableRow>
                  <TableCell
                    colSpan={opsi.filter((k) => kolom.includes(k)).length + 2}
                    className="h-24 text-center"
                  >
                    Dokumen tidak ditemukan.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>{" "}
        <Pagination halaman={current} jumlah={pages} ukuran={pageSize} setHalaman={setPage} setUkuran={setPageSize}
          className="[&>div:last-child]:gap-2" />
      </div>
    </section>
  );
}
