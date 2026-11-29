"use client";
import { bacaCacheDaftar, segarkanCacheDaftar } from "../_bersama/cache-ck";
import { useInfoTelatInput } from "../_bersama/info-telat-input";

import { GalatMuat, KerangkaMuat, useVersiSesiCK } from "../_bersama/muat";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { lazy, Suspense, useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { galatKoneksiCK, jalankanCK } from "@ssn/db";
import { formatNumber, invoiceSubtotal, parseNonNegativeNumber, purchaseOrder } from "@ssn/domain";
import { Card } from "../../gaya/b/_ui/card";
import { Field, FieldLabel } from "../../gaya/b/_ui/field";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { usePagingDetail } from "../_bersama/paging-detail";
import { KepalaDetail } from "../_bersama/kepala-detail";
import { Daftar } from "./daftar";

import { bisaFaktur, aksiDok, hariIni, hapusDraf, barisDok, barisPO, katalog, daftarPO as ambilPO, masterPembelian, type AksiDok, type Baris, type Dok, type Jenis, type Katalog } from "./data";

const IsianPembelian = lazy(() => import("./isian-pembelian"));

const angka = parseNonNegativeNumber;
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

function usePembelian({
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
  const [master, setMaster] = useState<Awaited<ReturnType<typeof masterPembelian>>>();
  const [poPilihan, setPoPilihan] = useState<Dok[]>([]);
  const katalogIsian = data && { ...master, ...data, bahan: master?.bahan ?? [], satuan: master?.satuan ?? [] };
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
        const [items, sumberPO, bahan] = await Promise.all([
          barisDok(jenis, dokumen), dokumen.po ? ambilPO(dokumen.po) : [], masterPembelian(),
        ]);
        if (!aktif) return;
        setMaster(bahan);
        setPoPilihan(sumberPO);
        setPilihPO(!!dokumen.po);
        setDok(dokumen);
        setRows(items);
        setLayar("detail");
      }
      if (jenis === "faktur" && poAwal !== null && id === null) {
        const [pemasok, pilihan] = await Promise.all([masterPembelian(), ambilPO()]);
        const po = pilihan.find((d) => d.id === poAwal && bisaFaktur(d));
        const items = po ? await barisPO(po.id, true) : [];
        if (!aktif) return;
        setMaster(pemasok);
        setPoPilihan(pilihan);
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
      if (aktif) {
        setMaster(master);
        setData((lama) => lama && { ...lama, izin: master.izin, supplier: master.supplier });
      }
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
    const k = await segarkanCacheDaftar(cacheDaftar, () => katalog(jenis));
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
    ? "/central-kitchen/inventori-stok/?stok=" + encodeURIComponent(stok!)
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
      const [items, sumberPO, bahan] = await Promise.all([
        barisDok(jenis, d),
        d.po ? ambilPO(aksi === "ubah" ? undefined : d.po) : [],
        masterPembelian(),
      ]);
      setPoPilihan(sumberPO);
      setMaster(bahan);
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
    setPoPilihan([]);
    setDok(kosong());
    setRows([]);
    setLayar("form");
    setGalat("");
    setPesan("");
  }

  function pilihSumber(pakaiPO: boolean) {
    setPilihPO(pakaiPO);
    void kerja(async () => {
      if (pakaiPO) setPoPilihan(await ambilPO());
      ubah({ po: "", supplier: "" });
      setRows([]);
    }, () => pilihSumber(pakaiPO));
  }
  function sumber(id: string) {
    void kerja(async () => {
      const po = poPilihan.find((d) => d.id === id);
      const items = po ? await barisPO(id, true) : [];
      ubah({ po: id, supplier: po?.supplier ?? "" });
      setRows(items);
    }, () => sumber(id));
  }
  function simpanBarang() {
    const berikut = pilihan.flatMap<Baris>((id) => {
      const lama = rows.find((b) => b.bahan === id);
      if (lama) return [lama];
      const unit = katalogIsian?.satuan.find((s) => s.bahan_id === id && s.urutan === 1);
      if (!unit?.satuan || !katalogIsian?.bahan.some((b) => b.id === id && b.aktif)) return [];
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
    const unit = katalogIsian?.satuan.find((s) => s.bahan_id === id && s.urutan === 1);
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
      setData((lama) => lama && { ...lama, daftar: [
        baru, ...lama.daftar.filter((d) => d.id !== baru.id),
      ].sort((a, b) => b.tanggal.localeCompare(a.tanggal) || b.nomor.localeCompare(a.nomor)) });
      setPesan([baru.nomor + " tersimpan.", ...hasil.peringatan].join(" "));
      setVersiSegar((v) => v + 1);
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
  const barangAktif = (katalogIsian?.bahan ?? []).filter((b) => b.aktif);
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
  const daftarPO = poPilihan.filter(bisaFaktur);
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
  return {
    isian: {
    alasan, asalPO, baca, barangAktif, baris, batal, buatFaktur,
    cari, daftarPO, dariPO, data, dialog, dok, faktur,
    field, galat, halamanBarang, hapusDok, hasilCari, id, infoTelat,
    judul, katalogIsian, kategori, kembali, kembaliKe, kerja, kirim,
    labelKembali, layar, lokasiGalat, namaSupplier, pemasok, penerimaan, petunjuk,
    pilihBahan, pilihPO, pilihSumber, pilihan, poPilihan, rows, semuaTerpilih,
    setAlasan, setCari, setDialog, setGalat, setKategori, setLayar, setPesan,
    setPilihan, setPoPilihan, setRows, setVersiPemilih, siapkanFinal, sibuk, simpanBarang,
    sumber, tindakan, total, ubah, umpan, voidDok,
    },
    aksiMuat, baru, buka, data, galat, galatMuat, id,
    jenis, judul, kembaliKe, kolomBarang, labelKembali, layar, menyegarkan,
    pembungkus, poAwal, sibuk, status, umpan,
  };
}

export type IsianPembelianProps = ReturnType<typeof usePembelian>["isian"];

function LayarPembelian(props: Parameters<typeof usePembelian>[0]) {
  const {
    isian,
    aksiMuat, baru, buka, data, galat, galatMuat, id,
    jenis, judul, kembaliKe, kolomBarang, labelKembali, layar, menyegarkan,
    pembungkus, poAwal, sibuk, status, umpan,
  } = usePembelian(props);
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
        <Suspense fallback={<KerangkaMuat kolom={kolomBarang} />}>
          <IsianPembelian {...isian} />
        </Suspense>
      )}
    </div>
  );
}
