"use client";
import { bolehKelolaPembelian } from "@ssn/domain/peran";
import { useAkses } from "../../masuk/sesi";
import { KartuMenungguTerbuang } from "../stok-terbuang/kartu-menunggu";
import { useFinanceBacaSaja } from "../_bersama/finance-baca-saja";
import { useBatalUbah } from "../_bersama/dialog-konfirmasi";
import { useInfoTelatInput } from "../_bersama/info-telat-input";
import { AksiBaris } from "../_bersama/aksi-baris";
import { SelBarang } from "../_bersama/sel-barang";
import { BilahFilter } from "../_bersama/bilah-filter";
import { GalatMuat, GarisMemuat, KerangkaMuat } from "../_bersama/muat";
import { lazy, Suspense, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check } from "lucide-react";
import { galatKoneksiCK, jalankanCK } from "@ssn/db";
import { formatNumber, parseNonNegativeNumber } from "@ssn/domain";
import { TombolAksi, ikonAksi } from "../_bersama/tombol-aksi";
import { Input } from "../../gaya/b/_ui/input";
import { KepalaDetail } from "../_bersama/kepala-detail";
import { bersihkanFoto } from "../stok-terbuang/berkas";
import { RujukanQC } from "../stok-terbuang/rujukan-qc";

import { hariIni, katalog, periode } from "../inventori-stok/data";
import { RentangTanggal } from "../_bersama/rentang-tanggal";
import { ProductFilter as FilterStatus } from "../_bersama/filter";
import { ProductFilter } from "../inventori-stok/filter";
import { Aksi, Kembali, LabelStatus as StatusDokumen, daftarLayout, Tabel, tanggalTabel, kartu, judul, useMuat } from "../inventori-stok/tampilan";
import { pilihKelompokOpname } from "./kelompok-opname";
import { KartuOpnameHariIni, type RingkasanJadwal } from "./kartu-opname-hari-ini";
import { bacaJadwalHariIni } from "./data-jadwal";
import { KonfirmasiStok, keputusanTerbuang, type AksiDokumen } from "./konfirmasi-stok";
import { daftar, detail, FotoWajib, hapusDraf, simpan, type Isian, type Jenis } from "./transaksi";
const IsianStok = lazy(() => import("./isian-stok"));
type Dokumen = Awaited<ReturnType<typeof daftar>>[number];
const kolomPilihan = ["Tanggal", "Barang", "Total barang", "Status"];
const mediaHP = "(max-width: 767px)";

function langgananLebar(ubah: () => void) {
  const media = matchMedia(mediaHP);
  media.addEventListener("change", ubah);
  return () => media.removeEventListener("change", ubah);
}

const lebarHP = () => matchMedia(mediaHP).matches;
const lebarServer = () => false;


function useSaldoTanggal(tanggal: string) {
  return useMuat(
    useCallback(async () => {
      if (!tanggal) return new Map<string, number>();
      const data = await periode(tanggal, tanggal);
      return new Map(data.map((r) => [r.item_id, r.saldo_akhir]));
    }, [tanggal]),
  );
}

function useLayarStok({ jenis }: { jenis: Jenis }) {
  const so = jenis === "opname",
    nama = so ? "Stok Opname" : "Stok Terbuang";
  const akses = useAkses();
  const hp = useSyncExternalStore(langgananLebar, lebarHP, lebarServer);
  const bolehPutuskan = !so && akses.status === "aktif" && bolehKelolaPembelian(akses.peran);
  const [galatKeputusan, setGalatKeputusan] = useState("");
  const [daftarSudahDisegarkan, setDaftarSudahDisegarkan] = useState("");
  const [id, setId] = useState(""),
    [edit, setEdit] = useState(false),
    [versi, refresh] = useState(0);
  const [tanggal, setTanggal] = useState(hariIni),
    [rows, setRows] = useState<Isian[]>([]);
  const [dialog, setDialog] = useState<"" | "barang" | AksiDokumen>(""),
    [pilih, setPilih] = useState<string[]>([]);
  const [sasaran, setSasaran] = useState<Dokumen>();
  const [q, setQ] = useState(""),
    [qDetail, cariDetail] = useState(""),
    [dari, setDari] = useState(""),
    [akhir, setAkhir] = useState(""),
    [status, setStatus] = useState<string[]>([]),
    [nomor, cariNomor] = useState("");
  const [kolomDok, setKolomDok] = useState(kolomPilihan);
  const [alasanVoid, isiAlasan] = useState(""),
    [galat, setGalat] = useState(""),
    [sibuk, setSibuk] = useState(false),
    kunci = useRef(false);
  const [asalStok, setAsalStok] = useState(""),
    [catatan, setCatatan] = useState(""),
    [sukses, setSukses] = useState(""),
    [kategori, setKategori] = useState<string[]>([]);
  const [galatBaris, setGalatBaris] = useState<Record<string, string>>({});
  const [fotoWajib, setFotoWajib] = useState<string[]>([]);
  const finalDaftar = sasaran && dialog === "final";
  const idIsi = finalDaftar ? sasaran.id : id;
  const perluKatalog = edit || !!id || !!finalDaftar;
  const katalogData = useMuat(
    useCallback(() => {
      void versi;
      return perluKatalog ? katalog() : Promise.resolve([]);
    }, [perluKatalog, versi]),
    perluKatalog ? "stok:katalog" : undefined,
  );
  const docs = useMuat(
    useCallback(() => {
      void versi;
      return daftar(jenis);
    }, [jenis, versi]),
    "stok:dokumen:" + jenis,
  );
  const dokumenJadwal = so && !docs.galat ? docs.data : undefined;
  const jadwal = useMuat(useCallback(
    () => dokumenJadwal ? bacaJadwalHariIni(dokumenJadwal) : Promise.resolve(null),
    [dokumenJadwal],
  ));
  const isi = useMuat(
    useCallback(() => {
      void versi;
      return idIsi
        ? detail(jenis, idIsi)
        : Promise.resolve({ baris: [], riwayat: [], diubahPada: undefined });
    }, [jenis, idIsi, versi]),
  );
  const doc = docs.data?.find((d) => d.id === id),
    items = katalogData.data ?? [],
    map = new Map(items.map((b) => [b.id, b]));
  const cekTelat = !so && (dialog === "final" || dialog === "setujui");
  const rincianSiap = !!isi.data && !isi.galat && !isi.menyegarkan && !!katalogData.data && !katalogData.galat;
  const versiRincian = isi.data?.diubahPada;
  const versiSama = !!versiRincian && doc?.diubah_pada === versiRincian;
  const keputusanSiap = rincianSiap && versiSama && !docs.menyegarkan && !docs.galat;
  const versiBerbeda = bolehPutuskan && doc?.status === "Menunggu persetujuan" && !!isi.data && !versiSama;
  const kunciRincian = id + "/" + versi;
  const sudahDisegarkan = daftarSudahDisegarkan === kunciRincian;
  const { segarkan: segarkanDaftar, menyegarkan: daftarMemuat } = docs;
  useEffect(() => {
    if (!versiBerbeda || sudahDisegarkan || daftarMemuat) return;
    const timer = window.setTimeout(() => {
      setDaftarSudahDisegarkan(kunciRincian);
      segarkanDaftar();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [versiBerbeda, sudahDisegarkan, daftarMemuat, kunciRincian, segarkanDaftar]);
  const galatVersi = versiBerbeda && sudahDisegarkan && !daftarMemuat ? "Status dokumen berubah. Muat ulang." : "";
  const target = sasaran ?? doc;
  const versiPopupSiap = keputusanSiap && target?.diubah_pada === versiRincian;
  const menungguDraf = dialog === "final" && !edit && (!target || !isi.data || (!!finalDaftar && !katalogData.data));
  const galatDraf = finalDaftar ? (isi.galat ?? katalogData.galat ?? "") : "";
  const infoTelat = useInfoTelatInput(
    cekTelat && !menungguDraf ? (edit ? tanggal : target?.tanggal ?? "") : "",
    (edit ? rows : isi.data?.baris.map((b) => b.row) ?? [])
      .filter((b) => (parseNonNegativeNumber(b.qty) ?? 0) > 0).map((b) => b.id),
  );
  const tanggalSaldo = edit
    ? tanggal
    : !so && (doc?.status === "Draf" || doc?.status === "Menunggu persetujuan")
      ? doc.tanggal
      : "";
  const saldoTanggal = useSaldoTanggal(tanggalSaldo);
  useEffect(() => {
    function sync() {
      setAsalStok(new URLSearchParams(location.search).get("stok") || "");
      setSukses("");
      setDialog("");
      setSasaran(undefined);
      setId(new URLSearchParams(location.search).get("id") ?? "");
      setEdit(false);
      setDaftarSudahDisegarkan("");
      setGalat("");
      setGalatBaris({});
      setFotoWajib([]);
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
      location.pathname +
        (next
          ? "?id=" +
            encodeURIComponent(next) +
            (asalStok ? "&stok=" + encodeURIComponent(asalStok) : "")
          : ""),
    );
    if (!next) {
      setAsalStok("");
      if (so) jadwal.segarkan();
    }
    setSukses("");
    setDialog("");
    setSasaran(undefined);
    setId(next);
    setDaftarSudahDisegarkan("");
    setEdit(false);
    setGalat("");
    setGalatBaris({});
    setFotoWajib([]);
    cariDetail("");
  }
  function form(draf = doc, baris = isi.data?.baris, awal?: Isian[]) {
    setSukses("");
    setCatatan(draf?.catatan ?? "");
    setGalatBaris({});
    setFotoWajib([]);
    setRows(awal ?? (draf ? (baris?.map((b) => b.row) ?? []) : []));
    setTanggal(draf?.tanggal ?? hariIni());
    setGalat("");
    if (perluKatalog) katalogData.segarkan();
    setEdit(true);
  }
  function aksi(mode: AksiDokumen, dokumen?: Dokumen) {
    const target = dokumen ?? doc;
    if (kunci.current || target?.otomatis_qc || target?.otomatis_sistem) return;
    const keputusan = keputusanTerbuang(mode);
    if (keputusan && (!bolehPutuskan || !keputusanSiap || target?.status !== "Menunggu persetujuan")) return;
    if (mode === "hapus" && target?.pernah_ditolak) return;
    setGalatKeputusan("");
    setSasaran(keputusan ? target : dokumen);
    isiAlasan("");
    setDialog(mode);
  }
  const [drafMuat, setDrafMuat] = useState<Dokumen>();
  async function ubahDariDaftar(draf: Dokumen) {
    if (kunci.current) return;
    kunci.current = true;
    setSibuk(true);
    setGalat("");
    setDrafMuat(draf);
    try {
      const { baris } = await detail(jenis, draf.id);
      setDrafMuat(undefined);
      arah(draf.id);
      form(draf, baris);
    } catch (e) {
      const pesan = e instanceof Error ? e.message : "Gagal membuka draf.";
      if (!pesan.includes(galatKoneksiCK)) setDrafMuat(undefined);
      setGalat(pesan);
    } finally {
      kunci.current = false;
      setSibuk(false);
    }
  }
  async function mulaiJadwal(data: RingkasanJadwal) {
    if (kunci.current || !docs.data || jadwal.menyegarkan) return;
    const draf = data.draf && docs.data.find((d) => d.id === data.draf?.id && d.status === "Draf");
    if (data.draf && !draf) {
      docs.segarkan();
      jadwal.segarkan();
      setGalat("Draf berubah. Coba lagi setelah daftar diperbarui.");
      return;
    }
    setGalat("");
    kunci.current = true;
    setSibuk(true);
    try {
      const [barang, isiDraf] = await Promise.all([katalog(), draf ? detail("opname", draf.id) : undefined]);
      const berdasarkanId = new Map(barang.map((b) => [b.id, b]));
      const awal = isiDraf?.baris.map(({ row }) => row) ?? [];
      const jadwalDipilih = data.baris.filter((b) => b.status === "terlewat" || b.status === "belum" || (!!draf && b.status === "draf"));
      const ids = new Set(awal.map((r) => r.id));
      const tambahan = jadwalDipilih.filter((b) => !ids.has(b.item_id))
        .map((b) => pilihKelompokOpname(b.item_id, berdasarkanId, awal))
        .filter((kelompok) => kelompok.length > 0);
      if (!draf && !tambahan.length) {
        jadwal.segarkan();
        setGalat("Barang jadwal sudah tidak tersedia. Coba lagi setelah daftar diperbarui.");
        return;
      }
      const idTambahan = new Set(tambahan.flat().map((r) => r.id));
      if (draf) arah(draf.id);
      form(draf || undefined, isiDraf?.baris, [...awal.filter((r) => !idTambahan.has(r.id)), ...tambahan.flat()]);
      setTanggal(data.tanggal);
      setSukses(tambahan.length
        ? formatNumber(tambahan.length) + " barang dari jadwal hari ini ditambahkan."
        : "Semua barang jadwal sudah ada di Draf");
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal membuka jadwal opname.");
    } finally {
      kunci.current = false;
      setSibuk(false);
    }
  }
  function ubah(k: string, patch: Partial<Isian>) {
    setRows((rs) => rs.map((r) => (r.id === k ? { ...r, ...patch } : r)));
  }
  function tutupKonfirmasi() {
    setDialog("");
    setSasaran(undefined);
  }
  async function kirim(mode: "draf" | AksiDokumen) {
    if (kunci.current || (mode === "final" && menungguDraf)) return;
    const putuskan = keputusanTerbuang(mode);
    if (putuskan && (!bolehPutuskan || !versiPopupSiap || target?.status !== "Menunggu persetujuan" || !target.diubah_pada)) return;
    if (mode === "hapus" && target?.pernah_ditolak) return;
    const dokumenId = target?.id ?? id;
    setGalatBaris({});
    setFotoWajib([]);
    kunci.current = true;
    setSibuk(true);
    setGalat("");
    setSukses("");
    setGalatKeputusan("");
    if (!putuskan) tutupKonfirmasi();
    let idDrafBaru: string | undefined;
    const barisDokumen = edit ? rows : (isi.data?.baris.map((b) => b.row) ?? []);
    try {
      if (mode === "hapus") {
        await hapusDraf(jenis, dokumenId);
        if (so && sasaran) jadwal.segarkan();
        if (sasaran) docs.segarkan();
        else {
          refresh((v) => v + 1);
          arah("");
        }
        if (!so) {
          try {
            await bersihkanFoto(dokumenId);
          } catch {
            setGalat("Draf dihapus, tetapi fotonya belum bisa dibersihkan.");
            return;
          }
        }
        setSukses((target?.nomor ?? nama) + " dihapus.");
        return;
      }
      const hasil =
        putuskan
          ? await jalankanCK("ck_putuskan_terbuang", {
              id: dokumenId, keputusan: putuskan, alasan: alasanVoid.trim(), diubah_pada: target?.diubah_pada ?? "",
            })
          : mode === "void"
          ? await jalankanCK(so ? "ck_void_opname" : "ck_void_terbuang", {
              id: dokumenId,
              alasan_void: alasanVoid.trim(),
            })
          : await simpan(
              jenis,
              dokumenId || undefined,
              edit ? tanggal : target!.tanggal,
              barisDokumen,
              mode === "draf",
              edit ? catatan : (target?.catatan ?? ""),
              (item) => map.get(item)?.nama ?? "barang",
              (draf) => { if (draf !== dokumenId) idDrafBaru = draf; },
              !so && target?.status === "Ditolak" ? true : undefined,
            );
      if (!hasil.id)
        throw Error("Nomor dokumen belum terbaca. Periksa daftar.");
      if (so) jadwal.segarkan();
      if (sasaran && !putuskan) docs.segarkan();
      else {
        refresh((v) => v + 1);
        arah(hasil.id);
      }
      const hasilAksi =
        mode === "void"
          ? "dibatalkan."
          : mode === "draf"
            ? "tersimpan sebagai draf."
            : mode === "setujui" ? "disetujui."
              : mode === "tolak" ? "ditolak."
                : so ? "tersimpan." : "diajukan.";
      setSukses([ (hasil.nomor ?? target?.nomor ?? nama) + " " + hasilAksi,
        ...hasil.peringatan ].join(" "));
    } catch (e) {
      if (e instanceof FotoWajib) {
        if (sasaran) setGalat("Foto wajib untuk " + e.barang.map((barang) => map.get(barang)?.nama ?? "barang").join(", ") + ".");
        else setFotoWajib(e.barang);
        return;
      }
      if (idDrafBaru) {
        const query = new URLSearchParams(location.search);
        query.set("id", idDrafBaru);
        history.replaceState(null, "", location.pathname + "?" + query);
        setId(idDrafBaru);
        refresh((v) => v + 1);
      }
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
      const pesan = e instanceof Error ? e.message : "Gagal memproses dokumen.";
      const penyebab = e instanceof Error ? e.cause : undefined;
      if (penyebab && typeof penyebab === "object" &&
        "message" in penyebab && penyebab.message === "FOTO_TERBUANG_WAJIB" &&
        "details" in penyebab && typeof penyebab.details === "string") {
        const rincian = ", " + penyebab.details + ", ";
        const barang = barisDokumen.filter((r) => rincian.includes(", " + map.get(r.id)?.nama + ", "));
        if (barang.length && !sasaran) {
          setFotoWajib(barang.map((r) => r.id));
        } else {
          setGalat("Foto wajib untuk " + penyebab.details + ".");
        }
        return;
      }
      if (putuskan) {
        const asli = penyebab && typeof penyebab === "object" && "message" in penyebab ? penyebab.message : "";
        if (asli === "Status dokumen berubah. Muat ulang.") {
          tutupKonfirmasi();
          setGalat(asli);
          refresh((v) => v + 1);
        } else {
          setGalatKeputusan(typeof asli === "string" && asli.endsWith("Tolak dokumen agar bisa diperbaiki.") ? asli : pesan);
        }
        return;
      }
      setGalat(
        penyebab && typeof penyebab === "object" &&
          "message" in penyebab && penyebab.message === "VOID_HANYA_FINAL"
          ? "Hanya dokumen tersimpan yang bisa di-Void."
          : pesan,
      );
    } finally {
      kunci.current = false;
      setSibuk(false);
    }
  }
  const tandaJadwal = so && edit && jadwal.data?.tanggal === tanggal
    ? new Map(jadwal.data.baris.map((b) => [b.item_id, b.jadwalTerlewat ? "terlewat" as const : b.status]))
    : undefined;
  const fotoKurang = (edit ? rows : (isi.data?.baris.map((b) => b.row) ?? []))
    .filter((r) => fotoWajib.includes(r.id))
    .map((r) => map.get(r.id)?.nama ?? "barang");
  const error =
    galat ||
    (fotoKurang.length ? "Foto wajib untuk " + fotoKurang.join(", ") + "." : "") ||
    saldoTanggal.galat ||
    docs.galat ||
    katalogData.galat ||
    (id && isi.galat) || galatVersi;
  const statusDiDepan = !so && hp && kolomDok.includes("Status");
  const kolomDaftar = ["Nomor", ...(statusDiDepan ? ["Status"] : []),
    ...kolomPilihan.filter((k) => kolomDok.includes(k) && (!statusDiDepan || k !== "Status")), "Aksi"];
  const pesan = error && error.includes(galatKoneksiCK) ? (
    <GalatMuat galat={error} coba={() => {
      if (galat) {
        setGalat("");
        if (drafMuat) void ubahDariDaftar(drafMuat);
      }
      for (const sumber of [docs, katalogData, isi, saldoTanggal]) {
        if (sumber.galat) sumber.muat();
      }
    }} />
  ) : error ? (
    <p
      role="alert"
      className="rounded-lg border border-destructive bg-destructive/10 p-3 text-foreground"
    >
      {error}
    </p>
  ) : sukses ? (
    <p
      role="status"
      className="flex items-center gap-2 rounded-lg bg-success p-3 text-success-foreground"
    >
      <Check size={16} />
      {sukses}
    </p>
  ) : null;
  return {
    konfirmasi: {
      dialog, nama, nomor: target?.nomor, alasanVoid, isiAlasan, tutup: tutupKonfirmasi, kirim, sibuk,
      cekTelat, menungguDraf, infoTelat, galatDraf, so,
      galatKeputusan: galatKeputusan || galatVersi || (keputusanTerbuang(dialog) && rincianSiap && target?.diubah_pada !== versiRincian
        ? "Status dokumen berubah. Muat ulang." : ""),
      rincianSiap: versiPopupSiap,
      tanggal: target?.tanggal,
      ulangDraf: () => {
        if (isi.galat) isi.muat();
        if (katalogData.galat) katalogData.muat();
      },
    },
    isian: {
    aksi, bolehPutuskan, cariDetail, catatan, dialog, doc, keputusanSiap,
    edit, form, galatBaris, isi, items,
    katalogData, kategori, kirim, map, nama, pesan,
    pilih, q, qDetail, rows, saldoTanggal, setCatatan, setDialog,
    setFotoWajib, setGalat, setKategori, setPilih, setQ, setRows, setTanggal,
    sibuk, so, tandaJadwal, tanggal, tanggalSaldo, ubah,
    },
    akhir, aksi, arah, asalStok, bolehPutuskan, cariNomor, dari, doc,
    docs, edit, error, form, id, isi, jadwal, jenis, mulaiJadwal,
    kolomDaftar, kolomDok, nama, nomor, pesan, setAkhir,
    setDari, setEdit, setFotoWajib, setGalat, setGalatBaris, setKolomDok, setStatus,
    setSukses, sibuk, so, status, statusDiDepan, ubahDariDaftar,
  };
}

export type IsianStokProps = ReturnType<typeof useLayarStok>["isian"] & { kembali: React.ReactNode };

export function Layar(props: Parameters<typeof useLayarStok>[0]) {
  const finance = useFinanceBacaSaja();
  const konfirmasiBatal = useBatalUbah();
  const {
    isian, konfirmasi,
    akhir, aksi, arah, asalStok, bolehPutuskan, cariNomor, dari, doc,
    docs, edit, error, form, id, isi, jadwal, jenis, mulaiJadwal,
    kolomDaftar, kolomDok, nama, nomor, pesan, setAkhir,
    setDari, setEdit, setFotoWajib, setGalat, setGalatBaris, setKolomDok, setStatus,
    setSukses, sibuk, so, status, statusDiDepan, ubahDariDaftar,
  } = useLayarStok(props);
  const aksiHapusDraf = (d: Dokumen) => ({ label: "Hapus", ikon: "hapus" as const, buka: () => aksi("hapus", d) });
  const kata = nomor.trim().toLowerCase();
  const jumlahMaks = !finance && docs.data?.some((d) => d.status === "Draf" && !d.otomatis_qc) ? 3 : 2;
  const menunggu = docs.data?.filter((d) => d.status === "Menunggu persetujuan");
  const statusPilihan = so
    ? ["Draf", "Tersimpan", "Void"]
    : ["Draf", "Menunggu persetujuan", "Disetujui", "Ditolak", "Tersimpan", "Void"];
  const dasarDaftar = (docs.data ?? []).filter((d) =>
    (d.nomor.toLowerCase().includes(kata) || [...(d.barang ?? []), ...(d.varian ?? [])].some((b) => b?.toLowerCase().includes(kata))) &&
    (!dari || d.tanggal >= dari) && (!akhir || d.tanggal <= akhir),
  );
  if (!id && !edit)
    return (
      <section className={"relative " + daftarLayout}>
        {docs.menyegarkan && !error && <GarisMemuat />}
        <header className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className={judul}>{nama}</h1>
            <p className="text-muted-foreground">
              {so
                ? "Riwayat penghitungan fisik barang"
                : "Riwayat pengeluaran barang terbuang"}
            </p>
          </div>
          {!finance && <TombolAksi aksi="tambah" utama onClick={() => form()} disabled={sibuk || !docs.data}>Buat dokumen</TombolAksi>}
        </header>
        {pesan}
        {so && !docs.galat && (docs.data && jadwal.galat
          ? <GalatMuat galat={jadwal.galat} coba={docs.muat} ulangGalatBiasa />
          : <KartuOpnameHariIni data={docs.data ? jadwal.data : undefined}
            sibuk={sibuk || !docs.data || jadwal.menyegarkan}
            bukaForm={finance ? undefined : () => { if (jadwal.data) void mulaiJadwal(jadwal.data); }} />)}
        {bolehPutuskan && !docs.galat && <KartuMenungguTerbuang dokumen={menunggu} buka={arah} />}
        <BilahFilter
          label="Pencarian dan filter dokumen"
          cari={
            <Input
              aria-label="Cari nomor atau barang"
              placeholder="Cari nomor atau barang…"
              value={nomor}
              onChange={(e) => cariNomor(e.target.value)}
            />
          }
          filter={
            <>
              <RentangTanggal semuaTanggal
                nilai={[dari, akhir]}
                ubah={(a, b) => {
                  setDari(a);
                  setAkhir(b);
                }}
              />
              <FilterStatus
                label="Status"
                statusBaris={dasarDaftar.map((d) => d.status)}
                values={statusPilihan}
                selected={status}
                onChange={setStatus}
              />
            </>
          }
          kolom={
            <ProductFilter
              columns
              label="Kolom"
              values={kolomPilihan}
              selected={kolomDok}
              onChange={setKolomDok}
            />
          }
        />
        {dari && akhir && dari > akhir ? (
          <p role="alert">Periksa urutan tanggal.</p>
        ) : docs.data ? (
          <Tabel
            periode={dari + "/" + akhir + "/" + kata}
            rapat
            kolomAngka={["Total barang"]}
            kolom={kolomDaftar}
            baris={dasarDaftar
              .filter((d) => !status.length || status.includes(d.status))
              .map((d) => ({
                id: d.id,
                sel: [
                  d.nomor,
                  ...(statusDiDepan ? [<StatusDokumen key="s" nilai={d.status} />] : []),
                  ...(kolomDok.includes("Tanggal")
                    ? [tanggalTabel(d.tanggal)]
                    : []),
                  ...(kolomDok.includes("Barang") ? [
                    <div key="barang" className="grid gap-1">
                      <SelBarang barang={d.barang?.filter((b): b is string => b !== null) ?? []} cari={nomor} />
                      {d.otomatis_qc && <span className="text-sm text-muted-foreground">Tidak layak · <RujukanQC dokumen={d} /></span>}
                    </div>,
                  ] : []),
                  ...(kolomDok.includes("Total barang") ? [d.barang ? formatNumber(d.barang.length) : "—"] : []),
                  ...(!statusDiDepan && kolomDok.includes("Status")
                    ? [<StatusDokumen key="s" nilai={d.status} />]
                    : []),
                  d.status === "Void" || d.otomatis_qc || d.otomatis_sistem || d.status === "Menunggu persetujuan" || finance ? (
                    <AksiBaris key="aksi" nama={d.nomor} jumlahMaks={so ? jumlahMaks : 1} tindakan={[
                      { nama: "Lihat detail", ikon: ikonAksi.lihat, jalankan: () => arah(d.id) },
                    ]} />
                  ) : (
                    <Aksi
                      key="aksi"
                      nama={d.nomor}
                      jumlahMaks={so ? jumlahMaks : d.status === "Draf" ? 4 : 2}
                      pilihan={[
                        { label: "Lihat detail", ikon: "lihat", href: "?id=" + d.id },
                        ...(d.status === "Draf"
                          ? [
                              ...(so ? [aksiHapusDraf(d)] : []),
                              { label: "Ubah", ikon: "ubah" as const, buka: () => void ubahDariDaftar(d) },
                              { label: so ? "Simpan Final" : "Ajukan", ikon: "simpan" as const, buka: () => aksi("final", d) },
                              ...(!so && !d.pernah_ditolak ? [aksiHapusDraf(d)] : []),
                            ]
                          : d.status === "Ditolak"
                            ? [{ label: "Perbaiki", ikon: "ubah" as const, buka: () => void ubahDariDaftar(d) }]
                            : [{ label: "Void", ikon: "void" as const, buka: () => aksi("void", d) }]),
                      ]}
                    />
                  ),
                ],
              }))}
          />
        ) : (
          !error && <KerangkaMuat kolom={kolomDaftar} garis={false} />
        )}
        <KonfirmasiStok {...konfirmasi} />
      </section>
    );
  const list = "/central-kitchen/stok-" + jenis + "/";
  function batalEdit() {
    const keluar = () => {
      if (!id) return arah("");
      setEdit(false);
      setGalat("");
      setGalatBaris({});
      setFotoWajib([]);
      setSukses("");
    };
    if (so || doc?.status !== "Ditolak") return keluar();
    const berubah = isian.tanggal !== doc.tanggal || isian.catatan !== (doc.catatan ?? "") ||
      isian.rows.some((row) => !!row.fotoBaru) ||
      JSON.stringify(isian.rows) !== JSON.stringify(isi.data?.baris.map(({ row }) => row) ?? []);
    konfirmasiBatal.batal(berubah, keluar);
  }
  const kembali =
    edit && id ? (
      <Kembali
        href={
          list +
          "?id=" +
          encodeURIComponent(id) +
          (asalStok ? "&stok=" + encodeURIComponent(asalStok) : "")
        }
        asal={"Detail " + nama}
        buka={batalEdit}
      />
    ) : asalStok ? (
      <Kembali
        href={
          "/central-kitchen/inventori-stok/?stok=" + encodeURIComponent(asalStok)
        }
        asal="Detail Stok"
      />
    ) : (
      <Kembali href={list} asal={nama} buka={() => arah("")} />
    );
  const tampilkanKeputusan = bolehPutuskan && doc?.status === "Menunggu persetujuan";
  if ((id && (!docs.data || !doc)) || (!tampilkanKeputusan && (!isian.katalogData.data || (id && !isi.data))))
    return (
      <section className={kartu}>
        <KepalaDetail kembali={kembali} judul={nama} />
        {pesan || (id && docs.data && !doc ? <p role="status">Dokumen tidak ditemukan.</p> : (
          <KerangkaMuat kolom={so
            ? ["Barang", "Stok Sistem", "Stok Fisik", "Selisih saat hitung", "Telat Input", "Total", "Catatan"]
            : ["Barang", "Stok Tersedia", "Jumlah", "Satuan", "Alasan", "Catatan", "Foto"]} />
        ))}
      </section>
    );
  return <Suspense fallback={<KerangkaMuat kolom={kolomDaftar} />}>
    <IsianStok {...isian} kembali={kembali} batalEdit={batalEdit} />
    {konfirmasiBatal.dialog}
    <KonfirmasiStok {...konfirmasi} />
  </Suspense>;
}
