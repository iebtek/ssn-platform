"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { jalankanCK } from "@ssn/db";
import {
  formatNumber,
  formatRupiah,
  invoiceSubtotal,
  parseNonNegativeNumber,
  purchaseOrder,
} from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { Input } from "@ssn/ui/components/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@ssn/ui/components/dialog";
import { Daftar } from "./daftar";
import { Status } from "../_bersama/dokumen";
import { kelasPilih, Pemilih } from "../_bersama/isian";
import { barisDok, barisPO, katalog, type Baris, type Dok, type Jenis, type Katalog } from "./data";
import { Cetak } from "./cetak";

const kartu = "grid min-w-0 gap-4 rounded-lg border bg-card p-4 md:p-6";
const angka = parseNonNegativeNumber;
function isian(teks: string) {
  const bersih = teks.replaceAll(".", "");
  if (!/^\d*(,\d{0,3})?$/.test(bersih) || !bersih) return teks;
  const [awal, desimal] = bersih.split(",");
  return formatNumber(Number(awal)) + (desimal === undefined ? "" : "," + desimal);
}
function subtotal(b: Baris) {
  if (b.nilaiTersimpan !== undefined) return b.nilaiTersimpan;
  return b.nominal !== undefined ? Math.round(angka(b.nominal) ?? 0) : invoiceSubtotal(b.jumlah, b.harga);
}
function kosong(): Dok {
  return {
    id: "",
    nomor: "",
    tanggal: new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date()),
    status: "Draf",
    supplier: "",
    catatan: "",
    total: 0,
    alasan: "",
    po: "",
    dibuat: "",
  };
}

export function Pembelian({ jenis }: { jenis: Jenis }) {
  return (
    <Suspense fallback={<p role="status">Memuat pembelian…</p>}>
      <DariAlamat jenis={jenis} />
    </Suspense>
  );
}

function DariAlamat({ jenis }: { jenis: Jenis }) {
  const id = useSearchParams().get("id");
  return <LayarPembelian key={JSON.stringify([jenis, id])} jenis={jenis} id={id} />;
}

function LayarPembelian({ jenis, id }: { jenis: Jenis; id: string | null }) {
  const router = useRouter();
  const faktur = jenis === "faktur";
  const alamatDaftar = faktur ? "/central-kitchen/faktur-pembelian/" : "/central-kitchen/purchase-order/";
  const judul = faktur ? "Faktur Pembelian" : "Purchase Order";
  const [data, setData] = useState<Katalog>();
  const [dok, setDok] = useState<Dok>(kosong);
  const [rows, setRows] = useState<Baris[]>([]);
  const [layar, setLayar] = useState<"daftar" | "form" | "detail">("daftar");
  const [dialog, setDialog] = useState<"" | "barang" | "final" | "void" | "cetak">("");
  const [pilihan, setPilihan] = useState<string[]>([]);
  const [cari, setCari] = useState("");
  const [alasan, setAlasan] = useState("");
  const [galat, setGalat] = useState("");
  const [pesan, setPesan] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const kunci = useRef(false);
  const batal = useRef<HTMLButtonElement>(null);
  const baca = layar === "detail";
  const dariPO = faktur && !!dok.po;
  const status = faktur ? ["Draf", "Diterima", "Void"] : ["Draf", "Menunggu", "Diproses", "Diterima", "Void"];
  const penerimaan = purchaseOrder(
    Object.fromEntries(rows.map((b) => [b.bahan, b.dipesan ?? 0])),
    "Final",
    [{ id: "sebelum", state: "Final", amounts: Object.fromEntries(rows.map((b) => [b.bahan, b.lalu])) }],
    Object.fromEntries(rows.map((b) => [b.bahan, angka(b.jumlah) ?? 0])),
  );
  const lebih = penerimaan.lines.some((b) => b.error);
  const petunjuk =
    dariPO && !penerimaan.canSave
      ? lebih
        ? "Diterima melebihi sisa."
        : "Isi Diterima pada minimal satu barang."
      : "";
  const total = rows.reduce((sum, b) => sum + subtotal(b), 0);
  useEffect(() => {
    let aktif = true;
    async function muat() {
      const k = await katalog(jenis);
      if (!aktif) return;
      if (id !== null) {
        const dokumen = k.daftar.find((d) => d.id.toLowerCase() === id.toLowerCase());
        if (!dokumen) {
          setGalat(judul + " tidak ditemukan.");
          return;
        }
        const items = await barisDok(jenis, dokumen);
        if (!aktif) return;
        setDok(dokumen);
        setRows(items);
        setLayar("detail");
      }
      setData(k);
    }
    muat().catch(() => {
      if (aktif) setGalat("Data pembelian gagal dimuat. Muat ulang halaman.");
    });
    return () => {
      aktif = false;
    };
  }, [jenis, id, judul]);
  async function kerja(fn: () => Promise<void>) {
    if (kunci.current) return;
    kunci.current = true;
    setSibuk(true);
    setGalat("");
    setPesan("");
    try {
      await fn();
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Permintaan gagal. Coba lagi.");
    } finally {
      kunci.current = false;
      setSibuk(false);
    }
  }
  function ubah(update: Partial<Dok>) {
    setDok((d) => ({ ...d, ...update }));
    setGalat("");
    setPesan("");
  }
  function baris(id: string, update: Partial<Baris>) {
    setRows((rr) =>
      rr.map((b) =>
        b.bahan === id
          ? {
              ...b,
              nilaiTersimpan: undefined,
              hargaAsli: "harga" in update || "nominal" in update ? undefined : b.hargaAsli,
              ...update,
            }
          : b,
      ),
    );
    setGalat("");
    setPesan("");
  }
  const pembungkus = useRef<HTMLDivElement>(null);
  const posisiDaftar = useRef(0);
  useLayoutEffect(() => {
    const wadah = pembungkus.current?.closest(".overflow-y-auto");
    if (wadah) wadah.scrollTop = layar === "daftar" ? posisiDaftar.current : 0;
  }, [layar]);
  function ingatPosisi() {
    posisiDaftar.current = pembungkus.current?.closest(".overflow-y-auto")?.scrollTop ?? 0;
  }
  function kembali() {
    if (id !== null) {
      router.replace(alamatDaftar);
      return;
    }
    setLayar("daftar");
    setGalat("");
    setPesan("");
    setDialog("");
  }
  function buka(d: Dok) {
    ingatPosisi();
    void kerja(async () => {
      const items = await barisDok(jenis, d);
      setDok(d);
      setRows(items);
      setLayar("detail");
    });
  }
  function baru() {
    if (!data || sibuk) return;
    ingatPosisi();
    setDok(kosong());
    setRows([]);
    setLayar("form");
    setGalat("");
    setPesan("");
  }
  function sumber(id: string) {
    void kerja(async () => {
      const po = data?.po.find((d) => d.id === id);
      const items = po ? await barisPO(id, true) : [];
      ubah({ po: id, supplier: po?.supplier ?? "" });
      setRows(items);
    });
  }
  function simpanBarang() {
    setRows(
      pilihan.map((id) => {
        const lama = rows.find((b) => b.bahan === id);
        if (lama) return lama;
        const unit = data!.satuan.find((s) => s.bahan_id === id && s.urutan === 1)!;
        return {
          bahan: id,
          satuan: unit.satuan!,
          harga: unit.harga_beli == null ? "" : formatNumber(unit.harga_beli),
          jumlah: "",
          lalu: 0,
          faktor: 1,
        };
      }),
    );
    setDialog("");
    setGalat("");
  }
  function validasi(draf: boolean) {
    if (!dok.tanggal || !dok.supplier) return "Isi tanggal dan pilih supplier.";
    if (!draf && !rows.length) return "Pilih minimal satu barang.";
    if (!draf && petunjuk) return petunjuk;
    for (const b of rows) {
      const qty = angka(b.jumlah);
      if ((b.jumlah && qty === undefined) || (!draf && !dariPO && !qty)) return "Periksa jumlah barang.";
      const nilai = b.nominal ?? b.harga;
      if ((nilai && angka(nilai) === undefined) || (!draf && (qty ?? 0) > 0 && angka(nilai) === undefined))
        return "Periksa harga atau nominal barang.";
    }
    return "";
  }
  function kirim(draf: boolean) {
    const salah = validasi(draf);
    if (salah) {
      setGalat(salah);
      return;
    }
    if (!draf && dialog !== "final") {
      setGalat("");
      setDialog("final");
      return;
    }
    setDialog("");
    void kerja(async () => {
      const payload = {
        id: dok.id || undefined,
        tanggal: dok.tanggal,
        supplier_id: dok.supplier,
        catatan: dok.catatan,
        draf,
        baris: rows.map((b) => ({
          bahan_id: b.bahan,
          satuan: b.satuan,
          qty: angka(b.jumlah) ?? 0,
          harga_satuan: b.nominal === undefined ? (b.hargaAsli ?? angka(b.harga)) : undefined,
          nominal: b.nominal === undefined ? undefined : angka(b.nominal),
          po_baris_id: dariPO ? b.ref : undefined,
        })),
      };
      const hasil = faktur
        ? await jalankanCK("ck_simpan_faktur", { ...payload, po_id: dok.po || undefined })
        : await jalankanCK("ck_simpan_po", payload);
      const baru = {
        ...dok,
        dibuat: dok.dibuat || kosong().tanggal,
        id: hasil.id!,
        nomor: hasil.nomor!,
        status: hasil.status!,
        total,
      };
      setDok(baru);
      setLayar("detail");
      setPesan([baru.nomor + " tersimpan.", ...hasil.peringatan].join(" "));
      const fresh = await katalog(jenis);
      setData(fresh);
      const saved = fresh.daftar.find((d) => d.id === baru.id)!;
      setDok(saved);
      setRows(await barisDok(jenis, saved));
    });
  }
  function voidDok() {
    setDialog("");
    void kerja(async () => {
      await jalankanCK(faktur ? "ck_void_faktur" : "ck_void_po", { id: dok.id, alasan_void: alasan.trim() });
      setDok({ ...dok, status: "Void", alasan });
      setPesan("Dokumen berhasil di-Void.");
      const fresh = await katalog(jenis);
      setData(fresh);
      const saved = fresh.daftar.find((d) => d.id === dok.id)!;
      setDok(saved);
      setRows(await barisDok(jenis, saved));
    });
  }
  const hasilCari = (data?.bahan ?? []).filter(
    (b) => b.aktif && (b.nama + " " + b.sku).toLowerCase().includes(cari.toLowerCase()),
  );
  const semuaTerpilih = hasilCari.length > 0 && hasilCari.every((b) => pilihan.includes(b.id));
  const namaSupplier = (id: string) => data?.supplier.find((s) => s.id === id)?.nama ?? "Supplier terhapus";
  const umpan = (
    <>
      {galat && (
        <p role="alert" className="rounded-md border border-destructive p-3">
          {galat}
        </p>
      )}
      {pesan && <p role="status">{pesan}</p>}
    </>
  );
  if (id !== null && !data) {
    return (
      <section className={kartu}>
        <h1 className="text-2xl font-semibold">{judul}</h1>
        {galat ? (
          <>
            {umpan}
            <Link href={alamatDaftar} className="underline">
              Kembali ke Daftar {judul}
            </Link>
          </>
        ) : (
          <p role="status">Memuat detail dokumen…</p>
        )}
      </section>
    );
  }
  return (
    <div ref={pembungkus} className="grid min-w-0 gap-4">
      {layar === "daftar" && umpan}
      <div hidden={layar !== "daftar"}>
        <Daftar judul={judul} buat={baru} buka={buka} data={data} status={status} sibuk={sibuk} />
      </div>
      {layar !== "daftar" && data && (
        <>
          <section className={kartu + " bg-sidebar"}>
            <Button variant="ghost" className="justify-self-start" disabled={sibuk} onClick={kembali}>
              Kembali ke Daftar {judul}
            </Button>
            <h1 className="text-2xl font-semibold">{judul}</h1>
            {umpan}
            <h2 className="font-semibold">Informasi Dokumen</h2>
            <div className="flex flex-wrap items-center gap-3">
              <strong>{dok.nomor || "Nomor otomatis saat disimpan"}</strong>
              <Status nilai={dok.status} />
            </div>
            <fieldset disabled={sibuk || baca} className="grid min-w-0 gap-4 md:grid-cols-3">
              {faktur && (
                <label className="grid gap-1">
                  Sumber
                  <select className={kelasPilih} value={dok.po} onChange={(e) => sumber(e.target.value)}>
                    <option value="">Tanpa PO</option>
                    {data.po
                      .filter((d) => ["Menunggu", "Diproses"].includes(d.status) || d.id === dok.po)
                      .map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.nomor}
                        </option>
                      ))}
                  </select>
                </label>
              )}
              <label className="grid gap-1">
                Tanggal
                <Input type="date" value={dok.tanggal} onChange={(e) => ubah({ tanggal: e.target.value })} />
              </label>
              <div className="grid gap-1">
                Supplier
                {dariPO || baca ? (
                  <span>{namaSupplier(dok.supplier)}</span>
                ) : (
                  <Pemilih
                    jenis="Supplier"
                    pilihan={data.supplier.filter((s) => s.aktif)}
                    nilai={dok.supplier}
                    pilih={(supplier) => ubah({ supplier })}
                  />
                )}
              </div>
              <label className="grid gap-1">
                Catatan
                <textarea
                  className="min-h-32 rounded-md border border-input bg-background p-2"
                  value={dok.catatan}
                  onChange={(e) => ubah({ catatan: e.target.value })}
                />
              </label>
            </fieldset>
            {dok.alasan && <p>Alasan Void · {dok.alasan}</p>}
          </section>
          <section className={kartu}>
            <h2 className="font-semibold">Barang</h2>
            {!baca && !dariPO && (
              <Button
                variant="outline"
                className="justify-self-start"
                disabled={sibuk}
                onClick={() => {
                  setPilihan(rows.map((b) => b.bahan));
                  setCari("");
                  setDialog("barang");
                }}
              >
                Atur Barang
              </Button>
            )}
            {!rows.length && <p>Belum ada barang.</p>}
            {rows.map((b, i) => {
              const item = data.bahan.find((x) => x.id === b.bahan);
              const units = data.satuan.filter((s) => s.bahan_id === b.bahan);
              const dasar = units.find((s) => s.urutan === 1)?.satuan ?? b.satuan;
              const lengkap = dariPO && b.lalu === (b.dipesan ?? 0);
              const label = dariPO ? "Diterima" : "Jumlah";
              return (
                <fieldset
                  key={b.bahan}
                  disabled={sibuk || baca || lengkap}
                  className="grid min-w-0 gap-3 border-t py-3"
                >
                  <legend className="font-medium">{item?.nama ?? "Bahan terhapus"}</legend>
                  {dariPO && baca && dok.status !== "Draf" && (
                    <p>
                      Dipesan {formatNumber(b.dipesan ?? 0)} · Sisa PO saat ini{" "}
                      {formatNumber(
                        dok.status === "Void"
                          ? Math.max(0, (b.dipesan ?? 0) - b.lalu)
                          : penerimaan.lines[i].remaining,
                      )}{" "}
                      {b.satuan}
                    </p>
                  )}
                  {dariPO && (!baca || dok.status === "Draf") && (
                    <p>
                      Dipesan {formatNumber(b.dipesan ?? 0)} · Sudah diterima {formatNumber(b.lalu)} · Sisa{" "}
                      {formatNumber(penerimaan.lines[i].remaining)} {b.satuan}
                      {lengkap && " · Lengkap"}
                    </p>
                  )}
                  {!faktur && baca && (
                    <p>
                      Sisa {formatNumber(Math.max(0, (b.dipesan ?? 0) - b.lalu))} {b.satuan}
                    </p>
                  )}
                  <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <label>
                      {label}
                      <Input
                        inputMode="decimal"
                        value={b.jumlah}
                        onChange={(e) => baris(b.bahan, { jumlah: isian(e.target.value) })}
                      />
                    </label>
                    <label className="grid">
                      Satuan
                      <select
                        className={kelasPilih}
                        disabled={dariPO}
                        value={b.satuan}
                        onChange={(e) => {
                          const u = units.find((s) => s.satuan === e.target.value)!;
                          baris(b.bahan, {
                            satuan: u.satuan!,
                            faktor: u.konversi_ke_dasar!,
                            harga: u.harga_beli == null ? "" : formatNumber(u.harga_beli),
                            nominal: undefined,
                          });
                        }}
                      >
                        {[
                          ...new Set([
                            b.satuan,
                            ...units.filter((s) => s.status === "aktif").map((s) => s.satuan!),
                          ]),
                        ].map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </label>
                    {data.izin && (
                      <>
                        <label>
                          Harga satuan
                          <Input
                            inputMode="decimal"
                            value={
                              b.nominal !== undefined && angka(b.jumlah)
                                ? formatNumber((angka(b.nominal) ?? 0) / angka(b.jumlah)!)
                                : b.harga
                            }
                            onChange={(e) =>
                              baris(b.bahan, { harga: isian(e.target.value), nominal: undefined })
                            }
                          />
                        </label>
                        {faktur && (
                          <label>
                            Nominal
                            <Input
                              inputMode="decimal"
                              value={b.nominal ?? (b.harga && formatNumber(subtotal(b)))}
                              onChange={(e) => baris(b.bahan, { nominal: isian(e.target.value) })}
                            />
                          </label>
                        )}
                      </>
                    )}
                  </div>
                  <output>
                    Jumlah dasar · {formatNumber((angka(b.jumlah) ?? 0) * b.faktor)} {dasar}
                  </output>
                  {data.izin && <p>Subtotal · {formatRupiah(subtotal(b))}</p>}
                </fieldset>
              );
            })}
          </section>
          <section
            aria-label="Ringkasan"
            className="sticky bottom-0 grid gap-2 rounded-lg border bg-card p-3 text-card-foreground [&_button]:transition-none"
          >
            <strong>
              Ringkasan · {rows.length} barang{data.izin && " · " + formatRupiah(baca ? dok.total : total)}
            </strong>
            {!baca && petunjuk && <p>{petunjuk}</p>}
            <div className="flex flex-wrap gap-2">
              {!baca ? (
                <>
                  <Button variant="ghost" disabled={sibuk} onClick={kembali}>
                    Batal
                  </Button>
                  <Button variant="outline" disabled={sibuk} onClick={() => kirim(true)}>
                    Simpan Draf
                  </Button>
                  <Button disabled={sibuk || !!petunjuk} onClick={() => kirim(false)}>
                    Simpan
                  </Button>
                </>
              ) : (
                <>
                  {dok.status === "Draf" && (
                    <Button
                      disabled={sibuk}
                      onClick={() => {
                        setLayar("form");
                        setPesan("");
                        setGalat("");
                      }}
                    >
                      Ubah Draf
                    </Button>
                  )}
                  {!faktur && (
                    <Button variant="outline" disabled={sibuk} onClick={() => setDialog("cetak")}>
                      Cetak
                    </Button>
                  )}
                  {dok.status !== "Void" && (
                    <Button
                      variant="outline"
                      disabled={sibuk}
                      onClick={() => {
                        setAlasan("");
                        setDialog("void");
                      }}
                    >
                      Void
                    </Button>
                  )}
                </>
              )}
            </div>
          </section>
          {!faktur && baca && <Cetak dok={dok} data={data} baris={rows} />}
        </>
      )}
      <Dialog
        open={!!dialog}
        onOpenChange={(o) => {
          if (!o) setDialog("");
        }}
      >
        <DialogContent
          onOpenAutoFocus={(e) => {
            if (dialog !== "barang") {
              e.preventDefault();
              batal.current?.focus();
            }
          }}
        >
          <DialogHeader>
            <DialogTitle>
              {dialog === "barang"
                ? "Atur Barang"
                : (dialog === "void" ? "Void " : dialog === "cetak" ? "Cetak " : "Simpan ") + judul}
            </DialogTitle>
            <DialogDescription>
              {dialog === "barang"
                ? "Pilih bahan untuk dokumen ini."
                : dialog === "void"
                  ? "Isi alasan pembatalan dokumen."
                  : dialog === "cetak"
                    ? "Cetak dokumen dalam ukuran A4?"
                    : judul + " akan disimpan dan tidak bisa diubah lagi. Lanjutkan?"}
            </DialogDescription>
          </DialogHeader>
          {dialog === "barang" && (
            <>
              <Input
                aria-label="Cari barang"
                placeholder="Cari nama atau SKU"
                value={cari}
                onChange={(e) => setCari(e.target.value)}
              />
              <div className="grid max-h-64 overflow-y-auto">
                <label className="flex min-h-11 items-center gap-2">
                  <input
                    type="checkbox"
                    checked={semuaTerpilih}
                    onChange={(e) =>
                      setPilihan(
                        e.target.checked
                          ? [...new Set([...pilihan, ...hasilCari.map((b) => b.id)])]
                          : pilihan.filter((id) => !hasilCari.some((b) => b.id === id)),
                      )
                    }
                  />
                  Pilih semua hasil
                </label>
                {hasilCari.map((b) => (
                  <label className="flex min-h-11 items-center gap-2" key={b.id}>
                    <input
                      type="checkbox"
                      checked={pilihan.includes(b.id)}
                      onChange={(e) =>
                        setPilihan(
                          e.target.checked ? [...pilihan, b.id] : pilihan.filter((id) => id !== b.id),
                        )
                      }
                    />
                    {b.nama} · {b.sku}
                  </label>
                ))}
              </div>
            </>
          )}
          {dialog === "void" && (
            <label>
              Alasan Void
              <Input value={alasan} onChange={(e) => setAlasan(e.target.value)} />
            </label>
          )}
          <DialogFooter>
            <Button ref={batal} variant="outline" onClick={() => setDialog("")}>
              Batal
            </Button>
            {dialog === "barang" && <Button onClick={simpanBarang}>Terapkan</Button>}
            {dialog === "final" && <Button onClick={() => kirim(false)}>Ya, Simpan</Button>}
            {dialog === "void" && (
              <Button variant="destructive" disabled={!alasan.trim()} onClick={voidDok}>
                Void Dokumen
              </Button>
            )}
            {dialog === "cetak" && (
              <Button
                onClick={() => {
                  setDialog("");
                  requestAnimationFrame(() => window.print());
                }}
              >
                Ya, Lanjutkan
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
