"use client";
import { bacaCacheDaftar, segarkanCacheDaftar } from "../_bersama/cache-ck";
import { useInfoTelatInput } from "../_bersama/info-telat-input";

import { GalatMuat, KerangkaMuat, useVersiSesiCK } from "../_bersama/muat";
import Link from "next/link";
import { alamatLaporanPembayaran } from "../../_finance/alamat-pembayaran-supplier";
import { useRouter, useSearchParams } from "next/navigation";
import { lazy, Suspense, useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { galatKoneksiCK, jalankanCK } from "@ssn/db";
import { cocokkanNota, type HasilNota, formatNumber, invoiceSubtotal, parseNonNegativeNumber, purchaseOrder } from "@ssn/domain";
import { bolehBayarSupplier, bolehKelolaPembelian, labelPeran } from "@ssn/domain/peran";
import { useAkses } from "../../masuk/sesi";
import { Card } from "../../gaya/b/_ui/card";
import { Field, FieldLabel } from "../../gaya/b/_ui/field";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { usePagingDetail } from "../_bersama/paging-detail";
import { KepalaDetail } from "../_bersama/kepala-detail";
import { Daftar } from "./daftar";
import { formHalaman } from "../_bersama/kelas-tabel";

import { bisaFaktur, aksiDok, hariIni, hapusDraf, barisDok, barisPO, katalog, daftarPO as ambilPO, masterPembelian, periksaKirimPO, statusNotaFaktur, isiPenerimaan, hargaAwalPO, type AksiDok, type Baris, type Dok, type Jenis, type Katalog } from "./data";

import { alamatCekHarga, bacaNota, storageNota } from "../faktur-pembelian/data-nota";
import { unggahNota } from "../faktur-pembelian/foto-nota";
import { pesanGalatTanggalAmbil, usePengambilan } from "../faktur-pembelian/pengambilan";

const IsianPembelian = lazy(() => import("./isian-pembelian"));

const angka = parseNonNegativeNumber;
function subtotal(b: Baris) {
  if (b.nilaiTersimpan !== undefined) return b.nilaiTersimpan;
  return b.nominal !== undefined ? Math.round(angka(b.nominal) ?? 0) : invoiceSubtotal(b.jumlah, b.harga);
}
function hitungPenerimaan(rows: Baris[]) {
  return purchaseOrder(
    Object.fromEntries(rows.map((b) => [b.bahan, b.dipesanDasar ?? 0])),
    "Final",
    [{ id: "sebelum", state: "Final", amounts: Object.fromEntries(rows.map((b) => [b.bahan, b.laluDasar ?? 0])) }],
    Object.fromEntries(rows.map((b) => [b.bahan, isiPenerimaan(b).jumlahDasar])),
  );
}
function pesanValidasiPenerimaan(dariPO: boolean, hasil: ReturnType<typeof hitungPenerimaan>) {
  if (!dariPO || hasil.canSave) return "";
  return hasil.lines.some((b) => b.error)
    ? "Diterima melebihi sisa."
    : "Isi Diterima pada minimal satu barang.";
}
function pesanBarangNonaktif(nama: string) {
  return nama + " sudah tidak aktif. Hapus barisnya dulu.";
}
function pesanGalatPembelian(galat: unknown) {
  if (!(galat instanceof Error)) return "Permintaan gagal. Coba lagi.";
  const sebab = galat.cause as { code?: string; message?: string; details?: string } | undefined;
  if (sebab?.message === "BARANG_TIDAK_AKTIF" && sebab.details) {
    try {
      const { nama } = JSON.parse(sebab.details);
      if (typeof nama === "string") return pesanBarangNonaktif(nama);
    } catch { /* Pesan bawaan tetap berlaku bila rincian tidak valid. */ }
  }
  return pesanGalatTanggalAmbil(sebab) ?? galat.message;
}
function kosong(): Dok {
  return {
    id: "",
    nomor: "",
    nomorSupplier: "",
    barang: null,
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
    <Suspense fallback={<KerangkaMuat kolom={["Nomor", "Tanggal", "Supplier", "Barang", "Total barang", "Status", "Aksi"]} />}>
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
  const asalBayar = params.get("asal") === "bayar";
  return (
    <LayarPembelian
      key={params.toString() + jenis}
      jenis={jenis}
      id={id}
      stok={stok}
      poAwal={po}
      detailPO={detailPO}
      asalBayar={asalBayar}
      laporanBayar={jenis === "faktur" && asalBayar ? params.get("laporan") : null}
    />
  );
}

function usePembelian({
  jenis,
  id,
  stok,
  poAwal,
  detailPO,
  asalBayar,
  laporanBayar,
}: {
  jenis: Jenis;
  id: string | null;
  stok: string | null;
  poAwal: string | null;
  detailPO: boolean;
  asalBayar: boolean;
  laporanBayar: string | null;
}) {
  const router = useRouter();
  const akses = useAkses();
  const kelolaPembelian = akses.status === "aktif" && bolehKelolaPembelian(akses.peran);
  const finance = akses.status === "aktif" && akses.peran === "finance";
  const bolehBayar = akses.status === "aktif" && bolehBayarSupplier(akses.peran);
  const faktur = jenis === "faktur";
  const alamatDaftar = faktur ? "/central-kitchen/faktur-pembelian/" : "/central-kitchen/purchase-order/";
  const judul = faktur ? "Faktur Pembelian" : "Purchase Order";
  const cacheDaftar = "pembelian:" + jenis;
  const [data, setData] = useState(() => id || poAwal ? undefined : bacaCacheDaftar<Katalog>(cacheDaftar));
  const [master, setMaster] = useState<Awaited<ReturnType<typeof masterPembelian>>>();
  const [poPilihan, setPoPilihan] = useState<Dok[]>([]);
  const [statusPilihanPO, setStatusPilihanPO] = useState<"siap" | "memuat" | "gagal">("siap");
  const [versiPilihanPO, setVersiPilihanPO] = useState(0);
  const [memuatBarangPO, setMemuatBarangPO] = useState(false);
  const cachePilihanPO = "pembelian:pilihan-po";
  const katalogIsian = data && { ...master, ...data, bahan: master?.bahan ?? [], satuan: master?.satuan ?? [] };
  const [menyegarkan, setMenyegarkan] = useState(true);
  const [galatMuat, setGalatMuat] = useState("");
  const [versiMuat, setVersiMuat] = useState(0);
  const [versiSegar, setVersiSegar] = useState(0);
  const [aksiMuat, setAksiMuat] = useState<{ ulang: () => void; sibuk: boolean; kerangka: boolean }>();
  const sesi = useVersiSesiCK();
  const versiTerakhir = useRef({ sesi, versiSegar });
  const [dok, setDok] = useState<Dok>(kosong);
  const [barisMentah, setRows] = useState<Baris[]>([]);
  const [layar, setLayar] = useState<"daftar" | "form" | "detail">("daftar");
  const pengambilan = usePengambilan(
    faktur, layar !== "daftar" && (!faktur || !!dok.id || !!dok.po) && akses.status === "aktif" &&
      ["owner", "manager", "inventory", "purchasing"].includes(akses.peran), dok.id, faktur || layar !== "form", faktur ? dok.po || undefined : undefined,
  );
  const rows = faktur && (layar === "form" || dok.status === "Draf") ? barisMentah.map((b) => {
    const faktor = master?.satuan.find((u) => u.bahan_id === b.bahan && u.satuan === b.satuan)?.konversi_ke_dasar ?? b.faktor;
    const baris = { ...b, faktor };
    if (dok.po && !b.hargaManual) {
      const harga = hargaAwalPO(baris);
      return { ...baris, hargaAsli: harga, harga: harga == null ? "" : formatNumber(harga) };
    }
    return baris;
  }) : barisMentah;
  const halamanBarang = usePagingDetail(rows);
  const [dialog, setDialog] = useState<"" | "barang" | "final" | "void" | "cetak" | "hapus" | "wa">("");
  type KonfirmasiDaftar = {
    dok: Dok;
    rows?: Baris[];
    master?: Awaited<ReturnType<typeof masterPembelian>>;
    galat?: string;
  };
  const [calon, setCalon] = useState<KonfirmasiDaftar>();
  const dokAksi = calon?.dok ?? dok;
  const rowsAksi = calon ? calon.rows ?? [] : rows;
  const menungguRincian = !!calon && !calon.rows;
  const infoTelat = useInfoTelatInput(
    faktur && dialog === "final" && !menungguRincian ? dokAksi.tanggal : "",
    rowsAksi.filter((b) => (angka(b.jumlah) ?? 0) > 0).map((b) => b.bahan),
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
  const [memprosesFoto, setMemprosesFoto] = useState(false);
  const [hasilNota, setHasilNota] = useState<{ foto: string[]; hasil: HasilNota | null; contoh?: boolean }>();
  const notaAktif = hasilNota && hasilNota.foto === dok.fotoNota ? hasilNota : undefined;
  const fotoSementara = useRef(new Set<string>());
  const status = faktur ? ["Draf", "Diterima", "Void"] : ["Draf", "Menunggu", "Diproses", "Diterima", "Void"];
  const penerimaan = hitungPenerimaan(rows);
  const barangNonaktif = (b: Baris) => b.aktifPO === false ||
    (!!master && !master.bahan.some((item) => item.id === b.bahan && item.aktif));
  const namaNonaktif = (b: Baris) => master?.bahan.find((item) => item.id === b.bahan)?.nama ?? b.namaPO ?? "Barang ini";
  const barisNonaktif = rows.find(barangNonaktif);
  const pesanNonaktif = (b: Baris) => pesanBarangNonaktif(namaNonaktif(b));
  const petunjuk = barisNonaktif ? pesanNonaktif(barisNonaktif) : pesanValidasiPenerimaan(dariPO, penerimaan);
  const total = rows.reduce((sum, b) => sum + subtotal(b), 0);
  useEffect(() => {
    let aktif = true;
    async function muat() {
      if (id !== null) {
        if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) {
          setGalat(judul + " tidak ditemukan.");
          return;
        }
        const k = await katalog(jenis, id);
        if (!aktif) return;
        const dokumen = k.daftar.find((d) => d.id.toLowerCase() === id.toLowerCase());
        if (!dokumen) {
          setGalat(judul + " tidak ditemukan.");
          return;
        }
        const [items, sumberPO, bahan] = await Promise.all([
          barisDok(jenis, dokumen), dokumen.po ? ambilPO(dokumen.po) : [], masterPembelian("detail"),
        ]);
        if (!aktif) return;
        setMaster(bahan);
        setPoPilihan(sumberPO);
        setPilihPO(!!dokumen.po);
        setDok(dokumen);
        setRows(items);
        setLayar("detail");
        setData(k);
        return;
      }
      if (jenis === "faktur" && poAwal !== null && !finance) {
        // Form dari PO bergantung pada data PO, bukan daftar Faktur.
        const [pemasok, { pilihan, po, items }] = await Promise.all([
          masterPembelian(),
          ambilPO().then(async (pilihan) => {
            const po = pilihan.find((d) => d.id === poAwal && bisaFaktur(d));
            return { pilihan, po, items: po ? await barisPO(po.id, true) : [] };
          }),
        ]);
        if (!aktif) return;
        setMaster(pemasok);
        setPoPilihan(pilihan);
        setPilihPO(true);
        if (po) {
          setDok({ ...kosong(), po: po.id, supplier: po.supplier });
          setRows(items);
        } else setGalat("PO ini tidak tersedia untuk penerimaan.");
        setData({ izin: pemasok.izin, supplier: pemasok.supplier, daftar: [] });
        setLayar("form");
        return;
      }
      const k = await segarkanCacheDaftar(cacheDaftar, () => katalog(jenis));
      if (aktif) setData(k);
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
  }, [cacheDaftar, jenis, id, judul, poAwal, versiMuat, finance]);
  const dalamForm = layar === "form";
  const fakturTanpaPO = dalamForm && faktur && !dok.po && !poAwal;
  useEffect(() => {
    if (!fakturTanpaPO) return;
    let aktif = true;
    const cache = bacaCacheDaftar<Dok[]>(cachePilihanPO);
    const permintaan = Promise.resolve().then(() => {
      if (!aktif) return;
      if (cache) return cache;
      setStatusPilihanPO("memuat");
      return segarkanCacheDaftar(cachePilihanPO, () => ambilPO(undefined, true));
    });
    void permintaan.then((daftar) => {
      if (!aktif || !daftar) return;
      setPoPilihan(daftar);
      setStatusPilihanPO("siap");
    }, () => {
      if (aktif) setStatusPilihanPO("gagal");
    });
    return () => { aktif = false; };
  }, [cachePilihanPO, fakturTanpaPO, sesi, versiPilihanPO]);
  function ulangPilihanPO() {
    setStatusPilihanPO("memuat");
    setVersiPilihanPO((v) => v + 1);
  }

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

  const menungguNota = (d: Dok) => d.status === "Diterima" && d.statusBayar === "menunggu_baca";
  // Daftar yang dimuat ulang sesudah Final bisa belum memuat Faktur di detail.
  const idNotaDetail = layar === "detail" && menungguNota(dok) ? dok.id : undefined;
  const segarkanNota = useEffectEvent(async (aktif: () => boolean) => {
    const ids = new Set((data?.daftar ?? []).filter(menungguNota).map((d) => d.id));
    if (idNotaDetail) ids.add(idNotaDetail);
    if (!ids.size) return;
    try {
      const status = await statusNotaFaktur([...ids]);
      if (!aktif()) return;
      const terapkan = (d: Dok) => {
        const baru = d.statusBayar === "menunggu_baca" ? status.get(d.id) : undefined;
        if (!baru || (baru.statusBayar === d.statusBayar && baru.sedangBacaNota === d.sedangBacaNota)) return d;
        return { ...d, ...baru };
      };
      setData((lama) => lama && { ...lama, daftar: lama.daftar.map(terapkan) });
      setDok(terapkan);
    } catch {
      // Pembacaan berlanjut di server. Periksa lagi saat halaman masih terbuka.
    }
  });
  const adaMenungguNota = faktur && !!(idNotaDetail || data?.daftar.some(menungguNota));
  useEffect(() => {
    if (!adaMenungguNota) return;
    let aktif = true;
    let timer: number;
    async function periksa() {
      if (!document.hidden && !kunci.current) await segarkanNota(() => aktif);
      if (aktif) timer = window.setTimeout(() => void periksa(), 3000);
    }
    timer = window.setTimeout(() => void periksa(), 3000);
    return () => { aktif = false; window.clearTimeout(timer); };
  }, [adaMenungguNota]);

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
    const fokus = id || (poAwal && dok.id);
    const k = fokus ? await katalog(jenis, fokus) : await segarkanCacheDaftar(cacheDaftar, () => katalog(jenis));
    if (!aktif()) return;
    setData((lama) => lama === data ? k : lama);
    const d = k.daftar.find((item) => item.id === dok.id);
    if (!d) return;
    if (layar !== "detail" || dialog || kunci.current) {
      // Isi peran dari daftar segar tanpa mengganti isian yang sedang diedit.
      if (dok.pencatat === undefined) {
        setDok((lama) => lama.id === d.id && lama.pencatat === undefined
          ? { ...lama, pencatat: d.pencatat }
          : lama);
      }
      return;
    }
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
  async function kerja(fn: () => Promise<void>, ulang?: () => void, kerangka = true) {
    if (kunci.current) return;
    kunci.current = true;
    setSibuk(true);
    setAksiMuat(ulang ? { ulang, sibuk: true, kerangka } : undefined);
    setLokasiGalat("");
    setGalat("");
    setPesan("");
    try {
      await fn();
      setAksiMuat(undefined);
    } catch (e) {
      const pesan = pesanGalatPembelian(e);
      setAksiMuat(ulang && pesan.includes(galatKoneksiCK) ? { ulang, sibuk: false, kerangka } : undefined);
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
    setRows((rr) => rr.map((b) => {
      if (b.bahan !== id) return b;
      const hargaDiisi = update.harga !== undefined || update.nominal !== undefined;
      const berikut = {
        ...b,
        nilaiTersimpan: undefined,
        hargaAsli: hargaDiisi ? undefined : b.hargaAsli,
        ...update,
        ...(hargaDiisi ? { dariNota: false, hargaManual: update.hargaManual ?? true } : {}),
      };
      if (faktur && !pilihPO && notaAktif) {
        if (berikut.satuan !== b.satuan || berikut.bahan !== b.bahan)
          return isiDariNota([{ ...berikut, hargaManual: false }], notaAktif.hasil, true)[0];
        if (!berikut.hargaManual && ("jumlah" in update || "isiSebenarnya" in update))
          return isiDariNota([berikut], notaAktif.hasil, true)[0];
      }
      return berikut;
    }));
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
  const dariLaporan = laporanBayar !== null;
  const kembaliKe = dariLaporan
    ? alamatLaporanPembayaran(new URLSearchParams(laporanBayar))
    : asalBayar ? "/head-office/pembayaran-supplier/" : asalStok
    ? "/central-kitchen/inventori-stok/?stok=" + encodeURIComponent(stok!)
    : asalPO
      ? "/central-kitchen/purchase-order/" + (detailPO ? "?id=" + encodeURIComponent(poAwal!) : "")
      : alamatDaftar;
  const labelKembali =
    "Kembali ke " +
    (dariLaporan ? "Laporan Pembayaran" : asalBayar ? "Pembayaran Supplier" : asalStok ? "Detail Stok" : asalPO ? (detailPO ? "Detail Purchase Order" : "Purchase Order") : judul);
  function buatFaktur(d: Dok, detail: boolean) {
    router.push(
      "/central-kitchen/faktur-pembelian/?po=" + encodeURIComponent(d.id) + (detail ? "&asal=detail" : ""),
    );
  }
  function ubahDialog(aksi: typeof dialog) {
    setDialog(aksi);
    if (!aksi) setCalon(undefined);
  }
  function kembali() {
    if (fotoSementara.current.size) {
      const buang = [...fotoSementara.current];
      fotoSementara.current.clear();
      void storageNota().remove(buang);
    }
    setLayar("daftar");
    setGalat("");
    setPesan("");
    ubahDialog("");
  }
  function buka(d: Dok, aksi: AksiDok) {
    if (aksi !== "lihat" && !aksiDok(jenis, d, kelolaPembelian, finance).includes(aksi)) return;
    if (aksi === "faktur") {
      buatFaktur(d, false);
      return;
    }
    if (aksi === "wa") {
      void kerja(async () => {
        if (!faktur) await periksaKirimPO(d.id);
        const [rows, master] = await Promise.all([barisDok(jenis, d), masterPembelian("detail")]);
        setCalon({ dok: d, rows, master });
        setDialog("wa");
      }, () => buka(d, "wa"), false);
      return;
    }
    if (aksi !== "lihat" && aksi !== "ubah") {
      const target: KonfirmasiDaftar = { dok: d };
      setCalon(target);
      setAlasan("");
      setDialog(aksi);
      if (aksi === "final" || aksi === "cetak") {
        void Promise.all([barisDok(jenis, d), aksi === "cetak" ? masterPembelian("detail") : undefined]).then(([items, master]) => {
          const salah = aksi === "final" ? validasi(false, d, items, !!d.po) : null;
          setCalon((aktif) => aktif === target ? { ...target, rows: items, master, galat: salah?.[1] } : aktif);
        }, (e: unknown) => {
          setCalon((aktif) => aktif === target
            ? { ...target, galat: e instanceof Error ? e.message : "Gagal memuat barang." } : aktif);
        });
      }
      return;
    }
    ingatPosisi();
    void kerja(async () => {
      const [items, sumberPO, bahan] = await Promise.all([
        barisDok(jenis, d),
        d.po ? ambilPO(aksi === "ubah" ? undefined : d.po) : [],
        masterPembelian(aksi === "ubah" ? "pemilih" : "detail"),
      ]);
      setPoPilihan(sumberPO);
      setMaster(bahan);
      setPilihPO(!!d.po);
      setDok(d);
      setRows(items);
      setLayar(aksi === "ubah" ? "form" : "detail");
    }, () => buka(d, aksi));
  }
  function kirimWA() {
    if (!aksiDok(jenis, dok, kelolaPembelian, finance).includes("wa")) return;
    void kerja(async () => {
      if (!faktur) await periksaKirimPO(dok.id);
      setDialog("wa");
    }, kirimWA, false);
  }
  function baru() {
    if (!data || sibuk || (!faktur && !kelolaPembelian)) return;
    ingatPosisi();
    setPilihPO(false);
    const cache = faktur ? bacaCacheDaftar<Dok[]>(cachePilihanPO) : undefined;
    setPoPilihan(cache ?? []);
    setStatusPilihanPO(faktur && !cache ? "memuat" : "siap");
    setDok(kosong());
    setRows([]);
    setLayar("form");
    setGalat("");
    setPesan("");
  }

  function pilihSumber(pakaiPO: boolean) {
    setPilihPO(pakaiPO);
    ubah({ po: "", supplier: "" });
    setRows([]);
    if (!pakaiPO && dok.fotoNota?.length) kerjaFoto(() => bacaUntukForm(dok.fotoNota!, false));
  }
  function sumber(id: string) {
    void kerja(async () => {
      setMemuatBarangPO(true);
      try {
        const po = poPilihan.find((d) => d.id === id);
        const items = po ? await barisPO(id, true) : [];
        ubah({ po: id, supplier: po?.supplier ?? "" });
        setRows(items);
      } finally {
        setMemuatBarangPO(false);
      }
    }, () => sumber(id), false);
  }
  function isiDariNota(items: Baris[], hasil: HasilNota | null, paksa = false) {
    const info = cocokkanNota(items.map((b) => ({
      id: b.bahan, nama: katalogIsian?.bahan.find((m) => m.id === b.bahan)?.nama ?? "",
      satuan: b.satuan, jumlah: 1, harga: null, konversi: isiPenerimaan(b).faktor,
      satuanTerdaftar: Object.fromEntries((katalogIsian?.satuan ?? [])
        .filter((u) => u.bahan_id === b.bahan && u.status === "aktif")
        .map((u) => [u.satuan!, u.konversi_ke_dasar!])),
    })), hasil);
    return items.map((b) => {
      const nota = info.baris.find((item) => item.id === b.bahan);
      const harga = nota?.satuanBeda ? null : nota?.hargaSatuanFaktur ?? nota?.hargaNota;
      if (b.hargaManual || (!paksa && b.nilaiTersimpan !== undefined && b.harga)) return b;
      return { ...b, harga: harga == null ? "" : formatNumber(harga), hargaAsli: harga ?? undefined,
        nominal: undefined, nilaiTersimpan: undefined, dariNota: harga != null, hargaManual: false };
    });
  }

  async function bacaUntukForm(foto: string[], dariPesanan = pilihPO) {
    if (dariPesanan || dok.alasanTanpaNota != null || !foto.length) return;
    const hasil = await bacaNota({ foto, draf_id: dok.id || undefined }).catch(() => null);
    const bacaan = hasil?.hasil ?? null;
    setHasilNota({ foto, hasil: bacaan, contoh: hasil?.contoh });
    setRows((lama) => isiDariNota(lama, bacaan, true));
  }

  function kerjaFoto(fn: () => Promise<void>) {
    void kerja(async () => {
      setMemprosesFoto(true);
      try { await fn(); } finally { setMemprosesFoto(false); }
    });
  }

  function pilihTanpaNota(tanpa: boolean) {
    if (tanpa === (dok.alasanTanpaNota != null)) return;
    ubah({ alasanTanpaNota: tanpa ? "" : null, fotoNota: [] });
    setHasilNota(undefined);
    setRows((lama) => lama.map((b) => {
      if (!tanpa && dariPO) {
        const harga = hargaAwalPO(b);
        return { ...b, harga: harga == null ? "" : formatNumber(harga),
          hargaAsli: harga, nominal: undefined, nilaiTersimpan: undefined, hargaManual: false };
      }
      return b.dariNota ? { ...b, dariNota: false, harga: "", hargaAsli: undefined } : b;
    }));
  }

  function tambahFotoNota(files: File[], ganti?: string) {
    const sebelumnya = (dok.fotoNota ?? []).filter((path) => path !== ganti);
    if (sebelumnya.length + files.length > 5) {
      tampilkanValidasi(["foto-nota", "Maksimal 5 foto nota supplier."]);
      return;
    }
    kerjaFoto(async () => {
      const baru = await unggahNota(files);
      baru.forEach((path) => fotoSementara.current.add(path));
      const foto = [...sebelumnya, ...baru];
      ubah({ fotoNota: foto });
      if (ganti && fotoSementara.current.delete(ganti)) void storageNota().remove([ganti]);
      await bacaUntukForm(foto);
    });
  }

  function hapusFotoNota(path: string) {
    const foto = (dok.fotoNota ?? []).filter((item) => item !== path);
    ubah({ fotoNota: foto });
    setHasilNota(undefined);
    if (!pilihPO) {
      if (foto.length) kerjaFoto(() => bacaUntukForm(foto));
      else setRows((lama) => lama.map((b) => b.dariNota ? { ...b, dariNota: false, harga: "", hargaAsli: undefined } : b));
    }
    if (fotoSementara.current.delete(path)) void storageNota().remove([path]);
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
        harga: faktur || unit.harga_beli == null ? "" : formatNumber(unit.harga_beli),
        jumlah: "",
        lalu: 0,
        faktor: 1,
      }];
    });
    setRows(faktur && notaAktif ? isiDariNota(berikut, notaAktif.hasil) : berikut);
    setDialog("");
    setGalat(berikut.length < pilihan.length ? "Sebagian barang yang dipilih sudah tidak tersedia." : "");
  }
  function field(label: string, id: string, control: ReactNode, wajib = false) {
    return (
      <Field className="min-w-0">
        <FieldLabel htmlFor={id}>{label}{wajib && <span aria-hidden className="text-destructive">*</span>}</FieldLabel>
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
      isiSebenarnya: undefined,
      hargaManual: false,
      harga: faktur || unit.harga_beli == null ? "" : formatNumber(unit.harga_beli),
      nominal: undefined,
    });
  }
  function validasi(draf: boolean, d: Dok, items: Baris[], pakaiPO: boolean) {
    const nonaktif = items.find(barangNonaktif);
    if (nonaktif) return ["barang", pesanNonaktif(nonaktif)];
    if (faktur && pakaiPO && !d.po) return ["sumber-po", "Pilih PO final terlebih dahulu."];
    if (!d.tanggal || !d.supplier)
      return [!d.tanggal ? "tanggal" : "supplier", "Isi tanggal dan pilih supplier."];
    if (Array.from(d.nomorSupplier).length > 50)
      return ["nomor-supplier", "No. Faktur Supplier maksimal 50 karakter."];
    if (faktur && !draf) {
      if (d.alasanTanpaNota != null && !d.alasanTanpaNota.trim())
        return ["alasan-tanpa-nota", "Isi alasan tidak ada nota."];
      if (!d.fotoNota?.length)
        return ["foto-nota", d.alasanTanpaNota == null ? "Tambahkan minimal 1 foto nota supplier sebelum Simpan Final."
          : "Tambahkan minimal 1 foto barang diterima sebelum Simpan Final."];
    }
    if (!draf && !items.length) return ["barang", "Pilih minimal satu barang."];
    const pesanPenerimaan = pesanValidasiPenerimaan(!!d.po, hitungPenerimaan(items));
    if (!draf && pesanPenerimaan) return ["barang", pesanPenerimaan];
    for (const [i, b] of items.entries()) {
      const qty = angka(b.jumlah);
      if ((b.jumlah && qty === undefined) || (!draf && !d.po && !qty))
        return ["qty-" + i, "Periksa jumlah barang."];
      if (faktur && b.isiSebenarnya && (!(angka(b.isiSebenarnya)! > 0) || !qty))
        return ["isi-sebenarnya-" + i, "Isi sebenarnya harus positif dan jumlah Diterima wajib diisi."];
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
    if (calon && (menungguRincian || calon.galat)) return;
    const d = dokAksi;
    const items = rowsAksi;
    const salah = validasi(draf, d, items, calon ? !!d.po : pilihPO);
    if (salah) {
      ubahDialog("");
      tampilkanValidasi(salah);
      return;
    }
    if (!calon && pengambilan.galatSimpan) {
      ubahDialog("");
      tampilkanValidasi(["pengambilan", pengambilan.galatSimpan]);
      return;
    }
    if (!draf && dialog !== "final") {
      setGalat("");
      setDialog("final");
      return;
    }
    ubahDialog("");
    void kerja(async () => {
      const payload = {
        id: d.id || undefined,
        tanggal: d.tanggal,
        supplier_id: d.supplier,
        catatan: d.catatan,
        draf,
        baris: items.map((b) => ({
          bahan_id: b.bahan,
          satuan: b.satuan,
          qty: angka(b.jumlah) ?? 0,
          harga_satuan: b.nominal === undefined ? (b.hargaAsli ?? angka(b.harga)) : undefined,
          nominal: b.nominal === undefined ? undefined : angka(b.nominal),
          po_baris_id: faktur && d.po ? b.ref : undefined,
          isi_sebenarnya: faktur ? angka(b.isiSebenarnya ?? "") : undefined,
        })),
      };
      const payloadFaktur = { ...payload, po_id: d.po || undefined, nomor_supplier: d.nomorSupplier, foto_nota: d.fotoNota ?? [], alasan_tanpa_nota: d.alasanTanpaNota ?? null };
      const hasil = faktur
        ? await jalankanCK("ck_simpan_faktur", payloadFaktur)
        : await jalankanCK("ck_simpan_po", { ...payload, pengambilan: calon ? undefined : pengambilan.perubahan });
      const pembayaranTanpaNota = faktur && !draf && d.alasanTanpaNota != null && hasil.id
        ? (await statusNotaFaktur([hasil.id]).catch(() => undefined))?.get(hasil.id) : undefined;
      const baru = {
        ...d,
        dibuat: d.dibuat || kosong().tanggal,
        pencatat: d.pencatat ?? (!d.id && akses.status === "aktif" ? labelPeran[akses.peran] : undefined),
        id: hasil.id!,
        nomor: hasil.nomor!,
        status: hasil.status!,
        statusBayar: faktur && !draf && d.alasanTanpaNota == null ? "menunggu_baca" as const : undefined,
        ...pembayaranTanpaNota,
        total: items.reduce((sum, b) => sum + subtotal(b), 0),
      };
      if (!calon) {
        if (faktur && !draf) setRows(items.map((b) => ({
          ...b, faktor: isiPenerimaan(b).faktor, nilaiTersimpan: subtotal(b),
        })));
        setDok(baru);
        setLayar("detail");
        if (pengambilan.aktif) pengambilan.hasil.muat();
      }
      setData((lama) => lama && { ...lama, daftar: [
        baru, ...lama.daftar.filter((d) => d.id !== baru.id),
      ].sort((a, b) => b.tanggal.localeCompare(a.tanggal) || b.nomor.localeCompare(a.nomor)) });
      if (faktur) d.fotoNota?.forEach((path) => fotoSementara.current.delete(path));
      if (faktur && !draf && d.alasanTanpaNota == null) void bacaNota({ id: baru.id }).catch(() => undefined);
      setPesan([baru.nomor + " tersimpan.", ...hasil.peringatan].join(" "));
      setVersiSegar((v) => v + 1);
    });
  }
  function hapusDok() {
    const d = dokAksi;
    ubahDialog("");
    void kerja(async () => {
      await hapusDraf(jenis, d.id);
      setData(
        (lama) =>
          lama && {
            ...lama,
            daftar: lama.daftar.filter((item) => item.id !== d.id),
          },
      );
      if (id || poAwal) router.replace(alamatDaftar);
      if (!calon) setLayar("daftar");
      setPesan(d.nomor + " dihapus.");
    });
  }
  function voidDok() {
    const d = dokAksi;
    ubahDialog("");
    void kerja(async () => {
      await jalankanCK(faktur ? "ck_void_faktur" : "ck_void_po", { id: d.id, alasan_void: alasan.trim() });
      if (calon) {
        setData((lama) => lama && { ...lama, daftar: lama.daftar.map((item) =>
          item.id === d.id ? { ...item, status: "Void", alasan } : item) });
        setPesan("Dokumen berhasil di-Void.");
        setVersiSegar((v) => v + 1);
        return;
      }
      setDok({ ...d, status: "Void", alasan });
      if (pengambilan.aktif) pengambilan.hasil.muat();
      const fresh = await katalog(jenis, id || poAwal ? d.id : undefined);
      setData(fresh);
      const saved = fresh.daftar.find((item) => item.id === d.id)!;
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
    if (layar !== "daftar" && (galat || pesan)) info.current?.scrollIntoView({ block: "nearest" });
  }, [galat, pesan, layar]);
  const daftarPO = poPilihan.filter(bisaFaktur);
  const namaSupplier = (id: string) => data?.supplier.find((s) => s.id === id)?.nama ?? "Supplier terhapus";
  const pemasok = data?.supplier.find((s) => s.id === dok.supplier);
  const tindakan = aksiDok(jenis, dok, kelolaPembelian, finance);
  const kolomBarang = [faktur ? "Produk" : "Bahan", faktur ? "Harga Beli (Rp)" : "Harga Satuan (Rp)", "Satuan", faktur ? "Diterima" : "Jumlah", ...(dariPO ? ["Sisa"] : []), faktur ? "Total (Rp)" : "Subtotal (Rp)"];
  const muatFaktur = faktur && id === null && poAwal === null
    ? { galat: galatMuat, coba: ulangMuat }
    : undefined;
  const umpan = (
    <>
      {galatMuat && !(muatFaktur && !finance && layar === "daftar") && <GalatMuat galat={galatMuat} coba={ulangMuat} />}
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
    kirimWA, bolehBayar, setelahBayar: (pesan: string) => {
      setDok((d) => ({ ...d, statusBayar: "lunas" }));
      setVersiSegar((v) => v + 1);
      setPesan(pesan);
    }, cekHarga: () => router.push(alamatCekHarga(dok.id)), tambahFotoNota, hapusFotoNota, pilihTanpaNota, notaAktif, kelolaPembelian, memprosesFoto,
    bolehKonfirmasiTambahan: akses.status === "aktif" && ["owner", "manager", "inventory"].includes(akses.peran),
    segarkanFaktur: () => setVersiSegar((v) => v + 1),
    batalEdit: () => pengambilan.batal(() => {
      const tersimpan = data?.daftar.find((d) => d.id === dok.id);
      if (tersimpan) buka(tersimpan, "lihat");
      else if (id || asalPO) router.push(kembaliKe);
      else kembali();
    }),
    cari, daftarPO, dariPO, data, dialog, dok, dokAksi, faktur, galatRincian: calon?.galat,
    field, galat, halamanBarang, hapusDok, hasilCari, id, infoTelat,
    judul, katalogIsian, kategori, kembali, kembaliKe, kerja, kirim,
    labelKembali, layar, lokasiGalat, memuatBarangPO, menungguRincian, masterCetak: calon?.master, namaSupplier, pemasok, penerimaan, petunjuk,
    barangNonaktif, barisNonaktif,
    pengambilan: { ...pengambilan, ubah: (nilai: Parameters<typeof pengambilan.ubah>[0]) => {
      pengambilan.ubah(nilai);
      setGalat("");
    } }, pilihBahan, pilihPO, pilihSumber, pilihan, poPilihan, rows, semuaTerpilih,
    rowsAksi, setAlasan, setCari, setDialog: ubahDialog, setGalat, setKategori, setLayar, setPesan,
    setPilihan, setPoPilihan, setRows, setVersiPemilih, siapkanFinal, sibuk, simpanBarang,
    sumber, statusPilihanPO, tindakan, total, ubah, ulangPilihanPO, umpan, voidDok,
    },
    aksiMuat, baru, buka, calon, data, galat, galatMuat, id,
    jenis, judul, kembaliKe, kolomBarang, labelKembali, layar, menyegarkan,
    pembungkus, poAwal, sibuk, status, umpan, muatFaktur, kelolaPembelian, finance,
  };
}

export type IsianPembelianProps = ReturnType<typeof usePembelian>["isian"];

function LayarPembelian(props: Parameters<typeof usePembelian>[0]) {
  const {
    isian,
    aksiMuat, baru, buka, calon, data, galat, galatMuat, id,
    jenis, judul, kembaliKe, kolomBarang, labelKembali, layar, menyegarkan,
    pembungkus, poAwal, sibuk, status, umpan, muatFaktur, kelolaPembelian, finance,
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
          : formHalaman + " min-w-0"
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
          muatFaktur={muatFaktur}
          kelolaPembelian={kelolaPembelian}
          finance={finance}
        />
      </div>
      {aksiMuat?.sibuk && aksiMuat.kerangka && <KerangkaMuat kolom={kolomBarang} />}
      {(layar !== "daftar" || calon) && data && (
        <Suspense fallback={layar !== "daftar" ? <KerangkaMuat kolom={kolomBarang} /> : null}>
          <IsianPembelian {...isian} />
        </Suspense>
      )}
    </div>
  );
}
