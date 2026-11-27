"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { jalankanCK } from "@ssn/db";
import {
  formatNumber,
  formatRupiah,
  invoiceSubtotal,
  parseNonNegativeNumber,
  purchaseOrder,
} from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { Input } from "../../gaya/b/_ui/input";
import { Card } from "../../gaya/b/_ui/card";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { Field, FieldLabel, FieldGroup, FieldSet } from "../../gaya/b/_ui/field";
import * as ProductSelect from "../../gaya/b/_ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../gaya/b/_ui/table";
import { ArrowLeft, CheckCircle2, ChevronDown, Plus, Trash2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@ssn/ui/components/dropdown-menu";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogCancel,
  AlertDialogAction,
} from "@ssn/ui/components/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "../../gaya/b/_ui/dialog";
import { Daftar, Status, gulirTabel } from "./daftar";

import {
  bisaFaktur,
  aksiDok,
  hariIni,
  hapusDraf,
  barisDok,
  barisPO,
  katalog,
  type AksiDok,
  type Baris,
  type Dok,
  type Jenis,
  type Katalog,
} from "./data";
import { Cetak } from "./cetak";
import { ProductFilter } from "./filter";

type ChoiceProps = {
  id: string;
  labelId?: string;
  value: string;
  onChange: (value: string) => void;
  values: { name: string; value: string }[];
  disabled: boolean;
  placeholder: string;
  readOnly?: boolean;
  triggerClassName?: string;
};

function Choice({
  id,
  labelId,
  value,
  onChange,
  values,
  disabled,
  placeholder,
  readOnly,
  triggerClassName,
}: ChoiceProps) {
  if (readOnly)
    return (
      <Input
        id={id}
        aria-labelledby={labelId}
        disabled
        value={values.find((v) => v.value === value)?.name ?? ""}
      />
    );
  return (
    <ProductSelect.Select
      items={values.map((item) => ({ label: item.name, value: item.value }))}
      value={value || null}
      onValueChange={(v) => onChange(v ?? "")}
      disabled={disabled}
    >
      <ProductSelect.SelectTrigger id={id} aria-labelledby={labelId} className={triggerClassName ?? "w-full"}>
        <ProductSelect.SelectValue placeholder={placeholder} />
      </ProductSelect.SelectTrigger>
      <ProductSelect.SelectContent>
        {values.map((v) => (
          <ProductSelect.SelectItem key={v.value} value={v.value}>
            {v.name}
          </ProductSelect.SelectItem>
        ))}
      </ProductSelect.SelectContent>
    </ProductSelect.Select>
  );
}

const angka = parseNonNegativeNumber;
function isian(teks: string) {
  const negatif = /^[-−]/.test(teks);
  const bersih = teks.replace(/^[-−]/, "").replaceAll(".", "");
  if (negatif && !bersih) return "−";
  if (!/^\d*(,\d{0,3})?$/.test(bersih) || !bersih) return teks;
  const [awal, desimal] = bersih.split(",");
  const tanda = negatif && Number(bersih.replace(",", ".")) !== 0 ? "−" : "";
  return tanda + formatNumber(Number(awal)) + (desimal === undefined ? "" : "," + desimal);
}
function uang(teks: string) {
  if (teks.startsWith("−")) return "−Rp" + teks.slice(1);
  return teks ? "Rp" + teks : "";
}
function subtotal(b: Baris) {
  if (b.nilaiTersimpan !== undefined) return b.nilaiTersimpan;
  return b.nominal !== undefined ? Math.round(angka(b.nominal) ?? 0) : invoiceSubtotal(b.jumlah, b.harga);
}
function hitungPenerimaan(rows: Baris[]) {
  return purchaseOrder(
    Object.fromEntries(rows.map((b) => [b.bahan, b.dipesan ?? 0])),
    "Final",
    [{ id: "sebelum", state: "Final", amounts: Object.fromEntries(rows.map((b) => [b.bahan, b.lalu])) }],
    Object.fromEntries(rows.map((b) => [b.bahan, angka(b.jumlah) ?? 0])),
  );
}
function pesanValidasiPenerimaan(dariPO: boolean, hasil: ReturnType<typeof hitungPenerimaan>) {
  if (!dariPO || hasil.canSave) return "";
  return hasil.lines.some((b) => b.error)
    ? "Diterima melebihi sisa."
    : "Isi Diterima pada minimal satu barang.";
}
function kosong(): Dok {
  return {
    id: "",
    nomor: "",
    nomorSupplier: "",
    tanggal: hariIni(),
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
  const params = useSearchParams();
  const id = params.get("id"),
    stok = params.get("stok"),
    po = params.get("po");
  const detailPO = params.get("asal") === "detail";
  return (
    <LayarPembelian
      key={params.toString() + jenis}
      jenis={jenis}
      id={id}
      stok={stok}
      poAwal={po}
      detailPO={detailPO}
    />
  );
}

function LayarPembelian({
  jenis,
  id,
  stok,
  poAwal,
  detailPO,
}: {
  jenis: Jenis;
  id: string | null;
  stok: string | null;
  poAwal: string | null;
  detailPO: boolean;
}) {
  const router = useRouter();
  const faktur = jenis === "faktur";
  const alamatDaftar = faktur ? "/central-kitchen/faktur-pembelian/" : "/central-kitchen/purchase-order/";
  const judul = faktur ? "Faktur Pembelian" : "Purchase Order";
  const [data, setData] = useState<Katalog>();
  const [dok, setDok] = useState<Dok>(kosong);
  const [rows, setRows] = useState<Baris[]>([]);
  const [layar, setLayar] = useState<"daftar" | "form" | "detail">("daftar");
  const [dialog, setDialog] = useState<"" | "barang" | "final" | "void" | "cetak" | "hapus">("");
  const [pilihan, setPilihan] = useState<string[]>([]);
  const [cari, setCari] = useState("");
  const [kategori, setKategori] = useState<string[]>([]);
  const [pilihPO, setPilihPO] = useState(false);
  const [alasan, setAlasan] = useState("");
  const [galat, setGalat] = useState("");
  const [lokasiGalat, setLokasiGalat] = useState("");
  const [pesan, setPesan] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const kunci = useRef(false);
  const batal = useRef<HTMLButtonElement>(null);
  const baca = layar === "detail";
  const dariPO = faktur && !!dok.po;
  const status = faktur ? ["Draf", "Diterima", "Void"] : ["Draf", "Menunggu", "Diproses", "Diterima", "Void"];
  const penerimaan = hitungPenerimaan(rows);
  const petunjuk = pesanValidasiPenerimaan(dariPO, penerimaan);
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
        setPilihPO(!!dokumen.po);
        setDok(dokumen);
        setRows(items);
        setLayar("detail");
      }
      if (jenis === "faktur" && poAwal !== null && id === null) {
        const po = k.po.find((d) => d.id === poAwal && bisaFaktur(d));
        const items = po ? await barisPO(po.id, true) : [];
        if (!aktif) return;
        setPilihPO(true);
        if (po) {
          setDok({ ...kosong(), po: po.id, supplier: po.supplier });
          setRows(items);
        } else setGalat("PO ini tidak tersedia untuk penerimaan.");
        setLayar("form");
      }
      setData(k);
    }
    muat().catch(() => {
      if (aktif) setGalat("Data pembelian gagal dimuat. Muat ulang halaman.");
    });
    return () => {
      aktif = false;
    };
  }, [jenis, id, judul, poAwal]);
  async function kerja(fn: () => Promise<void>) {
    if (kunci.current) return;
    kunci.current = true;
    setSibuk(true);
    setLokasiGalat("");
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
  const asalStok = !!(id && stok);
  const asalPO = faktur && poAwal !== null;
  const kembaliKe = asalStok
    ? "/central-kitchen/daftar-stok/?stok=" + encodeURIComponent(stok!)
    : asalPO
      ? "/central-kitchen/purchase-order/" + (detailPO ? "?id=" + encodeURIComponent(poAwal!) : "")
      : alamatDaftar;
  const labelKembali =
    "Kembali ke " +
    (asalStok ? "Detail Stok" : asalPO ? (detailPO ? "Detail Purchase Order" : "Purchase Order") : judul);
  function buatFaktur(d: Dok, detail: boolean) {
    router.push(
      "/central-kitchen/faktur-pembelian/?po=" + encodeURIComponent(d.id) + (detail ? "&asal=detail" : ""),
    );
  }
  function kembali() {
    setLayar("daftar");
    setGalat("");
    setPesan("");
    setDialog("");
  }
  function buka(d: Dok, aksi: AksiDok) {
    if (aksi === "faktur") {
      buatFaktur(d, false);
      return;
    }
    if (aksi === "salin") {
      void kerja(() => salinPO(d));
      return;
    }
    ingatPosisi();
    void kerja(async () => {
      const items = await barisDok(jenis, d);
      setPilihPO(!!d.po);
      setDok(d);
      setRows(items);
      setLayar(aksi === "ubah" ? "form" : "detail");
      if (aksi === "hapus" || aksi === "cetak" || aksi === "void") {
        setAlasan("");
        setDialog(aksi);
      }
      if (aksi === "final") siapkanFinal(d, items);
    });
  }
  function baru() {
    if (!data || sibuk) return;
    ingatPosisi();
    setPilihPO(false);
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
  function field(label: string, id: string, control: ReactNode) {
    return (
      <Field className="min-w-0">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {control}
        {galat && lokasiGalat === id && <p className="text-sm text-destructive">{galat}</p>}
      </Field>
    );
  }
  function pilihBahan(b: Baris, id: string) {
    const unit = data?.satuan.find((s) => s.bahan_id === id && s.urutan === 1);
    if (!unit) return;
    baris(b.bahan, {
      bahan: id,
      satuan: unit.satuan!,
      faktor: 1,
      harga: unit.harga_beli == null ? "" : formatNumber(unit.harga_beli),
      nominal: undefined,
    });
  }
  function validasi(draf: boolean, d: Dok, items: Baris[], pakaiPO: boolean) {
    if (faktur && pakaiPO && !d.po) return ["sumber-po", "Pilih PO final terlebih dahulu."];
    if (!d.tanggal || !d.supplier)
      return [!d.tanggal ? "tanggal" : "supplier", "Isi tanggal dan pilih supplier."];
    if (Array.from(d.nomorSupplier).length > 50)
      return ["nomor-supplier", "No. Faktur Supplier maksimal 50 karakter."];
    if (!draf && !items.length) return ["barang", "Pilih minimal satu barang."];
    const pesanPenerimaan = pesanValidasiPenerimaan(!!d.po, hitungPenerimaan(items));
    if (!draf && pesanPenerimaan) return ["barang", pesanPenerimaan];
    for (const [i, b] of items.entries()) {
      const qty = angka(b.jumlah);
      if ((b.jumlah && qty === undefined) || (!draf && !d.po && !qty))
        return ["qty-" + i, "Periksa jumlah barang."];
      const nilai = b.nominal ?? b.harga;
      if ((nilai && angka(nilai) === undefined) || (!draf && (qty ?? 0) > 0 && angka(nilai) === undefined))
        return [(b.nominal === undefined ? "harga-" : "nominal-") + i, "Periksa harga atau nominal barang."];
    }
    return null;
  }
  function tampilkanValidasi(salah: string[]) {
    setLokasiGalat(salah[0]);
    setGalat(salah[1]);
  }
  function siapkanFinal(d: Dok, items: Baris[]) {
    const salah = validasi(false, d, items, !!d.po);
    if (salah) {
      tampilkanValidasi(salah);
      return;
    }
    setDialog("final");
  }
  function kirim(draf: boolean) {
    const salah = validasi(draf, dok, rows, pilihPO);
    if (salah) {
      setDialog("");
      tampilkanValidasi(salah);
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
      const payloadFaktur = { ...payload, po_id: dok.po || undefined, nomor_supplier: dok.nomorSupplier };
      const hasil = faktur
        ? await jalankanCK("ck_simpan_faktur", payloadFaktur)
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
      const fresh = await katalog(jenis);
      setData(fresh);
      const saved = fresh.daftar.find((d) => d.id === baru.id)!;
      setDok(saved);
      setRows(await barisDok(jenis, saved));
      setPesan([baru.nomor + " tersimpan.", ...hasil.peringatan].join(" "));
    });
  }
  function hapusDok() {
    setDialog("");
    void kerja(async () => {
      await hapusDraf(jenis, dok.id);
      setData(
        (lama) =>
          lama && {
            ...lama,
            daftar: lama.daftar.filter((d) => d.id !== dok.id),
            po: faktur ? lama.po : lama.po.filter((d) => d.id !== dok.id),
          },
      );
      if (id || poAwal) router.replace(alamatDaftar);
      setLayar("daftar");
      setPesan(dok.nomor + " dihapus.");
    });
  }
  async function salinPO(d: Dok, items?: Baris[]) {
    const teks = (baris: Baris[]) =>
      [
        "Purchase Order " + d.nomor,
        namaSupplier(d.supplier),
        ...baris.map((b) =>
          [
            data?.bahan.find((x) => x.id === b.bahan)?.nama ?? "Bahan terhapus",
            b.jumlah + " " + b.satuan,
            ...(data?.izin ? [formatRupiah(subtotal(b))] : []),
          ].join(" · "),
        ),
        ...(data?.izin ? ["Total " + formatRupiah(d.total)] : []),
        ...(d.catatan ? ["Catatan: " + d.catatan] : []),
      ].join("\n");
    try {
      if (items) {
        await navigator.clipboard.writeText(teks(items));
      } else if (typeof ClipboardItem === "function") {
        // WebKit mengharuskan clipboard dipanggil saat klik, sebelum selesai memuat baris.
        const isi = barisDok("po", d).then((baris) => new Blob([teks(baris)], { type: "text/plain" }));
        await navigator.clipboard.write([new ClipboardItem({ "text/plain": isi })]);
      } else {
        await navigator.clipboard.writeText(teks(await barisDok("po", d)));
      }
    } catch {
      throw new Error("Teks PO gagal disalin. Coba lagi.");
    }
    setPesan("Teks " + d.nomor + " disalin.");
  }
  function voidDok() {
    setDialog("");
    void kerja(async () => {
      await jalankanCK(faktur ? "ck_void_faktur" : "ck_void_po", { id: dok.id, alasan_void: alasan.trim() });
      setDok({ ...dok, status: "Void", alasan });
      const fresh = await katalog(jenis);
      setData(fresh);
      const saved = fresh.daftar.find((d) => d.id === dok.id)!;
      setDok(saved);
      setRows(await barisDok(jenis, saved));
      setPesan("Dokumen berhasil di-Void.");
    });
  }
  const barangAktif = (data?.bahan ?? []).filter((b) => b.aktif);
  const hasilCari = barangAktif
    .filter(
      (b) =>
        (!kategori.length || kategori.includes(b.kategori)) &&
        (b.nama + " " + b.sku).toLowerCase().includes(cari.toLowerCase()),
    )
    .sort((a, b) => a.nama.localeCompare(b.nama, "id"));
  const semuaTerpilih = hasilCari.length > 0 && hasilCari.every((b) => pilihan.includes(b.id));
  const info = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (galat || pesan) info.current?.scrollIntoView({ block: "nearest" });
  }, [galat, pesan]);
  const daftarPO = data?.po.filter(bisaFaktur) ?? [];
  const namaSupplier = (id: string) => data?.supplier.find((s) => s.id === id)?.nama ?? "Supplier terhapus";
  const pemasok = data?.supplier.find((s) => s.id === dok.supplier);
  const tindakan = aksiDok(jenis, dok);
  const umpan = (
    <>
      {galat && (
        <p
          ref={info}
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 p-3 text-red-900 dark:border-red-900 dark:bg-red-950 dark:text-red-200"
        >
          {galat}
        </p>
      )}
      {pesan && (
        <p
          ref={info}
          role="status"
          className="flex items-center gap-2 rounded-lg border border-green-300 bg-green-50 p-3 text-green-900 dark:border-green-900 dark:bg-green-950 dark:text-green-200"
        >
          <CheckCircle2 className="size-4 shrink-0" />
          {pesan}
        </p>
      )}
    </>
  );
  if (id !== null && !data) {
    return (
      <Card className="bg-sidebar p-4 md:p-6">
        <h1 className="text-2xl font-bold tracking-tight">{judul}</h1>
        {galat ? (
          <>
            {umpan}
            <Link
              href={kembaliKe}
              className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft size={14} />
              {labelKembali}
            </Link>
          </>
        ) : (
          <p role="status">Memuat detail dokumen…</p>
        )}
      </Card>
    );
  }
  return (
    <div
      ref={pembungkus}
      className={
        layar === "daftar"
          ? "flex min-h-0 min-w-0 flex-1 flex-col gap-4"
          : "-mb-4 flex w-full min-w-0 max-w-invoice flex-1 flex-col gap-4"
      }
    >
      <div className={layar === "daftar" ? "flex min-h-0 flex-1 flex-col" : "hidden"}>
        <Daftar
          jenis={jenis}
          umpan={layar === "daftar" && umpan}
          judul={judul}
          buat={baru}
          pilihAksi={buka}
          data={data}
          status={status}
          sibuk={sibuk}
        />
      </div>
      {layar !== "daftar" && data && (
        <>
          <Link
            className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
            href={kembaliKe}
            onClick={(e) => {
              if (sibuk) {
                e.preventDefault();
                return;
              }
              if (id === null && !asalPO && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                kembali();
              }
            }}
          >
            <ArrowLeft size={14} />
            {labelKembali}
          </Link>
          <header className="flex items-center justify-between gap-1 sm:gap-2">
            <div className="flex min-w-0 flex-wrap items-center gap-1 sm:gap-2">
              <h1 className="text-2xl font-bold tracking-tight">{judul}</h1>
              <Status nilai={dok.status} />
            </div>
          </header>
          {umpan}
          <div className="flex flex-1 flex-col gap-4">
            <Card className="p4-kartu-isian bg-sidebar p-4 md:p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 id="info-dok" className="text-base font-semibold">
                  Informasi Dokumen
                </h2>
              </div>
              <FieldSet disabled={sibuk && !baca} aria-labelledby="info-dok">
                <FieldGroup className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {faktur &&
                    field(
                      "Sumber",
                      "sumber",
                      <Choice
                        id="sumber"
                        readOnly={baca}
                        value={pilihPO ? "po" : "manual"}
                        onChange={(v) => {
                          setPilihPO(v === "po");
                          sumber("");
                        }}
                        values={[
                          { name: "Tanpa PO", value: "manual" },
                          { name: "Dari PO", value: "po" },
                        ]}
                        disabled={sibuk}
                        placeholder="Pilih sumber"
                      />,
                    )}
                  {faktur &&
                    pilihPO &&
                    field(
                      "Purchase Order",
                      "sumber-po",
                      <>
                        <Choice
                          id="sumber-po"
                          readOnly={baca}
                          value={dok.po}
                          onChange={sumber}
                          values={(baca ? data.po.filter((d) => d.id === dok.po) : daftarPO).map((d) => ({
                            value: d.id,
                            name: d.nomor,
                          }))}
                          disabled={sibuk}
                          placeholder="Pilih PO final"
                        />
                        {!baca && !daftarPO.length && <p>Belum ada PO final. Simpan final PO dulu.</p>}
                      </>,
                    )}
                  {field(
                    "Supplier",
                    "supplier",
                    <Choice
                      readOnly={baca}
                      id="supplier"
                      value={dok.supplier}
                      onChange={(supplier) => ubah({ supplier })}
                      values={
                        baca
                          ? [{ name: pemasok?.nama ?? "—", value: dok.supplier }]
                          : data.supplier
                              .filter((s) => s.aktif || s.id === dok.supplier)
                              .map((s) => ({ name: s.nama, value: s.id }))
                      }
                      disabled={sibuk || baca || pilihPO}
                      placeholder="Pilih supplier"
                    />,
                  )}
                  {field(
                    "Tanggal",
                    "tanggal",
                    <Input
                      id="tanggal"
                      disabled={baca}
                      className="max-w-full"
                      type="date"
                      value={dok.tanggal}
                      onChange={(e) => ubah({ tanggal: e.target.value })}
                    />,
                  )}
                  {field(
                    "Nomor dokumen",
                    "nomor",
                    <Input id="nomor" disabled value={dok.nomor} placeholder="Otomatis saat disimpan" />,
                  )}
                  {faktur &&
                    field(
                      "No. Faktur Supplier",
                      "nomor-supplier",
                      <>
                        <Input
                          id="nomor-supplier"
                          maxLength={50}
                          disabled={baca}
                          value={baca ? dok.nomorSupplier || "—" : dok.nomorSupplier}
                          aria-describedby={baca ? undefined : "nomor-supplier-petunjuk"}
                          onChange={(e) => ubah({ nomorSupplier: e.target.value })}
                        />
                        {!baca && (
                          <p id="nomor-supplier-petunjuk" className="text-sm text-muted-foreground">
                            Boleh dikosongkan
                          </p>
                        )}
                      </>,
                    )}
                </FieldGroup>
              </FieldSet>
              {faktur && baca && (
                <dl aria-label="Detail supplier" className="grid gap-2 md:grid-cols-3">
                  {[
                    ["Alamat", pemasok?.alamat],
                    ["Kota", pemasok?.kota],
                    ["Telepon", pemasok?.telepon],
                  ].map(([label, nilai]) => (
                    <div key={label} className="min-w-0">
                      <dt className="text-muted-foreground">{label}</dt>
                      <dd className="wrap-break-word">{nilai?.trim() || "—"}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {dok.alasan && <p>Alasan Void · {dok.alasan}</p>}
            </Card>
            <Card className="p4-kartu-isian min-w-0 bg-sidebar p-4 md:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold">{faktur ? "Barang Diterima" : "Barang Dipesan"}</h2>
                {!baca && !pilihPO && (
                  <Button
                    variant="outline"
                    className="justify-self-start"
                    disabled={sibuk}
                    onClick={() => {
                      setPilihan(rows.map((b) => b.bahan));
                      setCari("");
                      setKategori([]);
                      setDialog("barang");
                    }}
                  >
                    <Plus className="size-4" />
                    Atur Barang
                  </Button>
                )}
              </div>
              {!rows.length && <p>{galat && lokasiGalat === "barang" ? galat : "Belum ada barang."}</p>}
              {faktur && rows.length > 0 && (
                <div
                  onScrollCapture={gulirTabel}
                  className="p4-beku min-w-0 overflow-hidden rounded-lg border bg-background"
                >
                  <Table
                    aria-label="Penerimaan Faktur"
                    tabIndex={0}
                    className="w-full focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring [&_td]:align-top lg:[&_th:not(:first-child)]:w-px"
                  >
                    <TableHeader className="bg-muted">
                      <TableRow>
                        <TableHead scope="col" className="lg:w-full">
                          Produk
                        </TableHead>
                        {data.izin && (
                          <TableHead scope="col" className="text-right">
                            Harga Beli (Rp)
                          </TableHead>
                        )}
                        <TableHead scope="col">Satuan</TableHead>
                        <TableHead scope="col" className="text-right">
                          Diterima
                        </TableHead>
                        {dariPO && (
                          <TableHead scope="col" className="text-right">
                            Sisa
                          </TableHead>
                        )}
                        {data.izin && (
                          <TableHead scope="col" className="text-right">
                            Total (Rp)
                          </TableHead>
                        )}
                        {!baca && !dariPO && (
                          <TableHead scope="col" className="sr-only">
                            Aksi
                          </TableHead>
                        )}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {rows.map((b, i) => {
                        const item = data.bahan.find((x) => x.id === b.bahan);
                        const nama = item?.nama ?? "Bahan terhapus";
                        const units = data.satuan.filter((s) => s.bahan_id === b.bahan);
                        const dasar = units.find((s) => s.urutan === 1)?.satuan ?? b.satuan;
                        const lengkap = dariPO && b.lalu >= (b.dipesan ?? 0);
                        const terkunci = baca || sibuk || lengkap;
                        const berlebih = !baca && dariPO && !!penerimaan.lines[i]?.error;
                        const sisa =
                          dok.status === "Void"
                            ? Math.max(0, (b.dipesan ?? 0) - b.lalu)
                            : (penerimaan.lines[i]?.remaining ?? 0);
                        const harga =
                          b.nominal !== undefined && angka(b.jumlah)
                            ? formatNumber((angka(b.nominal) ?? 0) / angka(b.jumlah)!)
                            : b.harga;
                        return (
                          <TableRow key={b.bahan} data-testid="baris-barang">
                            <TableCell className="w-44 min-w-36 max-w-44 whitespace-normal wrap-anywhere lg:w-full lg:max-w-none">
                              {baca || dariPO ? (
                                <span className="block max-w-40 font-medium lg:line-clamp-2 lg:max-w-none">
                                  {nama}
                                </span>
                              ) : (
                                <>
                                  <span id={"label-produk-" + i} className="sr-only">
                                    Produk
                                  </span>
                                  <Choice
                                    id={"material-" + i}
                                    labelId={"label-produk-" + i}
                                    value={b.bahan}
                                    placeholder="Pilih bahan"
                                    disabled={sibuk}
                                    triggerClassName="min-h-8 w-full py-1 whitespace-normal wrap-anywhere data-[size=default]:h-auto *:data-[slot=select-value]:block lg:*:data-[slot=select-value]:line-clamp-2"
                                    values={[
                                      { name: nama, value: b.bahan },
                                      ...data.bahan
                                        .filter((x) => x.aktif && !rows.some((r) => r.bahan === x.id))
                                        .map((x) => ({ name: x.nama, value: x.id })),
                                    ]}
                                    onChange={(id) => pilihBahan(b, id)}
                                  />
                                </>
                              )}
                              {dariPO && (
                                <p className="text-xs text-muted-foreground">
                                  Dipesan {formatNumber(b.dipesan ?? 0)} · Sudah diterima{" "}
                                  {formatNumber(b.lalu)}
                                </p>
                              )}
                            </TableCell>
                            {data.izin && (
                              <TableCell className="min-w-32 lg:min-w-0">
                                <Input
                                  id={"harga-" + i}
                                  aria-label="Harga Beli"
                                  className="text-right tabular-nums lg:w-28"
                                  disabled={terkunci}
                                  inputMode="decimal"
                                  value={uang(harga)}
                                  onChange={(e) =>
                                    baris(b.bahan, {
                                      harga: isian(e.target.value.replace(/^([−-]?)Rp/, "$1")),
                                      nominal: undefined,
                                    })
                                  }
                                />
                              </TableCell>
                            )}
                            <TableCell className="min-w-24 lg:min-w-0">
                              <span id={"label-unit-" + i} className="sr-only">
                                Satuan
                              </span>
                              <Choice
                                id={"unit-" + i}
                                labelId={"label-unit-" + i}
                                triggerClassName="w-full lg:w-24"
                                value={b.satuan}
                                readOnly={baca}
                                disabled={terkunci || dariPO}
                                placeholder="Pilih satuan"
                                values={[
                                  ...new Set([
                                    b.satuan,
                                    ...units.filter((s) => s.status === "aktif").map((s) => s.satuan!),
                                  ]),
                                ].map((u) => ({ name: u, value: u }))}
                                onChange={(v) => {
                                  const u = units.find((s) => s.satuan === v)!;
                                  baris(b.bahan, {
                                    satuan: v,
                                    faktor: u.konversi_ke_dasar!,
                                    harga: u.harga_beli == null ? "" : formatNumber(u.harga_beli),
                                    nominal: undefined,
                                  });
                                }}
                              />
                            </TableCell>
                            <TableCell className="min-w-28 lg:min-w-0">
                              <Input
                                id={"qty-" + i}
                                aria-label="Diterima"
                                className="text-right tabular-nums lg:w-24"
                                disabled={terkunci}
                                inputMode="decimal"
                                value={b.jumlah}
                                aria-invalid={berlebih || (!!galat && lokasiGalat === "qty-" + i)}
                                onChange={(e) => baris(b.bahan, { jumlah: isian(e.target.value) })}
                              />
                              {lengkap ? (
                                <p className="text-right text-xs text-muted-foreground">Lengkap</p>
                              ) : (
                                <p className="text-right text-xs text-muted-foreground">
                                  {formatNumber((angka(b.jumlah) ?? 0) * b.faktor)} {dasar}
                                </p>
                              )}
                              {berlebih && (
                                <p className="whitespace-normal text-xs text-red-900 lg:max-w-24 dark:text-red-200">
                                  Diterima melebihi sisa.
                                </p>
                              )}
                            </TableCell>
                            {dariPO && (
                              <TableCell className="min-w-24 lg:min-w-0">
                                <Input
                                  aria-label="Sisa"
                                  disabled
                                  className="text-right tabular-nums lg:w-24"
                                  value={formatNumber(sisa)}
                                />
                              </TableCell>
                            )}
                            {data.izin && (
                              <TableCell className="min-w-32 lg:min-w-0">
                                <Input
                                  id={"nominal-" + i}
                                  aria-label="Total (Rp)"
                                  className="text-right tabular-nums lg:w-28"
                                  disabled={terkunci}
                                  inputMode="decimal"
                                  value={
                                    baca
                                      ? formatRupiah(subtotal(b))
                                      : uang(b.nominal ?? (b.harga && formatNumber(subtotal(b))))
                                  }
                                  onChange={(e) =>
                                    baris(b.bahan, {
                                      nominal: isian(e.target.value.replace(/^([−-]?)Rp/, "$1")),
                                    })
                                  }
                                />
                              </TableCell>
                            )}
                            {!baca && !dariPO && (
                              <TableCell>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="size-8"
                                  disabled={sibuk}
                                  aria-label={"Hapus " + nama}
                                  onClick={() => setRows((lama) => lama.filter((r) => r.bahan !== b.bahan))}
                                >
                                  <Trash2 className="size-4" />
                                </Button>
                              </TableCell>
                            )}
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
              {!faktur &&
                rows.map((b, i) => {
                  const item = data.bahan.find((x) => x.id === b.bahan);
                  const units = data.satuan.filter((s) => s.bahan_id === b.bahan);
                  const dasar = units.find((s) => s.urutan === 1)?.satuan ?? b.satuan;
                  return (
                    <FieldSet
                      aria-labelledby={"barang-" + i}
                      data-testid="baris-barang"
                      key={b.bahan}
                      disabled={baca || sibuk}
                      className="min-w-0 rounded-lg border bg-background p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 id={"barang-" + i} className="font-semibold leading-6">
                          Barang {i + 1}
                        </h3>
                        {!baca && (
                          <Button
                            variant="outline"
                            className="invoice-remove mt-2"
                            disabled={baca || sibuk}
                            aria-label={"Hapus baris " + (i + 1)}
                            onClick={() => setRows(rows.filter((r) => r.bahan !== b.bahan))}
                          >
                            <Trash2 className="size-4" />
                            Hapus
                          </Button>
                        )}
                      </div>
                      {baca && (
                        <p>
                          Sisa {formatNumber(Math.max(0, (b.dipesan ?? 0) - b.lalu))} {b.satuan}
                        </p>
                      )}
                      <div className="grid min-w-0 grid-cols-2 gap-4 lg:grid-cols-[2fr_repeat(4,minmax(0,1fr))] [&>:first-child]:col-span-2 lg:[&>:first-child]:col-span-1">
                        {field(
                          "Bahan",
                          "material-" + i,
                          <Choice
                            readOnly={baca}
                            id={"material-" + i}
                            value={b.bahan}
                            disabled={baca || sibuk}
                            placeholder="Pilih bahan"
                            values={[
                              { name: item?.nama ?? "Bahan terhapus", value: b.bahan },
                              ...data.bahan
                                .filter((x) => x.aktif && !rows.some((r) => r.bahan === x.id))
                                .map((x) => ({ name: x.nama, value: x.id })),
                            ]}
                            onChange={(id) => pilihBahan(b, id)}
                          />,
                        )}
                        {field(
                          "Jumlah",
                          "qty-" + i,
                          <Input
                            id={"qty-" + i}
                            disabled={baca}
                            inputMode="decimal"
                            aria-invalid={!!galat && lokasiGalat === "qty-" + i}
                            value={b.jumlah}
                            onChange={(e) => baris(b.bahan, { jumlah: isian(e.target.value) })}
                          />,
                        )}
                        {field(
                          "Satuan",
                          "unit-" + i,
                          <Choice
                            readOnly={baca}
                            id={"unit-" + i}
                            value={b.satuan}
                            disabled={baca || sibuk}
                            values={[
                              ...new Set([
                                b.satuan,
                                ...units.filter((s) => s.status === "aktif").map((s) => s.satuan!),
                              ]),
                            ].map((u) => ({ name: u, value: u }))}
                            placeholder="Pilih satuan"
                            onChange={(v) => {
                              const u = units.find((s) => s.satuan === v)!;
                              baris(b.bahan, {
                                satuan: v,
                                faktor: u.konversi_ke_dasar!,
                                harga: u.harga_beli == null ? "" : formatNumber(u.harga_beli),
                                nominal: undefined,
                              });
                            }}
                          />,
                        )}
                        {data.izin &&
                          field(
                            "Harga satuan",
                            "harga-" + i,
                            <Input
                              id={"harga-" + i}
                              disabled={baca}
                              inputMode="decimal"
                              value={uang(
                                b.nominal !== undefined && angka(b.jumlah)
                                  ? formatNumber((angka(b.nominal) ?? 0) / angka(b.jumlah)!)
                                  : b.harga,
                              )}
                              onChange={(e) =>
                                baris(b.bahan, {
                                  harga: isian(e.target.value.replace(/^([−-]?)Rp/, "$1")),
                                  nominal: undefined,
                                })
                              }
                            />,
                          )}
                        {data.izin &&
                          field(
                            "Subtotal",
                            "subtotal-" + i,
                            <output id={"subtotal-" + i} className="flex h-8 items-center tabular-nums">
                              {formatRupiah(subtotal(b))}
                            </output>,
                          )}
                      </div>
                      <output>
                        Jumlah dasar · {formatNumber((angka(b.jumlah) ?? 0) * b.faktor)} {dasar}
                      </output>
                    </FieldSet>
                  );
                })}
            </Card>
            {(!baca || dok.catatan) && (
              <Card className="p4-kartu-isian bg-sidebar p-4 md:p-6">
                <h2 className="text-base font-semibold">
                  <label htmlFor="catatan">Catatan</label>
                </h2>
                <Textarea
                  id="catatan"
                  rows={4}
                  className="min-h-24 w-full"
                  disabled={baca || sibuk}
                  value={dok.catatan}
                  onChange={(e) => ubah({ catatan: e.target.value })}
                />
              </Card>
            )}
            <section
              aria-label="Ringkasan"
              className="sticky bottom-0 z-10 -mx-4 mt-auto grid gap-2 border-t bg-card px-4 pt-3 pb-[calc(--spacing(3)+env(safe-area-inset-bottom))] md:mx-0 md:grid-cols-[1fr_auto] md:items-center md:px-6"
            >
              <p className="flex flex-wrap items-center justify-between gap-x-2 md:justify-start">
                <span className="text-sm md:text-base">Total {faktur ? "faktur" : "pesanan"}</span>
                <output className="text-xl font-bold tabular-nums md:text-2xl">
                  {data.izin ? formatRupiah(baca ? dok.total : total) : rows.length + " barang"}
                </output>
              </p>
              <div className="grid grid-cols-2 gap-2 md:flex md:justify-end [&_button]:transition-none">
                {!baca ? (
                  <>
                    <Button variant="outline" disabled={sibuk} onClick={() => kirim(true)}>
                      Simpan Draf
                    </Button>
                    <Button disabled={sibuk || !!petunjuk} onClick={() => kirim(false)}>
                      Simpan Final
                    </Button>
                  </>
                ) : (
                  <>
                    {tindakan.includes("hapus") && (
                      <Button
                        variant="outline"
                        className="text-red-900 dark:text-red-200"
                        disabled={sibuk}
                        onClick={() => setDialog("hapus")}
                      >
                        Hapus
                      </Button>
                    )}
                    {tindakan.includes("ubah") && (
                      <Button
                        variant="outline"
                        disabled={sibuk}
                        onClick={() => {
                          setLayar("form");
                          setPesan("");
                          setGalat("");
                        }}
                      >
                        Ubah
                      </Button>
                    )}
                    {tindakan.includes("final") && (
                      <Button disabled={sibuk || !!petunjuk} onClick={() => siapkanFinal(dok, rows)}>
                        Simpan Final
                      </Button>
                    )}
                    {tindakan.includes("void") && (
                      <Button
                        variant="outline"
                        className="text-red-900 dark:text-red-200"
                        disabled={sibuk}
                        onClick={() => {
                          setAlasan("");
                          setDialog("void");
                        }}
                      >
                        Void
                      </Button>
                    )}
                    {tindakan.includes("cetak") && (
                      <Button variant="outline" disabled={sibuk} onClick={() => setDialog("cetak")}>
                        Cetak
                      </Button>
                    )}
                    {tindakan.includes("salin") && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="outline" disabled={sibuk}>
                            Tindakan <ChevronDown />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => void kerja(() => salinPO(dok, rows))}>
                            Salin teks
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                    {tindakan.includes("faktur") && (
                      <Button disabled={sibuk} onClick={() => buatFaktur(dok, true)}>
                        Buat Faktur Pembelian
                      </Button>
                    )}
                  </>
                )}
              </div>
              {(!baca || dok.status === "Draf") && petunjuk && (
                <p className="text-sm md:col-span-2">{petunjuk}</p>
              )}
            </section>
          </div>
          {tindakan.includes("cetak") && baca && <Cetak dok={dok} data={data} baris={rows} />}
        </>
      )}
      <Dialog
        open={dialog === "barang" || dialog === "void" || dialog === "cetak"}
        onOpenChange={(o) => {
          if (!o) setDialog("");
        }}
      >
        <DialogContent className={dialog === "barang" ? "min-w-0 sm:max-w-3xl" : undefined}>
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
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  aria-label="Cari barang"
                  placeholder="Cari nama atau SKU"
                  className="w-44 sm:w-56"
                  value={cari}
                  onChange={(e) => setCari(e.target.value)}
                />
                <ProductFilter
                  label="Kategori"
                  values={[...new Set(barangAktif.map((b) => b.kategori))].sort((a, b) =>
                    a.localeCompare(b, "id"),
                  )}
                  selected={kategori}
                  onChange={setKategori}
                />
              </div>
              <div
                onScrollCapture={gulirTabel}
                className="p4-beku p4-picker min-w-0 overflow-hidden rounded-lg border [&>[data-slot=table-container]]:max-h-[40dvh]"
              >
                <Table aria-label="Pilih barang">
                  <TableHeader className="sticky top-0 z-10 bg-muted">
                    <TableRow>
                      <TableHead>
                        <input
                          aria-label="Pilih semua hasil"
                          type="checkbox"
                          checked={semuaTerpilih}
                          ref={(el) => {
                            if (el)
                              el.indeterminate =
                                !semuaTerpilih && hasilCari.some((b) => pilihan.includes(b.id));
                          }}
                          onChange={(e) =>
                            setPilihan(
                              e.target.checked
                                ? [...new Set([...pilihan, ...hasilCari.map((b) => b.id)])]
                                : pilihan.filter((id) => !hasilCari.some((b) => b.id === id)),
                            )
                          }
                        />
                      </TableHead>
                      {["Nama", "SKU", "Kategori", "Satuan"].map((c) => (
                        <TableHead key={c}>{c}</TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {hasilCari.map((b) => (
                      <TableRow key={b.id}>
                        <TableCell>
                          <input
                            type="checkbox"
                            aria-label={b.nama + " " + b.sku}
                            checked={pilihan.includes(b.id)}
                            onChange={(e) =>
                              setPilihan(
                                e.target.checked ? [...pilihan, b.id] : pilihan.filter((id) => id !== b.id),
                              )
                            }
                          />
                        </TableCell>
                        <TableCell className="max-w-40 whitespace-normal">{b.nama}</TableCell>
                        <TableCell>{b.sku}</TableCell>
                        <TableCell>{b.kategori}</TableCell>
                        <TableCell>
                          {data?.satuan
                            .filter((u) => u.bahan_id === b.id && u.status === "aktif")
                            .map((u) => u.satuan)
                            .join(", ")}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <p>{pilihan.length} dipilih</p>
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
      <AlertDialog
        open={dialog === "hapus"}
        onOpenChange={(v) => {
          if (!v) setDialog("");
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Draf {judul}</AlertDialogTitle>
            <AlertDialogDescription>
              Draf {dok.nomor} dan riwayatnya akan dihapus permanen. Lanjutkan?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-900 text-background hover:bg-red-800 dark:bg-red-300 dark:hover:bg-red-200"
              onClick={hapusDok}
            >
              Ya, Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog
        open={dialog === "final"}
        onOpenChange={(v) => {
          if (!v) setDialog("");
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Simpan {judul}</AlertDialogTitle>
            <AlertDialogDescription>
              {namaSupplier(dok.supplier)} · {rows.length} baris barang. {judul} akan disimpan dan tidak bisa
              diubah lagi. Lanjutkan?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={() => kirim(false)}>Ya, Simpan</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
