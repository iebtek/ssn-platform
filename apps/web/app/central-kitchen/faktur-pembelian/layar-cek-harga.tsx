"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus, RotateCw, TriangleAlert } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { bolehKelolaPembelian, labelPeran, type Peran } from "@ssn/domain/peran";
import { kondisiPerbandinganNota, formatNumber, hargaDasar, hargaDipakai, parseNonNegativeNumber, perluAlasanHarga, selisihHargaRupiah } from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { useAkses } from "../../masuk/sesi";
import { useJejakDetail } from "../../_kerangka/workspace-shell";
import { AngkaBilah } from "../_bersama/angka-bilah";
import { BilahAksi } from "../_bersama/bilah-aksi";
import { TombolAksi } from "../_bersama/tombol-aksi";
import { InputAngka } from "../_bersama/input-angka";
import { formHalaman } from "../_bersama/kelas-tabel";
import { formatRupiah } from "../_bersama/isian";
import { GalatMuat, GarisMemuat } from "../_bersama/muat";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../_bersama/tabel-dasar";
import { GaleriNota } from "./foto-nota";
import { LencanaPembayaran, LencanaTanpaNota } from "./lencana-pembayaran";
import { ProgresNota } from "./progres-nota";
import { TambahanNota } from "./barang-luar-po";
import { useBatalUbah } from "../_bersama/dialog-konfirmasi";
import { bacaNota, nilaiSelisih, rpcNota, type RincianCekNota } from "./data-nota";

const daftar = "/central-kitchen/faktur-pembelian/";
const waktu = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const tanggalSingkat = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short" });
const jumlah = (nilai: number | null, satuan: string) => nilai == null ? "—" : formatNumber(nilai) + " " + satuan;
const rupiah = (nilai: number | null) => nilai == null ? "—" : formatRupiah(nilai);
const angkaTabel = (nilai: number | null) => nilai == null ? "—" : formatNumber(nilai);
type Baris = RincianCekNota["baris"][number];
const hargaNota = (b: Baris) => b.nota?.hargaNota ?? null;
const jumlahNota = (b: Baris) => b.nota?.jumlahNota ?? null;
const tidakTerbaca = (b: Baris) => !b.nota?.tidakAdaDiNota &&
  (b.nota?.tidakTerbaca === true || hargaNota(b) === null || jumlahNota(b) === null);
const hargaPembandingNota = (b: Baris) => b.nota?.satuanBeda ? null : b.nota?.hargaSatuanFaktur ?? hargaNota(b);
const jumlahPembandingNota = (b: Baris) => b.nota?.jumlahSatuanFaktur ?? jumlahNota(b);
const rumusPO = (b: Baris) => b.hargaPODasar == null || !b.satuanDasar || !b.konversi ||
  (b.satuanPO === b.satuan && b.isiSebenarnya == null) ? null
  : rupiah(b.hargaPODasar) + "/" + b.satuanDasar + " × " + formatNumber(b.konversi);
const jumlahBeda = (b: Baris) => b.luarPO !== "menunggu" && !b.nota?.satuanBeda && jumlahPembandingNota(b) !== null && jumlahPembandingNota(b) !== b.jumlah;
const tandaNota = (b: Baris, tanpaNota: boolean) => [
  b.luarPO === "menunggu" ? "Di luar PO · menunggu konfirmasi Inventory" : b.luarPO ? "Di luar PO" : null,
  b.nota?.tidakAdaDiNota ? "Tidak ada di nota" : (tanpaNota ? b.nota?.tidakTerbaca : tidakTerbaca(b)) ? "Tidak terbaca" : null,
  jumlahBeda(b) ? "Nota " + jumlah(jumlahPembandingNota(b), b.satuan) + " · diterima " + jumlah(b.jumlah, b.satuan) : null,
  b.nota?.satuanBeda ? "Satuan nota beda" + (b.nota.satuanNota ? " (" + b.nota.satuanNota + ")" : "") : null,
  (b.nota?.jumlahBarisNota ?? 0) > 1 ? b.nota!.jumlahBarisNota + " baris di nota, digabung" : null,
].filter((tanda): tanda is string => tanda !== null);
const pesanBaca = {
  kunci_kosong: "AI belum aktif: kunci AI belum dipasang.",
  foto_gagal: "Foto nota tidak bisa dibuka. Unggah ulang fotonya.",
  ai_ditolak: "AI gagal membaca nota (kode: ai_ditolak). Coba Baca ulang.",
  ai_terpotong: "AI gagal membaca nota (kode: ai_terpotong). Coba Baca ulang.",
  json_rusak: "AI gagal membaca nota (kode: json_rusak). Coba Baca ulang.",
  kosong: "AI tidak menemukan baris barang di foto.",
  yakin_rendah: "AI kurang yakin, cek manual",
  berhasil: null,
};

function Pemeriksaan({ id }: { id: string }) {
  const router = useRouter();
  const detail = daftar + "?id=" + id;
  const kembaliKeDaftar = useCallback(() => router.push(daftar), [router]);
  const [data, setData] = useState<RincianCekNota>();
  useJejakDetail(data?.nomor, kembaliKeDaftar, "Cek harga", detail);
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [harga, isiHarga] = useState<Record<string, string>>({});
  const [alasan, isiAlasan] = useState("");
  const [rasio, isiRasio] = useState<Record<string, string>>({});
  const [alasanTersimpan, isiAlasanTersimpan] = useState<string | null>(null);
  const [pesan, setPesan] = useState("");
  const [pesanTambahan, isiPesanTambahan] = useState("");
  const [galatSimpan, setGalatSimpan] = useState("");
  const batalUbah = useBatalUbah();
  const versi = useRef({ saat: 0 });
  const muat = useCallback(async (simpanIsian = false) => {
    const saat = ++versi.current.saat;
    try {
      const cek = await rpcNota("ck_rincian_cek_nota", { id }) as RincianCekNota;
      if (versi.current.saat === saat) {
        setData(cek);
        setGalat("");
        if (!simpanIsian) {
          isiHarga({});
          isiAlasan("");
          isiAlasanTersimpan(null);
          isiRasio({});
        }
        return cek;
      }
    } catch (error) {
      if (versi.current.saat === saat) setGalat(error instanceof Error ? error.message : "Faktur tidak dapat dibuka.");
    }
  }, [id]);
  useEffect(() => {
    let aktif = true;
    const pelacak = versi.current;
    void Promise.resolve().then(() => { if (aktif) void muat(); });
    return () => { aktif = false; pelacak.saat++; };
  }, [muat]);
  useEffect(() => {
    if (data?.status !== "menunggu_baca") return;
    const interval = window.setInterval(() => { if (!document.hidden) void muat(); }, 3000);
    return () => window.clearInterval(interval);
  }, [data?.status, muat]);

  if (!data) return <>{galat ? <GalatMuat galat={galat} coba={() => void muat()} ulangGalatBiasa /> : <GarisMemuat />}
    <Link href={daftar} className="w-fit text-sm">Kembali ke Faktur Pembelian</Link></>;

  const dapatCek = data.status === "perlu_cek";
  const menunggu = data.status === "menunggu_baca";
  const kurangYakin = !data.contoh && data.penyebab === "yakin_rendah";
  const tandai = (b: Baris) => kurangYakin && (hargaNota(b) !== null || jumlahNota(b) !== null);
  const ulang = dapatCek && (kurangYakin || data.alasan === "Nota belum terbaca");
  const pesanStatus = data.contoh
    ? "Mode Contoh: hasil baca dibuat otomatis, bukan dari foto. AI sungguhan aktif setelah kunci AI dipasang."
    : kurangYakin ? pesanBaca.yakin_rendah
      : ulang ? (data.penyebab && pesanBaca[data.penyebab]) || "Nota belum terbaca." : null;
  const siap = data.status === "siap_bayar";
  const bisaEdit = dapatCek || siap;
  const tanpaNota = !!data.alasanTanpaNota;
  const diterima = data.baris.filter((b) => b.luarPO !== "menunggu");
  const barangMenunggu = data.baris.filter((b) => b.luarPO === "menunggu");
  const labelDasar = data.po ? "PO" : "Faktur";
  const labelHarga = "Harga " + labelDasar;
  const dasar = (b: Baris) => b.luarPO ? null : hargaDasar(b.harga, b.hargaPO);
  const bawaan = (b: Baris) => b.luarPO ? b.harga
    : hargaDipakai(b.harga, b.hargaPO, hargaPembandingNota(b), siap || alasanTersimpan !== null);
  const isian = (b: Baris) => harga[b.id] ?? (bawaan(b) == null ? "" : formatNumber(bawaan(b)!));
  const nilai = (b: Baris) => harga[b.id] === undefined ? bawaan(b) : parseNonNegativeNumber(isian(b)) ?? null;
  const diubah = data.baris.some((b) => nilai(b) !== bawaan(b)) || alasan !== (alasanTersimpan ?? "") ||
    Object.values(rasio).some(Boolean);
  const tampilkanFaktur = siap && !diubah;
  const selisih = (b: Baris) => selisihHargaRupiah(nilai(b), dasar(b), b.jumlah);
  const total = (harga: (b: Baris) => number | null, qty: (b: Baris) => number | null = (b) => b.jumlah,
    baris = diterima) => baris.every((b) => harga(b) !== null && qty(b) !== null)
      ? baris.reduce((sum, b) => sum + Math.round(harga(b)! * qty(b)!), 0) : null;
  const totalDipakai = total(nilai);
  const barisDasar = diterima.filter((b) => !b.luarPO);
  const totalSelisih = barisDasar.every((b) => selisih(b) !== null)
    ? barisDasar.reduce((sum, b) => sum + selisih(b)!, 0) : null;
  const ralat = (b: Baris, ambilPO = false) => {
    if (ambilPO) return jumlahBeda(b) || b.nota?.satuanBeda === true;
    const harga = nilai(b);
    if (harga === null) return false;
    return perluAlasanHarga(harga, dasar(b), hargaPembandingNota(b), { jumlahBeda: jumlahBeda(b), satuanBeda: b.nota?.satuanBeda });
  };
  const selisihJumlah = data.baris.filter(jumlahBeda).map((b) => {
    const delta = jumlahPembandingNota(b)! - b.jumlah;
    const nilai = hargaPembandingNota(b);
    return "Nota menagih " + jumlah(Math.abs(delta), b.satuan) + " " + b.nama +
      (delta > 0 ? " lebih banyak" : " lebih sedikit") + " dari yang diterima" +
      (nilai === null ? "." : " (" + rupiah(Math.abs(delta * nilai)) + ").");
  });
  const totalNota = data.totalNota ?? total(hargaNota, jumlahNota);
  const jumlahNotaBermasalah = {
    tidakAda: diterima.filter((b) => b.nota?.tidakAdaDiNota).length,
    tidakTerbaca: diterima.filter(tidakTerbaca).length,
    luar: (data.barangLuar?.length ?? 0) + barangMenunggu.length + (data.barangDitolak?.length ?? 0),
    satuanBeda: diterima.some((b) => b.nota?.satuanBeda),
  };
  const { tidakAda, tidakTerbaca: belumTerbaca, luar } = jumlahNotaBermasalah;
  const peringatanNota = [
    tidakAda > 0 && tidakAda + " barang Faktur tidak ada di nota",
    belumTerbaca > 0 && belumTerbaca + " barang Faktur tidak terbaca di nota",
    luar > 0 && luar + " barang di nota tidak ada di Faktur",
  ].filter(Boolean).join(" · ");
  const bandingNota = kondisiPerbandinganNota(totalNota, totalDipakai, jumlahNotaBermasalah);
  const bandingDasar = kondisiPerbandinganNota(totalNota, total((b) => dasar(b) ?? b.harga), jumlahNotaBermasalah);
  const alasanDariNota = !tanpaNota && (bandingNota.wajibAlasan || (!siap && bandingDasar.wajibAlasan));
  const sebabAlasanNota = [
    (tidakAda > 0 || belumTerbaca > 0 || luar > 0 || jumlahNotaBermasalah.satuanBeda) && "ada barang yang tidak bisa dicek ke nota",
    ((bandingNota.bedaTotal ?? 0) > 0 || (!siap && (bandingDasar.bedaTotal ?? 0) > 0)) && "total berbeda dari nota",
  ].filter(Boolean).join(" atau ");
  const wajibAlasan = data.baris.some((b) => ralat(b)) || alasanDariNota;
  const petunjukAlasan = tanpaNota ? "(wajib bila Penyesuaian Harga Satuan beda dari " +
    (data.po ? "PO" : "harga Faktur") + ")"
    : alasanDariNota
      ? "(wajib karena " + sebabAlasanNota + ")"
      : "(wajib bila Penyesuaian Harga Satuan beda dari harga nota, atau jumlah di nota beda)";
  const tandaBaris = (b: Baris) => <>
    {(b.isiSebenarnya != null || (b.satuanPO && b.satuanPO !== b.satuan)) && <span className="w-fit rounded bg-blue-100 px-1.5 py-0.5 text-xs text-blue-900 dark:bg-blue-950 dark:text-blue-200">
      Satuan {b.satuan}{b.isiSebenarnya != null && " · isi sebenarnya " + jumlah(b.isiSebenarnya, b.satuanDasar ?? "")}
    </span>}
    {tandaNota(b, tanpaNota).map((tanda) =>
      <span key={tanda} className="w-fit rounded bg-warning px-1.5 py-0.5 text-xs text-warning-foreground">{tanda}</span>)}
  </>;
  const lencanaNota = (teks: string, sesuai = false) => <span className={
    "w-fit max-w-full whitespace-normal rounded px-1.5 py-0.5 text-xs font-semibold " +
    (sesuai ? "bg-success text-success-foreground" : "bg-warning text-warning-foreground")}>{teks}</span>;
  const sel = (angka: number | null) => <span className={angka === null ? undefined : angka === 0
    ? tanpaNota ? "text-success-foreground" : "text-muted-foreground"
    : angka < 0 ? "font-semibold text-success-foreground" : "font-semibold text-destructive"}>
    {angka === 0 ? tanpaNota ? "cocok" : "sama dengan " + labelDasar : nilaiSelisih(angka)}</span>;
  const selBaris = (b: Baris) => {
    const angka = selisih(b);
    return !tanpaNota && (angka === 0 || angka === null) && (b.nota?.tidakAdaDiNota || tidakTerbaca(b))
      ? lencanaNota("Perlu cek manual") : sel(angka);
  };
  const selTotal = () => {
    if (tanpaNota) return sel(totalSelisih);
    const beda = bandingNota.bedaTotal;
    const statusNota = beda !== null && beda > 0 ? lencanaNota("beda " + rupiah(beda) + " dari nota")
      : bandingNota.sesuaiNota ? lencanaNota("sesuai nota", true) : null;
    return statusNota ? <div className="grid justify-items-end gap-1">
      {totalSelisih !== null && totalSelisih !== 0 && sel(totalSelisih)}
      {statusNota}
    </div> : sel(totalSelisih);
  };
  function mulaiUbah() {
    setPesan("");
    setGalatSimpan("");
  }
  function isianHarga(b: Baris, hp = false) {
    const n = nilai(b);
    const unitPanjang = b.satuan.length > 3;
    return <div className="grid gap-1 text-right">
      <div className={"relative w-full sm:ml-auto " + (unitPanjang ? "sm:w-32" : "sm:w-24")}>
        {hp && <span aria-hidden className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-xs text-muted-foreground">Rp</span>}
        <InputAngka aria-label={"Penyesuaian Harga Satuan " + b.nama} aria-description={"per " + b.satuan}
          desimal={3} disabled={sibuk || !bisaEdit}
          className={"w-full pl-1 text-right tabular-nums " + (unitPanjang ? "pr-16 " : "pr-9 ") +
            (n !== bawaan(b) ? "border-primary" : "")}
          value={isian(b)} ubah={(isi) => { isiHarga((lama) => ({ ...lama, [b.id]: isi })); mulaiUbah(); }} />
        <span aria-hidden className={"pointer-events-none absolute inset-y-0 right-2 flex items-center text-xs text-muted-foreground " +
          (unitPanjang ? "max-w-14" : "max-w-7")} title={"/" + b.satuan}>
          <span className="truncate">/{b.satuan}</span>
        </span>
      </div>
      <span className="text-xs text-muted-foreground">{n == null ? "—" : "= " + rupiah(Math.round(n * b.jumlah))}</span>
    </div>;
  }
  function tambahSatuan(b: Baris) {
    const satuan = b.nota?.satuanNota;
    if (!bisaEdit || !satuan || !b.nota?.satuanBeda || b.notaTerdaftar !== false || !b.nota.jumlahBarisNota) return null;
    const penuh = (b.jumlahSatuan ?? 0) >= 3;
    const nilai = parseNonNegativeNumber(rasio[b.id] ?? "");
    return <div className="grid max-w-full gap-1 rounded-lg border bg-background p-2 text-xs font-normal whitespace-normal">
      <span className="text-muted-foreground">Belum terdaftar</span>
      <label className="flex flex-wrap items-center gap-1">
        <span>1 {satuan} =</span>
        <InputAngka aria-label={"Konversi satuan nota " + b.nama} desimal={3} className="h-8 w-20 text-right"
          value={rasio[b.id] ?? ""} disabled={sibuk || penuh} ubah={(isi) => { isiRasio((lama) => ({ ...lama, [b.id]: isi })); mulaiUbah(); }} />
        <span>{b.satuan}</span>
      </label>
      {penuh && <p className="text-muted-foreground">Bahan ini sudah memiliki 3 satuan.</p>}
      <Button type="button" variant="outline" size="sm" className="h-auto max-w-full justify-self-start whitespace-normal"
        disabled={sibuk || penuh || !nilai} onClick={() => void simpanSatuan(b.id, nilai!)}>
        <Plus aria-hidden />Tambah satuan {satuan}
      </Button>
    </div>;
  }
  async function simpanSatuan(baris: string, rasio: number) {
    if (!data || sibuk) return;
    setSibuk(true);
    setGalatSimpan("");
    try {
      await rpcNota("ck_tambah_satuan_nota", { id, upaya: data.upaya, baris, rasio });
      isiRasio((lama) => ({ ...lama, [baris]: "" }));
      setPesan("");
      isiPesanTambahan("Satuan nota ditambahkan ke Bahan Baku.");
      window.dispatchEvent(new Event("ssn:mutasi-ck"));
      const cek = await muat(true);
      const hargaNotaTerbaru = cek?.baris.find((b) => b.id === baris)?.nota?.hargaSatuanFaktur;
      isiHarga((lama) => {
        const sisa = { ...lama };
        if ((cek?.status === "siap_bayar" || alasanTersimpan !== null) && hargaNotaTerbaru != null) sisa[baris] = formatNumber(hargaNotaTerbaru);
        else delete sisa[baris];
        return sisa;
      });
    } catch (error) {
      setGalatSimpan(error instanceof Error ? error.message : "Satuan belum ditambahkan.");
    } finally { setSibuk(false); }
  }
  function batalEdit() {
    batalUbah.batal(diubah, () => {
      if (!siap) { router.push(detail); return; }
      isiHarga({});
      isiRasio({});
      isiAlasan(alasanTersimpan ?? "");
      mulaiUbah();
    });
  }
  async function tambahBarang(indeks: number, bahanId: string) {
    if (!data || sibuk) return;
    if (!alasan.trim()) {
      setGalatSimpan("Isi alasan menambahkan barang di luar PO.");
      document.getElementById("alasan-cek-harga")?.focus();
      return;
    }
    setSibuk(true);
    setGalatSimpan("");
    try {
      await rpcNota("ck_tambah_barang_luar_po", { id, upaya: data.upaya, indeks, bahan_id: bahanId, alasan });
      setPesan("");
      isiPesanTambahan("Barang ditambahkan dari nota. Faktur menunggu Inventory mengonfirmasi jumlah yang diterima.");
      await muat(true);
    } catch (error) {
      setGalatSimpan(error instanceof Error ? error.message : "Barang belum ditambahkan.");
    } finally { setSibuk(false); }
  }
  async function simpan(keputusan: "setujui" | "ubah") {
    if (!data || sibuk) return;
    const ubah = keputusan === "ubah";
    if (ubah && data.baris.some((b) => nilai(b) === null)) {
      setGalatSimpan("Isi harga yang benar untuk setiap barang.");
      return;
    }
    if (!alasan.trim() && data.baris.some((b) => ralat(b, !ubah))) {
      setGalatSimpan(tanpaNota ? "Isi alasan jika harga berbeda dari " + (data.po ? "PO." : "Faktur.")
        : data.baris.some((b) => jumlahBeda(b) || b.nota?.satuanBeda)
          ? "Isi alasan jika jumlah atau satuan nota berbeda." : "Isi alasan jika harga berbeda dari nota.");
      return;
    }
    if (!tanpaNota && !alasan.trim() && (ubah ? bandingNota : bandingDasar).wajibAlasan) {
      setGalatSimpan("Isi alasan bila ada barang yang tidak bisa dicek ke nota atau total berbeda dari nota.");
      return;
    }
    setSibuk(true);
    mulaiUbah();
    try {
      await rpcNota("ck_putuskan_harga_nota", { id, upaya: data.upaya, revisi: data.revisi,
        keputusan, harga: Object.fromEntries(data.baris.map((b) => [b.id, nilai(b)])), alasan });
      window.dispatchEvent(new Event("ssn:mutasi-ck"));
      isiPesanTambahan("");
      const hasil = await muat(true);
      if (hasil) {
        isiHarga({});
        isiRasio({});
        isiAlasan(alasan.trim());
        isiAlasanTersimpan(alasan.trim());
        const tersimpan = siap ? "Perubahan harga tersimpan." : "Harga Faktur tersimpan.";
        setPesan(hasil.status === "siap_bayar" ? (siap ? tersimpan : tersimpan + " Faktur siap dibayar.")
          : hasil.status === "perlu_cek" && hasil.baris.some((b) => b.luarPO === "menunggu")
            ? tersimpan + " Menunggu konfirmasi Inventory." : tersimpan);
      }
    } catch (error) {
      setGalatSimpan(error instanceof Error ? error.message : "Keputusan belum tersimpan.");
    } finally { setSibuk(false); }
  }

  async function bacaUlang() {
    setSibuk(true);
    try {
      await bacaNota({ id, ulang: true });
      await muat();
    } catch {
      setGalat("Nota belum terbaca.");
    } finally { setSibuk(false); }
  }

  return (
    <article className={formHalaman + " min-w-0"}>
      <Link href={detail} className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft size={14} />Kembali ke {data.nomor}</Link>
      <header className="grid gap-1 max-sm:rounded-lg max-sm:border max-sm:bg-card max-sm:p-3">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight max-sm:sr-only">Cek harga {data.nomor}</h1>
          <p className="mr-auto font-semibold sm:hidden">{data.nomor}</p>
          <LencanaPembayaran nilai={data.status} />{tanpaNota && <LencanaTanpaNota />}{data.contoh && <span className="rounded-full bg-warning px-2 py-0.5 text-xs font-semibold text-warning-foreground">Contoh</span>}
        </div>
        <p className="text-sm text-muted-foreground sm:hidden">{data.supplier} · {tanggalSingkat.format(new Date(data.tanggal + "T00:00:00+07:00"))}</p>
        <p className="text-sm text-muted-foreground max-sm:hidden">{data.supplier} · {data.po ?? "Tanpa PO"} · diterima
          {data.peran ? " " + labelPeran[data.peran as Peran] : ""} {waktu.format(new Date(data.dibuat))}
          {data.selesai && " · dibaca " + waktu.format(new Date(data.selesai))}</p>
        {tanpaNota && <p className="text-sm text-muted-foreground">Alasan: {data.alasanTanpaNota}</p>}
      </header>
      {galat && <GalatMuat galat={galat} coba={() => void muat()} ulangGalatBiasa />}
      {pesan && <p role="status" className={"rounded-lg border p-3 " + (siap
        ? "bg-success text-success-foreground" : "bg-warning text-warning-foreground")}>{pesan}</p>}
      {pesanTambahan && <p role="status" className="rounded-lg bg-warning p-3 text-warning-foreground">{pesanTambahan}</p>}
      {!!data.barangDitolak?.length && <p className="rounded-lg border bg-muted p-3">
        Tidak diterima Inventory: {data.barangDitolak.map((nama, i) => <span key={nama + i} className="block">{nama}</span>)}
      </p>}
      {pesanStatus && <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-warning p-3 text-warning-foreground">
        <p>{pesanStatus}</p>
        {ulang &&
          <Button type="button" variant="outline" disabled={sibuk} onClick={() => void bacaUlang()}><RotateCw />Baca ulang</Button>}
      </div>}
      {!tanpaNota && !menunggu && peringatanNota && <p className="rounded-lg border bg-warning p-3 text-warning-foreground">
        {peringatanNota}.
      </p>}
      {tanpaNota && dapatCek && <p className="rounded-lg border bg-warning p-3 text-warning-foreground">
        {data.po ? "Faktur tanpa nota. Periksa harga dengan PO, lalu Simpan harga."
          : "Faktur tanpa nota dan tanpa PO: harga diketik Inventory. Cek dengan harga pasar, lalu Simpan harga."}
      </p>}
      <div className={"grid min-w-0 items-start gap-4 max-sm:contents " +
        (menunggu ? "lg:grid-cols-[calc(var(--spacing)*64)_minmax(0,1fr)]" : "")}>
        <GaleriNota foto={data.foto} besar={menunggu} barang={tanpaNota} />
        {menunggu ? <ProgresNota id={id} foto={data.foto.length} /> : <div className="min-w-0 sm:overflow-hidden sm:rounded-lg sm:border sm:bg-card">
          <div className="hidden sm:block">
            <Table aria-label="Perbandingan harga nota">
              <TableHeader className="bg-muted"><TableRow>
                {["Barang", "Diterima", ...(!tanpaNota ? ["Jml di Nota"] : []), labelHarga, "Harga nota", "Penyesuaian Harga Satuan", "Selisih dari " + (data.po ? "PO" : "Faktur") + " (Rp)"].map((label, i) =>
                  <TableHead key={label} scope="col" angka={i > 0} className={"whitespace-normal" + (label === "Penyesuaian Harga Satuan" ? " sm:w-40" : "")}>{label}</TableHead>)}
              </TableRow></TableHeader>
              <TableBody>{data.baris.map((b) => <TableRow key={b.id}
                className={b.nota?.hargaBeda ? "bg-destructive/10" : tandaNota(b, tanpaNota).length ? "bg-warning/60" : undefined}>
                <TableCell className="font-medium"><div className="grid gap-1">{b.nama}{tandaBaris(b)}{tambahSatuan(b)}</div></TableCell>
                <TableCell angka>{jumlah(b.luarPO === "menunggu" ? null : b.jumlah, b.satuan)}</TableCell>
                {!tanpaNota && <TableCell angka>{jumlah(jumlahNota(b), b.nota?.satuanNota ?? b.satuan)}</TableCell>}
                <TableCell angka>{angkaTabel(dasar(b))}{b.hargaPO != null && b.satuanDasar && "/" + b.satuan}
                  {rumusPO(b) && <span className="block text-xs text-muted-foreground">{rumusPO(b)}</span>}
                </TableCell>
                <TableCell angka>{tanpaNota ? "Tanpa nota" : angkaTabel(hargaNota(b))}
                  {(b.nota?.satuanBeda || b.nota?.hargaSatuanFaktur != null) && hargaNota(b) !== null && "/" + b.nota.satuanNota}
                  {tandai(b) && <span className="block text-xs text-muted-foreground">Cek manual</span>}
                  {!tanpaNota && hargaNota(b) === null && !b.nota?.tidakAdaDiNota && !b.nota?.tidakTerbaca &&
                    <span className="block text-xs text-muted-foreground">Tidak terbaca</span>}
                </TableCell>
                <TableCell angka>{isianHarga(b)}</TableCell><TableCell angka>{selBaris(b)}</TableCell>
              </TableRow>)}
                <TableRow className="font-semibold"><TableCell colSpan={tanpaNota ? 2 : 3}>Total</TableCell>
                  <TableCell angka>{rupiah(total(dasar, undefined, barisDasar))}<span className="block text-xs font-normal text-muted-foreground">
                    {data.po ? "total PO" : "total Faktur"}
                  </span></TableCell><TableCell angka>{tanpaNota ? null : angkaTabel(totalNota)}</TableCell>
                  <TableCell angka>{rupiah(totalDipakai)}<span className="block text-xs font-normal text-muted-foreground">total bayar</span></TableCell><TableCell angka>{selTotal()}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
          <ul aria-label="Perbandingan harga nota" className="divide-y border-y sm:hidden">
            {data.baris.map((b) => <li key={b.id} className="grid gap-1.5 py-3">
              <div className="flex items-start justify-between gap-2 text-sm">
                <strong>{b.nama} · {jumlah(b.luarPO === "menunggu" ? null : b.jumlah, b.satuan)}</strong>{selBaris(b)}
              </div>
              <p className="text-sm text-muted-foreground">{data.po ? "PO" : "Faktur"} {rupiah(dasar(b))}{b.hargaPO != null && b.satuanDasar && "/" + b.satuan}{rumusPO(b) && " (" + rumusPO(b) + ")"} · {tanpaNota
                ? "Tanpa nota" : b.nota?.tidakAdaDiNota ? "Tidak ada harga nota" : hargaNota(b) === null ? "Nota tidak terbaca"
                  : "nota " + rupiah(hargaNota(b)) + "/" + (b.nota?.satuanNota ?? b.satuan)}</p>
              {tandaBaris(b)}
              {tambahSatuan(b)}
              {tandai(b) && <p className="text-xs text-muted-foreground">Cek manual</p>}
              <label className="grid gap-1 text-xs text-muted-foreground">Penyesuaian Harga Satuan · per {b.satuan}{isianHarga(b, true)}</label>
            </li>)}
            {!tanpaNota && <li className="grid gap-1.5 py-3 text-sm">
              <div className="flex items-start justify-between gap-2">
                <strong>Total bayar {rupiah(totalDipakai)}</strong>{selTotal()}
              </div>
              {totalNota !== null && <p className="text-muted-foreground">Total nota {rupiah(totalNota)}</p>}
            </li>}
          </ul>
          {!tanpaNota && totalNota !== null && totalDipakai !== null && totalNota !== totalDipakai && <div
            className={"m-3 items-start gap-2 rounded-lg border bg-warning p-3 text-sm text-warning-foreground " + (selisihJumlah.length ? "flex" : "hidden sm:flex")}>
            <TriangleAlert aria-hidden className="size-4 shrink-0 text-warning-foreground" />
            <div><span className="font-normal">Total nota</span> <strong>{rupiah(totalNota)}</strong>
              {" · "}<span className="font-normal">Total bayar</span> <strong>{rupiah(totalDipakai)}</strong>.
              {selisihJumlah.length > 0 && <p>{selisihJumlah.join(" ")} Yang dibayar tetap jumlah diterima.</p>}</div>
          </div>}
          {dapatCek && data.po && !!data.barangLuar?.length &&
            <TambahanNota baris={data.barangLuar} sibuk={sibuk} tambah={(indeks, bahanId) => void tambahBarang(indeks, bahanId)} />}
          {bisaEdit && <label className="mt-3 grid gap-1.5 text-sm font-medium sm:px-4 sm:pb-3">
            <span>Alasan {wajibAlasan && <span className="text-destructive" aria-hidden>* </span>}
              <span id="petunjuk-alasan-cek-harga" className="font-normal text-muted-foreground">{petunjukAlasan}</span></span>
            <Textarea id="alasan-cek-harga" aria-label="Alasan" aria-describedby="petunjuk-alasan-cek-harga"
              rows={3} className="field-sizing-fixed min-h-0 bg-background dark:bg-background"
              required={wajibAlasan} value={alasan} disabled={sibuk}
              onChange={(e) => { isiAlasan(e.target.value); mulaiUbah(); }}
              placeholder="Contoh: supplier salah tulis, sudah konfirmasi" />
            {galatSimpan && <span role="alert" className="text-destructive">{galatSimpan}</span>}
          </label>}
        </div>}
      </div>
      {(menunggu || bisaEdit) && (
        <BilahAksi
          ringkasan={<div className="min-w-0">
            <AngkaBilah label="Total bayar" nilai={rupiah(menunggu ? null : totalDipakai)} />
            {barangMenunggu.map((b) => <p key={b.id} className="text-xs text-muted-foreground">
              {b.nama} dihitung setelah dikonfirmasi Inventory
            </p>)}
          </div>}
          sekunder={[
            !menunggu && !tampilkanFaktur && { aksi: "batal", label: "Batal", disabled: sibuk, jalankan: batalEdit },
            !siap && { aksi: "pakai-po", label: data.po ? "Pakai Harga PO" : "Pakai Harga Faktur",
              disabled: sibuk || menunggu, jalankan: () => void simpan("setujui"),
            },
          ]}
          utama={tampilkanFaktur
            ? <TombolAksi type="button" aksi="lihat" utama disabled={sibuk} onClick={() => router.push(detail)}>Lihat Faktur</TombolAksi>
            : <TombolAksi type="button" aksi="setujui" utama className={siap ? undefined : "max-sm:h-auto max-sm:py-2"} disabled={sibuk || menunggu} onClick={() => void simpan("ubah")}>
                {siap ? "Simpan perubahan" : "Pakai Penyesuaian Harga"}
              </TombolAksi>}
        />
      )}
      {batalUbah.dialog}
    </article>
  );
}

export default function AksesCekHarga({ id }: { id: string }) {
  const akses = useAkses();
  if (akses.status !== "aktif") return <GarisMemuat />;
  if (!bolehKelolaPembelian(akses.peran)) return <div><h1 className="text-2xl font-bold">Halaman ini bukan untuk peranmu</h1>
    <Link href={daftar}>Kembali ke Faktur Pembelian</Link></div>;
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return <div><h1>Faktur tidak ditemukan</h1><Link href={daftar}>Kembali ke Faktur Pembelian</Link></div>;
  return <Pemeriksaan key={id} id={id} />;
}
