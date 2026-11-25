// satnaing/shadcn-admin · src/features/tasks/components/tasks-table.tsx; Kiranism starter · src/components/data-table/data-table.tsx; shadcn/ui · examples/tasks/components/data-table.tsx
"use client";

import Link from "next/link";
import { Fragment, useState } from "react";
import {
  ArrowDownUp,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Ellipsis,
  Plus,
  SlidersHorizontal,
} from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Input } from "@ssn/ui/components/input";
import * as TasksTable from "@ssn/ui/components/table";
import * as ProductTable from "./b/_ui/table";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@ssn/ui/components/dropdown-menu";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@ssn/ui/components/alert-dialog";
import { formatNumber } from "@ssn/domain";
import { TaskFilter, ProductFilter } from "./table-filter";
import { Input as ProductInput } from "./b/_ui/input";
import { categories, stock, type StockItem } from "./demo-data";
import type { Option } from "./navigation";

type DataKey = keyof StockItem;
type Column = { label: string; key: DataKey | "action"; group?: string; detail?: boolean };
const columns: Column[] = [
  { label: "Nama Barang", key: "name" },
  { label: "Jenis", key: "kind" },
  { label: "Kategori", key: "category" },
  { label: "Satuan", key: "unit" },
  { label: "Min", key: "minimum" },
  { label: "Awal", key: "opening" },
  { label: "Masuk", key: "invoices", group: "Masuk" },
  { label: "Faktur", key: "invoices", group: "Masuk", detail: true },
  { label: "Keluar", key: "waste", group: "Keluar" },
  { label: "Terbuang", key: "waste", group: "Keluar", detail: true },
  { label: "Selisih Opname", key: "adjustment", group: "Selisih Opname" },
  { label: "Selisih Hitung", key: "counted", group: "Selisih Opname", detail: true },
  { label: "Telat Input", key: "late", group: "Selisih Opname", detail: true },
  { label: "Akhir", key: "quantity" },
  { label: "Status", key: "status" },
  { label: "Aksi", key: "action" },
];

export function StockTable({ option }: { option: Option }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string[]>([]);
  const [status, setStatus] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [descending, setDescending] = useState(false);
  const [details, setDetails] = useState<string[]>([]);
  const [selected, setSelected] = useState<StockItem>();
  const { Table, TableHead, TableHeader, TableBody, TableRow, TableCell } =
    option === "b" ? ProductTable : TasksTable;
  const Filter = option === "b" ? ProductFilter : TaskFilter;
  const SearchInput = option === "b" ? ProductInput : Input;
  const filtered = stock
    .filter(
      (item) =>
        item.name.toLocaleLowerCase("id").includes(search.trim().toLocaleLowerCase("id")) &&
        (!category.length || category.includes(item.category)) &&
        (!status.length || status.includes(item.status)),
    )
    .sort((a, b) => a.name.localeCompare(b.name, "id") * (descending ? -1 : 1));
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const displayed = columns.filter((col) => !col.detail || details.includes(col.label));
  const pinned = option === "b" ? "sticky right-0 bg-background" : "";
  const hasGroups = details.length > 0;
  const body = filtered.slice((page - 1) * pageSize, page * pageSize);
  const pager = [
    { label: "Halaman pertama", target: 1, icon: ChevronsLeft, outside: true },
    { label: "Halaman sebelumnya", target: page - 1, icon: ChevronLeft },
    { label: "Halaman berikutnya", target: page + 1, icon: ChevronRight },
    { label: "Halaman terakhir", target: pages, icon: ChevronsRight, outside: true },
  ];

  function header(col: Column) {
    if (col.key === "name")
      return (
        <button
          className="flex items-center gap-2"
          onClick={() => {
            setDescending(!descending);
            setPage(1);
          }}
        >
          Nama Barang
          <ArrowDownUp className="size-3" />
        </button>
      );
    return hasGroups && col.group && !col.detail ? "Total" : col.label;
  }

  return (
    <div className={option === "b" ? "flex min-h-0 flex-1 flex-col gap-4" : "flex min-w-0 flex-col gap-4"}>
      <div
        role="toolbar"
        aria-label="Pencarian dan filter stok"
        className="flex flex-wrap items-start justify-between gap-2"
      >
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <SearchInput
            aria-label="Cari barang"
            placeholder="Cari barang…"
            className={option === "b" ? "h-8 w-40 lg:w-56" : "h-8 w-37.5 lg:w-62.5"}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <Filter
            label="Kategori"
            values={categories}
            selected={category}
            onChange={(v) => {
              setCategory(v);
              setPage(1);
            }}
          />
          <Filter
            label="Status"
            values={["Normal", "Di bawah Min", "Minus"]}
            selected={status}
            onChange={(v) => {
              setStatus(v);
              setPage(1);
            }}
          />
          {(category.length > 0 || status.length > 0 || search) && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setCategory([]);
                setStatus([]);
                setSearch("");
                setPage(1);
              }}
            >
              Reset
            </Button>
          )}
        </div>
        <div className="flex items-center gap-2">
          {option === "b" ? (
            <ProductFilter
              columns
              label="Kolom"
              values={columns.filter((col) => col.detail).map((col) => col.label)}
              selected={details}
              onChange={setDetails}
            />
          ) : (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-8">
                  <SlidersHorizontal />
                  Kolom
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Rincian pergerakan</DropdownMenuLabel>
                {columns
                  .filter((col) => col.detail)
                  .map((col) => (
                    <DropdownMenuCheckboxItem
                      key={col.label}
                      checked={details.includes(col.label)}
                      onCheckedChange={(on) =>
                        setDetails((prev) =>
                          on ? [...prev, col.label] : prev.filter((v) => v !== col.label),
                        )
                      }
                    >
                      {col.label}
                    </DropdownMenuCheckboxItem>
                  ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          {option === "c" && (
            <Button asChild size="sm" className="h-8">
              <Link href="/gaya/c/faktur/">
                <Plus />
                Buat faktur
              </Link>
            </Button>
          )}
        </div>
      </div>
      <div
        className={
          option === "b"
            ? "relative min-h-0 flex-1 overflow-hidden rounded-lg border [&>[data-slot=table-container]]:max-h-[65dvh]"
            : "overflow-hidden rounded-md border"
        }
      >
        <Table aria-label="Daftar Stok" className="w-full">
          <TableHeader className={option === "b" ? "sticky top-0 z-10 bg-muted" : undefined}>
            <TableRow>
              {displayed
                .filter((col) => !col.detail)
                .map((col) => {
                  if (hasGroups && col.group)
                    return (
                      <TableHead
                        key={col.label}
                        scope="colgroup"
                        colSpan={displayed.filter((c) => c.group === col.group).length}
                        className="border-x text-center"
                      >
                        {col.group}
                      </TableHead>
                    );
                  return (
                    <TableHead
                      key={col.label}
                      scope="col"
                      rowSpan={hasGroups ? 2 : 1}
                      className={
                        col.key === "action" && option === "b" ? "sticky right-0 bg-muted" : undefined
                      }
                    >
                      {header(col)}
                    </TableHead>
                  );
                })}
            </TableRow>
            {hasGroups && (
              <TableRow>
                {displayed
                  .filter((col) => col.group)
                  .map((col) => (
                    <TableHead
                      key={col.label}
                      scope="col"
                      className={!col.detail ? "border-l font-semibold" : undefined}
                    >
                      {header(col)}
                    </TableHead>
                  ))}
              </TableRow>
            )}
          </TableHeader>
          <TableBody>
            {body.map((item) => (
              <TableRow key={item.id}>
                {displayed.map((col) => {
                  if (col.key === "action")
                    return (
                      <TableCell key={col.label} className={pinned}>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8"
                              aria-label={"Aksi " + item.name}
                            >
                              <Ellipsis />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onSelect={() => setSelected(item)}>Lihat stok</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    );
                  const value = item[col.key];
                  return (
                    <TableCell
                      key={col.label}
                      className={
                        col.key === "name" || (hasGroups && col.group && !col.detail)
                          ? "font-medium"
                          : undefined
                      }
                    >
                      {typeof value === "number" ? formatNumber(value).replace("-", "−") : value}
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
            {!body.length && (
              <TableRow>
                <TableCell colSpan={displayed.length} className="h-24 text-center">
                  Barang tidak ditemukan.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 px-2 text-sm">
        <label className="flex items-center gap-2">
          <span>Baris per halaman</span>
          <select
            className="h-8 rounded-md border bg-background px-2"
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
          >
            {[5, 10, 20].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <div className="flex items-center gap-2">
          <span className="font-medium">
            {page} dari {pages}
          </span>
          {pager.map(({ label, target, icon: Icon, outside }) => (
            <Fragment key={label}>
              {option === "a" &&
                label === "Halaman berikutnya" &&
                Array.from({ length: pages }, (_, index) => (
                  <Button
                    key={index}
                    variant={page === index + 1 ? "default" : "outline"}
                    className="hidden size-8 sm:flex"
                    aria-label={"Halaman " + (index + 1)}
                    onClick={() => setPage(index + 1)}
                  >
                    {index + 1}
                  </Button>
                ))}
              <Button
                variant="outline"
                size="icon"
                className={outside ? "hidden size-8 lg:flex" : "size-8"}
                aria-label={label}
                disabled={target < 1 || target > pages || target === page}
                onClick={() => setPage(target)}
              >
                <Icon />
              </Button>
            </Fragment>
          ))}
        </div>
      </div>
      <AlertDialog
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) setSelected(undefined);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{selected?.name}</AlertDialogTitle>
            <AlertDialogDescription>
              {selected &&
                "Stok akhir " +
                  formatNumber(selected.quantity) +
                  " " +
                  selected.unit +
                  " · " +
                  selected.status}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Tutup</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
