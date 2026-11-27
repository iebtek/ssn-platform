"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Eye } from "lucide-react";
import { jalankanCK } from "@ssn/db";
import { formatNumber as angka } from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { Input } from "@ssn/ui/components/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@ssn/ui/components/dialog";
import { formatTanggal, JumlahSatuan, kelasPilih } from "../_bersama/isian";
import { Badge } from "@ssn/ui/components/badge";
import { Status } from "../_bersama/dokumen";
import { hariIni, katalog, periode } from "../daftar-stok/data";
import { Tabel, kartu, judul, useMuat } from "../daftar-stok/tampilan";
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
function StatusDokumen({ nilai }: { nilai: string }) {
  return nilai === "Void" ? (
    <Badge variant="outline" className="border-destructive text-foreground">
      Void
    </Badge>
  ) : (
    <Status nilai={nilai} />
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
    [status, setStatus] = useState("");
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
      <section className={kartu}>
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className={judul}>{nama}</h1>
          <Button onClick={form} disabled={!katalogData.data}>
            Buat dokumen
          </Button>
        </header>
        {pesan}
        <div className="flex flex-wrap items-end gap-3">
          <label>
            Dari tanggal
            <Input
              type="date"
              value={dari}
              onChange={(e) => setDari(e.target.value)}
            />
          </label>
          <label>
            Sampai tanggal
            <Input
              type="date"
              value={akhir}
              onChange={(e) => setAkhir(e.target.value)}
            />
          </label>
          <label className="grid">
            Status
            <select
              className={kelasPilih}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="">Semua</option>
              {["Draf", "Tersimpan", "Void"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        </div>
        {dari && akhir && dari > akhir ? (
          <p role="alert">Periksa urutan tanggal.</p>
        ) : docs.data ? (
          <Tabel
            kolom={["Nomor", "Tanggal", "Status", "Aksi"]}
            baris={docs.data
              .filter(
                (d) =>
                  (!status || d.status === status) &&
                  (!dari || d.tanggal >= dari) &&
                  (!akhir || d.tanggal <= akhir),
              )
              .map((d) => ({
                id: d.id,
                sel: [
                  d.nomor,
                  formatTanggal(d.tanggal),
                  <StatusDokumen key="s" nilai={d.status} />,
                  <a
                    key="a"
                    href={"?id=" + d.id}
                    aria-label={"Buka " + d.nomor}
                  >
                    <Eye />
                  </a>,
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
        <Button onClick={() => arah("")}>Kembali</Button>
      </section>
    );
  const title = edit ? (id ? "Ubah Draf " : "Buat ") + nama : "Detail " + nama;
  const active = items.filter((b) => b.bolehPilih),
    chosen = new Set(pilih);
  const inputCatatan =
    "w-full rounded-md border border-input bg-background p-2";
  return (
    <section className="grid min-w-0 gap-4">
      <div className={kartu}>
        <Button
          variant="outline"
          disabled={sibuk}
          onClick={() => (edit && id ? setEdit(false) : arah(""))}
        >
          Kembali
        </Button>
        <h1 className={judul}>{title}</h1>
        {pesan}
        <div className="flex flex-wrap items-end justify-between gap-3">
          {edit ? (
            <label>
              Tanggal
              <Input
                type="date"
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
              />
            </label>
          ) : (
            <p>Tanggal · {formatTanggal(doc!.tanggal)}</p>
          )}
          <p>{doc?.nomor ?? "Nomor otomatis saat disimpan"}</p>
        </div>
        <StatusDokumen nilai={doc?.status ?? "Draf"} />
      </div>
      {edit ? (
        <>
          <div className={kartu}>
            <Button
              variant="outline"
              onClick={() => {
                setPilih(rows.map((r) => r.id));
                setQ("");
                setDialog("barang");
              }}
            >
              Atur Barang
            </Button>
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
                <fieldset
                  key={r.id}
                  className="grid min-w-0 gap-3 rounded-md border p-3"
                >
                  <legend className="font-medium">{b.nama}</legend>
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
                      <div className="flex flex-wrap gap-2">
                        {b.satuan.map((s) => (
                          <label key={s.nama} className="min-w-0 flex-1">
                            {s.nama}
                            <Input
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
                          </label>
                        ))}
                      </div>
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
                      <JumlahSatuan
                        units={units(b)}
                        jumlah={r.qty}
                        satuan={r.satuan}
                        ubah={(qty, satuan) => ubah(r.id, { qty, satuan })}
                      />
                      <label className="grid">
                        Alasan
                        <select
                          className={kelasPilih}
                          value={r.alasan}
                          onChange={(e) =>
                            ubah(r.id, { alasan: e.target.value })
                          }
                        >
                          <option value="">Pilih alasan</option>
                          {alasan.map((a) => (
                            <option key={a}>{a}</option>
                          ))}
                        </select>
                      </label>
                    </>
                  )}
                  <label>
                    Catatan
                    <textarea
                      rows={4}
                      className={inputCatatan}
                      value={r.catatan}
                      onChange={(e) => ubah(r.id, { catatan: e.target.value })}
                    />
                  </label>
                </fieldset>
              );
            })}
          </div>
          <div className="flex flex-wrap justify-end gap-2">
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
          </div>
        </>
      ) : (
        <>
          <div className={kartu}>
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
          </div>
          <div className={kartu}>
            <h2 className="font-semibold">Riwayat status</h2>
            {isi.data?.riwayat.map((s) => (
              <p key={s.id}>
                {formatTanggal(s.waktu.slice(0, 10))} · {s.status}
                {s.catatan ? " · " + s.catatan : ""}
              </p>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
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
          </div>
        </>
      )}
      <Dialog
        open={!!dialog}
        onOpenChange={(o) => {
          if (!o) setDialog("");
        }}
      >
        <DialogContent className="max-h-[85dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {dialog === "barang"
                ? "Atur Barang"
                : dialog === "void"
                  ? "Void dokumen"
                  : "Simpan final?"}
            </DialogTitle>
            <DialogDescription>
              {dialog === "barang"
                ? "Pilih barang yang akan dicatat."
                : dialog === "void"
                  ? "Pembatalan disimpan di riwayat dokumen."
                  : "Dokumen final akan memperbarui stok."}
            </DialogDescription>
          </DialogHeader>
          {dialog === "barang" ? (
            <>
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
                    (b.nama + " " + b.sku)
                      .toLowerCase()
                      .includes(q.toLowerCase()),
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
            </>
          ) : dialog === "void" ? (
            <>
              <label>
                Alasan Void
                <textarea
                  rows={4}
                  className={inputCatatan}
                  value={alasanVoid}
                  onChange={(e) => isiAlasan(e.target.value)}
                />
              </label>
              <Button
                variant="outline"
                className="border-destructive text-foreground"
                disabled={!alasanVoid.trim() || sibuk}
                onClick={() => kirim("void")}
              >
                Void dokumen
              </Button>
            </>
          ) : (
            <Button disabled={sibuk} onClick={() => kirim("final")}>
              Ya, simpan
            </Button>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
