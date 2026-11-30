import { tombolUtamaHP } from "../_bersama/kelas-tabel";
import { BarisKerangka, GarisMemuat } from "../_bersama/muat";
import { BilahFilter } from "../_bersama/bilah-filter";
import { Pagination } from "../_bersama/pagination";
import { useState, type ReactNode, type UIEvent } from "react";
import {
  ArrowDownUp,
  Plus,
  Ellipsis,
  Eye,
  Pencil,
  Trash2,
  Check,
  Ban,
  Printer,
  Receipt,
} from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Input } from "../../gaya/b/_ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../_bersama/tabel-dasar";
import { formatRupiah } from "../_bersama/isian";
import { ProductFilter as FilterStatus } from "../_bersama/filter";
import { ProductFilter } from "./filter";
import { RentangTanggal } from "../_bersama/rentang-tanggal";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@ssn/ui/components/dropdown-menu";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@ssn/ui/components/tooltip";
import { Status } from "../_bersama/status";
import { SelBarang } from "../_bersama/sel-barang";
import { formatNumber } from "@ssn/domain";
import { aksiDok, type AksiDok, type Jenis, type Katalog, type Dok } from "./data";

const aksiBaris = {
  lihat: { label: "Lihat detail", icon: Eye },
  hapus: { label: "Hapus", icon: Trash2 },
  ubah: { label: "Ubah", icon: Pencil },
  final: { label: "Simpan Final", icon: Check },
  void: { label: "Void", icon: Ban },
  cetak: { label: "Cetak", icon: Printer },
  faktur: { label: "Buat Faktur Pembelian", icon: Receipt },
};
const kolomBawaan = ["Tanggal", "Status", "Supplier", "Barang", "Total barang"];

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
}: {
  jenis: Jenis;
  umpan: ReactNode;
  memuat: boolean;
  judul: string;
  data?: Katalog;
  status: string[];
  sibuk: boolean;
  buat: () => void;
  pilihAksi: (d: Dok, aksi: AksiDok) => void;
}) {
  const [search, setSearch] = useState(""),
    [supplier, setSupplier] = useState<string[]>([]),
    [pilihStatus, setStatus] = useState<string[]>([]);
  const [awal, setAwal] = useState(""),
    [akhir, setAkhir] = useState("");
  const [page, setPage] = useState(1),
    [pageSize, setPageSize] = useState(25),
    [urut, setUrut] = useState(false);
  const opsi = [...kolomBawaan, ...(data?.izin ? ["Total"] : [])];
  const [kolom, setKolom] = useState([...kolomBawaan, "Total"]);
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
  const filtered = dasar.filter((d) => !pilihStatus.length || pilihStatus.includes(d.status));
  const pakaiMenu = data?.daftar.some((d) => aksiDok(jenis, d).length >= 2);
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
        <Button className={tombolUtamaHP} disabled={!data || sibuk} onClick={buat}>
          <Plus />
          Buat Dokumen
        </Button>
      </div>
      {umpan}
      <div className="flex min-h-0 flex-1 flex-col gap-4">
        <BilahFilter
          label="Pencarian dan filter dokumen"
          cari={
            <Input
              aria-label="Cari dokumen"
              placeholder="Cari nomor, supplier, atau barang…"
              className="h-8 w-full max-w-full md:w-64"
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
              {(supplier.length > 0 || pilihStatus.length > 0 || search || awal || akhir) && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setSupplier([]);
                    setStatus([]);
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
              {body.map((d) => (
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
                  {kolom.includes("Supplier") && <TableCell>{nama(d)}</TableCell>}
                  {kolom.includes("Barang") && (
                    <TableCell><SelBarang barang={d.barang ?? []} cari={search} /></TableCell>
                  )}
                  {kolom.includes("Total barang") && (
                    <TableCell angka>{d.barang == null ? "—" : formatNumber(d.barang.length)}</TableCell>
                  )}
                  {data?.izin && kolom.includes("Total") && <TableCell angka>{formatRupiah(d.total)}</TableCell>}
                  <TableCell className="sticky right-0 bg-background">
                    {pakaiMenu && d.status !== "Void" ? (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            aria-label={"Aksi " + d.nomor}
                            disabled={sibuk}
                          >
                            <Ellipsis />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {(["lihat", ...aksiDok(jenis, d)] as const).map((aksi) => (
                            <DropdownMenuItem key={aksi} onSelect={() => pilihAksi(d, aksi)}>
                              {aksiBaris[aksi].label}
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    ) : (
                      <TooltipProvider>
                        <div className="flex gap-1">
                          {(["lihat", ...aksiDok(jenis, d)] as const).map((aksi) => {
                            const { icon: Ikon, label } = aksiBaris[aksi];
                            return (
                              <Tooltip key={aksi}>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="size-8"
                                    aria-label={label + " " + d.nomor}
                                    disabled={sibuk}
                                    onClick={() => pilihAksi(d, aksi)}
                                  >
                                    <Ikon />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>{label}</TooltipContent>
                              </Tooltip>
                            );
                          })}
                        </div>
                      </TooltipProvider>
                    )}
                  </TableCell>
                </TableRow>
              ))}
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
