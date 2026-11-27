"use client";
import { useId, useCallback, useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { jalankanCK } from "@ssn/db";
import {
  toBase,
  parseNonNegativeNumber,
  formatNumber as angka,
} from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { Input } from "../../gaya/b/_ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "../../gaya/b/_ui/dialog";
import { formatTanggal } from "../_bersama/isian";

import { hariIni, katalog, periode } from "../daftar-stok/data";
import { Card } from "../../gaya/b/_ui/card";
import {
  Field,
  FieldSet,
  FieldGroup,
  FieldLabel,
} from "../../gaya/b/_ui/field";
import { Textarea } from "../../gaya/b/_ui/textarea";
import * as Select from "../../gaya/b/_ui/select";
import { ProductFilter } from "../daftar-stok/filter";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@ssn/ui/components/alert-dialog";
import {
  Aksi,
  LabelStatus as StatusDokumen,
  formLayout,
  daftarLayout,
  toolbar,
  Ringkasan,
  Tabel,
  tanggalTabel,
  kartu,
  judul,
  useMuat,
} from "../daftar-stok/tampilan";
import {
  baru,
  daftar,
  detail,
  fisik,
  simpan,
  units,
  type Isian,
  type Jenis,
} from "./transaksi";
const alasan = ["Kedaluwarsa", "Rusak", "Gagal QC", "Lainnya"];
function Pilihan({
  label,
  values,
  value,
  onChange,
}: {
  label: string;
  values: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  const id = useId();
  return (
    <Field className="min-w-0">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select.Select
        items={values.map((v) => ({ value: v, label: v }))}
        value={value || null}
        onValueChange={(v) => onChange(v ?? "")}
      >
        <Select.SelectTrigger id={id} className="w-full">
          <Select.SelectValue placeholder={"Pilih " + label.toLowerCase()} />
        </Select.SelectTrigger>
        <Select.SelectContent>
          {values.map((v) => (
            <Select.SelectItem key={v} value={v}>
              {v}
            </Select.SelectItem>
          ))}
        </Select.SelectContent>
      </Select.Select>
    </Field>
  );
}
export function Layar({ jenis }: { jenis: Jenis }) {
  const so = jenis === "opname",
    nama = so ? "Stok Opname" : "Stok Terbuang";
  const [id, setId] = useState(""),
    [edit, setEdit] = useState(false),
    [versi, refresh] = useState(0);
  const [tanggal, setTanggal] = useState(hariIni),
    [rows, setRows] = useState<Isian[]>([]);
  const [dialog, setDialog] = useState<"" | "barang" | "void" | "final">(""),
    [pilih, setPilih] = useState<string[]>([]);
  const [q, setQ] = useState(""),
    [qDetail, cariDetail] = useState(""),
    [dari, setDari] = useState(""),
    [akhir, setAkhir] = useState(""),
    [status, setStatus] = useState<string[]>([]),
    [nomor, cariNomor] = useState("");
  const [kolomDok, setKolomDok] = useState(["Tanggal", "Status"]);
  const [alasanVoid, isiAlasan] = useState(""),
    [galat, setGalat] = useState(""),
    [sibuk, setSibuk] = useState(false),
    kunci = useRef(false);
  const [galatBaris, setGalatBaris] = useState<Record<string, string>>({});
  const saldoTanggal = useMuat(
    useCallback(async () => {
      if (!edit || !so || !tanggal) return new Map<string, number>();
      const data = await periode(tanggal, tanggal);
      return new Map(data.map((r) => [r.item_id, r.saldo_akhir]));
    }, [edit, so, tanggal]),
  );
  const katalogData = useMuat(
    useCallback(() => {
      void versi;
      return katalog();
    }, [versi]),
  );
  const docs = useMuat(
    useCallback(() => {
      void versi;
      return daftar(jenis);
    }, [jenis, versi]),
  );
  const isi = useMuat(
    useCallback(() => {
      void versi;
      return id
        ? detail(jenis, id)
        : Promise.resolve({ baris: [], riwayat: [] });
    }, [jenis, id, versi]),
  );
  const doc = docs.data?.find((d) => d.id === id),
    items = katalogData.data ?? [],
    map = new Map(items.map((b) => [b.id, b]));
  useEffect(() => {
    function sync() {
      setId(new URLSearchParams(location.search).get("id") ?? "");
      setEdit(false);
      setGalat("");
      cariDetail("");
    }
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);
  function arah(next: string) {
    history.pushState(
      null,
      "",
      location.pathname + (next ? "?id=" + encodeURIComponent(next) : ""),
    );
    setId(next);
    setEdit(false);
    setGalat("");
    cariDetail("");
  }
  function form() {
    setGalatBaris({});
    setRows(id ? (isi.data?.baris.map((b) => b.row) ?? []) : []);
    setTanggal(doc?.tanggal ?? hariIni());
    setGalat("");
    setEdit(true);
  }
  function ubah(k: string, patch: Partial<Isian>) {
    setRows((rs) => rs.map((r) => (r.id === k ? { ...r, ...patch } : r)));
  }
  async function kirim(mode: "draf" | "final" | "void") {
    if (kunci.current) return;
    setGalatBaris({});
    kunci.current = true;
    setSibuk(true);
    setGalat("");
    setDialog("");
    try {
      const hasil =
        mode === "void"
          ? await jalankanCK(so ? "ck_void_opname" : "ck_void_terbuang", {
              id,
              alasan_void: alasanVoid.trim(),
            })
          : await simpan(
              jenis,
              id || undefined,
              tanggal,
              rows,
              mode === "draf",
            );
      if (!hasil.id)
        throw Error("Nomor dokumen belum terbaca. Periksa daftar.");
      refresh((v) => v + 1);
      arah(hasil.id);
    } catch (e) {
      if (
        e instanceof Error &&
        e.cause &&
        typeof e.cause === "object" &&
        "details" in e.cause &&
        typeof e.cause.details === "string"
      ) {
        try {
          const detail = JSON.parse(e.cause.details);
          if (Array.isArray(detail))
            setGalatBaris(
              Object.fromEntries(
                detail
                  .filter(
                    (d) =>
                      typeof d.item_id === "string" && Array.isArray(d.galat),
                  )
                  .map((d) => [
                    d.item_id,
                    d.galat
                      .map((g: { message: string }) => g.message)
                      .join(" "),
                  ]),
              ),
            );
        } catch {
          /* Pesan umum dari database tetap ditampilkan. */
        }
      }
      setGalat(e instanceof Error ? e.message : "Gagal menyimpan dokumen.");
    } finally {
      kunci.current = false;
      setSibuk(false);
    }
  }
  const error =
    galat ||
    saldoTanggal.galat ||
    docs.galat ||
    katalogData.galat ||
    (id && isi.galat);
  const pesan = error ? (
    <p role="alert" className="rounded border-l-4 border-destructive p-2">
      {error}
    </p>
  ) : null;
  if (!id && !edit)
    return (
      <section className={daftarLayout}>
        <header className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className={judul}>{nama}</h1>
            <p className="text-muted-foreground">
              {so
                ? "Riwayat penghitungan fisik barang"
                : "Riwayat pengeluaran barang terbuang"}
            </p>
          </div>
          <Button onClick={form} disabled={!katalogData.data}>
            <Plus />
            Buat dokumen
          </Button>
        </header>
        {pesan}
        <div
          role="toolbar"
          aria-label="Pencarian dan filter dokumen"
          className={toolbar}
        >
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
            <Input
              className="h-8 w-40 lg:w-56"
              aria-label="Cari nomor"
              placeholder="Cari nomor…"
              value={nomor}
              onChange={(e) => cariNomor(e.target.value)}
            />
            <ProductFilter
              label="Status"
              values={["Draf", "Tersimpan", "Void"]}
              selected={status}
              onChange={setStatus}
            />
            <Input
              className="w-auto max-w-full"
              aria-label="Dari tanggal"
              type="date"
              value={dari}
              onChange={(e) => setDari(e.target.value)}
            />
            <Input
              className="w-auto max-w-full"
              aria-label="Sampai tanggal"
              type="date"
              value={akhir}
              onChange={(e) => setAkhir(e.target.value)}
            />
          </div>
          <ProductFilter
            columns
            label="Kolom"
            values={["Tanggal", "Status"]}
            selected={kolomDok}
            onChange={setKolomDok}
          />
        </div>
        {dari && akhir && dari > akhir ? (
          <p role="alert">Periksa urutan tanggal.</p>
        ) : docs.data ? (
          <Tabel
            kolom={[
              "Nomor",
              ...["Tanggal", "Status"].filter((k) => kolomDok.includes(k)),
              "Aksi",
            ]}
            baris={docs.data
              .filter(
                (d) =>
                  (!status.length || status.includes(d.status)) &&
                  d.nomor.toLowerCase().includes(nomor.toLowerCase()) &&
                  (!dari || d.tanggal >= dari) &&
                  (!akhir || d.tanggal <= akhir),
              )
              .map((d) => ({
                id: d.id,
                sel: [
                  d.nomor,
                  ...(kolomDok.includes("Tanggal")
                    ? [tanggalTabel(d.tanggal)]
                    : []),
                  ...(kolomDok.includes("Status")
                    ? [<StatusDokumen key="s" nilai={d.status} />]
                    : []),
                  <Aksi
                    key="aksi"
                    nama={d.nomor}
                    label="Lihat dokumen"
                    href={"?id=" + d.id}
                  />,
                ],
              }))}
          />
        ) : (
          !error && <p role="status">Memuat dokumen…</p>
        )}
      </section>
    );
  if (id && (!docs.data || !isi.data || !katalogData.data || !doc))
    return (
      <section className={kartu}>
        <h1 className={judul}>Detail {nama}</h1>
        {pesan || (
          <p role="status">
            {docs.data && !doc ? "Dokumen tidak ditemukan." : "Memuat dokumen…"}
          </p>
        )}
        <Button variant="outline" onClick={() => arah("")}>
          Kembali
        </Button>
      </section>
    );
  const title = edit ? (id ? "Ubah Draf " : "Buat ") + nama : "Detail " + nama;
  const active = items.filter((b) => b.bolehPilih),
    chosen = new Set(pilih);
  return (
    <section className={formLayout}>
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className={judul}>{title}</h1>
          {doc && <p className="text-muted-foreground">{doc.nomor}</p>}
        </div>
        <Button
          variant="outline"
          disabled={sibuk}
          onClick={() => (edit && id ? setEdit(false) : arah(""))}
        >
          Kembali
        </Button>
      </header>
      {pesan}
      <Card className={kartu}>
        <h2 className="text-base font-semibold">Informasi dokumen</h2>
        <FieldSet>
          <FieldGroup className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Field className="min-w-0">
              <FieldLabel htmlFor="tanggal">Tanggal</FieldLabel>
              <Input
                id="tanggal"
                type="date"
                readOnly={!edit}
                value={edit ? tanggal : doc!.tanggal}
                onChange={(e) => setTanggal(e.target.value)}
              />
            </Field>
            <Field className="min-w-0">
              <FieldLabel htmlFor="nomor">Nomor dokumen</FieldLabel>
              <Input
                id="nomor"
                readOnly
                value={doc?.nomor ?? "Otomatis saat disimpan"}
              />
            </Field>
            <Field className="min-w-0">
              <span className="font-medium">Status</span>
              <div>
                <StatusDokumen nilai={doc?.status ?? "Draf"} />
              </div>
            </Field>
          </FieldGroup>
        </FieldSet>
      </Card>
      {edit ? (
        <>
          <Card className={kartu}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold">
                Barang {so ? "dihitung" : "terbuang"}
              </h2>
              <Button
                variant="outline"
                onClick={() => {
                  setPilih(rows.map((r) => r.id));
                  setQ("");
                  setDialog("barang");
                }}
              >
                <Plus className="size-4" />
                Atur Barang
              </Button>
            </div>
            {rows.map((r) => {
              const b = map.get(r.id);
              if (!b) return <p key={r.id}>Barang tidak tersedia.</p>;
              const sistem = saldoTanggal.data
                ? (saldoTanggal.data.get(b.id) ?? 0)
                : null;
              let total: number | null = null;
              let invalid = false;
              if (so)
                try {
                  total = fisik(r, b);
                } catch {
                  invalid = true;
                }
              return (
                <FieldSet
                  key={r.id}
                  className="min-w-0 rounded-lg border bg-background p-4"
                >
                  <h3 className="font-semibold leading-6">{b.nama}</h3>
                  {galatBaris[r.id] && (
                    <p className="border-l-4 border-destructive p-2">
                      {galatBaris[r.id]}
                    </p>
                  )}
                  {so ? (
                    <>
                      <p>
                        Stok sistem · {sistem === null ? "…" : angka(sistem)}{" "}
                        {b.dasar}
                      </p>
                      <FieldGroup className="grid min-w-0 grid-cols-2 gap-4 lg:grid-cols-3">
                        {b.satuan.map((s) => (
                          <Field key={s.nama} className="min-w-0">
                            <FieldLabel htmlFor={r.id + s.nama}>
                              {s.nama}
                            </FieldLabel>
                            <Input
                              id={r.id + s.nama}
                              inputMode="decimal"
                              value={r.rincian[s.nama] ?? ""}
                              onChange={(e) =>
                                ubah(r.id, {
                                  rincian: {
                                    ...r.rincian,
                                    [s.nama]: e.target.value,
                                  },
                                })
                              }
                            />
                          </Field>
                        ))}
                      </FieldGroup>
                      <p>
                        {invalid
                          ? "Periksa jumlah."
                          : total === null
                            ? "Belum dihitung"
                            : "Stok fisik · " +
                              angka(total) +
                              " " +
                              b.dasar +
                              " · Selisih " +
                              (sistem === null ? "…" : angka(total - sistem)) +
                              " " +
                              b.dasar}
                      </p>
                    </>
                  ) : (
                    <>
                      <FieldGroup className="grid min-w-0 grid-cols-2 gap-4 lg:grid-cols-3">
                        <Field>
                          <FieldLabel htmlFor={"qty-" + r.id}>
                            Jumlah
                          </FieldLabel>
                          <Input
                            id={"qty-" + r.id}
                            inputMode="decimal"
                            value={r.qty}
                            onChange={(e) =>
                              ubah(r.id, { qty: e.target.value })
                            }
                          />
                        </Field>
                        <Pilihan
                          label="Satuan"
                          value={r.satuan}
                          values={b.satuan.map((s) => s.nama)}
                          onChange={(satuan) => ubah(r.id, { satuan })}
                        />
                        <Pilihan
                          label="Alasan"
                          values={alasan}
                          value={r.alasan}
                          onChange={(alasan) => ubah(r.id, { alasan })}
                        />
                      </FieldGroup>
                      <output aria-label="Jumlah dasar">
                        {(() => {
                          if (!r.qty) return "";
                          try {
                            const n = parseNonNegativeNumber(r.qty);
                            if (n === undefined) throw Error();
                            return (
                              angka(toBase(units(b), n, r.satuan)) +
                              " " +
                              b.dasar
                            );
                          } catch {
                            return "Periksa jumlah dan satuan.";
                          }
                        })()}
                      </output>
                    </>
                  )}
                  <label>
                    Catatan
                    <Textarea
                      rows={4}

                      value={r.catatan}
                      onChange={(e) => ubah(r.id, { catatan: e.target.value })}
                    />
                  </label>
                </FieldSet>
              );
            })}
          </Card>
          <Ringkasan jumlah={rows.length}>
            <Button
              variant="outline"
              disabled={sibuk}
              onClick={() => kirim("draf")}
            >
              Simpan Draf
            </Button>
            <Button disabled={sibuk} onClick={() => setDialog("final")}>
              Simpan Final
            </Button>
          </Ringkasan>
        </>
      ) : (
        <>
          <Card className={kartu}>
            <h2 className="font-semibold">Detail barang</h2>
            <label>
              Cari barang
              <Input
                value={qDetail}
                onChange={(e) => cariDetail(e.target.value)}
              />
            </label>
            <Tabel
              kolom={
                so
                  ? [
                      "Barang",
                      "Rincian Satuan",
                      "Stok fisik",
                      "Stok sistem",
                      "Selisih saat hitung",
                      "Telat Input",
                      "Total",
                      "Catatan",
                    ]
                  : ["Barang", "Jumlah", "Jumlah dasar", "Alasan", "Catatan"]
              }
              baris={(isi.data?.baris ?? []).flatMap(
                ({ row: r, total, sistem, selisih, telat, awal }) => {
                  const b = map.get(r.id),
                    n = b?.nama ?? "Barang terhapus",
                    dasar = b?.dasar ?? "";
                  if (!n.toLowerCase().includes(qDetail.toLowerCase()))
                    return [];
                  const qty = (v: number | null) =>
                    v == null ? "—" : angka(v) + " " + dasar;
                  return [
                    {
                      id: r.id,
                      sel: so
                        ? [
                            n,
                            Object.entries(r.rincian)
                              .filter(([, v]) => v !== "")
                              .map(([u, v]) => v + " " + u)
                              .join(" + ") || "Belum dihitung",
                            qty(total),
                            qty(sistem),
                            awal ? "Awal · " + qty(selisih) : qty(selisih),
                            qty(telat),
                            qty(
                              selisih == null
                                ? null
                                : (awal ? 0 : selisih) + telat,
                            ),
                            r.catatan || "—",
                          ]
                        : [
                            n,
                            r.qty + " " + r.satuan,
                            qty(total),
                            r.alasan || "—",
                            r.catatan || "—",
                          ],
                    },
                  ];
                },
              )}
            />
          </Card>
          <Card className={kartu}>
            <h2 className="font-semibold">Riwayat status</h2>
            {isi.data?.riwayat.map((s) => (
              <p key={s.id}>
                {formatTanggal(s.waktu.slice(0, 10))} · {s.status}
                {s.catatan ? " · " + s.catatan : ""}
              </p>
            ))}
          </Card>
          <Ringkasan jumlah={isi.data?.baris.length ?? 0}>
            {doc?.status !== "Void" && (
              <Button
                variant="outline"
                className="border-destructive text-foreground"
                disabled={sibuk}
                onClick={() => {
                  isiAlasan("");
                  setDialog("void");
                }}
              >
                Void
              </Button>
            )}
            {doc?.status === "Draf" && (
              <Button onClick={form}>Ubah Draf</Button>
            )}
            <Button variant="outline" onClick={() => arah("")}>
              Tutup
            </Button>
          </Ringkasan>
        </>
      )}
      <Dialog
        open={dialog === "barang"}
        onOpenChange={(o) => {
          if (!o) setDialog("");
        }}
      >
        <DialogContent className="max-h-[85dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Atur Barang</DialogTitle>
            <DialogDescription>
              Pilih barang yang akan dicatat.
            </DialogDescription>
          </DialogHeader>
          <label>
            Cari barang
            <Input value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          {so && (
            <Button
              variant="outline"
              onClick={() =>
                setPilih([
                  ...new Set([
                    ...pilih,
                    ...active
                      .filter((b) => b.jenis === "bahan")
                      .map((b) => b.id),
                  ]),
                ])
              }
            >
              Pilih semua bahan
            </Button>
          )}
          <div className="grid max-h-64 gap-2 overflow-y-auto">
            {active
              .filter((b) =>
                (b.nama + " " + b.sku).toLowerCase().includes(q.toLowerCase()),
              )
              .map((b) => (
                <label key={b.id}>
                  <input
                    type="checkbox"
                    checked={chosen.has(b.id)}
                    onChange={(e) =>
                      setPilih(
                        e.target.checked
                          ? [...pilih, b.id]
                          : pilih.filter((k) => k !== b.id),
                      )
                    }
                  />{" "}
                  {b.nama} · {b.sku}
                </label>
              ))}
          </div>
          <Button
            onClick={() => {
              setRows(
                pilih.map(
                  (k) => rows.find((r) => r.id === k) ?? baru(map.get(k)!),
                ),
              );
              setDialog("");
            }}
          >
            Terapkan
          </Button>
        </DialogContent>
      </Dialog>
      <AlertDialog
        open={dialog === "final" || dialog === "void"}
        onOpenChange={(o) => {
          if (!o) setDialog("");
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {dialog === "void" ? "Void dokumen" : "Simpan final?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {dialog === "void"
                ? "Pembatalan disimpan di riwayat dokumen."
                : "Dokumen final memperbarui saldo stok."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {dialog === "void" && (
            <Field>
              <FieldLabel htmlFor="alasan-void">Alasan Void</FieldLabel>
              <Textarea
                id="alasan-void"
                rows={4}
                value={alasanVoid}
                onChange={(e) => isiAlasan(e.target.value)}
              />
            </Field>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={sibuk || (dialog === "void" && !alasanVoid.trim())}
              onClick={() => kirim(dialog === "void" ? "void" : "final")}
            >
              {dialog === "void" ? "Void dokumen" : "Ya, simpan"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
