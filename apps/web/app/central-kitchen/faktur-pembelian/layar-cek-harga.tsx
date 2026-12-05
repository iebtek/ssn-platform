"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, RotateCw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { bolehKelolaPembelian, labelPeran, type Peran } from "@ssn/domain/peran";
import { formatNumber, hargaDasar, hargaDipakai, parseNonNegativeNumber, perluAlasanHarga, selisihHargaRupiah } from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { Input } from "../../gaya/b/_ui/input";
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
const beda = (b: Baris) => b.nota?.hargaBeda || hargaNota(b) !== b.harga || jumlahNota(b) !== b.jumlah;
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
  const [pesan, setPesan] = useState("");
  const [galatSimpan, setGalatSimpan] = useState("");
  const versi = useRef({ saat: 0 });
  const muat = useCallback(async () => {
    const saat = ++versi.current.saat;
    try {
      const cek = await rpcNota("ck_rincian_cek_nota", { id }) as RincianCekNota;
      if (versi.current.saat === saat) {
        setData(cek);
        setGalat("");
        isiHarga({});
        isiAlasan("");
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
    const interval = window.setInterval(() => void muat(), 4000);
    return () => window.clearInterval(interval);
  }, [data?.status, muat]);

  if (!data) return <>{galat ? <GalatMuat galat={galat} coba={muat} ulangGalatBiasa /> : <GarisMemuat />}
    <Link href={daftar} className="w-fit text-sm">Kembali ke Faktur Pembelian</Link></>;

  const dapatCek = data.status === "perlu_cek";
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
  const labelHarga = data.po ? "Harga PO" : "Harga Faktur";
  const dasar = (b: Baris) => hargaDasar(b.harga, b.hargaPO);
  const bawaan = (b: Baris) => hargaDipakai(b.harga, b.hargaPO, hargaNota(b), siap);
  const isian = (b: Baris) => harga[b.id] ?? (bawaan(b) == null ? "" : formatNumber(bawaan(b)!));
  const nilai = (b: Baris) => parseNonNegativeNumber(isian(b)) ?? null;
  const diubah = data.baris.some((b) => nilai(b) !== bawaan(b));
  const selisih = (b: Baris) => selisihHargaRupiah(nilai(b), dasar(b), b.jumlah);
  const total = (harga: (b: Baris) => number | null, qty: (b: Baris) => number | null = (b) => b.jumlah) =>
    data.baris.every((b) => harga(b) !== null && qty(b) !== null)
      ? data.baris.reduce((sum, b) => sum + Math.round(harga(b)! * qty(b)!), 0) : null;
  const totalDipakai = total(nilai);
  const totalSelisih = data.baris.every((b) => selisih(b) !== null)
    ? data.baris.reduce((sum, b) => sum + selisih(b)!, 0) : null;
  const ralat = (b: Baris) => nilai(b) !== null && perluAlasanHarga(nilai(b)!, dasar(b), hargaNota(b));
  const sel = (angka: number | null) => <span className={angka === null ? undefined : angka === 0
    ? "text-success-foreground" : angka < 0 ? "font-semibold text-success-foreground" : "font-semibold text-destructive"}>
    {angka === 0 ? "cocok" : nilaiSelisih(angka)}</span>;
  function isianHarga(b: Baris) {
    return <InputAngka aria-label={"Harga dipakai " + b.nama} desimal={3} disabled={sibuk || !bisaEdit}
      className={"w-full text-right tabular-nums sm:ml-auto sm:w-24 " + (nilai(b) !== bawaan(b) ? "border-primary" : "")}
      value={isian(b)} ubah={(isi) => { isiHarga((lama) => ({ ...lama, [b.id]: isi })); setGalatSimpan(""); }} />;
  }
  function batalEdit() {
    isiHarga({});
    isiAlasan("");
    setGalatSimpan("");
  }
  async function simpan(keputusan: "setujui" | "ubah") {
    if (!data || sibuk) return;
    const ubah = keputusan === "ubah";
    if (ubah && data.baris.some((b) => nilai(b) === null)) {
      setGalatSimpan("Isi harga yang benar untuk setiap barang.");
      return;
    }
    if (ubah && data.baris.some(ralat) && !alasan.trim()) {
      setGalatSimpan(tanpaNota ? "Isi alasan jika harga berbeda dari " + (data.po ? "PO." : "Faktur.")
        : "Isi alasan jika harga berbeda dari nota.");
      return;
    }
    setSibuk(true);
    setGalatSimpan("");
    try {
      await rpcNota("ck_putuskan_harga_nota", { id, upaya: data.upaya, revisi: data.revisi,
        keputusan, harga: Object.fromEntries(data.baris.map((b) => [b.id, nilai(b)])), alasan: ubah ? alasan : null });
      setPesan("Harga Faktur tersimpan. Faktur siap dibayar.");
      window.dispatchEvent(new Event("ssn:mutasi-ck"));
      await muat();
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
      {galat && <GalatMuat galat={galat} coba={muat} ulangGalatBiasa />}
      {pesan && <p role="status" className="rounded-lg border bg-success p-3 text-success-foreground">{pesan}</p>}
      {pesanStatus && <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-warning p-3 text-warning-foreground">
        <p>{pesanStatus}</p>
        {ulang &&
          <Button type="button" variant="outline" disabled={sibuk} onClick={() => void bacaUlang()}><RotateCw />Baca ulang</Button>}
      </div>}
      {tanpaNota && dapatCek && <p className="rounded-lg border bg-warning p-3 text-warning-foreground">
        {data.po ? "Faktur tanpa nota. Periksa harga dengan PO, lalu Simpan harga."
          : "Faktur tanpa nota dan tanpa PO: harga diketik Inventory. Cek dengan harga pasar, lalu Simpan harga."}
      </p>}
      {siap && !tanpaNota && !pesanStatus && <p className="rounded-lg border bg-success p-3 text-success-foreground">
        Harga masih bisa diubah di kolom Harga dipakai selama Faktur belum dibayar.
      </p>}
      <div className="grid min-w-0 items-start gap-4 max-sm:contents lg:grid-cols-[calc(var(--spacing)*64)_minmax(0,1fr)]">
        <GaleriNota foto={data.foto} besar barang={tanpaNota} />
        <div className="min-w-0 sm:overflow-hidden sm:rounded-lg sm:border sm:bg-card">
          <div className="hidden sm:block">
            <Table aria-label="Perbandingan harga nota">
              <TableHeader className="bg-muted"><TableRow>
                {["Barang", "Diterima", ...(!tanpaNota ? ["Jml nota"] : []), labelHarga, "Harga nota", "Harga dipakai", "Selisih (Rp)"].map((label, i) =>
                  <TableHead key={label} scope="col" angka={i > 0}>{label}</TableHead>)}
              </TableRow></TableHeader>
              <TableBody>{data.baris.map((b) => <TableRow key={b.id} className={!tanpaNota && beda(b) ? "bg-warning/60" : undefined}>
                <TableCell className="font-medium">{b.nama}</TableCell>
                <TableCell angka>{jumlah(b.jumlah, b.satuan)}</TableCell>
                {!tanpaNota && <TableCell angka>{jumlah(jumlahNota(b), b.satuan)}</TableCell>}
                <TableCell angka>{angkaTabel(dasar(b))}</TableCell>
                <TableCell angka>{tanpaNota ? "Tanpa nota" : angkaTabel(hargaNota(b))}
                  {tandai(b) && <span className="block text-xs text-muted-foreground">Cek manual</span>}
                  {!tanpaNota && hargaNota(b) === null && <span className="block text-xs text-muted-foreground">Tidak terbaca</span>}
                </TableCell>
                <TableCell angka>{isianHarga(b)}</TableCell><TableCell angka>{sel(selisih(b))}</TableCell>
              </TableRow>)}
                <TableRow className="font-semibold"><TableCell colSpan={tanpaNota ? 2 : 3}>Total</TableCell>
                  <TableCell angka>{angkaTabel(total(dasar))}</TableCell><TableCell angka>{tanpaNota ? null : angkaTabel(total(hargaNota, jumlahNota))}</TableCell>
                  <TableCell angka>{angkaTabel(totalDipakai)}</TableCell><TableCell angka>{sel(totalSelisih)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
          <ul aria-label="Perbandingan harga nota" className="divide-y border-y sm:hidden">
            {data.baris.map((b) => <li key={b.id} className="grid gap-1.5 py-3">
              <div className="flex items-start justify-between gap-2 text-sm">
                <strong>{b.nama} · {jumlah(b.jumlah, b.satuan)}</strong>{sel(selisih(b))}
              </div>
              <p className="text-sm text-muted-foreground">{data.po ? "PO" : "Faktur"} {rupiah(dasar(b))} · {tanpaNota
                ? "Tanpa nota" : hargaNota(b) === null ? "Nota tidak terbaca" : "nota " + rupiah(hargaNota(b)) + "/" + b.satuan}</p>
              {!tanpaNota && (jumlahNota(b) !== b.jumlah || tandai(b)) && <p className="text-xs">Jumlah nota {jumlah(jumlahNota(b), b.satuan)}</p>}
              {tandai(b) && <p className="text-xs text-muted-foreground">Cek manual</p>}
              <label className="grid gap-1 text-xs text-muted-foreground">Harga dipakai · Rp/{b.satuan}{isianHarga(b)}</label>
            </li>)}
          </ul>
          {bisaEdit && <label className="mt-3 grid gap-1.5 text-sm font-medium sm:px-4 sm:pb-3">
            <span>Alasan <span className="font-normal text-muted-foreground">(wajib bila Harga dipakai beda dari {tanpaNota ? data.po ? "PO" : "harga Faktur" : "harga nota"})</span></span>
            <Input value={alasan} disabled={sibuk} onChange={(e) => isiAlasan(e.target.value)} placeholder="Contoh: supplier salah tulis, sudah konfirmasi" />
            {galatSimpan && <span role="alert" className="text-destructive">{galatSimpan}</span>}
          </label>}
        </div>
      </div>
      {(dapatCek || (siap && diubah)) && (
        <BilahAksi
          ringkasan={<AngkaBilah label="Total dipakai" nilai={rupiah(totalDipakai)} />}
          sekunder={siap ? [{ aksi: "batal", label: "Batal", disabled: sibuk, jalankan: batalEdit }]
            : [{ aksi: "simpan", label: data.po ? "Setujui harga PO" : "Setujui harga Faktur",
              disabled: sibuk, jalankan: () => void simpan("setujui"),
              tombol: <TombolAksi type="button" aksi="simpan" disabled={sibuk} onClick={() => void simpan("setujui")}>
                <span className="max-sm:hidden">Setujui {data.po ? "harga PO" : "harga Faktur"}</span><span className="sm:hidden">Setujui {data.po ? "PO" : "Faktur"}</span>
              </TombolAksi>,
            }]}
          utama={<TombolAksi type="button" aksi="simpan" utama disabled={sibuk} onClick={() => void simpan("ubah")}>Simpan harga</TombolAksi>}
        />
      )}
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
