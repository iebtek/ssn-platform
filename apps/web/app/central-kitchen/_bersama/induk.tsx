"use client";
import { cloneElement, isValidElement, useId, useEffect, useState, type ReactNode } from "react";
import { Button } from "@ssn/ui/components/button";
import { Input } from "../../gaya/b/_ui/input";
import {
  AlertDialog as Dialog,
  AlertDialogContent as DialogContent,
  AlertDialogTitle as DialogTitle,
  AlertDialogDescription as DialogDescription,
} from "@ssn/ui/components/alert-dialog";
import * as S from "../../gaya/b/_ui/select";
import { Field, FieldLabel } from "../../gaya/b/_ui/field";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@ssn/ui/components/dropdown-menu";
import { Plus, Ellipsis } from "lucide-react";
import { ProductFilter } from "./filter";
import { TabelCK, Status, judulHalaman } from "./tabel";

import { jalankanCK, pesanGalatCK } from "@ssn/db";

export const kartu = "bg-sidebar p-4 md:p-6";
export const identitas =
  "grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_minmax(0,1.3fr)_minmax(0,1fr)]";
export const pilihan = "h-8 w-full rounded-lg border border-input bg-background px-2 text-sm";
export function Isian({ label, children }: { label: string; children: ReactNode }) {
  const id = useId();
  return (
    <Field className="min-w-0">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {isValidElement<{ id?: string }>(children) ? cloneElement(children, { id }) : children}
    </Field>
  );
}
export type Status = "aktif" | "nonaktif";
export function PilihInduk({
  id,
  name,
  value,
  ubah,
  opsi,
}: {
  id?: string;
  name?: string;
  value: string;
  ubah: (s: string) => void;
  opsi: { label: string; value: string }[];
}) {
  return (
    <S.Select name={name} items={opsi} value={value} onValueChange={(v) => ubah(v ?? "")}>
      <S.SelectTrigger id={id} className="w-full">
        <S.SelectValue />
      </S.SelectTrigger>
      <S.SelectContent>
        {opsi.map((o) => (
          <S.SelectItem key={o.value} value={o.value}>
            {o.label}
          </S.SelectItem>
        ))}
      </S.SelectContent>
    </S.Select>
  );
}
export function StatusInduk({ nilai }: { nilai?: Status }) {
  const [status, ubah] = useState<string>(nilai ?? "aktif");
  return (
    <Isian label="Status">
      <PilihInduk
        name="status"
        value={status}
        ubah={ubah}
        opsi={[
          { label: "Aktif", value: "aktif" },
          { label: "Nonaktif", value: "nonaktif" },
        ]}
      />
    </Isian>
  );
}
export const nilai = (form: FormData, nama: string) => String(form.get(nama) ?? "").trim();
export const galat = (e: unknown) => (e instanceof Error ? e.message : "Gagal memuat data.");
export async function ambilSemua<T>(
  ambil: (
    mulai: number,
    akhir: number,
  ) => PromiseLike<{
    data: T[] | null;
    error: { message: string } | null;
  }>,
) {
  const rows: T[] = [];
  for (let mulai = 0; ; mulai += 500) {
    const { data, error } = await ambil(mulai, mulai + 499);
    if (error) throw new Error(pesanGalatCK(error));
    rows.push(...(data ?? []));
    if (!data || data.length < 500) return rows;
  }
}

export function useDaftar<T>(ambil: () => Promise<T>) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  const [versi, setVersi] = useState(0);
  useEffect(() => {
    let aktif = true;
    ambil()
      .then((hasil) => {
        if (aktif) setData(hasil);
      })
      .catch((e) => {
        if (aktif) setError(galat(e));
      });
    return () => {
      aktif = false;
    };
  }, [ambil, versi]);
  function muat() {
    setError("");
    setData(undefined);
    setVersi((v) => v + 1);
  }
  return { data, error, muat };
}

type Baris = { id: string; nama: string; status: Status };
type Pemakaian = { jenis: string; nomor: string; id: string };
function referensi(e: unknown): Pemakaian[] {
  if (!(e instanceof Error) || !e.cause || typeof e.cause !== "object") return [];
  const cause = e.cause;
  if (
    !(
      "message" in cause &&
      cause.message === "MASIH_DIPAKAI" &&
      "details" in cause &&
      typeof cause.details === "string"
    )
  )
    return [];
  try {
    return JSON.parse(cause.details);
  } catch {
    return [];
  }
}

export function DaftarInduk<T extends Baris>(p: {
  judul: string;
  rows: T[] | undefined;
  error: string;
  muat: () => void;
  kolom: string[];
  sel: (row: T) => ReactNode[];
  cari: (r: T) => string;
  edit: (r: T | null) => void;
  hapus?: "ck_hapus_supplier" | "ck_hapus_bahan";
  kategori?: { id: string; nama: string }[];
  cocokKategori?: (r: T, id: string) => boolean;
  aksi?: ReactNode;
  pesan?: string;
}) {
  const [cari, setCari] = useState(""),
    [status, setStatus] = useState<string[]>([]),
    [kategori, setKategori] = useState<string[]>([]);
  const [page, setPage] = useState(1),
    [target, setTarget] = useState<T | null>(null);
  const [error, setError] = useState(""),
    [pemakaian, setPemakaian] = useState<Pemakaian[]>([]);
  const [sibuk, setSibuk] = useState(false),
    [pesan, setPesan] = useState("");
  const rows = (p.rows ?? []).filter(
    (r) =>
      (!status.length || status.includes(r.status === "aktif" ? "Aktif" : "Nonaktif")) &&
      (!kategori.length ||
        p.kategori?.some((k) => kategori.includes(k.nama) && p.cocokKategori?.(r, k.id))) &&
      p.cari(r).toLowerCase().includes(cari.trim().toLowerCase()),
  );
  async function hapus() {
    if (!target || !p.hapus || sibuk) return;
    setSibuk(true);
    try {
      await jalankanCK(p.hapus, { id: target.id });
      setTarget(null);
      setPesan(target.nama + " dihapus.");
      p.muat();
    } catch (e) {
      setError(galat(e));
      setPemakaian(referensi(e));
    } finally {
      setSibuk(false);
    }
  }
  return (
    <section className="flex min-h-0 flex-1 flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className={judulHalaman}>{p.judul}</h1>
          <p className="text-muted-foreground">
            {p.judul === "Supplier"
              ? "Daftar pemasok Central Kitchen"
              : "Satuan dan persediaan bahan Central Kitchen"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {p.aksi}
          <Button disabled={!p.rows} onClick={() => p.edit(null)}>
            <Plus />
            Buat {p.judul.toLowerCase()}
          </Button>
        </div>
      </header>
      {(pesan || p.pesan) && <p role="status">{pesan || p.pesan}</p>}
      <TabelCK
        judul={p.judul}
        page={page}
        setPage={setPage}
        kolom={p.kolom}
        aksi
        toolbar={
          <>
            <Input
              aria-label="Cari"
              type="search"
              placeholder={"Cari " + p.judul.toLowerCase() + "…"}
              className="h-8 w-40 lg:w-56"
              value={cari}
              onChange={(e) => {
                setCari(e.target.value);
                setPage(1);
              }}
            />
            {p.kategori && (
              <ProductFilter
                label="Kategori"
                values={p.kategori.map((k) => k.nama)}
                selected={kategori}
                onChange={(v) => {
                  setKategori(v);
                  setPage(1);
                }}
              />
            )}
            <ProductFilter
              label="Status"
              values={["Aktif", "Nonaktif"]}
              selected={status}
              onChange={(v) => {
                setStatus(v);
                setPage(1);
              }}
            />
            {(cari || kategori.length > 0 || status.length > 0) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setCari("");
                  setKategori([]);
                  setStatus([]);
                  setPage(1);
                }}
              >
                Reset
              </Button>
            )}
          </>
        }
        pesan={
          p.error ? (
            <span role="alert">
              {p.error}{" "}
              <Button variant="outline" onClick={p.muat}>
                Coba lagi
              </Button>
            </span>
          ) : !p.rows ? (
            <span role="status">Memuat daftar…</span>
          ) : undefined
        }
        rows={rows.map((r) => ({
          id: r.id,
          sel: p
            .sel(r)
            .map((v, i) => (p.kolom[i] === "Status" ? <Status key={p.kolom[i]} nilai={String(v)} /> : v)),
          aksi: (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="size-8" aria-label={"Aksi " + r.nama}>
                  <Ellipsis />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => p.edit(r)}>Ubah</DropdownMenuItem>
                {p.hapus && (
                  <DropdownMenuItem
                    onSelect={() => {
                      setTarget(r);
                      setError("");
                      setPemakaian([]);
                    }}
                  >
                    Hapus
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          ),
        }))}
      />
      <Dialog
        open={!!target}
        onOpenChange={(open) => {
          if (!open && !sibuk) setTarget(null);
        }}
      >
        <DialogContent>
          <DialogTitle>Hapus {p.judul.toLowerCase()}?</DialogTitle>
          <DialogDescription>{target?.nama} akan hilang dari daftar dan pilihan.</DialogDescription>
          {error && <p role="alert">{error}</p>}
          {pemakaian.map((r) => (
            <p key={r.jenis + r.id}>
              {r.jenis} · {r.nomor}{" "}
              <a
                className="underline"
                href={
                  "/central-kitchen/" +
                  { PO: "purchase-order", FP: "faktur-pembelian", Saldo: "daftar-stok" }[r.jenis] +
                  "/?id=" +
                  encodeURIComponent(r.id)
                }
              >
                Buka
              </a>
            </p>
          ))}
          <div className="flex justify-end gap-2">
            <Button variant="outline" disabled={sibuk} onClick={() => setTarget(null)}>
              Batal
            </Button>
            {!pemakaian.length && (
              <Button disabled={sibuk} onClick={hapus}>
                Ya, hapus
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
