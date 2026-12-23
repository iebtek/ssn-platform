"use client";
import { useFinanceBacaSaja } from "./finance-baca-saja";
import { cloneElement, isValidElement, useId, useRef, useEffect, useState, type ReactNode } from "react";
import { TombolAksi, ikonAksi } from "./tombol-aksi";
import { Button } from "@ssn/ui/components/button";
import { Input } from "../../gaya/b/_ui/input";
import { DialogHapus } from "./dialog-konfirmasi";
import { formatNumber } from "@ssn/domain";
import { Field, FieldLabel } from "../../gaya/b/_ui/field";
import { ArrowLeft, CircleCheck, CircleAlert, Clock } from "lucide-react";
import { GalatMuat, useMuatDaftar } from "./muat";
import { AksiBaris } from "./aksi-baris";
import { kartuIsian, latarIsian } from "./kartu-catatan";
import { ProductFilter } from "./filter";
import { TabelCK, type KosongTabel, Status, judulHalaman } from "./tabel";

import { jalankanCK, pesanGalatCK } from "@ssn/db";

export { Pilihan as PilihInduk } from "./pilihan";
export const kartu = kartuIsian;
export const pilihan = "h-8 w-full rounded-lg border border-input bg-background px-2 text-sm";
export const identitas =
  "grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_minmax(0,1.3fr)_minmax(0,1fr)]";
export function Isian({ label, children }: { label: string; children: ReactNode }) {
  const id = useId();
  return (
    <Field className="min-w-0">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {isValidElement<{ id?: string; className?: string }>(children)
        ? cloneElement(children, {
            id,
            ...(children.type === Input && {
              className: [latarIsian, children.props.className].filter(Boolean).join(" "),
            }),
          })
        : children}
    </Field>
  );
}
export type Status = "aktif" | "nonaktif";
export function Sakelar({
  id,
  label,
  aktif,
  ubah,
}: {
  id?: string;
  label: string;
  aktif: boolean;
  ubah: (v: boolean) => void;
}) {
  return (
    <button
      id={id}
      aria-label={label}
      type="button"
      role="switch"
      aria-checked={aktif}
      onClick={() => ubah(!aktif)}
      className="inline-flex h-8 w-fit items-center rounded-full focus-visible:outline-ring"
    >
      <span
        className={
          "inline-flex h-6 w-11 items-center rounded-full border border-input px-0.5 " +
          (aktif ? "bg-primary" : "bg-muted-foreground")
        }
      >
        <span
          className={
            "size-5 rounded-full bg-background shadow-sm transition-transform " +
            (aktif ? "translate-x-4" : "")
          }
        />
      </span>
    </button>
  );
}
export function StatusInduk({ nilai, onUbah }: { nilai?: Status; onUbah?: (aktif: boolean) => void }) {
  const [aktif, ubah] = useState(nilai !== "nonaktif");
  return (
    <div>
      <Isian label="Status">
        <div className="flex items-center gap-2">
          <Sakelar label="Status" aktif={aktif} ubah={(v) => { ubah(v); onUbah?.(v); }} />
          <Status nilai={aktif ? "Aktif" : "Nonaktif"} />
        </div>
      </Isian>
      <input type="hidden" name="status" value={aktif ? "aktif" : "nonaktif"} />
    </div>
  );
}
export function KembaliInduk({ judul, href, kembali }: { judul: string; href?: string; kembali: () => void }) {
  return (
    <a
      href={href ?? (judul === "Supplier" ? "/central-kitchen/supplier/" : "/central-kitchen/bahan-baku/")}
      className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      onClick={(e) => {
        e.preventDefault();
        kembali();
      }}
    >
      <ArrowLeft className="size-4" />
      Kembali ke {judul}
    </a>
  );
}
export function PesanInduk({ children, gagal, menunggu }: { children: ReactNode; gagal?: boolean; menunggu?: boolean }) {
  const kotak = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (gagal) kotak.current?.scrollIntoView({ block: "nearest" });
  }, [gagal, children]);
  const Ikon = gagal ? CircleAlert : menunggu ? Clock : CircleCheck;
  return (
    <div
      ref={kotak}
      role={gagal ? "alert" : "status"}
      className={
        "flex items-center gap-2 rounded-lg p-3 text-sm " +
        (gagal
          ? "bg-destructive/10 text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))]"
          : menunggu ? "bg-warning text-warning-foreground" : "bg-success text-success-foreground")
      }
    >
      <Ikon aria-hidden="true" className="size-4 shrink-0" />
      {children}
    </div>
  );
}
export function periksaForm(form: HTMLFormElement) {
  const salah = form.querySelector<HTMLInputElement>("input:invalid,textarea:invalid");
  if (!salah) return "";
  salah.reportValidity();
  const label = salah.labels?.[0]?.textContent ?? "Isian";
  return salah.validity.valueMissing ? label + " wajib diisi." : label + ": " + salah.validationMessage;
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

export function useDaftar<T>(ambil: () => Promise<T>, kunci: string) {
  const { data, galat, muat, segarkan, menyegarkan } = useMuatDaftar(ambil, kunci);
  return { data, error: galat ?? "", muat, segarkan, menyegarkan };
}

type Baris = { id: string; nama: string; status: Status };
export type Pemakaian = { jenis: "PO" | "FP" | "Saldo"; nomor: string; id: string };

function identitasInduk(row: Baris, judul: string) {
  const data = row as Baris & { sku?: string; kota?: string };
  return judul === "Supplier"
    ? [{ label: "Nama", value: row.nama }, { label: "Kota", value: data.kota }]
    : [{ label: "Nama", value: row.nama }, { label: "SKU", value: data.sku }];
}

export function referensi(e: unknown): Pemakaian[] | null {
  if (!(e instanceof Error) || !e.cause || typeof e.cause !== "object") return null;
  const cause = e.cause;
  if (!("message" in cause) || cause.message !== "MASIH_DIPAKAI") return null;
  if (!("details" in cause) || typeof cause.details !== "string") return [];
  try {
    const daftar: unknown = JSON.parse(cause.details);
    return Array.isArray(daftar) ? daftar.filter((r) => r &&
      (r.jenis === "PO" || r.jenis === "FP" || r.jenis === "Saldo") &&
      typeof r.nomor === "string" && typeof r.id === "string") : [];
  } catch {
    return [];
  }
}

export const tautanPemakaian = {
  PO: { rute: "purchase-order/?id=", label: "Buka PO" },
  FP: { rute: "faktur-pembelian/?id=", label: "Buka Faktur" },
  Saldo: { rute: "inventori-stok/?stok=", label: "Lihat Detail Stok" },
};

export function IsiPemakaian({ daftar, satuan }: { daftar: Pemakaian[]; satuan?: string }) {
  return <div className="rounded-lg bg-muted p-3 text-sm">
    <p className="font-semibold">Masih dipakai</p>
    {daftar.length ? <div className="mt-2 divide-y divide-border">
      {daftar.map((r, i) => {
        const tautan = tautanPemakaian[r.jenis];
        const jumlah = formatNumber(Number(r.nomor)).replace(/^-/, "−");
        return <div key={r.jenis + r.id + i} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
          <span>{r.jenis === "Saldo" ? <>Stok {jumlah} {satuan}</>
            : <>{r.jenis === "PO" ? "PO Draf" : "Faktur Draf"} {r.nomor}</>}</span>
          <a className="shrink-0 underline" href={"/central-kitchen/" + tautan.rute + encodeURIComponent(r.id)}>{tautan.label}</a>
        </div>;
      })}
    </div> : <p className="mt-1">Data ini masih dipakai.</p>}
  </div>;
}

export function DaftarInduk<T extends Baris>(p: {
  judul: string;
  menyegarkan?: boolean;
  rows: T[] | undefined;
  error: string;
  muat: () => void;
  kolom: string[];
  kolomAngka?: string[];
  kolomTersembunyiAwal?: string[];
  filterTambahan?: (resetHalaman: () => void) => ReactNode;
  kosong?: Omit<KosongTabel, "reset"> & { tombolBuat?: boolean };
  resetFilterTambahan?: false | (() => void);
  sel: (row: T) => ReactNode[];
  cari: (r: T) => string;
  edit: (r: T | null) => void;
  hapus?: "ck_hapus_supplier" | "ck_hapus_bahan" | ((id: string) => Promise<void>);
  satuanDasar?: (row: T) => string | undefined;
  labelBuat?: string;
  placeholderCari?: string;
  deskripsi?: string | null;
  kategori?: { id: string; nama: string }[];
  cocokKategori?: (r: T, id: string) => boolean;
  inert?: boolean;
  aksi?: ReactNode;
  pesan?: string;
}) {
  const finance = useFinanceBacaSaja();
  const [cari, setCari] = useState(""),
    [status, setStatus] = useState<string[]>([]),
    [kategori, setKategori] = useState<string[]>([]);
  const [page, setPage] = useState(1),
    [target, setTarget] = useState<T | null>(null);
  const [error, setError] = useState(""),
    [pemakaian, setPemakaian] = useState<Pemakaian[] | null>(null);
  const [sibuk, setSibuk] = useState(false),
    [pesan, setPesan] = useState("");
  const dasar = (p.rows ?? []).filter(
    (r) =>
      (!kategori.length ||
        p.kategori?.some((k) => kategori.includes(k.nama) && p.cocokKategori?.(r, k.id))) &&
      p.cari(r).toLowerCase().includes(cari.trim().toLowerCase()),
  );
  const rows = dasar.filter((r) => !status.length || status.includes(r.status === "aktif" ? "Aktif" : "Nonaktif"));
  const tombolBuat = !finance && <TombolAksi aksi="tambah" utama disabled={!p.rows || !!p.error} onClick={() => p.edit(null)}>
    {p.labelBuat ?? "Buat " + p.judul.toLowerCase()}
  </TombolAksi>;
  function resetFilter() {
    setCari("");
    setKategori([]);
    setStatus([]);
    setPage(1);
    if (p.resetFilterTambahan) p.resetFilterTambahan();
  }
  async function hapus() {
    if (!target || !p.hapus || sibuk) return;
    setSibuk(true);
    try {
      if (typeof p.hapus === "function") await p.hapus(target.id);
      else await jalankanCK(p.hapus, { id: target.id });
      setTarget(null);
      setPesan(target.nama + " dihapus.");
      p.muat();
    } catch (e) {
      const dipakai = referensi(e);
      setError(dipakai ? "" : galat(e));
      setPemakaian(dipakai);
    } finally {
      setSibuk(false);
    }
  }
  return (
    <section inert={p.inert} className="flex min-h-0 flex-1 flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className={judulHalaman}>{p.judul}</h1>
          {p.deskripsi !== null && <p className="text-muted-foreground">
            {p.deskripsi ?? (p.judul === "Supplier"
              ? "Daftar pemasok Central Kitchen"
              : "Satuan dan persediaan bahan Central Kitchen")}
          </p>}
        </div>
        {!finance && <div className="flex flex-wrap gap-2">
          {p.aksi}
          {tombolBuat}
        </div>}
      </header>
      {(pesan || p.pesan) && <PesanInduk>{pesan || p.pesan}</PesanInduk>}
      <TabelCK
        judul={p.judul}
        kosong={p.kosong && { ...p.kosong, aksi: finance ? undefined : p.kosong.aksi ?? (p.kosong.tombolBuat && tombolBuat),
          reset: !!(cari.trim() || kategori.length || status.length || p.resetFilterTambahan) && resetFilter }}
        page={page}
        setPage={setPage}
        kolom={p.kolom}
        kolomAngka={p.kolomAngka}
        kolomTersembunyiAwal={p.kolomTersembunyiAwal}
        aksi
        cari={
          <Input
            aria-label="Cari"
            type="search"
            placeholder={p.placeholderCari ?? "Cari " + p.judul.toLowerCase() + "…"}
            value={cari}
            onChange={(e) => {
              setCari(e.target.value);
              setPage(1);
            }}
          />
        }
        toolbar={
          <>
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
              statusBaris={dasar.map((r) => r.status === "aktif" ? "Aktif" : "Nonaktif")}
              values={["Aktif", "Nonaktif"]}
              selected={status}
              onChange={(v) => {
                setStatus(v);
                setPage(1);
              }}
            />
            {p.filterTambahan?.(() => setPage(1))}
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
        memuat={!p.rows && !p.error}
        menyegarkan={p.menyegarkan && !!p.rows}
        pesan={p.error ? <GalatMuat galat={p.error} coba={p.muat} ulangGalatBiasa /> : undefined}
        rows={(p.error ? [] : rows).map((r) => ({
          id: r.id,
          sel: p
            .sel(r)
            .map((v, i) => (p.kolom[i] === "Status" ? <Status key={p.kolom[i]} nilai={String(v)} /> : v)),
          aksi: !finance && (
            <AksiBaris
              nama={r.nama}
              jumlahMaks={p.hapus ? 2 : 1}
              tindakan={[
                { nama: "Ubah", ikon: ikonAksi.ubah, jalankan: () => p.edit(r) },
                ...(p.hapus
                  ? [{
                      nama: "Hapus",
                      ikon: ikonAksi.hapus,
                      jalankan: () => {
                        setTarget(r);
                        setError("");
                        setPemakaian(null);
                      },
                    }]
                  : []),
              ]}
            />
          ),
        }))}
      />
      {target && <DialogHapus open nama={p.judul.toLowerCase()}
        deskripsi={target.nama + " akan hilang dari daftar dan pilihan."}
        identitas={identitasInduk(target, p.judul)}
        tertolak={pemakaian !== null} sibuk={sibuk} tutup={() => setTarget(null)} konfirmasi={hapus}
        pesanTertolak={<>
          <p className="font-semibold">Masih dipakai</p>
          {pemakaian?.length ? <div className="mt-2 divide-y divide-border">
            {pemakaian.map((r, i) => {
              const tautan = tautanPemakaian[r.jenis];
              const jumlah = formatNumber(Number(r.nomor)).replace(/^-/, "−");
              return <div key={r.jenis + r.id + i} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
                <span>{r.jenis === "Saldo" ? <>Stok {jumlah} {p.satuanDasar?.(target)}</>
                  : <>{r.jenis === "PO" ? "PO Draf" : "Faktur Draf"} {r.nomor}</>}</span>
                <a className="shrink-0 underline" href={"/central-kitchen/" + tautan.rute + encodeURIComponent(r.id)}>{tautan.label}</a>
              </div>;
            })}
          </div> : <p className="mt-1">Data ini masih dipakai.</p>}
        </>}
        >
        {error && <PesanInduk gagal>{error}</PesanInduk>}
      </DialogHapus>}
    </section>
  );
}
