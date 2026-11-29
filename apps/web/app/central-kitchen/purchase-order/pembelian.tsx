"use client";
import { bacaCacheDaftar, segarkanCacheDaftar } from "../_bersama/cache-ck";
import { tombolUtamaHP } from "../_bersama/tabel";
import { SatuanTersimpan } from "../_bersama/isian";
import { InfoTelatInput, useInfoTelatInput } from "../_bersama/info-telat-input";

import { GalatMuat, KerangkaMuat, useVersiSesiCK } from "../_bersama/muat";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { galatKoneksiCK, jalankanCK } from "@ssn/db";
import {
  formatNumber,
  formatRupiah,
  invoiceSubtotal,
  parseNonNegativeNumber,
  purchaseOrder,
} from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { Input } from "../../gaya/b/_ui/input";
import { InputAngka } from "../_bersama/input-angka";
import { Card } from "../../gaya/b/_ui/card";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { Field, FieldLabel, FieldGroup, FieldSet } from "../../gaya/b/_ui/field";
import { Pilihan, pilihanSatuan } from "../_bersama/pilihan";
import { PilihTanggal } from "../_bersama/pilih-tanggal";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TeksSel, kolomNamaBarang } from "../_bersama/tabel-dasar";
import { ArrowLeft, CheckCircle2, Plus, Trash2 } from "lucide-react";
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
import { usePagingDetail } from "../_bersama/paging-detail";
import { KepalaDetail, nomorOtomatis } from "../_bersama/kepala-detail";
import { Daftar, gulirTabel } from "./daftar";

import {
  bisaFaktur,
  aksiDok,
  hariIni,
  hapusDraf,
  barisDok,
  barisPO,
  katalog,
  masterPembelian,
  type AksiDok,
  type Baris,
  type Dok,
  type Jenis,
  type Katalog,
} from "./data";
import { Cetak } from "./cetak";
import { TindakanCetak, tanggalPesanWA } from "../_bersama/kirim-wa";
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
    <Pilihan id={id} labelledBy={labelId} value={value} ubah={onChange} disabled={disabled}
      placeholder={placeholder} className={triggerClassName}
      opsi={values.map((item) => ({ label: item.name, value: item.value }))} />
  );
}

const angka = parseNonNegativeNumber;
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
    <Suspense fallback={<KerangkaMuat kolom={["Nomor", "Tanggal", "Status", "Supplier", "Aksi"]} />}>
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
  const cacheDaftar = "pembelian:" + jenis;
  const [data, setData] = useState(() => id || poAwal ? undefined : bacaCacheDaftar<Katalog>(cacheDaftar));
  const [menyegarkan, setMenyegarkan] = useState(true);
  const [galatMuat, setGalatMuat] = useState("");
  const [versiMuat, setVersiMuat] = useState(0);
  const [versiSegar, setVersiSegar] = useState(0);
  const [aksiMuat, setAksiMuat] = useState<{ ulang: () => void; sibuk: boolean }>();
  const sesi = useVersiSesiCK();
  const versiTerakhir = useRef({ sesi, versiSegar });
  const [dok, setDok] = useState<Dok>(kosong);
  const [rows, setRows] = useState<Baris[]>([]);
  const halamanBarang = usePagingDetail(rows);
  const [layar, setLayar] = useState<"daftar" | "form" | "detail">("daftar");
  const [dialog, setDialog] = useState<"" | "barang" | "final" | "void" | "cetak" | "hapus">("");
  const infoTelat = useInfoTelatInput(
    faktur && dialog === "final" ? dok.tanggal : "",
    rows.filter((b) => (angka(b.jumlah) ?? 0) > 0).map((b) => b.bahan),
  );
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
      const k = await segarkanCacheDaftar(cacheDaftar, () => katalog(jenis));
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
    void Promise.resolve().then(() => {
      if (!aktif) return;
      setMenyegarkan(true);
      return muat();
    }).catch((e: unknown) => {
      if (aktif) setGalatMuat(e instanceof Error && e.message.includes(galatKoneksiCK)
        ? galatKoneksiCK : "Data pembelian gagal dimuat. Muat ulang halaman.");
    }).finally(() => { if (aktif) setMenyegarkan(false); });
    return () => {
      aktif = false;
    };
  }, [cacheDaftar, jenis, id, judul, poAwal, versiMuat]);
  const dalamForm = layar === "form";
  const [versiPemilih, setVersiPemilih] = useState(0);
  useEffect(() => {
    if (!dalamForm) return;
    let aktif = true;
    void masterPembelian().then((master) => {
      if (aktif) setData((lama) => lama && { ...lama, ...master });
    }).catch(() => {
      // Pertahankan isian dan coba lagi saat pemilih atau formulir dibuka.
    });
    return () => { aktif = false; };
  }, [dalamForm, versiPemilih, sesi]);

  const terapkanDetailSegar = useEffectEvent((awal: Dok, d: Dok, items: Baris[]) => {
    if (layar !== "detail" || dialog || kunci.current || dok !== awal) return;
    setDok(d);
    setRows(items);
  });
  const segarkan = useEffectEvent(async (aktif: () => boolean) => {
    if (!data) {
      setVersiMuat((v) => v + 1);
      return;
    }
    const k = await katalog(jenis);
    if (!aktif()) return;
    setData((lama) => lama === data ? k : lama);
    if (layar !== "detail" || dialog || kunci.current) return;
    const d = k.daftar.find((item) => item.id === dok.id);
    if (!d) return;
    const items = await barisDok(jenis, d);
    if (aktif()) terapkanDetailSegar(dok, d, items);
  });
  useEffect(() => {
    if (versiTerakhir.current.sesi === sesi && versiTerakhir.current.versiSegar === versiSegar) return;
    versiTerakhir.current = { sesi, versiSegar };
    let aktif = true;
    segarkan(() => aktif).then(
      () => { if (aktif) setGalatMuat(""); },
      (e: unknown) => {
        if (aktif) setGalatMuat(e instanceof Error ? e.message : "Gagal memuat data.");
      },
    );
    return () => { aktif = false; };
  }, [sesi, versiSegar]);
  function ulangMuat() {
    setGalatMuat("");
    if (data) setVersiSegar((v) => v + 1);
    else setVersiMuat((v) => v + 1);
  }
  async function kerja(fn: () => Promise<void>, ulang?: () => void) {
    if (kunci.current) return;
    kunci.current = true;
    setSibuk(true);
    setAksiMuat(ulang ? { ulang, sibuk: true } : undefined);
    setLokasiGalat("");
    setGalat("");
    setPesan("");
    try {
      await fn();
      setAksiMuat(undefined);
    } catch (e) {
      const pesan = e instanceof Error ? e.message : "Permintaan gagal. Coba lagi.";
      setAksiMuat(ulang && pesan.includes(galatKoneksiCK) ? { ulang, sibuk: false } : undefined);
      setGalat(pesan);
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
    }, () => buka(d, aksi));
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
    }, () => sumber(id));
  }
  function simpanBarang() {
    const berikut = pilihan.flatMap<Baris>((id) => {
      const lama = rows.find((b) => b.bahan === id);
      if (lama) return [lama];
      const unit = data?.satuan.find((s) => s.bahan_id === id && s.urutan === 1);
      if (!unit?.satuan || !data?.bahan.some((b) => b.id === id && b.aktif)) return [];
      return [{
        bahan: id,
        satuan: unit.satuan,
        harga: unit.harga_beli == null ? "" : formatNumber(unit.harga_beli),
        jumlah: "",
        lalu: 0,
        faktor: 1,
      }];
    });
    setRows(berikut);
    setDialog("");
    setGalat(berikut.length < pilihan.length ? "Sebagian barang yang dipilih sudah tidak tersedia." : "");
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
      const [fresh, barisTersimpan] = await Promise.all([katalog(jenis), barisDok(jenis, baru)]);
      setData(fresh);
      setDok(fresh.daftar.find((d) => d.id === baru.id) ?? baru);
      setRows(barisTersimpan);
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
  const kolomBarang = [faktur ? "Produk" : "Bahan", faktur ? "Harga Beli (Rp)" : "Harga Satuan (Rp)", "Satuan", faktur ? "Diterima" : "Jumlah", ...(dariPO ? ["Sisa"] : []), faktur ? "Total (Rp)" : "Subtotal (Rp)"];
  const umpan = (
    <>
      {galatMuat && <GalatMuat galat={galatMuat} coba={ulangMuat} />}
      {galat && aksiMuat ? <GalatMuat galat={galat} coba={aksiMuat.ulang} /> : galat && (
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
  if ((id !== null || poAwal !== null) && !data) {
    return (
      <Card className="bg-sidebar p-4 md:p-6">
        <KepalaDetail judul={judul} kembali={
          <Link href={kembaliKe} className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft size={14} />
            {labelKembali}
          </Link>
        } />
        {galat || galatMuat ? umpan : (
          <KerangkaMuat kolom={kolomBarang} />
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
          memuat={menyegarkan && !galatMuat}
          status={status}
          sibuk={sibuk}
        />
      </div>
      {aksiMuat?.sibuk && <KerangkaMuat kolom={kolomBarang} />}
      {layar !== "daftar" && data && (
        <>
          <KepalaDetail judul={judul} status={dok.status} identitas={dok.nomor || nomorOtomatis} kembali={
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
          } />
          {!faktur && baca && tindakan.includes("cetak") && <div className="flex justify-end">
            <TindakanCetak cetak={() => setDialog("cetak")}
              voidDokumen={tindakan.includes("void") ? () => { setAlasan(""); setDialog("void"); } : undefined} dokumen={{
              judul: "Kirim " + dok.nomor + " ke WhatsApp",
              namaPenerima: namaSupplier(dok.supplier),
              telepon: pemasok?.telepon,
              pesan: "Halo " + namaSupplier(dok.supplier) + ",\nberikut Purchase Order " + dok.nomor +
                " tanggal " + tanggalPesanWA(dok.tanggal) + " (" + rows.length + " barang" +
                (data.izin ? ", total " + formatRupiah(dok.total) : "") + ").\n" +
                "Mohon dikonfirmasi. Terima kasih.\n— Snara Food Central Kitchen",
              berkas: dok.nomor.replaceAll("/", "-") + ".pdf",
              tampilanCetak: ".po-cetak",
            }} />
          </div>}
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
                    <PilihTanggal id="tanggal" disabled={baca} nilai={dok.tanggal}
                      ubah={(tanggal) => ubah({ tanggal })} />,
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
                      setVersiPemilih((v) => v + 1);
                      setDialog("barang");
                    }}
                  >
                    <Plus className="size-4" />
                    Atur Barang
                  </Button>
                )}
              </div>
              {!rows.length && <p>{galat && lokasiGalat === "barang" ? galat : "Belum ada barang."}</p>}
              {rows.length > 0 && (
                <div
                  onScrollCapture={gulirTabel}
                  className="p4-beku min-w-0 overflow-hidden rounded-lg border bg-background"
                >
                  <Table
                    aria-label={faktur ? "Penerimaan Faktur" : "Barang Dipesan"}
                    tabIndex={0}
                    className="w-full focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring [&_td]:align-top lg:[&_th:not(:first-child)]:w-px"
                  >
                    <TableHeader className="bg-muted">
                      <TableRow>
                        <TableHead scope="col" className={kolomNamaBarang}>
                          {faktur ? "Produk" : "Bahan"}
                        </TableHead>
                        {data.izin && (
                          <TableHead scope="col" angka>
                            {faktur ? "Harga Beli (Rp)" : "Harga Satuan (Rp)"}
                          </TableHead>
                        )}
                        <TableHead scope="col" className="lg:w-full!">Satuan</TableHead>
                        <TableHead scope="col" angka>
                          {faktur ? "Diterima" : "Jumlah"}
                        </TableHead>
                        {dariPO && (
                          <TableHead scope="col" angka>
                            Sisa
                          </TableHead>
                        )}
                        {data.izin && (
                          <TableHead scope="col" angka>
                            {faktur ? "Total (Rp)" : "Subtotal (Rp)"}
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
                      {halamanBarang.baris.map((b) => {
                        const i = rows.indexOf(b);
                        const item = data.bahan.find((x) => x.id === b.bahan);
                        const nama = item?.nama ?? "Bahan terhapus";
                        const units = data.satuan.filter((s) => s.bahan_id === b.bahan);
                        const dasar = units.find((s) => s.urutan === 1)?.satuan ?? b.satuan;
                        const faktor = baca || dariPO ? b.faktor
                          : units.find((s) => s.satuan === b.satuan)?.konversi_ke_dasar ?? b.faktor;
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
                        const keterangan = dariPO
                          ? `Dipesan ${formatNumber(b.dipesan ?? 0)} · Sudah diterima ${formatNumber(b.lalu)}`
                          : !faktur && baca
                            ? `Sisa ${formatNumber(Math.max(0, (b.dipesan ?? 0) - b.lalu))} ${b.satuan}`
                            : "";
                        return (
                          <TableRow key={b.bahan} data-testid="baris-barang">
                            <TableCell className={kolomNamaBarang}>
                              {baca || dariPO ? (
                                <div className="flex h-9 min-w-0 flex-col justify-center">
                                  <TeksSel className="block max-w-32 leading-5 font-medium lg:max-w-80">{nama}</TeksSel>
                                  {keterangan && (
                                    <TeksSel className="block max-w-32 text-xs leading-4 text-muted-foreground lg:max-w-80">
                                      {keterangan}
                                    </TeksSel>
                                  )}
                                </div>
                              ) : (
                                <>
                                  <span id={"label-produk-" + i} className="sr-only">
                                    {faktur ? "Produk" : "Bahan"}
                                  </span>
                                  <Choice
                                    id={"material-" + i}
                                    labelId={"label-produk-" + i}
                                    value={b.bahan}
                                    placeholder="Pilih bahan"
                                    disabled={sibuk}
                                    triggerClassName="w-full max-w-32 lg:max-w-82"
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
                            </TableCell>
                            {data.izin && (
                              <TableCell angka className="min-w-32 lg:min-w-0">
                                <InputAngka
                                  id={"harga-" + i}
                                  aria-label={faktur ? "Harga Beli" : "Harga satuan"}
                                  className="text-right tabular-nums lg:w-28"
                                  disabled={terkunci}
                                  desimal={3} uang
                                  value={uang(harga)}
                                  ubah={(nilai) =>
                                    baris(b.bahan, {
                                      harga: nilai,
                                      nominal: undefined,
                                    })
                                  }
                                />
                              </TableCell>
                            )}
                            <TableCell className="min-w-24 lg:min-w-0">
                              {baca ? <SatuanTersimpan nilai={b.satuan} /> : (
                                <>
                                  <span id={"label-unit-" + i} className="sr-only">
                                    Satuan
                                  </span>
                                  <Choice
                                    id={"unit-" + i}
                                    labelId={"label-unit-" + i}
                                    triggerClassName={pilihanSatuan}
                                    value={b.satuan}
                                    disabled={terkunci || dariPO}
                                    placeholder="Pilih satuan"
                                    values={[
                                      ...new Set([
                                        b.satuan,
                                        ...units.filter((s) => s.status === "aktif").map((s) => s.satuan!),
                                      ]),
                                    ].map((u) => ({ name: u, value: u }))}
                                    onChange={(v) => {
                                      const u = units.find((s) => s.satuan === v);
                                      if (!u) return;
                                      baris(b.bahan, {
                                        satuan: v,
                                        faktor: u.konversi_ke_dasar!,
                                        harga: u.harga_beli == null ? "" : formatNumber(u.harga_beli),
                                        nominal: undefined,
                                      });
                                    }}
                                  />
                                </>
                              )}
                            </TableCell>
                            <TableCell className="min-w-28 lg:min-w-0">
                              <div className={faktur
                                ? "ml-auto flex w-36 max-w-full flex-wrap items-center justify-end gap-x-2 gap-y-1 lg:w-48"
                                : "flex items-center gap-2"}>
                                <InputAngka
                                  title={b.jumlah}
                                  id={"qty-" + i}
                                  aria-label={faktur ? "Diterima" : "Jumlah"}
                                  className={"text-right tabular-nums " + (faktur ? "w-24 shrink-0" : "lg:w-24")}
                                  disabled={terkunci}
                                  desimal={3}
                                  value={b.jumlah}
                                  aria-invalid={berlebih || (!!galat && lokasiGalat === "qty-" + i)}
                                  ubah={(nilai) => baris(b.bahan, { jumlah: nilai })}
                                />
                                {lengkap ? (
                                  <p className="text-right text-xs text-muted-foreground">Lengkap</p>
                                ) : b.satuan !== dasar && (
                                  <p className={"text-right text-xs text-muted-foreground" +
                                    (faktur ? " min-w-0 max-w-full whitespace-normal wrap-anywhere" : "")}>
                                    = {formatNumber((angka(b.jumlah) ?? 0) * faktor)} {dasar}
                                  </p>
                                )}
                                {berlebih && (
                                  <p className="basis-full whitespace-normal text-right text-xs text-destructive">
                                    Diterima melebihi sisa.
                                  </p>
                                )}
                              </div>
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
                              <TableCell angka className="min-w-32 lg:min-w-0">
                                {!faktur ? (
                                  <output aria-label="Subtotal" className="flex h-9 items-center justify-end tabular-nums lg:w-28">
                                    {formatRupiah(subtotal(b))}
                                  </output>
                                ) : (
                                  <InputAngka
                                    id={"nominal-" + i}
                                    aria-label="Total (Rp)"
                                    className="text-right tabular-nums lg:w-28"
                                    disabled={terkunci}
                                    desimal={3} uang
                                    value={
                                      baca
                                        ? formatRupiah(subtotal(b))
                                        : uang(b.nominal ?? (b.harga && formatNumber(subtotal(b))))
                                    }
                                    ubah={(nilai) =>
                                      baris(b.bahan, {
                                        nominal: nilai,
                                      })
                                    }
                                  />
                                )}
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
                                  <Trash2 className="size-4 text-destructive" />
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
              {halamanBarang.paging}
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
                    <Button className={tombolUtamaHP} disabled={sibuk || !!petunjuk} onClick={() => kirim(false)}>
                      Simpan Final
                    </Button>
                  </>
                ) : (
                  <>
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
                      <Button className={tombolUtamaHP + " max-md:col-start-2"} disabled={sibuk || !!petunjuk} onClick={() => siapkanFinal(dok, rows)}>
                        Simpan Final
                      </Button>
                    )}
                    {tindakan.includes("cetak") && (
                      <Button variant="outline" disabled={sibuk} onClick={() => setDialog("cetak")}>
                        Cetak
                      </Button>
                    )}
                    {tindakan.includes("faktur") && (
                      <Button className="max-md:col-start-2 max-md:whitespace-normal" disabled={sibuk} onClick={() => buatFaktur(dok, true)}>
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
                        <TableCell>{b.nama}</TableCell>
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
          {faktur && dialog === "final" && <InfoTelatInput hasil={infoTelat} />}
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={faktur && (infoTelat.menyegarkan || !!infoTelat.galat)}
              onClick={() => kirim(false)}
            >
              Ya, Simpan
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
