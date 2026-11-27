import { BarisKerangka, GarisMemuat } from "../_bersama/muat";
import { BilahFilter } from "../_bersama/bilah-filter";
import { Pilihan } from "../_bersama/pilihan";
import { useState, type ReactNode, type UIEvent } from "react";
import {
  ArrowDownUp,
  Plus,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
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
import { ProductFilter } from "./filter";
import { RentangTanggal } from "../_bersama/rentang-tanggal";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@ssn/ui/components/dropdown-menu";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@ssn/ui/components/tooltip";
export function Status({ nilai }: { nilai: string }) {
  const warna = (
    {
      Draf: "bg-muted text-muted-foreground",
      Menunggu: "bg-warning text-warning-foreground",
      Diproses: "bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200",
      Diterima: "bg-success text-success-foreground",
      Tersimpan: "bg-success text-success-foreground",
      Void: "bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200",
    } as Record<string, string>
  )[nilai];
  return <span className={"rounded-full px-2 py-0.5 text-xs font-medium " + warna}>{nilai}</span>;
}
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
  const opsi = ["Tanggal", "Status", "Supplier", ...(data?.izin ? ["Total"] : [])];
  const [kolom, setKolom] = useState(["Tanggal", "Status", "Supplier", "Total"]);
  const pemasok = new Map(data?.supplier.map((s) => [s.id, s.nama]));
  const nama = (d: Dok) => pemasok.get(d.supplier) ?? "Supplier terhapus";
  const filtered = (data?.daftar ?? []).filter(
    (d) =>
      (!awal || d.tanggal >= awal) &&
      (!akhir || d.tanggal <= akhir) &&
      (!pilihStatus.length || pilihStatus.includes(d.status)) &&
      (!supplier.length || supplier.includes(nama(d))) &&
      [d.nomor, nama(d), d.nomorSupplier].some((teks) =>
        teks.toLowerCase().includes(search.trim().toLowerCase()),
      ),
  );
  const pakaiMenu = data?.daftar.some((d) => aksiDok(jenis, d).length >= 2);
  if (urut) filtered.sort((a, b) => a.nomor.localeCompare(b.nomor));
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages);
  const body = filtered.slice((current - 1) * pageSize, current * pageSize);
  const pager = [
    { label: "Halaman pertama", target: 1, icon: ChevronsLeft, outside: true },
    { label: "Halaman sebelumnya", target: current - 1, icon: ChevronLeft },
    { label: "Halaman berikutnya", target: current + 1, icon: ChevronRight },
    { label: "Halaman terakhir", target: pages, icon: ChevronsRight, outside: true },
  ];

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
        <Button disabled={!data || sibuk} onClick={buat}>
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
              placeholder="Cari dokumen…"
              className="h-8 w-40 max-w-full lg:w-56"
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
              <ProductFilter
                label="Status"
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
                    <TableHead scope="col" key={k}>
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
                  {data?.izin && kolom.includes("Total") && <TableCell>{formatRupiah(d.total)}</TableCell>}
                  <TableCell className="sticky right-0 bg-background">
                    {pakaiMenu ? (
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
              {memuat ? <BarisKerangka kolom={["Nomor", ...opsi.filter((k) => kolom.includes(k)), "Aksi"]} /> : !body.length && data && (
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
        <div className="flex flex-wrap items-center justify-between gap-1 px-1 text-sm sm:gap-2 sm:px-2">
          <div className="flex items-center gap-1 sm:gap-2">
            <span className="whitespace-nowrap">Baris per halaman</span>
            <Pilihan label="Baris per halaman" className="w-auto gap-1 px-1 sm:px-2" value={String(pageSize)}
              ubah={(nilai) => {
                setPageSize(Number(nilai));
                setPage(1);
              }}
              opsi={[25, 50, 75, 100].map((n) => ({ value: String(n), label: String(n) }))} />
          </div>
          <div className="flex items-center gap-2">
            <span className="font-medium">
              {current} dari {pages}
            </span>
            {pager.map(({ label, target, icon: Icon, outside }) => (
              <Button
                key={label}
                variant="outline"
                size="icon"
                className={outside ? "hidden size-8 lg:flex" : "size-8"}
                aria-label={label}
                disabled={target < 1 || target > pages || target === current}
                onClick={() => setPage(target)}
              >
                <Icon />
              </Button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
