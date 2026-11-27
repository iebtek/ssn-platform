"use client";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@ssn/ui/components/button";
import { Input } from "@ssn/ui/components/input";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@ssn/ui/components/dialog";
import { jalankanCK, pesanGalatCK } from "@ssn/db";

export const kartu = "min-w-0 space-y-4 rounded-xl border bg-card p-4 text-card-foreground sm:p-6";
export const identitas =
  "grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_minmax(0,1.3fr)_minmax(0,1fr)]";
export const pilihan = "h-9 w-full rounded-md border border-input bg-background px-2 text-sm";
export function Isian({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid min-w-0 content-start gap-1.5 text-sm font-medium">
      {label}
      {children}
    </label>
  );
}
export type Status = "aktif" | "nonaktif";
export function StatusInduk({ nilai }: { nilai?: Status }) {
  return (
    <Isian label="Status">
      <select className={pilihan} name="status" defaultValue={nilai ?? "aktif"}>
        <option value="aktif">Aktif</option>
        <option value="nonaktif">Nonaktif</option>
      </select>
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
    [status, setStatus] = useState(""),
    [kategori, setKategori] = useState("");
  const [page, setPage] = useState(1),
    [target, setTarget] = useState<T | null>(null);
  const [error, setError] = useState(""),
    [pemakaian, setPemakaian] = useState<Pemakaian[]>([]);
  const [sibuk, setSibuk] = useState(false),
    [pesan, setPesan] = useState("");
  const rows = (p.rows ?? []).filter(
    (r) =>
      (!status || r.status === status) &&
      (!kategori || p.cocokKategori?.(r, kategori)) &&
      p.cari(r).toLowerCase().includes(cari.trim().toLowerCase()),
  );
  const pages = Math.max(1, Math.ceil(rows.length / 20)),
    current = Math.min(page, pages);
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
    <section className="min-w-0 space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{p.judul}</h1>
        <div className="flex flex-wrap gap-2">
          {p.aksi}
          <Button onClick={() => p.edit(null)}>Buat {p.judul.toLowerCase()}</Button>
        </div>
      </header>
      {(pesan || p.pesan) && <p role="status">{pesan || p.pesan}</p>}
      <div className={kartu}>
        <div className="flex flex-wrap items-end gap-3">
          <Isian label="Cari">
            <Input
              type="search"
              value={cari}
              onChange={(e) => {
                setCari(e.target.value);
                setPage(1);
              }}
            />
          </Isian>
          {p.kategori && (
            <Isian label="Kategori">
              <select
                className={pilihan}
                value={kategori}
                onChange={(e) => {
                  setKategori(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">Semua kategori</option>
                {p.kategori.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.nama}
                  </option>
                ))}
              </select>
            </Isian>
          )}
          <Isian label="Status">
            <select
              className={pilihan}
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Semua status</option>
              <option value="aktif">Aktif</option>
              <option value="nonaktif">Nonaktif</option>
            </select>
          </Isian>
        </div>
        {p.error ? (
          <div role="alert">
            {p.error}{" "}
            <Button variant="outline" onClick={p.muat}>
              Coba lagi
            </Button>
          </div>
        ) : !p.rows ? (
          <p role="status">Memuat daftar…</p>
        ) : !rows.length ? (
          <p role="status">Belum ada data yang sesuai.</p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b">
                    {[...p.kolom, "Aksi"].map((k) => (
                      <th className="p-2" key={k}>
                        {k}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.slice((current - 1) * 20, current * 20).map((r) => (
                    <tr key={r.id} className="border-b">
                      {p.sel(r).map((s, i) => (
                        <td className="p-2" key={p.kolom[i]}>
                          {s}
                        </td>
                      ))}
                      <td className="p-2">
                        <div className="flex gap-2">
                          <Button variant="outline" onClick={() => p.edit(r)}>
                            Ubah
                          </Button>
                          {p.hapus && (
                            <Button
                              variant="outline"
                              onClick={() => {
                                setTarget(r);
                                setError("");
                                setPemakaian([]);
                              }}
                            >
                              Hapus
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2 text-sm">
              <span>
                Halaman {current} dari {pages}
              </span>
              <Button variant="outline" disabled={current === 1} onClick={() => setPage(current - 1)}>
                Sebelumnya
              </Button>
              <Button variant="outline" disabled={current === pages} onClick={() => setPage(current + 1)}>
                Berikutnya
              </Button>
            </div>
          </>
        )}
      </div>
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
