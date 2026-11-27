import { useState, type ReactNode, type UIEvent } from "react";
import {
  ArrowDownUp,
  CirclePlus,
  Plus,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Ellipsis,
} from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Button as FilterButton } from "../../gaya/b/_ui/button";
import { Input } from "../../gaya/b/_ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../gaya/b/_ui/table";
import { formatRupiah } from "../_bersama/isian";
import { ProductFilter } from "./filter";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@ssn/ui/components/dropdown-menu";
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
import { bisaFaktur, type Katalog, type Dok } from "./data";

export function gulirTabel(e: UIEvent<HTMLDivElement>) {
  const target = e.target;
  if (target instanceof HTMLElement && target.matches("[data-slot=table-container]"))
    e.currentTarget.toggleAttribute("data-bergeser", target.scrollLeft > 0);
}
export function Daftar({
  judul,
  data,
  status,
  sibuk,
  buat,
  buka,
  buatFaktur,
  umpan,
}: {
  buatFaktur?: (d: Dok) => void;
  umpan: ReactNode;
  judul: string;
  data?: Katalog;
  status: string[];
  sibuk: boolean;
  buat: () => void;
  buka: (d: Dok) => void;
}) {
  const [search, setSearch] = useState(""),
    [supplier, setSupplier] = useState<string[]>([]),
    [pilihStatus, setStatus] = useState<string[]>([]);
  const [awal, setAwal] = useState(""),
    [akhir, setAkhir] = useState(""),
    [tanggalTerbuka, setTanggalTerbuka] = useState(false);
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
      (d.nomor + " " + nama(d)).toLowerCase().includes(search.trim().toLowerCase()),
  );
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
    <section className="flex min-h-0 flex-1 flex-col gap-4">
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
        <div
          role="toolbar"
          aria-label="Pencarian dan filter dokumen"
          className="flex flex-wrap items-start justify-between gap-2"
        >
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
            <Input
              aria-label="Cari dokumen"
              placeholder="Cari dokumen…"
              className="h-8 w-40 lg:w-56"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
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
            <FilterButton
              className="border-dashed"
              variant="outline"
              aria-expanded={tanggalTerbuka}
              onClick={() => setTanggalTerbuka(!tanggalTerbuka)}
            >
              <CirclePlus />
              Tanggal
            </FilterButton>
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
          </div>
          <ProductFilter columns label="Kolom" values={opsi} selected={kolom} onChange={setKolom} />
        </div>
        {tanggalTerbuka && (
          <div className="flex flex-wrap gap-2">
            <label>
              Dari tanggal
              <Input
                type="date"
                value={awal}
                onChange={(e) => {
                  setAwal(e.target.value);
                  setPage(1);
                }}
              />
            </label>
            <label>
              Sampai tanggal
              <Input
                type="date"
                value={akhir}
                onChange={(e) => {
                  setAkhir(e.target.value);
                  setPage(1);
                }}
              />
            </label>
          </div>
        )}
        {akhir && awal > akhir && <p role="alert">Periksa urutan tanggal.</p>}
        <div
          onScrollCapture={gulirTabel}
          className="p4-beku relative min-h-0 flex-1 overflow-hidden rounded-lg border [&>[data-slot=table-container]]:max-h-[65dvh]"
        >
          <Table aria-label={judul} className="w-full">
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
                        {buatFaktur && bisaFaktur(d) && (
                          <DropdownMenuItem onSelect={() => buatFaktur(d)}>
                            Buat Faktur Pembelian
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem onSelect={() => buka(d)}>Lihat detail</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
              {!body.length && (
                <TableRow>
                  <TableCell
                    colSpan={opsi.filter((k) => kolom.includes(k)).length + 2}
                    className="h-24 text-center"
                  >
                    {data ? "Dokumen tidak ditemukan." : "Memuat dokumen…"}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>{" "}
        <div className="flex items-center justify-between gap-1 px-1 text-sm sm:gap-2 sm:px-2">
          <label className="flex items-center gap-2">
            <span>Baris per halaman</span>
            <select
              className="h-8 rounded-md border bg-background px-1 sm:px-2"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
            >
              {[25, 50, 75, 100].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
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
