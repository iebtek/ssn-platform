"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, RotateCw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { bolehKelolaPembelian, labelPeran, type Peran } from "@ssn/domain/peran";
import { formatNumber, parseNonNegativeNumber } from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { Card } from "../../gaya/b/_ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../gaya/b/_ui/dialog";
import { useAkses } from "../../masuk/sesi";
import { useJejakDetail } from "../../_kerangka/workspace-shell";
import { AngkaBilah } from "../_bersama/angka-bilah";
import { BilahAksi } from "../_bersama/bilah-aksi";
import { TombolAksi } from "../_bersama/tombol-aksi";
import { InputAngka } from "../_bersama/input-angka";
import { formatRupiah } from "../_bersama/isian";
import { GalatMuat, GarisMemuat } from "../_bersama/muat";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../_bersama/tabel-dasar";
import { GaleriNota } from "./foto-nota";
import { LencanaPembayaran } from "./lencana-pembayaran";
import { bacaNota, nilaiSelisih, rpcNota, type RincianCekNota } from "./data-nota";

const daftar = "/central-kitchen/faktur-pembelian/";
const waktu = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const tanggalSingkat = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short" });
const jumlah = (nilai: number | null, satuan: string) => nilai == null ? "—" : formatNumber(nilai) + " " + satuan;
const rupiah = (nilai: number | null) => nilai == null ? "—" : formatRupiah(nilai);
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

function persen(b: Baris) {
  const harga = hargaNota(b);
  if (harga === null || jumlahNota(b) === null) return "Tidak terbaca";
  if (harga === b.harga) return b.nota?.hargaBeda ? "Harga beda" : jumlahNota(b) === b.jumlah ? "cocok" : "Jumlah beda";
  if (!b.harga) return "Harga beda";
  const nilai = 100 * (harga - b.harga) / b.harga;
  return (nilai > 0 ? "+" : "−") + formatNumber(Math.round(Math.abs(nilai) * 100) / 100) + "%";
}

function Pemeriksaan({ id }: { id: string }) {
  const router = useRouter();
  const detail = daftar + "?id=" + id;
  const kembaliKeDaftar = useCallback(() => router.push(daftar), [router]);
  const [data, setData] = useState<RincianCekNota>();
  useJejakDetail(data?.nomor, kembaliKeDaftar, "Cek harga", detail);
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [dialog, setDialog] = useState<"ubah" | "setujui">();
  const [harga, isiHarga] = useState<Record<string, string>>({});
  const [alasan, isiAlasan] = useState("");
  const [pesan, setPesan] = useState("");
  const [galatDialog, setGalatDialog] = useState("");
  const versi = useRef({ saat: 0 });
  const muat = useCallback(async () => {
    const saat = ++versi.current.saat;
    try {
      const cek = await rpcNota("ck_rincian_cek_nota", { id }) as RincianCekNota;
      if (versi.current.saat === saat) { setData(cek); setGalat(""); }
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
  const ubahTotal = dialog === "ubah";
  const lengkap = data.baris.every((b) => hargaNota(b) !== null && jumlahNota(b) !== null);
  const totalNota = lengkap ? data.baris.reduce((total, b) => total + hargaNota(b)! * jumlahNota(b)!, 0) : null;
  const labelHarga = data.po ? "Harga PO" : "Harga Faktur";
  function buka(mode: "ubah" | "setujui") {
    isiHarga(Object.fromEntries(data!.baris.map((b) => {
      const nilai = hargaNota(b);
      return [b.id, nilai === null ? "" : formatNumber(nilai)];
    })));
    isiAlasan("");
    setGalatDialog("");
    setDialog(mode);
  }

  async function simpan() {
    const nilai = Object.fromEntries(Object.entries(harga).map(([k, v]) => [k, parseNonNegativeNumber(v)]));
    if (ubahTotal && data!.baris.some((b) => nilai[b.id] == null)) {
      setGalatDialog("Isi harga yang benar untuk setiap barang.");
      return;
    }
    if (ubahTotal && data!.baris.some((b) => nilai[b.id] !== hargaNota(b)) && !alasan.trim()) {
      setGalatDialog("Isi alasan jika harga berbeda dari nota.");
      return;
    }
    setSibuk(true);
    setGalatDialog("");
    try {
      await rpcNota("ck_putuskan_harga_nota", { id, upaya: data!.upaya, keputusan: dialog, harga: nilai, alasan });
      setDialog(undefined);
      setPesan("Harga Faktur tersimpan. Faktur siap dibayar.");
      window.dispatchEvent(new Event("ssn:mutasi-ck"));
      await muat();
    } catch (error) {
      setGalatDialog(error instanceof Error ? error.message : "Keputusan belum tersimpan.");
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
    <article className="grid min-w-0 gap-4 pb-4">
      <Link href={detail} className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft size={14} />Kembali ke {data.nomor}</Link>
      <header className="grid gap-1 max-sm:rounded-lg max-sm:border max-sm:bg-card max-sm:p-3">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight max-sm:sr-only">Cek harga {data.nomor}</h1>
          <p className="mr-auto font-semibold sm:hidden">{data.nomor}</p>
          <LencanaPembayaran nilai={data.status} />{data.contoh && <span className="rounded-full bg-warning px-2 py-0.5 text-xs font-semibold text-warning-foreground">Contoh</span>}
        </div>
        <p className="text-sm text-muted-foreground sm:hidden">{data.supplier} · {tanggalSingkat.format(new Date(data.tanggal + "T00:00:00+07:00"))}</p>
        <p className="text-sm text-muted-foreground max-sm:hidden">{data.supplier} · {data.po ?? "Tanpa PO"} · diterima
          {data.peran ? " " + labelPeran[data.peran as Peran] : ""} {waktu.format(new Date(data.dibuat))}
          {data.selesai && " · dibaca " + waktu.format(new Date(data.selesai))}</p>
      </header>
      {galat && <GalatMuat galat={galat} coba={muat} ulangGalatBiasa />}
      {pesan && <p role="status" className="rounded-lg border bg-success p-3 text-success-foreground">{pesan}</p>}
      {pesanStatus && <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-warning p-3 text-warning-foreground">
        <p>{pesanStatus}</p>
        {ulang &&
          <Button type="button" variant="outline" disabled={sibuk} onClick={() => void bacaUlang()}><RotateCw />Baca ulang</Button>}
      </div>}
      <Card className="grid min-w-0 gap-4 bg-sidebar p-3 max-sm:contents md:p-6 lg:grid-cols-[minmax(200px,1fr)_minmax(0,2.3fr)]">
        <GaleriNota foto={data.foto} besar />
        <div className="min-w-0">
          <div className="hidden rounded-lg border bg-card sm:block">
            <Table aria-label="Perbandingan harga nota">
              <TableHeader className="bg-muted"><TableRow>
                {["Barang", "Diterima", "Jml nota", labelHarga, "Harga nota", "Selisih %"].map((label, i) =>
                  <TableHead key={label} scope="col" angka={i > 0}>{label}</TableHead>)}
              </TableRow></TableHeader>
              <TableBody>{data.baris.map((b) => <TableRow key={b.id} className={beda(b) ? "bg-warning/60" : undefined}>
                <TableCell className="font-medium">{b.nama}
                  {tandai(b) && <span className="block text-xs text-muted-foreground">Cek manual</span>}
                </TableCell>
                <TableCell angka>{jumlah(b.jumlah, b.satuan)}</TableCell><TableCell angka>{jumlah(jumlahNota(b), b.satuan)}</TableCell>
                <TableCell angka>{rupiah(b.harga)}</TableCell><TableCell angka>{rupiah(hargaNota(b))}</TableCell>
                <TableCell angka>{persen(b)}</TableCell>
              </TableRow>)}
                <TableRow className="font-semibold"><TableCell colSpan={3}>Total</TableCell>
                  <TableCell angka>{rupiah(data.total)}</TableCell><TableCell angka>{rupiah(totalNota)}</TableCell>
                  <TableCell angka>{nilaiSelisih(totalNota === null ? null : totalNota - data.total)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
          <ul aria-label="Perbandingan harga nota" className="divide-y border-y sm:hidden">
            {data.baris.map((b) => <li key={b.id} className="grid gap-1 py-3">
              <div className="flex items-start justify-between gap-2 text-sm"><strong>{b.nama} · {jumlah(b.jumlah, b.satuan)}</strong>
                <span className={"shrink-0 font-semibold " + (beda(b)
                  ? "text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))]" : "text-success-foreground")}>{persen(b)}</span></div>
              <p className="text-sm text-muted-foreground">{beda(b) || tandai(b) ? (data.po ? "PO " : "Faktur ") + rupiah(b.harga) + " → nota " + rupiah(hargaNota(b))
                : rupiah(b.harga)}/{b.satuan}</p>
              {(jumlahNota(b) !== b.jumlah || tandai(b)) && <p className="text-xs">Jumlah nota {jumlah(jumlahNota(b), b.satuan)}</p>}
              {tandai(b) && <p className="text-xs text-muted-foreground">Cek manual</p>}
            </li>)}
          </ul>
          {dapatCek && <p className="mt-3 text-sm text-muted-foreground max-sm:hidden">
            <strong>Setujui</strong> mempertahankan harga Faktur. <strong>Ubah harga</strong> memakai harga nota atau harga koreksi dan menghitung ulang harga modal.
          </p>}
        </div>
      </Card>
      {dapatCek && (
        <BilahAksi
          ringkasan={<AngkaBilah label="Total nota" nilai={rupiah(totalNota)} />}
          sekunder={[{ aksi: "simpan", label: data.po ? "Setujui harga PO" : "Setujui harga Faktur",
            disabled: sibuk, jalankan: () => buka("setujui"),
            tombol: <TombolAksi type="button" aksi="simpan" disabled={sibuk} onClick={() => buka("setujui")}>
              <span className="max-sm:hidden">Setujui {data.po ? "harga PO" : "harga Faktur"}</span><span className="sm:hidden">Setujui {data.po ? "PO" : "Faktur"}</span>
            </TombolAksi>,
          }]}
          utama={<TombolAksi type="button" aksi="ubah" utama disabled={sibuk} onClick={() => buka("ubah")}>
            <span className="max-sm:hidden">Ubah ke harga nota</span><span className="sm:hidden">Harga nota</span>
          </TombolAksi>}
        />
      )}
      <Dialog open={!!dialog} onOpenChange={(buka) => { if (!buka && !sibuk) setDialog(undefined); }}>
        <DialogContent className="max-h-[90dvh] overflow-auto max-sm:fixed max-sm:inset-x-0 max-sm:top-auto max-sm:bottom-0 max-sm:translate-x-0 max-sm:translate-y-0 max-sm:max-w-none max-sm:rounded-t-xl">
          <DialogHeader><DialogTitle>{ubahTotal ? "Ubah harga" : "Setujui harga Faktur"}</DialogTitle>
            <DialogDescription>{ubahTotal ? "Bawaan mengikuti harga nota. Harga modal dihitung ulang setelah disimpan."
              : "Harga Faktur tetap " + rupiah(data.total) + ". Faktur akan siap dibayar."}</DialogDescription>
          </DialogHeader>
          {ubahTotal && <>
            {data.baris.map((b) => <div key={b.id} className="grid gap-1.5">
              <label htmlFor={"harga-" + b.id} className="text-sm font-medium">{b.nama} · Rp/{b.satuan}</label>
              <InputAngka id={"harga-" + b.id} desimal={3} disabled={sibuk} value={harga[b.id] ?? ""}
                ubah={(nilai) => isiHarga((lama) => ({ ...lama, [b.id]: nilai }))} />
              <p className="text-xs text-muted-foreground">{hargaNota(b) === null ? "Harga nota belum terbaca." : "Bawaan dari nota."} {labelHarga} {rupiah(b.harga)}.</p>
            </div>)}
            <label className="grid gap-1.5 text-sm font-medium">Alasan (wajib bila beda dari nota)
              <textarea value={alasan} disabled={sibuk} onChange={(e) => isiAlasan(e.target.value)} rows={3} className="rounded-md border bg-background p-2" />
            </label>
          </>}
          {galatDialog && <p role="alert" className="text-sm text-destructive">{galatDialog}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={sibuk} onClick={() => setDialog(undefined)}>Batal</Button>
            <Button type="button" disabled={sibuk} onClick={() => void simpan()}>{ubahTotal ? "Simpan" : "Setujui"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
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
